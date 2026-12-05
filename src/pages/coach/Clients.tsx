import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ArrowLeft, Search, Users } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { activePlanFor, adherencePct, coachClients, computeMembershipStatus, membershipFor } from '@/lib/selectors';
import { formatNumber } from '@/lib/format';
import { Avatar, Badge, Button, Card, PageHeader } from '@/components/ui';
import { cn } from '@/lib/utils';

export default function CoachClients() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const me = db.users.find((u) => u.id === db.currentUserId);
  const clients = me ? coachClients(db, me.id) : [];
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'attention' | 'expiring'>('all');

  if (!me) return null;

  const withStats = clients.map((client) => {
    const membership = membershipFor(db, client.id);
    const status = membership ? computeMembershipStatus(membership) : 'expired';
    const last = db.sessions
      .filter((s) => s.userId === client.id && s.status === 'completed')
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
    const plan = activePlanFor(db, client.id);
    const adherence = adherencePct(db, client.id, 14);
    return { client, status, last, plan, adherence };
  });

  const list = withStats
    .filter((row) => {
      const q = query.trim().toLowerCase();
      const name = fa ? row.client.nameFa : row.client.nameEn;
      if (q && !name.toLowerCase().includes(q) && !row.client.phone.includes(q)) return false;
      if (filter === 'attention' && row.adherence >= 50) return false;
      if (filter === 'expiring' && row.status !== 'expiring' && row.status !== 'expired') return false;
      return true;
    })
    .sort((a, b) => a.adherence - b.adherence);

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('coach.clients')}
        subtitle={t('coach.greetingSub')}
        action={<Badge tone="lime"><Users className="size-3.5" /> {formatNumber(clients.length, fa)}</Badge>}
      />

      <Card className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-white/35" />
          <input
            className="input pr-10"
            placeholder={t('admin.searchMembers')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        {(
          [
            ['all', fa ? 'همه' : 'All'],
            ['attention', fa ? 'نیازمند پیگیری' : 'Needs attention'],
            ['expiring', fa ? 'اشتراک در خطر' : 'Membership risk']
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={cn('rounded-lg px-2.5 py-1.5 text-[11px]', filter === key ? 'bg-lime text-ink-950' : 'bg-white/5 text-white/55')}
          >
            {label}
          </button>
        ))}
      </Card>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map(({ client, status, last, plan, adherence }) => (
          <Card key={client.id} className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Avatar name={fa ? client.nameFa : client.nameEn} size={42} />
                <div>
                  <p className="text-sm font-bold">{fa ? client.nameFa : client.nameEn}</p>
                  <p className="text-[10px] text-white/35" dir="ltr">{client.phone}</p>
                </div>
              </div>
              <Badge tone={status === 'active' ? 'teal' : status === 'expiring' ? 'amber' : 'coral'}>
                {status === 'active' ? t('membership.active') : status === 'expiring' ? t('membership.expiring') : t('membership.expired')}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-lg bg-white/5 p-2">
                <p className="text-sm font-bold text-lime">{formatNumber(adherence, fa)}٪</p>
                <p className="text-[9px] text-white/35">{t('coach.adherence')}</p>
              </div>
              <div className="rounded-lg bg-white/5 p-2">
                <p className="text-sm font-bold text-teal">
                  {last
                    ? new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { dateStyle: 'short' }).format(new Date(last.startedAt))
                    : '—'}
                </p>
                <p className="text-[9px] text-white/35">{t('coach.lastActive')}</p>
              </div>
            </div>

            <p className="truncate text-[10px] text-white/35">
              {plan ? `${fa ? 'برنامه:' : 'Plan:'} ${plan.titleFa}` : t('workouts.empty')}
            </p>

            <Link to={`/coach/clients/${client.id}`}>
              <Button size="sm" variant="outline" className="w-full">
                {t('coach.viewClient')} <ArrowLeft className="size-3.5" />
              </Button>
            </Link>
          </Card>
        ))}
      </div>

      {list.length === 0 && (
        <Card className="py-10 text-center text-sm text-white/40">{t('coach.noClients')}</Card>
      )}
    </div>
  );
}
