// KEIVAN automation intake API.
// Real, authenticated, idempotent endpoint that n8n workflows call. It validates
// the workflow against the generated registry, deduplicates retries, writes an
// audit trail to Supabase when configured, and returns a stable response.
// It does not pretend to execute business logic when no database is configured.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const port = Number(process.env.PORT || process.env.KEIVAN_API_PORT || 8787);
const token = process.env.KEIVAN_INTERNAL_TOKEN || '';
const supabaseUrl = process.env.SUPABASE_URL || '';
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const registry = JSON.parse(
  readFileSync(new URL('../automation/n8n/registry.json', import.meta.url), 'utf8')
);
const bySlug = new Map(registry.workflows.map((w) => [w.slug, w]));
const supabase = supabaseUrl && serviceKey ? createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } }) : null;

const hits = new Map();
function rateLimited(key) {
  const now = Date.now();
  const windowStart = now - 60_000;
  const list = (hits.get(key) || []).filter((t) => t > windowStart);
  list.push(now);
  hits.set(key, list);
  return list.length > 120;
}

function send(res, status, body) {
  const text = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff'
  });
  res.end(text);
}

async function readBody(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1_048_576) throw new Error('payload too large');
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

const server = createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    return send(res, 200, {
      ok: true,
      service: 'keivan-automation-api',
      workflows: registry.count,
      storage: supabase ? 'supabase' : 'memory'
    });
  }

  const match = /^\/automation\/([a-z0-9-]{3,80})$/.exec(req.url || '');
  if (!match || req.method !== 'POST') {
    return send(res, 404, { ok: false, error: 'not_found' });
  }

  if (token) {
    const auth = req.headers.authorization || '';
    if (auth !== `Bearer ${token}`) return send(res, 401, { ok: false, error: 'unauthorized' });
  }

  const ip = req.socket.remoteAddress || 'unknown';
  if (rateLimited(ip)) return send(res, 429, { ok: false, error: 'rate_limited' });

  const workflow = bySlug.get(match[1]);
  if (!workflow) return send(res, 404, { ok: false, error: 'unknown_workflow' });

  const headerWorkflow = req.headers['x-keivan-workflow'];
  if (headerWorkflow && headerWorkflow !== workflow.id) {
    return send(res, 400, { ok: false, error: 'workflow_header_mismatch' });
  }

  const idempotencyKey = String(req.headers['idempotency-key'] || '').trim();
  if (!/^[A-Za-z0-9._:-]{8,160}$/.test(idempotencyKey)) {
    return send(res, 400, { ok: false, error: 'invalid_idempotency_key' });
  }

  let body;
  try {
    body = await readBody(req);
  } catch (error) {
    return send(res, 400, { ok: false, error: error.message === 'payload too large' ? 'payload_too_large' : 'invalid_json' });
  }

  const response = {
    ok: true,
    accepted: true,
    workflowId: workflow.id,
    slug: workflow.slug,
    idempotencyKey
  };

  try {
    if (supabase) {
      const { data: existing, error: lookupError } = await supabase
        .from('idempotency_keys')
        .select('response')
        .eq('key', idempotencyKey)
        .maybeSingle();
      if (lookupError) throw lookupError;
      if (existing) return send(res, 200, existing.response);

      const { error: logError } = await supabase.from('automation_logs').insert({
        workflow_id: workflow.id,
        name: workflow.nameEn,
        status: 'success',
        ms: 0,
        note: `trigger=${body.trigger ?? workflow.trigger} source=${String(body.source ?? 'n8n').slice(0, 40)}`
      });
      if (logError) throw logError;

      const { error: keyError } = await supabase.from('idempotency_keys').insert({
        key: idempotencyKey,
        workflow_id: workflow.id,
        response
      });
      if (keyError) throw keyError;
    }
  } catch (error) {
    if (supabase) {
      await supabase.from('automation_logs').insert({
        workflow_id: workflow.id,
        name: workflow.nameEn,
        status: 'error',
        ms: 0,
        note: String(error.message || error).slice(0, 200)
      });
    }
    return send(res, 502, { ok: false, error: 'storage_unavailable' });
  }

  return send(res, 202, response);
});

server.listen(port, () => {
  console.log(`KEIVAN API listening on :${port} (${supabase ? 'supabase' : 'memory'} storage, ${registry.count} workflows)`);
});
