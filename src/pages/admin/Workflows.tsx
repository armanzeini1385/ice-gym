import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle2,
  CircleAlert,
  Clock,
  Download,
  FileJson,
  Search,
  Workflow as WorkflowIcon
} from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { downloadFile } from '@/lib/utils';
import { formatNumber } from '@/lib/format';
import { Badge, Button, Card, Input, PageHeader } from '@/components/ui';
import { cn } from '@/lib/utils';
import { workflowRegistry, type WorkflowCategory } from '@/data/workflows';

const categories: { key: WorkflowCategory | 'all'; fa: string; en: string }[] = [
  { key: 'all', fa: 'همه', en: 'All' },
  { key: 'member', fa: 'اعضا', en: 'Members' },
  { key: 'workout', fa: 'تمرین', en: 'Workout' },
  { key: 'nutrition', fa: 'تغذیه', en: 'Nutrition' },
  { key: 'progress', fa: 'پیشرفت', en: 'Progress' },
  { key: 'recovery', fa: 'ریکاوری', en: 'Recovery' },
  { key: 'gamification', fa: 'بازی‌وارسازی', en: 'Gamification' },
  { key: 'community', fa: 'جامعه', en: 'Community' },
  { key: 'booking', fa: 'رزرو', en: 'Booking' },
  { key: 'coach', fa: 'مربی', en: 'Coach' },
  { key: 'admin', fa: 'مدیریت', en: 'Admin' },
  { key: 'finance', fa: 'مالی', en: 'Finance' },
  { key: 'crm', fa: 'ارتباط با اعضا', en: 'CRM' },
  { key: 'analytics', fa: 'تحلیل', en: 'Analytics' },
  { key: 'ai', fa: 'هوش مصنوعی', en: 'AI' },
  { key: 'system', fa: 'سیستم', en: 'System' }
];

const triggerLabelsFa: Record<string, string> = {
  webhook: 'وبهوک',
  schedule: 'زمان‌بندی',
  manual: 'دستی',
  error: 'خطا'
};

export default function AdminWorkflows() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const [category, setCategory] = useState<WorkflowCategory | 'all'>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(
    () =>
      workflowRegistry
        .filter((workflow) => category === 'all' || workflow.category === category)
        .filter((workflow) =>
          !query.trim()
            ? true
            : `${workflow.id} ${workflow.nameFa} ${workflow.nameEn} ${workflow.slug}`.toLowerCase().includes(query.trim().toLowerCase())
        ),
    [category, query]
  );

  const latestByWorkflow = useMemo(() => {
    const map = new Map<string, (typeof db.automationLogs)[number]>();
    for (const log of [...db.automationLogs].sort((a, b) => b.at.localeCompare(a.at))) {
      if (!map.has(log.workflowId)) map.set(log.workflowId, log);
    }
    return map;
  }, [db.automationLogs]);

  const errorCount = db.automationLogs.filter((log) => log.status === 'error').length;
  const successCount = db.automationLogs.filter((log) => log.status === 'success').length;

  const exportRegistry = () => {
    downloadFile(
      'keivan-workflow-registry.json',
      JSON.stringify(
        workflowRegistry.map((workflow) => ({
          ...workflow,
          file: `automation/n8n/${workflow.id}-${workflow.slug}.json`
        })),
        null,
        2
      ),
      'application/json'
    );
    toast(fa ? 'ثبت گردش‌کارها دانلود شد' : 'Workflow registry downloaded', 'success');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('admin.workflowsTitle')}
        subtitle={t('admin.workflowNote')}
        action={
          <Button size="sm" variant="outline" onClick={exportRegistry}>
            <Download className="size-4" /> {t('admin.openRegistry')}
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="flex items-center justify-between py-3">
          <div>
            <p className="text-[10px] text-white/35">{t('admin.workflowStatus')}</p>
            <p className="text-xl font-extrabold text-lime">{formatNumber(workflowRegistry.length, fa)}</p>
          </div>
          <WorkflowIcon className="size-6 text-lime/40" />
        </Card>
        <Card className="flex items-center justify-between py-3">
          <div>
            <p className="text-[10px] text-white/35">{t('admin.statusOk')}</p>
            <p className="text-xl font-extrabold text-teal">{formatNumber(successCount, fa)}</p>
          </div>
          <CheckCircle2 className="size-6 text-teal/40" />
        </Card>
        <Card className="flex items-center justify-between py-3">
          <div>
            <p className="text-[10px] text-white/35">{t('admin.errors')}</p>
            <p className={cn('text-xl font-extrabold', errorCount ? 'text-coral' : 'text-white/60')}>{formatNumber(errorCount, fa)}</p>
          </div>
          <CircleAlert className={cn('size-6', errorCount ? 'text-coral/50' : 'text-white/15')} />
        </Card>
      </div>

      <Card className="space-y-2">
        <p className="text-sm font-bold">{t('admin.importGuide')}</p>
        <ol className="list-inside list-decimal space-y-1 text-[11px] leading-6 text-white/45">
          <li>{fa ? 'در n8n، از منوی Workflows گزینه Import from File را بزنید.' : 'In n8n, open Workflows → Import from File.'}</li>
          <li>{fa ? 'فایل‌های automation/n8n را به ترتیب شماره وارد کنید.' : 'Import the files in automation/n8n in numeric order.'}</li>
          <li>{fa ? 'برای هر گردش‌کار، Credential واقعی را در n8n بسازید؛ هیچ رمزی در JSON نیست.' : 'Create real credentials inside n8n; no secrets are stored in the JSON.'}</li>
          <li>{fa ? 'Webhook URL را در متغیرهای محیطی برنامه ثبت کنید.' : 'Register webhook URLs in the app environment variables.'}</li>
        </ol>
        <p className="text-[10px] text-white/30">
          {fa ? 'مسیر فایل‌ها' : 'File path'}: <span dir="ltr">/automation/n8n/WF-001…WF-048</span>
        </p>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {categories.map((item) => (
            <button
              key={item.key}
              onClick={() => setCategory(item.key)}
              className={cn('rounded-lg px-2.5 py-1 text-[10px]', category === item.key ? 'bg-lime text-ink-950' : 'bg-white/5 text-white/50')}
            >
              {fa ? item.fa : item.en}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-white/25" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('admin.searchPlaceholder')} className="h-9 pr-9 text-xs" />
        </div>
      </div>

      <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((workflow) => {
          const log = latestByWorkflow.get(workflow.id);
          return (
            <Card key={workflow.id} className="space-y-2 py-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 rounded-lg bg-white/5 px-1.5 py-0.5 font-mono text-[9px] text-lime" dir="ltr">{workflow.id}</span>
                  <div>
                    <p className="text-[11px] font-bold text-white/75">{fa ? workflow.nameFa : workflow.nameEn}</p>
                    <p className="mt-0.5 line-clamp-2 text-[9px] leading-4 text-white/35">{fa ? workflow.descFa : workflow.descEn}</p>
                  </div>
                </div>
                <Badge tone={log ? (log.status === 'success' ? 'teal' : log.status === 'error' ? 'coral' : 'amber') : 'muted'}>
                  {log ? (log.status === 'success' ? t('admin.statusOk') : log.status === 'error' ? t('admin.statusError') : fa ? 'در حال اجرا' : 'Running') : fa ? 'آماده' : 'Ready'}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[9px] text-white/30">
                <span className="flex items-center gap-0.5"><FileJson className="size-3" /> {fa ? (triggerLabelsFa[workflow.trigger] ?? workflow.trigger) : workflow.trigger}</span>
                {workflow.schedule && <span className="flex items-center gap-0.5" dir="ltr"><Clock className="size-3" /> {workflow.schedule}</span>}
                {workflow.agentCode && <span className="rounded bg-teal/10 px-1 py-0.5 text-teal/60">{workflow.agentCode}</span>}
                {log && <span className="mr-auto" dir="ltr">{log.ms}ms</span>}
              </div>
              <p className="truncate font-mono text-[8px] text-white/20" dir="ltr">
                automation/n8n/{workflow.id}-{workflow.slug}.json
              </p>
            </Card>
          );
        })}
      </div>

      <Card className="space-y-2">
        <p className="text-sm font-bold">{t('admin.requestLog')}</p>
        <div className="space-y-1">
          {db.automationLogs.slice(0, 8).map((log) => (
            <div key={log.id} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-[10px]">
              <span className="font-mono text-white/35" dir="ltr">{log.workflowId}</span>
              <span className="min-w-0 flex-1 truncate px-2 text-white/50">{log.name}</span>
              <span className={log.status === 'success' ? 'text-teal' : log.status === 'error' ? 'text-coral' : 'text-warn'}>
                {log.status === 'success' ? t('admin.statusOk') : log.status === 'error' ? t('admin.statusError') : '…'}
              </span>
            </div>
          ))}
          {db.automationLogs.length === 0 && <p className="py-4 text-center text-[10px] text-white/30">{t('admin.noData')}</p>}
        </div>
      </Card>
    </div>
  );
}
