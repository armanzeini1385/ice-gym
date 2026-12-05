import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Megaphone, Send, Users, UserCheck } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { crmSegments } from '@/lib/selectors';
import { formatDate, formatNumber } from '@/lib/format';
import { downloadFile, toCsv, uid } from '@/lib/utils';
import { Badge, Button, Card, Input, Modal, PageHeader, Textarea } from '@/components/ui';
import { cn } from '@/lib/utils';

type Segment = 'inactive' | 'expiring' | 'declining';

export default function AdminCrm() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const sendCampaign = useDatabase((s) => s.sendCampaign);
  const segments = useMemo(() => crmSegments(db), [db]);

  const [segment, setSegment] = useState<Segment>('inactive');
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');

  const segmentLabels: Record<Segment, string> = {
    inactive: t('admin.inactiveSegment'),
    expiring: t('admin.expiringSegment'),
    declining: t('admin.decliningSegment')
  };
  const audience = segments[segment];
  const campaigns = db.campaigns;

  const createCampaign = () => {
    if (!name.trim() || !message.trim()) {
      toast(fa ? 'نام و متن کمپین الزامی است.' : 'Campaign name and message are required.', 'error');
      return;
    }
    if (audience.length === 0) {
      toast(fa ? 'این بخش عضو هدف ندارد.' : 'This segment has no target members.', 'error');
      return;
    }
    sendCampaign({
      id: uid('camp'),
      nameFa: name.trim(),
      segment,
      audience: audience.map((user) => user.id),
      createdAt: new Date().toISOString(),
      returnedUserIds: [],
      messageFa: message.trim()
    });
    toast(t('admin.campaignSent'), 'success');
    setName('');
    setMessage('');
    setOpen(false);
  };

  const exportAudience = () => {
    const rows: (string | number)[][] = [
      [fa ? 'نام' : 'Name', fa ? 'تلفن' : 'Phone', fa ? 'ایمیل' : 'Email'],
      ...audience.map((user) => [fa ? user.nameFa : user.nameEn, user.phone, user.email])
    ];
    downloadFile(`keivan-segment-${segment}.csv`, toCsv(rows), 'text/csv');
    toast(fa ? 'فهرست مخاطبان دانلود شد' : 'Audience list downloaded', 'success');
  };

  const returnedTotal = campaigns.reduce((sum, campaign) => sum + campaign.returnedUserIds.length, 0);
  const audienceTotal = campaigns.reduce((sum, campaign) => sum + campaign.audience.length, 0);
  const returnRate = audienceTotal ? Math.round((returnedTotal / audienceTotal) * 100) : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('admin.crmTitle')}
        subtitle={t('admin.segments')}
        action={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Megaphone className="size-4" /> {t('admin.createCampaign')}
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        {(
          [
            ['inactive', segments.inactive.length, t('admin.inactiveSegment'), 'amber'],
            ['expiring', segments.expiring.length, t('admin.expiringSegment'), 'coral'],
            ['declining', segments.declining.length, t('admin.decliningSegment'), 'deep']
          ] as const
        ).map(([key, count, label, tone]) => (
          <button
            key={key}
            onClick={() => setSegment(key)}
            className={cn(
              'rounded-2xl border p-4 text-right transition',
              segment === key ? 'border-lime/40 bg-lime/[0.06]' : 'border-white/10 bg-white/[0.02] hover:border-white/20'
            )}
          >
            <div className="flex items-center justify-between">
              <p className="text-[11px] text-white/45">{label}</p>
              <Badge tone={tone}>{formatNumber(count, fa)}</Badge>
            </div>
            <p className="mt-2 text-2xl font-extrabold text-white/80">{formatNumber(count, fa)}</p>
            <p className="mt-1 text-[9px] text-white/30">{fa ? 'عضو هدف' : 'target members'}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold">{segmentLabels[segment]}</p>
            <Button size="sm" variant="outline" onClick={exportAudience}>
              {fa ? 'خروجی مخاطبان' : 'Export audience'}
            </Button>
          </div>
          <div className="max-h-72 space-y-1.5 overflow-y-auto">
            {audience.map((user) => {
              const membership = db.memberships.find((m) => m.userId === user.id);
              return (
                <div key={user.id} className="flex items-center justify-between rounded-xl bg-white/[0.03] px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-[11px] text-white/60">{fa ? user.nameFa : user.nameEn}</p>
                    <p className="text-[9px] text-white/25" dir="ltr">{user.phone}</p>
                  </div>
                  <p className="text-[9px] text-white/30">
                    {membership ? formatDate(membership.endAt, fa ? 'fa' : 'en') : '—'}
                  </p>
                </div>
              );
            })}
            {audience.length === 0 && <p className="py-8 text-center text-[11px] text-white/30">{t('admin.noData')}</p>}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="space-y-2">
            <p className="flex items-center gap-1.5 text-sm font-bold">
              <Users className="size-4 text-teal" /> {t('admin.returnRate')}
            </p>
            <div className="flex items-end gap-3">
              <p className="text-3xl font-extrabold text-lime">{formatNumber(returnRate, fa)}٪</p>
              <p className="pb-1 text-[10px] text-white/35">
                {formatNumber(returnedTotal, fa)} / {formatNumber(audienceTotal, fa)}
              </p>
            </div>
            <p className="text-[10px] leading-5 text-white/30">
              {fa
                ? 'نرخ بازگشت بر اساس اعضایی محاسبه می‌شود که پس از کمپین دوباره فعال شده‌اند.'
                : 'Return rate counts members who became active again after a campaign.'}
            </p>
          </Card>

          <Card className="space-y-2">
            <p className="text-sm font-bold">{t('admin.segments')}</p>
            <div className="flex items-center justify-between text-[11px] text-white/45">
              <span>{t('admin.createCampaign')}</span>
              <span className="text-white/65">{formatNumber(campaigns.length, fa)}</span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-white/45">
              <span>{t('admin.sentTo')}</span>
              <span className="text-white/65">{formatNumber(audienceTotal, fa)}</span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-white/45">
              <span>{t('admin.returned')}</span>
              <span className="text-teal">{formatNumber(returnedTotal, fa)}</span>
            </div>
          </Card>
        </div>
      </div>

      <Card className="space-y-3">
        <p className="text-sm font-bold">{t('admin.campaigns', { defaultValue: fa ? 'کمپین‌های ارسال‌شده' : 'Sent campaigns' })}</p>
        {campaigns.length === 0 && <p className="py-6 text-center text-[11px] text-white/30">{t('admin.noData')}</p>}
        {campaigns.map((campaign) => {
          const rate = campaign.audience.length
            ? Math.round((campaign.returnedUserIds.length / campaign.audience.length) * 100)
            : 0;
          return (
            <div key={campaign.id} className="rounded-xl bg-white/[0.03] p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold text-white/70">{campaign.nameFa}</p>
                  <p className="mt-0.5 text-[9px] text-white/30">
                    {segmentLabels[campaign.segment]} · {formatDate(campaign.createdAt, fa ? 'fa' : 'en')}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <Badge tone="neutral">{formatNumber(campaign.audience.length, fa)} {t('admin.sentTo')}</Badge>
                  <Badge tone={rate > 0 ? 'teal' : 'muted'}>
                    <UserCheck className="size-3" /> {formatNumber(rate, fa)}٪
                  </Badge>
                </div>
              </div>
              <p className="mt-2 rounded-lg bg-black/20 p-2 text-[10px] leading-5 text-white/45">{campaign.messageFa}</p>
            </div>
          );
        })}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={t('admin.createCampaign')}>
        <div className="space-y-3">
          <div className="rounded-xl bg-white/5 p-3 text-[11px] text-white/45">
            {fa ? 'بخش هدف' : 'Target segment'}: <span className="font-bold text-lime">{segmentLabels[segment]}</span> ·{' '}
            {formatNumber(audience.length, fa)} {fa ? 'عضو' : 'members'}
          </div>
          <div className="flex gap-1.5">
            {(['inactive', 'expiring', 'declining'] as const).map((key) => (
              <button
                key={key}
                onClick={() => setSegment(key)}
                className={cn('flex-1 rounded-lg px-2 py-1.5 text-[10px]', segment === key ? 'bg-teal/20 text-teal' : 'bg-white/5 text-white/45')}
              >
                {segmentLabels[key]}
              </button>
            ))}
          </div>
          <label className="block text-[11px] text-white/50">
            {t('admin.campaignName')}
            <Input className="mt-1" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="block text-[11px] text-white/50">
            {t('admin.message')}
            <Textarea className="mt-1" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} />
          </label>
          <p className="flex items-center gap-1.5 text-[10px] text-white/30">
            <Send className="size-3" />
            {fa ? 'کمپین به‌صورت اعلان درون‌برنامه‌ای برای اعضای هدف ارسال می‌شود.' : 'Campaign is sent as an in-app notification to target members.'}
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => setOpen(false)}>{t('admin.cancel')}</Button>
            <Button className="flex-1" onClick={createCampaign}>{t('admin.sendCampaign')}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
