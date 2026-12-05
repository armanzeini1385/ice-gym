import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CreditCard, Database, Save, ShieldAlert, Wrench } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { formatNumber } from '@/lib/format';
import { Badge, Button, Card, Input, PageHeader, Select } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { ClubSettings } from '@/types';

export default function AdminClubSettings() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const updateSettings = useDatabase((s) => s.updateSettings);
  const [form, setForm] = useState<ClubSettings>({ ...db.settings });

  const set = <K extends keyof ClubSettings>(key: K, value: ClubSettings[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const save = () => {
    updateSettings(form);
    toast(t('admin.settingsSaved'), 'success');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('admin.settingsTitle')}
        subtitle={fa ? 'اطلاعات باشگاه، سرویس هوش مصنوعی و سیاست نگهداری داده' : 'Club identity, AI provider and data retention policy'}
        action={
          <Button size="sm" onClick={save}>
            <Save className="size-4" /> {t('admin.saveSettings')}
          </Button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="space-y-3">
          <p className="text-sm font-bold">{fa ? 'هویت باشگاه' : 'Club identity'}</p>
          <label className="block text-[11px] text-white/50">
            {fa ? 'نام فارسی' : 'Persian name'}
            <Input className="mt-1" value={form.clubNameFa} onChange={(e) => set('clubNameFa', e.target.value)} />
          </label>
          <label className="block text-[11px] text-white/50">
            {fa ? 'نام انگلیسی' : 'English name'}
            <Input className="mt-1" dir="ltr" value={form.clubNameEn} onChange={(e) => set('clubNameEn', e.target.value)} />
          </label>
          <label className="block text-[11px] text-white/50">
            {fa ? 'شعار فارسی' : 'Persian slogan'}
            <Input className="mt-1" value={form.sloganFa} onChange={(e) => set('sloganFa', e.target.value)} />
          </label>
          <label className="block text-[11px] text-white/50">
            {fa ? 'شعار انگلیسی' : 'English slogan'}
            <Input className="mt-1" dir="ltr" value={form.sloganEn} onChange={(e) => set('sloganEn', e.target.value)} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-[11px] text-white/50">
              {fa ? 'تلفن' : 'Phone'}
              <Input className="mt-1" dir="ltr" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
            </label>
            <label className="text-[11px] text-white/50">
              {fa ? 'اینستاگرام' : 'Instagram'}
              <Input className="mt-1" dir="ltr" value={form.instagram} onChange={(e) => set('instagram', e.target.value)} />
            </label>
          </div>
          <label className="block text-[11px] text-white/50">
            {fa ? 'نشانی فارسی' : 'Persian address'}
            <Input className="mt-1" value={form.addressFa} onChange={(e) => set('addressFa', e.target.value)} />
          </label>
          <label className="block text-[11px] text-white/50">
            {fa ? 'نشانی انگلیسی' : 'English address'}
            <Input className="mt-1" dir="ltr" value={form.addressEn} onChange={(e) => set('addressEn', e.target.value)} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-[11px] text-white/50">
              {fa ? 'ساعات کاری' : 'Hours'}
              <Input className="mt-1" value={form.hoursFa} onChange={(e) => set('hoursFa', e.target.value)} />
            </label>
            <label className="text-[11px] text-white/50">
              {fa ? 'لینک نقشه' : 'Map URL'}
              <Input className="mt-1" dir="ltr" value={form.mapUrl} onChange={(e) => set('mapUrl', e.target.value)} />
            </label>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="space-y-3">
            <p className="text-sm font-bold">{fa ? 'سرویس هوش مصنوعی' : 'AI service'}</p>
            <label className="block text-[11px] text-white/50">
              {t('admin.provider')}
              <Select className="mt-1" value={form.aiProvider} onChange={(e) => set('aiProvider', e.target.value as ClubSettings['aiProvider'])}>
                <option value="local">{fa ? 'موتور محلی (بدون کلید)' : 'Local engine (no key)'}</option>
                <option value="n8n">{fa ? 'پروکسی n8n' : 'n8n proxy'}</option>
                <option value="openai">{fa ? 'پروکسی OpenAI' : 'OpenAI proxy'}</option>
              </Select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-white/5 p-2.5">
                <p className="text-[9px] text-white/30">n8n</p>
                <Badge tone={form.n8nConfigured ? 'teal' : 'muted'}>
                  {form.n8nConfigured ? t('admin.enabled') : t('admin.disabled')}
                </Badge>
              </div>
              <div className="rounded-xl bg-white/5 p-2.5">
                <p className="text-[9px] text-white/30">OpenAI</p>
                <Badge tone={form.openaiConfigured ? 'teal' : 'muted'}>
                  {form.openaiConfigured ? t('admin.enabled') : t('admin.disabled')}
                </Badge>
              </div>
            </div>
            <div className="flex gap-2">
              <label className="flex flex-1 items-center gap-2 rounded-lg bg-white/[0.03] px-2.5 py-2 text-[10px] text-white/50">
                <input type="checkbox" checked={form.n8nConfigured} onChange={(e) => set('n8nConfigured', e.target.checked)} className="accent-lime" />
                {fa ? 'n8n پیکربندی شده' : 'n8n configured'}
              </label>
              <label className="flex flex-1 items-center gap-2 rounded-lg bg-white/[0.03] px-2.5 py-2 text-[10px] text-white/50">
                <input type="checkbox" checked={form.openaiConfigured} onChange={(e) => set('openaiConfigured', e.target.checked)} className="accent-lime" />
                {fa ? 'OpenAI پیکربندی شده' : 'OpenAI configured'}
              </label>
            </div>
            <p className="rounded-lg bg-warn/5 p-2 text-[9px] leading-4 text-warn/60">
              {fa
                ? 'این نشانگرها فقط وضعیت پیکربندی را ثبت می‌کنند؛ کلیدها فقط در متغیرهای محیطی سمت سرور نگهداری می‌شوند و در مرورگر ذخیره نمی‌شوند.'
                : 'These flags only record configuration status; keys live in server-side environment variables and are never stored in the browser.'}
            </p>
          </Card>

          <Card className="space-y-3">
            <p className="text-sm font-bold">{fa ? 'حریم خصوصی و نگهداری داده' : 'Privacy and retention'}</p>
            <label className="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-2 text-[11px] text-white/55">
              {t('admin.maintenance')}
              <input type="checkbox" checked={form.maintenanceMode} onChange={(e) => set('maintenanceMode', e.target.checked)} className="accent-coral" />
            </label>
            <label className="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-2 text-[11px] text-white/55">
              {fa ? 'اعلان ایمیلی' : 'Email notifications'}
              <input type="checkbox" checked={form.notificationEmail} onChange={(e) => set('notificationEmail', e.target.checked)} className="accent-lime" />
            </label>
            <label className="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-2 text-[11px] text-white/55">
              {fa ? 'اعلان پیامکی' : 'SMS notifications'}
              <input type="checkbox" checked={form.notificationSms} onChange={(e) => set('notificationSms', e.target.checked)} className="accent-lime" />
            </label>
            <label className="block text-[11px] text-white/50">
              {t('admin.dataRetention')} ({fa ? 'روز' : 'days'})
              <Input
                className="mt-1"
                type="number"
                min={30}
                value={form.dataRetentionDays}
                onChange={(e) => set('dataRetentionDays', Math.max(30, Number(e.target.value) || 365))}
              />
            </label>
            <p className="text-[9px] leading-4 text-white/30">
              {fa
                ? 'نگهداری داده در نسخه محلی به‌صورت سیاست ثبت می‌شود؛ پاک‌سازی خودکار در محیط سرور با Cron انجام می‌شود.'
                : 'Retention is recorded as policy locally; automated purging runs server-side via cron.'}
            </p>
          </Card>

          <Card className="space-y-3">
            <p className="flex items-center gap-1.5 text-sm font-bold">
              <CreditCard className="size-4 text-teal" /> {fa ? 'اشتراک، پکیج ویژه و کمد' : 'Membership, VIP and lockers'}
            </p>
            <label className="block text-[11px] text-white/50">
              {fa ? 'مدت اعتبار پکیج ویژه (روز)' : 'VIP package validity (days)'}
              <Input
                className="mt-1"
                type="number"
                min={1}
                dir="ltr"
                value={form.vipValidityDays ?? ''}
                onChange={(e) => set('vipValidityDays', e.target.value.trim() === '' ? null : Math.max(1, Number(e.target.value) || 1))}
                placeholder={fa ? 'خالی = خرید پکیج غیرفعال' : 'Empty = purchases blocked'}
              />
            </label>
            <p className={cn('rounded-lg p-2 text-[9px] leading-4', form.vipValidityDays ? 'bg-teal/5 text-teal/80' : 'bg-warn/5 text-warn/70')}>
              {form.vipValidityDays
                ? fa
                  ? `اعتبار ${formatNumber(form.vipValidityDays, fa)} روزه از تاریخ خرید اعمال می‌شود.`
                  : `Validity is ${form.vipValidityDays} days from purchase.`
                : fa
                  ? 'تا تعیین مدت، خرید پکیج ویژه مسدود می‌ماند و هیچ مدت فرضی اعمال نمی‌شود.'
                  : 'Until set, VIP purchases stay blocked and no assumed duration is applied.'}
            </p>
            <label className="block text-[11px] text-white/50">
              {fa ? 'هزینه کمد اختصاصی (تومان)' : 'Private locker price (Toman)'}
              <Input
                className="mt-1"
                type="number"
                min={0}
                dir="ltr"
                value={form.lockerPrice}
                onChange={(e) => set('lockerPrice', Math.max(0, Number(e.target.value) || 0))}
              />
            </label>
            <label className="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-2 text-[11px] text-white/55">
              {fa ? 'بازگشت وجه کمد مجاز است' : 'Locker refunds allowed'}
              <input type="checkbox" checked={form.lockerRefundAllowed} onChange={(e) => set('lockerRefundAllowed', e.target.checked)} className="accent-lime" />
            </label>
            <label className="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-2 text-[11px] text-white/55">
              {fa ? 'انتقال کمد مجاز است' : 'Locker transfers allowed'}
              <input type="checkbox" checked={form.lockerTransferAllowed} onChange={(e) => set('lockerTransferAllowed', e.target.checked)} className="accent-lime" />
            </label>
            <label className="block text-[11px] text-white/50">
              {fa ? 'توضیح سیاست بازگشت و انتقال کمد' : 'Locker refund/transfer note'}
              <Input className="mt-1" value={form.lockerCancellationNoteFa} onChange={(e) => set('lockerCancellationNoteFa', e.target.value)} />
            </label>
          </Card>
        </div>
      </div>

      <Card className="space-y-3">
        <p className="flex items-center gap-1.5 text-sm font-bold">
          <Database className="size-4 text-teal" /> {t('admin.systemHealth')}
        </p>
        <div className="grid gap-2 sm:grid-cols-3 xl:grid-cols-6">
          {[
            [fa ? 'اعضا' : 'Members', db.users.filter((u) => u.role === 'member').length],
            [fa ? 'جلسات' : 'Sessions', db.sessions.length],
            [fa ? 'برنامه‌ها' : 'Plans', db.plans.length],
            [fa ? 'تراکنش‌ها' : 'Payments', db.payments.length],
            [fa ? 'رویدادها' : 'Audit', db.auditLogs.length],
            [fa ? 'ایجنت‌ها' : 'Agents', db.agents.length]
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-xl bg-white/5 px-3 py-2 text-center">
              <p className="text-sm font-extrabold text-white/75">{formatNumber(Number(value), fa)}</p>
              <p className="text-[9px] text-white/30">{label}</p>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 text-[9px] text-white/30">
          <span className="flex items-center gap-1 rounded-lg bg-white/5 px-2 py-1"><ShieldAlert className="size-3" /> RLS {fa ? 'در نسخه سرور' : 'in server edition'}</span>
          <span className="flex items-center gap-1 rounded-lg bg-white/5 px-2 py-1"><Wrench className="size-3" /> {fa ? 'نسخه محلی' : 'Local edition'}: v2</span>
          <span className="flex items-center gap-1 rounded-lg bg-white/5 px-2 py-1">{fa ? 'ذخیره‌سازی' : 'Storage'}: localStorage</span>
        </div>
      </Card>
    </div>
  );
}
