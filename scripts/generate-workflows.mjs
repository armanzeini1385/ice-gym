import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const outDir = join(root, 'automation', 'n8n');
const tempDir = join(root, 'automation', '.tmp');
const esbuild = join(root, 'node_modules', 'esbuild', 'bin', 'esbuild');

mkdirSync(outDir, { recursive: true });
mkdirSync(tempDir, { recursive: true });

const tempModule = join(tempDir, 'workflows-registry.mjs');
execFileSync(process.execPath, [
  esbuild,
  join(root, 'src', 'data', 'workflows.ts'),
  '--bundle',
  '--format=esm',
  '--platform=node',
  '--outfile=' + tempModule
], { stdio: 'inherit' });

const { workflowRegistry } = await import(pathToFileURL(tempModule).href);

const envBase = '={{ $env.KEIVAN_API_BASE }}';

function triggerNode(workflow) {
  if (workflow.trigger === 'schedule') {
    return {
      parameters: {
        rule: {
          interval: [{ field: 'cronExpression', expression: workflow.schedule || '0 9 * * *' }]
        }
      },
      id: 'trigger',
      name: 'Schedule',
      type: 'n8n-nodes-base.scheduleTrigger',
      typeVersion: 1.1,
      position: [0, 0]
    };
  }
  if (workflow.trigger === 'error') {
    return {
      parameters: {},
      id: 'trigger',
      name: 'Error Trigger',
      type: 'n8n-nodes-base.errorTrigger',
      typeVersion: 1,
      position: [0, 0]
    };
  }
  if (workflow.trigger === 'manual') {
    return {
      parameters: {},
      id: 'trigger',
      name: 'Manual Trigger',
      type: 'n8n-nodes-base.manualTrigger',
      typeVersion: 1,
      position: [0, 0]
    };
  }
  return {
    parameters: {
      httpMethod: 'POST',
      path: workflow.slug,
      responseMode: 'onReceived',
      options: {}
    },
    id: 'trigger',
    name: 'Webhook',
    type: 'n8n-nodes-base.webhook',
    typeVersion: 2,
    position: [0, 0],
    webhookId: `keivan-${workflow.id.toLowerCase()}`
  };
}

function buildWorkflow(workflow) {
  const trigger = triggerNode(workflow);
  const triggerName = trigger.name;
  const nodes = [trigger];

  nodes.push({
    parameters: {
      keepOnlySet: false,
      values: {
        string: [
          { name: 'workflowId', value: workflow.id },
          { name: 'workflowSlug', value: workflow.slug },
          {
            name: 'idempotencyKey',
            value: `={{ $json.idempotencyKey || ($json.body && $json.body.idempotencyKey) || $execution.id }}`
          },
          { name: 'source', value: `n8n:${workflow.id}` },
          { name: 'receivedAt', value: '={{ $now.toISO() }}' }
        ]
      },
      options: {}
    },
    id: 'prepare',
    name: 'Prepare & idempotency',
    type: 'n8n-nodes-base.set',
    typeVersion: 3.4,
    position: [220, 0],
    notes:
      'Adds workflow identity plus an idempotency key. The API must reject duplicate keys with the same response.'
  });

  nodes.push({
    parameters: {
      method: 'POST',
      url: `${envBase}/automation/${workflow.slug}`,
      sendHeaders: true,
      headerParameters: {
        parameters: [
          { name: 'Content-Type', value: 'application/json' },
          { name: 'X-Keivan-Workflow', value: workflow.id },
          { name: 'Idempotency-Key', value: '={{ $json.idempotencyKey }}' }
        ]
      },
      sendBody: true,
      specifyBody: 'json',
      jsonBody:
        '={{ JSON.stringify({ workflowId: $json.workflowId, trigger: "' +
        workflow.trigger +
        '", idempotencyKey: $json.idempotencyKey, source: $json.source, payload: $json, agentCode: "' +
        (workflow.agentCode || '') +
        '" }) }}',
      options: {
        timeout: 30000,
        response: { response: { neverError: true, responseFormat: 'json' } }
      }
    },
    id: 'call-api',
    name: 'Call Keivan API',
    type: 'n8n-nodes-base.httpRequest',
    typeVersion: 4.2,
    position: [460, 0],
    retryOnFail: true,
    maxTries: 3,
    waitBetweenTries: 5000,
    onError: 'continueErrorOutput',
    notes:
      'Retries 3 times with backoff. Requires KEIVAN_API_BASE and a server-side API credential; no secret is stored in this JSON.'
  });

  nodes.push({
    parameters: {
      conditions: {
        options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' },
        conditions: [
          {
            id: 'ok',
            leftValue: '={{ $json.ok === false || ($json.error && $json.error.length > 0) }}',
            rightValue: '',
            operator: { type: 'boolean', operation: 'false', singleValue: true }
          }
        ],
        combinator: 'and'
      },
      options: {}
    },
    id: 'check',
    name: 'If API accepted',
    type: 'n8n-nodes-base.if',
    typeVersion: 2,
    position: [700, 0]
  });

  nodes.push({
    parameters: {
      mode: 'runOnceForEachItem',
      jsCode: `return {\n  ...item.json,\n  workflowId: '${workflow.id}',\n  loggedAt: new Date().toISOString(),\n  status: 'success'\n};`
    },
    id: 'success',
    name: 'Log success',
    type: 'n8n-nodes-base.code',
    typeVersion: 2,
    position: [940, -80]
  });

  nodes.push({
    parameters: {
      mode: 'runOnceForEachItem',
      jsCode: `const detail = item.json && item.json.error ? item.json.error : 'API rejected the request';\nthrow new Error('${workflow.id} failed: ' + detail);`
    },
    id: 'failure',
    name: 'Raise error',
    type: 'n8n-nodes-base.code',
    typeVersion: 2,
    position: [940, 100]
  });

  return {
    name: `${workflow.id} · ${workflow.nameEn}`,
    nodes,
    connections: {
      [triggerName]: { main: [[{ node: 'Prepare & idempotency', type: 'main', index: 0 }]] },
      'Prepare & idempotency': { main: [[{ node: 'Call Keivan API', type: 'main', index: 0 }]] },
      'Call Keivan API': {
        main: [
          [{ node: 'If API accepted', type: 'main', index: 0 }],
          [{ node: 'Raise error', type: 'main', index: 0 }]
        ]
      },
      'If API accepted': {
        main: [
          [{ node: 'Log success', type: 'main', index: 0 }],
          [{ node: 'Raise error', type: 'main', index: 0 }]
        ]
      }
    },
    active: false,
    settings: {
      executionOrder: 'v1',
      saveManualExecutions: true,
      saveDataSuccessExecution: 'all',
      saveDataErrorExecution: 'all',
      callerPolicy: 'workflowsFromSameOwner',
      errorWorkflow: ''
    },
    pinData: {},
    meta: {
      templateCredsSetupCompleted: false,
      workflowId: workflow.id,
      trigger: workflow.trigger,
      category: workflow.category,
      file: `automation/n8n/${workflow.id}-${workflow.slug}.json`
    },
    tags: [workflow.category, workflow.trigger],
    notes: `${workflow.id} — ${workflow.descFa}`
  };
}

let generated = 0;
for (const workflow of workflowRegistry) {
  const file = join(outDir, `${workflow.id}-${workflow.slug}.json`);
  writeFileSync(file, JSON.stringify(buildWorkflow(workflow), null, 2), 'utf8');
  generated += 1;
}

writeFileSync(
  join(outDir, 'registry.json'),
  JSON.stringify(
    {
      club: 'KEIVAN FITNESS — مجموعه ورزشی کیوان',
      generatedAt: new Date().toISOString(),
      count: workflowRegistry.length,
      requiredEnv: ['KEIVAN_API_BASE', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY (server only)', 'N8N_ENCRYPTION_KEY'],
      workflows: workflowRegistry.map((workflow) => ({
        ...workflow,
        file: `${workflow.id}-${workflow.slug}.json`,
        endpoint: `/automation/${workflow.slug}`,
        idempotent: true,
        retries: 3
      }))
    },
    null,
    2
  ),
  'utf8'
);

writeFileSync(
  join(outDir, 'README.md'),
  `# KEIVAN FITNESS — n8n Workflows

${generated} گردش‌کار آمادهٔ Import در n8n. هیچ کلید یا رمزی داخل فایل‌های JSON نیست.

## پیش‌نیازها (سمت سرور)

- \`KEIVAN_API_BASE\` — آدرس سرویس برنامه (بدون اسلش پایانی)
- \`SUPABASE_URL\` و \`SUPABASE_SERVICE_ROLE_KEY\` — فقط روی سرور n8n
- \`N8N_ENCRYPTION_KEY\` — برای رمزنگاری Credentialها

## Import

1. n8n → Workflows → **Import from File**
2. فایل‌های \`WF-001…WF-048\` را وارد کنید.
3. برای هر گردش‌کار، Credential واقعی را در خود n8n بسازید (هیچ Credentialای در JSON نیست).
4. متغیرهای محیطی را در \`docker-compose\` یا Environment n8n تنظیم کنید.
5. گردش‌کار **WF-048** را در Settings → Error Workflow سایر گردش‌کارها انتخاب کنید.

## قرارداد API

هر گردش‌کار یک درخواست \`POST {KEIVAN_API_BASE}/automation/{slug}\` می‌فرستد:

\`\`\`json
{
  "workflowId": "WF-001",
  "trigger": "webhook",
  "idempotencyKey": "…",
  "source": "n8n:WF-001",
  "agentCode": "onboarding_coach",
  "payload": { }
}
\`\`\`

پاسخ باید حداقل \`{ "ok": true }\` باشد. سرویس برنامه باید کلید \`idempotencyKey\` را برای جلوگیری از اجرای تکراری ذخیره کند.

## رفتار خطا

- هر فراخوانی سه بار با فاصلهٔ ۵ ثانیه تلاش می‌شود.
- خروجی خطا به گره «Raise error» می‌رود و اجرا را ناموفق می‌کند.
- در صورت تنظیم Error Workflow، \`WF-048\` اجرا و خطا برای مدیر ثبت می‌شود.

## نکتهٔ صداقت فنی

این فایل‌ها لایهٔ اتوماسیون هستند. در حالت نمایشی محلی، سرویس API سمت سرور اجرا نمی‌شود؛ بنابراین اجرای واقعی این گردش‌کارها به استقرار سرویس و تنظیم متغیرهای بالا نیاز دارد. وضعیت هر گردش‌کار در صفحهٔ «اتوماسیون» پنل مدیر نمایش داده می‌شود.
`,
  'utf8'
);

rmSync(tempDir, { recursive: true, force: true });
console.log(`Generated ${generated} workflows in ${outDir}`);
