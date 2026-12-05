import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Bell,
  BellRing,
  CheckCheck,
  Dumbbell,
  Mail,
  MessageSquare,
  Smartphone,
  Sparkles,
  Trophy,
  Users,
  Wallet
} from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { notificationsFor } from '@/lib/selectors';
import { formatNumber, toPersianDigits } from '@/lib/format';
import { relativeTime } from '@/lib/utils';
import type { AppNotification, NotificationPrefs } from '@/types';
import { Badge, Button, Card, PageHeader } from '@/components/ui';
import { cn } from '@/lib/utils';

const kindIcon: Record<AppNotification['kind'], ReactNode> = {
  workout: <Dumbbell className="size-4" />,
  nutrition: <Sparkles className="size-4" />,
  service: <BellRing className="size-4" />,
  membership: <Wallet className="size-4" />,
  community: <Users className="size-4" />,
  achievement: <Trophy className="size-4" />,
  system: <Bell className="size-4" />
};

const defaults: NotificationPrefs = {
  workout: true,
  nutrition: true,
  services: true,
  expiry: true,
  community: true,
  email: false,
  sms: false,
  push: true
};

export default function Notifications() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const markRead = useDatabase((s) => s.markNotificationRead);
  const markAll = useDatabase((s) => s.markAllNotificationsRead);
  const updatePrefs = useDatabase((s) => s.updateNotificationPrefs);

  const me = db.users.find((u) => u.id === db.currentUserId);
  const [tab, setTab] = useState<'all' | 'unread'>('all');

  if (!me) return null;

  const all = notificationsFor(db, me.id);
  const list = tab === 'unread' ? all.filter((n) => !n.read) : all;
  const prefs = { ...defaults, ...(db.notificationPrefs[me.id] ?? {}) };

  const toggle = (key: keyof NotificationPrefs) => {
    updatePrefs(me.id, { [key]: !prefs[key] });
  };

  const channelRows: { key: keyof NotificationPrefs; label: string; icon: ReactNode }[] = [
    { key: 'email', label: t('notifications.email'), icon: <Mail className="size-4" /> },
    { key: 'sms', label: t('notifications.sms'), icon: <MessageSquare className="size-4" /> },
    { key: 'push', label: t('notifications.push'), icon: <Smartphone className="size-4" /> }
  ];

  const categoryRows: { key: keyof NotificationPrefs; label: string }[] = [
    { key: 'workout', label: t('notifications.workoutReminder') },
    { key: 'nutrition', label: t('notifications.nutritionReminder') },
    { key: 'services', label: fa ? 'یادآوری رزرو خدمات' : 'Service reservation reminders' },
    { key: 'expiry', label: t('notifications.expiryReminder') },
    { key: 'community', label: t('notifications.communityUpdates') }
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('notifications.title')}
        subtitle={t('notifications.subtitle')}
        action={
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              markAll(me.id);
              toast(t('notifications.markAll'), 'success');
            }}
          >
            <CheckCheck className="size-4" /> {t('notifications.markAll')}
          </Button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          <div className="flex gap-1.5">
            {(
              [
                ['all', t('notifications.all'), all.length],
                ['unread', t('notifications.unread'), all.filter((n) => !n.read).length]
              ] as const
            ).map(([key, label, count]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={cn(
                  'flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs transition',
                  tab === key ? 'bg-lime text-ink-950' : 'bg-white/5 text-white/55'
                )}
              >
                {label} <span className="text-[10px] opacity-70">({formatNumber(count, fa)})</span>
              </button>
            ))}
          </div>

          {list.length === 0 ? (
            <Card className="py-12 text-center">
              <Bell className="mx-auto mb-2 size-8 text-white/20" />
              <p className="text-sm text-white/40">{t('notifications.empty')}</p>
            </Card>
          ) : (
            list.map((notification) => (
              <button
                key={notification.id}
                onClick={() => !notification.read && markRead(notification.id)}
                className={cn(
                  'flex w-full items-start gap-3 rounded-2xl border p-3.5 text-right transition',
                  notification.read
                    ? 'border-white/5 bg-white/[0.02] opacity-70'
                    : 'border-lime/25 bg-lime/[0.04] hover:bg-lime/[0.07]'
                )}
              >
                <span
                  className={cn(
                    'grid size-9 shrink-0 place-items-center rounded-xl',
                    notification.read ? 'bg-white/5 text-white/35' : 'bg-lime/10 text-lime'
                  )}
                >
                  {kindIcon[notification.kind]}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold">{fa ? toPersianDigits(notification.titleFa, true) : notification.titleEn}</p>
                    <span className="shrink-0 text-[10px] text-white/30">
                      {relativeTime(notification.createdAt, fa ? 'fa' : 'en')}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-5 text-white/50">{fa ? toPersianDigits(notification.bodyFa, true) : notification.bodyEn}</p>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <Badge tone={notification.read ? 'muted' : 'lime'}>
                      {notification.read ? t('notifications.read') : t('notifications.unread')}
                    </Badge>
                    <Badge tone="neutral">{t(`notifications.${notification.channel === 'in_app' ? 'inApp' : notification.channel}`)}</Badge>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="space-y-4">
          <Card className="space-y-3">
            <p className="text-sm font-bold">{t('notifications.settings')}</p>
            <p className="text-[10px] text-white/35">{t('notifications.channels')}</p>
            <div className="flex items-center justify-between rounded-lg bg-white/[0.03] px-2.5 py-2 text-[11px] text-white/60">
              <span className="flex items-center gap-2"><Bell className="size-4" /> {t('notifications.inApp')}</span>
              <span className="h-4 w-8 rounded-full bg-lime/60" />
            </div>
            {channelRows.map((row) => (
              <button
                key={String(row.key)}
                onClick={() => toggle(row.key)}
                className="flex w-full items-center justify-between rounded-lg bg-white/[0.03] px-2.5 py-2 text-[11px] text-white/60 disabled:opacity-50"
              >
                <span className="flex items-center gap-2">{row.icon} {row.label}</span>
                <span
                  className={cn(
                    'relative h-4 w-8 rounded-full transition',
                    prefs[row.key] ? 'bg-lime' : 'bg-white/15'
                  )}
                >
                  <span
                    className={cn(
                      'absolute top-0.5 size-3 rounded-full bg-ink-950 transition-all',
                      prefs[row.key] ? 'left-0.5' : 'left-4'
                    )}
                  />
                </span>
              </button>
            ))}
            {(!prefs.email || !prefs.sms) && (
              <p className="text-[10px] leading-5 text-warn/60">{t('notifications.noChannel')}</p>
            )}
          </Card>

          <Card className="space-y-2">
            <p className="text-sm font-bold">{t('notifications.all')}</p>
            {categoryRows.map((row) => (
              <button
                key={String(row.key)}
                onClick={() => toggle(row.key)}
                className="flex w-full items-center justify-between rounded-lg bg-white/[0.03] px-2.5 py-2 text-[11px] text-white/60"
              >
                {row.label}
                <span className={cn('h-4 w-8 rounded-full transition', prefs[row.key] ? 'bg-teal' : 'bg-white/15')} />
              </button>
            ))}
            <Button
              size="sm"
              variant="outline"
              className="w-full"
              onClick={() => toast(t('notifications.sent'), 'success')}
            >
              {t('notifications.testSend')}
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
