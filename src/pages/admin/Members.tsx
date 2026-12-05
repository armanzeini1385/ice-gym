import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle2,
  CircleAlert,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  UserX
} from 'lucide-react';
import { useDatabase, type NewMemberInput } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { computeMembershipStatus, membershipFor } from '@/lib/selectors';
import { formatDate, formatNumber, formatPriceToman } from '@/lib/format';
import { Avatar, Badge, Button, Card, Input, Modal, PageHeader, Select } from '@/components/ui';
import { cn } from '@/lib/utils';

const emptyForm: NewMemberInput = {
  nameFa: '',
  nameEn: '',
  email: '',
  phone: '',
  gender: 'male',
  age: 28,
  heightCm: 178,
  weightKg: 82,
  targetWeightKg: 75,
  goal: 'fat_loss',
  experience: 'beginner',
  trainingDays: 3,
  activityLevel: 'light',
  planId: '',
  coachId: ''
};

export default function AdminMembers() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const createMember = useDatabase((s) => s.createMember);
  const setUserStatus = useDatabase((s) => s.setUserStatus);
  const eraseMember = useDatabase((s) => s.eraseMember);
  const checkInMember = useDatabase((s) => s.checkInMember);
  const renewMembership = useDatabase((s) => s.renewMembership);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive' | 'expiring'>('all');
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState<NewMemberInput>({ ...emptyForm, planId: db.membershipPlans[0]?.id ?? '' });
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [renewId, setRenewId] = useState<string | null>(null);
  const [renewPlanId, setRenewPlanId] = useState(db.membershipPlans[0]?.id ?? '');
  const [renewMethod, setRenewMethod] = useState<'online' | 'card' | 'cash'>('online');

  const members = useMemo(() => {
    const list = db.users.filter((u) => u.role === 'member');
    return list
      .filter((user) => {
        const membership = membershipFor(db, user.id);
        const status = membership ? computeMembershipStatus(membership) : 'expired';
        if (filter === 'active') return user.status === 'active' && status !== 'expired';
        if (filter === 'inactive') return user.status !== 'active';
        if (filter === 'expiring') return status === 'expiring';
        return true;
      })
      .filter((user) => {
        if (!query.trim()) return true;
        return `${user.nameFa} ${user.nameEn} ${user.phone} ${user.email}`.toLowerCase().includes(query.trim().toLowerCase());
      })
      .sort((a, b) => b.joinedAt.localeCompare(a.joinedAt));
  }, [db, filter, query]);

  const coaches = db.users.filter((u) => u.role === 'coach');
  const targetUser = deleteId ? db.users.find((u) => u.id === deleteId) : null;
  const renewUser = renewId ? db.users.find((u) => u.id === renewId) : null;

  const submitAdd = () => {
    if (!form.nameFa.trim() || !form.email.trim() || !form.phone.trim() || !form.planId) {
      toast(fa ? 'نام، ایمیل، تلفن و پلن الزامی است.' : 'Name, email, phone and plan are required.', 'error');
      return;
    }
    if (db.users.some((u) => u.email.toLowerCase() === form.email.trim().toLowerCase())) {
      toast(fa ? 'این ایمیل قبلاً ثبت شده است.' : 'This email already exists.', 'error');
      return;
    }
    createMember({ ...form, coachId: form.coachId || undefined });
    toast(t('admin.memberAdded'), 'success');
    setAddOpen(false);
    setForm({ ...emptyForm, planId: db.membershipPlans[0]?.id ?? '' });
  };

  const submitRenew = () => {
    if (!renewId) return;
    renewMembership(renewId, renewPlanId, renewMethod);
    toast(t('admin.renewed'), 'success');
    setRenewId(null);
  };

  const statusLabel = (status: string) =>
    status === 'active' ? t('admin.statusOk') : status === 'expiring' ? t('membership.expiring') : t('membership.expired');

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('admin.membersTitle')}
        subtitle={t('admin.greetingSub')}
        action={
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <UserPlus className="size-4" /> {t('admin.addMember')}
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['all', t('common.all')],
              ['active', t('admin.activeMembers')],
              ['expiring', t('membership.expiring')],
              ['inactive', t('admin.inactiveCount')]
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={cn('rounded-lg px-3 py-1.5 text-[11px]', filter === key ? 'bg-lime text-ink-950' : 'bg-white/5 text-white/55')}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-white/25" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('admin.searchMembers')} className="h-9 pr-9 text-xs" />
        </div>
      </div>

      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-right text-[11px]">
            <thead className="bg-white/[0.03] text-[10px] text-white/35">
              <tr>
                <th className="px-4 py-3 font-medium">{t('admin.fullName')}</th>
                <th className="px-3 py-3 font-medium">{t('admin.plan')}</th>
                <th className="px-3 py-3 font-medium">{t('admin.joined')}</th>
                <th className="px-3 py-3 font-medium">{t('admin.expiry')}</th>
                <th className="px-3 py-3 font-medium">{t('admin.status')}</th>
                <th className="px-3 py-3 text-left font-medium">{t('admin.quickActions')}</th>
              </tr>
            </thead>
            <tbody>
              {members.map((user) => {
                const membership = membershipFor(db, user.id);
                const plan = db.membershipPlans.find((p) => p.id === membership?.planId);
                const status = membership ? computeMembershipStatus(membership) : 'expired';
                return (
                  <tr key={user.id} className="border-t border-white/5 hover:bg-white/[0.02]">
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <Avatar name={fa ? user.nameFa : user.nameEn} size={30} />
                        <div>
                          <p className="font-bold text-white/70">{fa ? user.nameFa : user.nameEn}</p>
                          <p className="text-[9px] text-white/30" dir="ltr">{user.phone}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-white/45">
                      {plan ? (fa ? plan.nameFa : plan.nameEn) : '—'}
                      {membership && <p className="text-[9px] text-white/25">{formatPriceToman(membership.price, fa ? 'fa' : 'en')}</p>}
                    </td>
                    <td className="px-3 py-2.5 text-white/40">{formatDate(user.joinedAt, fa ? 'fa' : 'en')}</td>
                    <td className="px-3 py-2.5 text-white/40">{membership ? formatDate(membership.endAt, fa ? 'fa' : 'en') : '—'}</td>
                    <td className="px-3 py-2.5">
                      <Badge tone={status === 'active' ? 'teal' : status === 'expiring' ? 'amber' : 'coral'}>{statusLabel(status)}</Badge>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => {
                            checkInMember(user.id, db.currentUserId ?? 'u-admin');
                            toast(t('admin.checkedIn'), 'success');
                          }}
                          className="rounded-lg p-1.5 text-white/35 hover:bg-teal/10 hover:text-teal"
                          title={t('admin.checkin')}
                        >
                          <UserCheck className="size-3.5" />
                        </button>
                        <button
                          onClick={() => setRenewId(user.id)}
                          className="rounded-lg px-2 py-1 text-[10px] text-lime hover:bg-lime/10"
                        >
                          {t('admin.renew')}
                        </button>
                        <button
                          onClick={() => {
                            setUserStatus(user.id, user.status === 'active' ? 'inactive' : 'active');
                            toast(t('admin.memberUpdated'), 'success');
                          }}
                          className="rounded-lg p-1.5 text-white/35 hover:bg-warn/10 hover:text-warn"
                          title={user.status === 'active' ? t('admin.disable') : t('admin.enable')}
                        >
                          {user.status === 'active' ? <UserX className="size-3.5" /> : <CheckCircle2 className="size-3.5" />}
                        </button>
                        <button
                          onClick={() => setDeleteId(user.id)}
                          className="rounded-lg p-1.5 text-white/35 hover:bg-coral/10 hover:text-coral"
                          title={t('admin.deleteMember')}
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {members.length === 0 && <p className="py-12 text-center text-xs text-white/35">{t('admin.noData')}</p>}
        </div>
      </Card>

      <div className="flex items-center gap-2 text-[10px] text-white/30">
        <CircleAlert className="size-3.5" />
        {fa
          ? 'حذف عضو، داده‌های حساس را حذف و سوابق مالی را بدون اطلاعات هویتی نگه می‌دارد.'
          : 'Deleting a member removes sensitive data and keeps anonymized financial records.'}
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title={t('admin.addMember')} wide>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-[11px] text-white/50">
            {t('admin.fullName')}
            <Input className="mt-1" value={form.nameFa} onChange={(e) => setForm({ ...form, nameFa: e.target.value })} />
          </label>
          <label className="text-[11px] text-white/50">
            {fa ? 'نام لاتین' : 'English name'}
            <Input className="mt-1" dir="ltr" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
          </label>
          <label className="text-[11px] text-white/50">
            {t('admin.email')}
            <Input className="mt-1" dir="ltr" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </label>
          <label className="text-[11px] text-white/50">
            {fa ? 'تلفن' : 'Phone'}
            <Input className="mt-1" dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </label>
          <label className="text-[11px] text-white/50">
            {t('admin.choosePlan')}
            <Select className="mt-1" value={form.planId} onChange={(e) => setForm({ ...form, planId: e.target.value })}>
              {db.membershipPlans.filter((plan) => plan.active && plan.price !== null).map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {fa ? plan.nameFa : plan.nameEn} — {plan.price !== null ? formatPriceToman(plan.price, fa ? 'fa' : 'en') : (fa ? 'تعرفه ثبت نشده' : 'Price pending')}
                </option>
              ))}
            </Select>
          </label>
          <label className="text-[11px] text-white/50">
            {t('admin.coach')}
            <Select className="mt-1" value={form.coachId} onChange={(e) => setForm({ ...form, coachId: e.target.value })}>
              <option value="">{fa ? 'بدون مربی' : 'No coach'}</option>
              {coaches.map((coach) => (
                <option key={coach.id} value={coach.id}>{fa ? coach.nameFa : coach.nameEn}</option>
              ))}
            </Select>
          </label>
          <label className="text-[11px] text-white/50">
            {t('profile.age')}
            <Input className="mt-1" type="number" value={form.age} onChange={(e) => setForm({ ...form, age: Number(e.target.value) || 0 })} />
          </label>
          <label className="text-[11px] text-white/50">
            {t('profile.height')} (cm)
            <Input className="mt-1" type="number" value={form.heightCm} onChange={(e) => setForm({ ...form, heightCm: Number(e.target.value) || 0 })} />
          </label>
          <label className="text-[11px] text-white/50">
            {t('profile.weight')} (kg)
            <Input className="mt-1" type="number" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: Number(e.target.value) || 0 })} />
          </label>
          <label className="text-[11px] text-white/50">
            {t('profile.targetWeight')} (kg)
            <Input className="mt-1" type="number" value={form.targetWeightKg} onChange={(e) => setForm({ ...form, targetWeightKg: Number(e.target.value) || 0 })} />
          </label>
          <label className="text-[11px] text-white/50">
            {t('profile.goal')}
            <Select className="mt-1" value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value as NewMemberInput['goal'] })}>
              <option value="fat_loss">{t('profile.goalFatLoss')}</option>
              <option value="muscle_gain">{t('profile.goalMuscle')}</option>
              <option value="strength">{t('profile.goalStrength')}</option>
              <option value="endurance">{t('profile.goalEndurance')}</option>
              <option value="general">{t('profile.goalGeneral')}</option>
            </Select>
          </label>
          <label className="text-[11px] text-white/50">
            {t('profile.experience')}
            <Select className="mt-1" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value as NewMemberInput['experience'] })}>
              <option value="beginner">{t('profile.expBeginner')}</option>
              <option value="intermediate">{t('profile.expIntermediate')}</option>
              <option value="advanced">{t('profile.expAdvanced')}</option>
            </Select>
          </label>
          <label className="text-[11px] text-white/50">
            {t('profile.gender')}
            <Select className="mt-1" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as 'male' | 'female' })}>
              <option value="male">{t('profile.male')}</option>
              <option value="female">{t('profile.female')}</option>
            </Select>
          </label>
          <label className="text-[11px] text-white/50">
            {t('profile.activityLevel')}
            <Select className="mt-1" value={form.activityLevel} onChange={(e) => setForm({ ...form, activityLevel: e.target.value as NewMemberInput['activityLevel'] })}>
              <option value="sedentary">{t('profile.sedentary')}</option>
              <option value="light">{t('profile.light')}</option>
              <option value="moderate">{t('profile.moderate')}</option>
              <option value="high">{t('profile.high')}</option>
            </Select>
          </label>
        </div>
        <div className="mt-4 flex gap-2">
          <Button variant="ghost" className="flex-1" onClick={() => setAddOpen(false)}>{t('admin.cancel')}</Button>
          <Button className="flex-1" onClick={submitAdd}><Plus className="size-4" /> {t('admin.addMember')}</Button>
        </div>
      </Modal>

      <Modal open={Boolean(deleteId)} onClose={() => setDeleteId(null)} title={t('admin.deleteMember')}>
        <p className="text-xs leading-6 text-white/55">
          {t('admin.confirmDelete')}
          {targetUser && <span className="mt-1 block font-bold text-white/75">{fa ? targetUser.nameFa : targetUser.nameEn}</span>}
        </p>
        <div className="mt-4 flex gap-2">
          <Button variant="ghost" className="flex-1" onClick={() => setDeleteId(null)}>{t('admin.cancel')}</Button>
          <Button
            variant="danger"
            className="flex-1"
            onClick={() => {
              if (deleteId) eraseMember(deleteId);
              toast(t('admin.memberUpdated'), 'success');
              setDeleteId(null);
            }}
          >
            <Trash2 className="size-4" /> {t('admin.deleteMember')}
          </Button>
        </div>
      </Modal>

      <Modal open={Boolean(renewId)} onClose={() => setRenewId(null)} title={t('admin.renew')}>
        <div className="space-y-3">
          <p className="text-[11px] text-white/45">
            {renewUser ? (fa ? renewUser.nameFa : renewUser.nameEn) : ''}
          </p>
          <label className="block text-[11px] text-white/50">
            {t('admin.choosePlan')}
            <Select className="mt-1" value={renewPlanId} onChange={(e) => setRenewPlanId(e.target.value)}>
              {db.membershipPlans.filter((plan) => plan.active && plan.price !== null).map((plan) => (
                <option key={plan.id} value={plan.id}>{fa ? plan.nameFa : plan.nameEn}</option>
              ))}
            </Select>
          </label>
          <label className="block text-[11px] text-white/50">
            {t('admin.method')}
            <Select className="mt-1" value={renewMethod} onChange={(e) => setRenewMethod(e.target.value as typeof renewMethod)}>
              <option value="online">{fa ? 'آنلاین' : 'Online'}</option>
              <option value="card">{fa ? 'کارت‌خوان' : 'Card'}</option>
              <option value="cash">{fa ? 'نقدی' : 'Cash'}</option>
            </Select>
          </label>
          <p className="text-[10px] text-white/30">
            {fa ? 'پرداخت، تراکنش مالی ثبت می‌کند و اشتراک را تمدید می‌کند.' : 'Renewal records a payment and extends the membership.'}
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => setRenewId(null)}>{t('admin.cancel')}</Button>
            <Button className="flex-1" onClick={submitRenew}>{t('admin.renew')}</Button>
          </div>
        </div>
      </Modal>

      <p className="text-[10px] text-white/25">
        {fa ? 'تعداد نمایش‌داده‌شده' : 'Showing'}: {formatNumber(members.length, fa)}
      </p>
    </div>
  );
}
