import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Search, ShieldCheck } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { formatDateTime, formatNumber } from '@/lib/format';
import { downloadFile, toCsv } from '@/lib/utils';
import { Badge, Button, Card, Input, PageHeader, Select } from '@/components/ui';

const actionLabelsFa: Record<string, string> = {
  create: 'ایجاد',
  update: 'ویرایش',
  delete: 'حذف',
  approve: 'تأیید',
  reject: 'رد',
  send: 'ارسال',
  checkin: 'ثبت حضور',
  login: 'ورود',
  agent: 'ایجنت',
  settings: 'تنظیمات',
  attendance: 'حضور',
  campaign: 'کمپین',
  workout: 'تمرین',
  plan: 'برنامه',
  payment: 'پرداخت',
  'ai.agent.enable': 'فعال‌سازی ایجنت',
  'ai.agent.disable': 'غیرفعال‌سازی ایجنت',
  'plan.activate': 'فعال‌سازی برنامه'
};

const entityLabelsFa: Record<string, string> = {
  workout_plan: 'برنامه تمرینی',
  nutrition_plan: 'برنامه غذایی',
  campaign: 'کمپین',
  attendance: 'حضور و غیاب',
  system_settings: 'تنظیمات سیستم',
  member: 'عضو',
  coach: 'مربی',
  payment: 'پرداخت',
  reservation: 'رزرو سرویس',
  food_order: 'سفارش غذا',
  wallet_credit: 'اعتبار جلسه',
  space: 'فضای باشگاه',
  menu_item: 'آیتم منو',
  coupon: 'کد تخفیف',
  blog_post: 'مقاله وبلاگ',
  theme: 'تم برند',
  agent: 'ایجنت هوش مصنوعی',
  workflow: 'گردش‌کار',
  ai_agent: 'ایجنت هوش مصنوعی'
};

export default function AdminAudit() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const [query, setQuery] = useState('');
  const [actor, setActor] = useState('all');
  const [action, setAction] = useState('all');

  const actions = useMemo(
    () => [...new Set(db.auditLogs.map((log) => log.action))].sort(),
    [db.auditLogs]
  );
  const actors = useMemo(() => [...new Set(db.auditLogs.map((log) => log.actorId))], [db.auditLogs]);

  const logs = useMemo(
    () =>
      [...db.auditLogs]
        .sort((a, b) => b.at.localeCompare(a.at))
        .filter((log) => actor === 'all' || log.actorId === actor)
        .filter((log) => action === 'all' || log.action === action)
        .filter((log) =>
          !query.trim()
            ? true
            : `${log.action} ${log.entity} ${log.detail} ${log.actorId}`.toLowerCase().includes(query.trim().toLowerCase())
        ),
    [db.auditLogs, actor, action, query]
  );

  const actorName = (actorId: string) => {
    const user = db.users.find((item) => item.id === actorId);
    return user ? (fa ? user.nameFa : user.nameEn) : actorId;
  };

  const exportLogs = () => {
    const rows: (string | number)[][] = [
      [fa ? 'زمان' : 'Time', fa ? 'کاربر' : 'Actor', fa ? 'رویداد' : 'Action', fa ? 'موجودیت' : 'Entity', fa ? 'جزئیات' : 'Detail'],
      ...logs.map((log) => [log.at, actorName(log.actorId), log.action, log.entity, log.detail])
    ];
    downloadFile(`icegym-audit-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows), 'text/csv');
    toast(fa ? 'گزارش رویدادها دانلود شد' : 'Audit log downloaded', 'success');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('admin.auditTitle')}
        subtitle={fa ? 'هر تغییر حساس با کاربر، زمان و موجودیت ثبت می‌شود.' : 'Every sensitive change is recorded with actor, time and entity.'}
        action={
          <Button size="sm" variant="outline" onClick={exportLogs}>
            <Download className="size-4" /> {t('admin.exportCsv')}
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64">
          <Search className="absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-white/25" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('admin.searchPlaceholder')} className="h-9 pr-9 text-xs" />
        </div>
        <Select value={actor} onChange={(e) => setActor(e.target.value)} className="h-9 w-auto text-[11px]">
          <option value="all">{fa ? 'همه کاربران' : 'All actors'}</option>
          {actors.map((id) => (
            <option key={id} value={id}>{actorName(id)}</option>
          ))}
        </Select>
        <Select value={action} onChange={(e) => setAction(e.target.value)} className="h-9 w-auto text-[11px]">
          <option value="all">{fa ? 'همه رویدادها' : 'All actions'}</option>
          {actions.map((item) => (
            <option key={item} value={item}>{fa ? (actionLabelsFa[item] ?? item) : item}</option>
          ))}
        </Select>
        <Badge tone="neutral">{formatNumber(logs.length, fa)} {fa ? 'رویداد' : 'events'}</Badge>
      </div>

      <Card className="overflow-hidden p-0">
        <div className="max-h-[560px] overflow-auto">
          <table className="w-full min-w-[760px] text-right text-[10px]">
            <thead className="sticky top-0 bg-surface-1 text-white/35">
              <tr>
                <th className="px-4 py-2.5 font-medium">{t('admin.joined')}</th>
                <th className="px-3 py-2.5 font-medium">{fa ? 'کاربر' : 'Actor'}</th>
                <th className="px-3 py-2.5 font-medium">{fa ? 'رویداد' : 'Action'}</th>
                <th className="px-3 py-2.5 font-medium">{fa ? 'موجودیت' : 'Entity'}</th>
                <th className="px-3 py-2.5 font-medium">{fa ? 'جزئیات' : 'Detail'}</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-t border-white/5 hover:bg-white/[0.02]">
                  <td className="whitespace-nowrap px-4 py-2 text-white/30">{formatDateTime(log.at, fa ? 'fa' : 'en')}</td>
                  <td className="px-3 py-2 text-white/55">{actorName(log.actorId)}</td>
                  <td className="px-3 py-2">
                    <span className="rounded bg-white/5 px-1.5 py-0.5 text-[9px] text-teal/80">{fa ? (actionLabelsFa[log.action] ?? log.action) : log.action}</span>
                  </td>
                  <td className="px-3 py-2 text-white/35">{fa ? (entityLabelsFa[log.entity] ?? log.entity) : log.entity}</td>
                  <td className="px-3 py-2 text-white/40">{log.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {logs.length === 0 && <p className="py-12 text-center text-xs text-white/30">{t('admin.noData')}</p>}
        </div>
      </Card>

      <div className="flex items-center gap-2 text-[10px] text-white/25">
        <ShieldCheck className="size-3.5" />
        {fa ? 'این گزارش فقط برای مدیر کل قابل مشاهده است.' : 'This log is visible to the super admin only.'}
      </div>
    </div>
  );
}
