import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Award, Plus, Search, ShieldCheck, UserPlus, UserX } from 'lucide-react';
import { useDatabase, type NewStaffInput } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { adherencePct, coachClients } from '@/lib/selectors';
import { formatNumber } from '@/lib/format';
import { Avatar, Badge, Button, Card, Input, Modal, PageHeader } from '@/components/ui';
import { cn } from '@/lib/utils';

const emptyCoach: NewStaffInput = {
  nameFa: '',
  nameEn: '',
  email: '',
  phone: '',
  role: 'coach',
  titleFa: 'مربی بدنسازی',
  titleEn: 'Strength coach'
};

export default function AdminCoaches() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const createStaff = useDatabase((s) => s.createStaff);
  const setUserStatus = useDatabase((s) => s.setUserStatus);

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<NewStaffInput>(emptyCoach);

  const coaches = useMemo(
    () =>
      db.users
        .filter((u) => u.role === 'coach')
        .filter((u) =>
          !query.trim()
            ? true
            : `${u.nameFa} ${u.nameEn} ${u.phone} ${u.email}`.toLowerCase().includes(query.trim().toLowerCase())
        ),
    [db.users, query]
  );

  const statsFor = (coachId: string) => {
    const clients = coachClients(db, coachId);
    const avgAdherence = clients.length
      ? Math.round(clients.reduce((sum, client) => sum + adherencePct(db, client.id, 14), 0) / clients.length)
      : 0;
    const sessions = db.sessions.filter(
      (session) =>
        session.status === 'completed' &&
        clients.some((client) => client.id === session.userId) &&
        Date.now() - new Date(session.startedAt).getTime() < 7 * 86400000
    ).length;
    return { clients, avgAdherence, sessions };
  };

  const submit = () => {
    if (!form.nameFa.trim() || !form.email.trim() || !form.phone.trim()) {
      toast(fa ? 'نام، ایمیل و تلفن الزامی است.' : 'Name, email and phone are required.', 'error');
      return;
    }
    if (db.users.some((u) => u.email.toLowerCase() === form.email.trim().toLowerCase())) {
      toast(fa ? 'این ایمیل قبلاً ثبت شده است.' : 'This email already exists.', 'error');
      return;
    }
    createStaff(form);
    toast(t('admin.memberAdded'), 'success');
    setForm(emptyCoach);
    setOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('admin.coachTitle')}
        subtitle={t('admin.topCoaches')}
        action={
          <Button size="sm" onClick={() => setOpen(true)}>
            <UserPlus className="size-4" /> {t('admin.addCoach')}
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px] text-white/40">
          <ShieldCheck className="size-4 text-teal" />
          {fa ? 'دسترسی هر مربی فقط به شاگردان تحت نظارت خودش است.' : 'Each coach can access only their assigned clients.'}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-white/25" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('admin.searchPlaceholder')} className="h-9 pr-9 text-xs" />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {coaches.map((coach) => {
          const { clients, avgAdherence, sessions } = statsFor(coach.id);
          return (
            <Card key={coach.id} className="space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <Avatar name={fa ? coach.nameFa : coach.nameEn} size={48} />
                  <div>
                    <p className="text-sm font-bold text-white/80">{fa ? coach.nameFa : coach.nameEn}</p>
                    <p className="text-[10px] text-white/35">{fa ? coach.employeeTitleFa : coach.employeeTitleEn}</p>
                    <p className="mt-0.5 text-[9px] text-white/25" dir="ltr">{coach.phone}</p>
                  </div>
                </div>
                <Badge tone={coach.status === 'active' ? 'teal' : 'coral'}>
                  {coach.status === 'active' ? t('admin.statusOk') : t('admin.disabled')}
                </Badge>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                {[
                  [t('admin.clientsCount'), formatNumber(clients.length, fa)],
                  [t('coach.avgAdherence'), `${formatNumber(avgAdherence, fa)}٪`],
                  [t('coach.sessionsThisWeek'), formatNumber(sessions, fa)]
                ].map(([label, value]) => (
                  <div key={String(label)} className="rounded-lg bg-white/5 px-2 py-1.5">
                    <p className="text-xs font-bold text-lime">{value}</p>
                    <p className="text-[8px] text-white/30">{label}</p>
                  </div>
                ))}
              </div>

              {clients.length > 0 && (
                <div className="space-y-1">
                  {clients.slice(0, 3).map((client) => (
                    <Link
                      key={client.id}
                      to={`/coach/clients/${client.id}`}
                      className="flex items-center justify-between rounded-lg bg-white/[0.03] px-2 py-1 text-[10px] text-white/45 hover:bg-white/[0.06]"
                    >
                      <span>{fa ? client.nameFa : client.nameEn}</span>
                      <span className={cn(adherencePct(db, client.id, 14) >= 60 ? 'text-teal' : 'text-warn/70')}>
                        {formatNumber(adherencePct(db, client.id, 14), fa)}٪
                      </span>
                    </Link>
                  ))}
                  {clients.length > 3 && (
                    <p className="text-[9px] text-white/25">+ {formatNumber(clients.length - 3, fa)} {t('coach.clients')}</p>
                  )}
                </div>
              )}

              <div className="flex gap-1.5">
                <Link to={`/admin/members?coach=${coach.id}`} className="flex-1">
                  <Button size="sm" variant="outline" className="w-full">
                    <Award className="size-3.5" /> {t('coach.clients')}
                  </Button>
                </Link>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setUserStatus(coach.id, coach.status === 'active' ? 'inactive' : 'active');
                    toast(t('admin.memberUpdated'), 'success');
                  }}
                >
                  {coach.status === 'active' ? <UserX className="size-3.5" /> : <ShieldCheck className="size-3.5" />}
                  {coach.status === 'active' ? t('admin.disable') : t('admin.enable')}
                </Button>
              </div>
            </Card>
          );
        })}
        {coaches.length === 0 && (
          <Card className="py-12 text-center text-xs text-white/35 md:col-span-2 xl:col-span-3">
            {t('admin.noData')}
          </Card>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={t('admin.addCoach')}>
        <div className="space-y-3">
          <label className="block text-[11px] text-white/50">
            {t('admin.fullName')}
            <Input className="mt-1" value={form.nameFa} onChange={(e) => setForm({ ...form, nameFa: e.target.value })} />
          </label>
          <label className="block text-[11px] text-white/50">
            {fa ? 'نام لاتین' : 'English name'}
            <Input className="mt-1" dir="ltr" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
          </label>
          <label className="block text-[11px] text-white/50">
            {t('admin.email')}
            <Input className="mt-1" dir="ltr" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </label>
          <label className="block text-[11px] text-white/50">
            {fa ? 'تلفن' : 'Phone'}
            <Input className="mt-1" dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </label>
          <label className="block text-[11px] text-white/50">
            {t('admin.specialties')}
            <Input className="mt-1" value={form.titleFa} onChange={(e) => setForm({ ...form, titleFa: e.target.value })} />
          </label>
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => setOpen(false)}>{t('admin.cancel')}</Button>
            <Button className="flex-1" onClick={submit}><Plus className="size-4" /> {t('admin.addCoach')}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
