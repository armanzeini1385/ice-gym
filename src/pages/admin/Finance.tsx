import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { ArrowDownLeft, ArrowUpRight, Download, Plus, Receipt, Wallet } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { adminKpis, revenueSeries } from '@/lib/selectors';
import { formatCurrency, formatDate, toPersianDigits } from '@/lib/format';
import { downloadFile, toCsv, uid } from '@/lib/utils';
import { Badge, Button, Card, Input, Modal, PageHeader, Select, StatCard } from '@/components/ui';
import { cn } from '@/lib/utils';

export default function AdminFinance() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const addPayment = useDatabase((s) => s.addPayment);
  const addExpense = useDatabase((s) => s.addExpense);
  const kpis = adminKpis(db);

  const [tab, setTab] = useState<'payments' | 'expenses'>('payments');
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<'income' | 'expense'>('income');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<'online' | 'card' | 'cash'>('online');
  const [category, setCategory] = useState<'rent' | 'salary' | 'equipment' | 'utilities' | 'marketing' | 'other'>('other');
  const [userId, setUserId] = useState('');

  const series = revenueSeries(db, 6).map((point) => ({
    ...point,
    label: new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { month: 'short' }).format(new Date(`${point.key}-01`))
  }));
  const payments = useMemo(
    () => [...db.payments].sort((a, b) => b.paidAt.localeCompare(a.paidAt)),
    [db.payments]
  );
  const expenses = useMemo(
    () => [...db.expenses].sort((a, b) => b.date.localeCompare(a.date)),
    [db.expenses]
  );
  const totalIncome = payments.filter((p) => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0);
  const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);

  const openForm = (nextKind: 'income' | 'expense') => {
    setKind(nextKind);
    setTitle('');
    setAmount('');
    setMethod('online');
    setCategory('other');
    setUserId('');
    setOpen(true);
  };

  const submit = () => {
    const value = Number(amount.replace(/[^\d]/g, ''));
    if (!title.trim() || !value) {
      toast(fa ? 'عنوان و مبلغ الزامی است.' : 'Title and amount are required.', 'error');
      return;
    }
    if (kind === 'income') {
      addPayment({
        id: uid('pay'),
        userId: userId || undefined,
        type: userId ? 'membership' : 'other',
        titleFa: title.trim(),
        amount: value,
        paidAt: new Date().toISOString(),
        method,
        status: 'paid',
        invoiceNo: `INV-${Date.now().toString().slice(-6)}`
      });
    } else {
      addExpense({
        id: uid('exp'),
        titleFa: title.trim(),
        category,
        amount: value,
        date: new Date().toISOString()
      });
    }
    toast(t('admin.paymentAdded'), 'success');
    setOpen(false);
  };

  const exportCsv = () => {
    const rows: (string | number)[][] = [
      [fa ? 'نوع' : 'Type', fa ? 'عنوان' : 'Title', fa ? 'مبلغ' : 'Amount', fa ? 'روش/دسته' : 'Method/Category', fa ? 'تاریخ' : 'Date', fa ? 'وضعیت' : 'Status'],
      ...(tab === 'payments'
        ? payments.map((p) => [
            fa ? 'درآمد' : 'Income',
            p.titleFa,
            p.amount,
            p.method,
            p.paidAt.slice(0, 10),
            p.status
          ])
        : expenses.map((e) => [
            fa ? 'هزینه' : 'Expense',
            e.titleFa,
            e.amount,
            e.category,
            e.date.slice(0, 10),
            'paid'
          ]))
    ];
    downloadFile(`icegym-${tab}-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows), 'text/csv');
    toast(fa ? 'خروجی Excel دانلود شد' : 'Excel export downloaded', 'success');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('admin.financeTitle')}
        subtitle={t('admin.monthlyRevenue')}
        action={
          <div className="flex gap-1.5">
            <Button size="sm" variant="outline" onClick={exportCsv}>
              <Download className="size-4" /> {t('admin.exportCsv')}
            </Button>
            <Button size="sm" onClick={() => openForm('income')}>
              <Plus className="size-4" /> {t('admin.addTransaction')}
            </Button>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t('admin.totalRevenue')} value={formatCurrency(totalIncome, fa ? 'fa' : 'en')} icon={<ArrowUpRight className="size-5" />} tone="lime" />
        <StatCard label={t('admin.totalExpense')} value={formatCurrency(totalExpense, fa ? 'fa' : 'en')} icon={<ArrowDownLeft className="size-5" />} tone="coral" />
        <StatCard label={t('admin.netProfit')} value={formatCurrency(totalIncome - totalExpense, fa ? 'fa' : 'en')} icon={<Wallet className="size-5" />} tone="teal" />
        <StatCard
          label={t('admin.monthlyRevenue')}
          value={formatCurrency(kpis.revenue, fa ? 'fa' : 'en')}
          hint={`${t('admin.expense')}: ${formatCurrency(kpis.expenses, fa ? 'fa' : 'en')}`}
          icon={<Receipt className="size-5" />}
          tone="deep"
        />
      </div>

      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold">{t('admin.revenueChart')}</p>
          <Badge tone="neutral">{t('admin.revenueByMonth')}</Badge>
        </div>
        <div className="h-56" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={series} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
              <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `${toPersianDigits(String(Math.round(v / 1000000)), fa)}${fa ? 'م' : 'M'}`} />
              <Tooltip
                contentStyle={{ background: 'rgb(var(--surface-1))', border: '1px solid rgb(var(--line) / 0.12)', borderRadius: 14, fontSize: 11, boxShadow: 'var(--float-shadow)' }}
                formatter={(value: number) => formatCurrency(value, fa ? 'fa' : 'en')}
              />
              <Bar dataKey="revenue" fill="rgb(var(--lime))" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expenses" fill="rgb(var(--coral))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {(
            [
              ['payments', t('admin.income')],
              ['expenses', t('admin.expense')]
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn('rounded-lg px-3 py-1.5 text-[11px]', tab === key ? 'bg-lime text-ink-950' : 'bg-white/5 text-white/55')}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex gap-1.5">
          <Button size="sm" variant="ghost" onClick={() => openForm('income')}>
            <Plus className="size-3.5" /> {t('admin.addPayment')}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => openForm('expense')}>
            <Plus className="size-3.5" /> {t('admin.addExpense')}
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          {tab === 'payments' ? (
            <table className="w-full min-w-[700px] text-right text-[11px]">
              <thead className="bg-white/[0.03] text-[10px] text-white/35">
                <tr>
                  <th className="px-4 py-3 font-medium">{t('admin.title')}</th>
                  <th className="px-3 py-3 font-medium">{t('admin.member')}</th>
                  <th className="px-3 py-3 font-medium">{t('admin.invoice')}</th>
                  <th className="px-3 py-3 font-medium">{t('admin.amount')}</th>
                  <th className="px-3 py-3 font-medium">{t('admin.method')}</th>
                  <th className="px-3 py-3 font-medium">{t('admin.joined')}</th>
                  <th className="px-3 py-3 font-medium">{t('admin.status')}</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => {
                  const user = db.users.find((u) => u.id === payment.userId);
                  return (
                    <tr key={payment.id} className="border-t border-white/5 hover:bg-white/[0.02]">
                      <td className="px-4 py-2.5 text-white/65">{payment.titleFa}</td>
                      <td className="px-3 py-2.5 text-white/40">{user ? (fa ? user.nameFa : user.nameEn) : '—'}</td>
                      <td className="px-3 py-2.5 text-white/35" dir="ltr">{payment.invoiceNo}</td>
                      <td className="px-3 py-2.5 font-bold text-lime">{formatCurrency(payment.amount, fa ? 'fa' : 'en')}</td>
                      <td className="px-3 py-2.5 text-white/40">
                        {payment.method === 'online' ? (fa ? 'آنلاین' : 'Online') : payment.method === 'card' ? (fa ? 'کارت' : 'Card') : (fa ? 'نقدی' : 'Cash')}
                      </td>
                      <td className="px-3 py-2.5 text-white/40">{formatDate(payment.paidAt, fa ? 'fa' : 'en')}</td>
                      <td className="px-3 py-2.5">
                        <Badge tone={payment.status === 'paid' ? 'teal' : payment.status === 'pending' ? 'amber' : 'muted'}>
                          {payment.status === 'paid' ? t('admin.statusOk') : payment.status === 'pending' ? t('admin.pending') : fa ? 'برگشتی' : 'Refunded'}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <table className="w-full min-w-[600px] text-right text-[11px]">
              <thead className="bg-white/[0.03] text-[10px] text-white/35">
                <tr>
                  <th className="px-4 py-3 font-medium">{t('admin.expenseTitle')}</th>
                  <th className="px-3 py-3 font-medium">{t('admin.category')}</th>
                  <th className="px-3 py-3 font-medium">{t('admin.amount')}</th>
                  <th className="px-3 py-3 font-medium">{t('admin.joined')}</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((expense) => (
                  <tr key={expense.id} className="border-t border-white/5 hover:bg-white/[0.02]">
                    <td className="px-4 py-2.5 text-white/65">{expense.titleFa}</td>
                    <td className="px-3 py-2.5 text-white/40">
                      {{
                        rent: fa ? 'اجاره' : 'Rent',
                        salary: fa ? 'حقوق' : 'Salary',
                        equipment: fa ? 'تجهیزات' : 'Equipment',
                        utilities: fa ? 'آب و برق' : 'Utilities',
                        marketing: fa ? 'بازاریابی' : 'Marketing',
                        other: fa ? 'سایر' : 'Other'
                      }[expense.category]}
                    </td>
                    <td className="px-3 py-2.5 font-bold text-coral">{formatCurrency(expense.amount, fa ? 'fa' : 'en')}</td>
                    <td className="px-3 py-2.5 text-white/40">{formatDate(expense.date, fa ? 'fa' : 'en')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={kind === 'income' ? t('admin.addPayment') : t('admin.addExpense')}>
        <div className="space-y-3">
          <div className="flex gap-1.5">
            {(['income', 'expense'] as const).map((value) => (
              <button
                key={value}
                onClick={() => setKind(value)}
                className={cn('flex-1 rounded-lg px-3 py-1.5 text-[11px]', kind === value ? 'bg-lime text-ink-950' : 'bg-white/5 text-white/50')}
              >
                {value === 'income' ? t('admin.income') : t('admin.expense')}
              </button>
            ))}
          </div>
          <label className="block text-[11px] text-white/50">
            {kind === 'income' ? t('admin.title') : t('admin.expenseTitle')}
            <Input className="mt-1" value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="block text-[11px] text-white/50">
            {t('admin.amount')} ({fa ? 'تومان' : 'IRT'})
            <Input className="mt-1" dir="ltr" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          {kind === 'income' ? (
            <>
              <label className="block text-[11px] text-white/50">
                {t('admin.member')}
                <Select className="mt-1" value={userId} onChange={(e) => setUserId(e.target.value)}>
                  <option value="">{fa ? 'بدون عضو (سایر)' : 'No member (other)'}</option>
                  {db.users.filter((u) => u.role === 'member').map((user) => (
                    <option key={user.id} value={user.id}>{fa ? user.nameFa : user.nameEn}</option>
                  ))}
                </Select>
              </label>
              <label className="block text-[11px] text-white/50">
                {t('admin.method')}
                <Select className="mt-1" value={method} onChange={(e) => setMethod(e.target.value as typeof method)}>
                  <option value="online">{fa ? 'آنلاین' : 'Online'}</option>
                  <option value="card">{fa ? 'کارت‌خوان' : 'Card'}</option>
                  <option value="cash">{fa ? 'نقدی' : 'Cash'}</option>
                </Select>
              </label>
            </>
          ) : (
            <label className="block text-[11px] text-white/50">
              {t('admin.category')}
              <Select className="mt-1" value={category} onChange={(e) => setCategory(e.target.value as typeof category)}>
                <option value="rent">{fa ? 'اجاره' : 'Rent'}</option>
                <option value="salary">{fa ? 'حقوق' : 'Salary'}</option>
                <option value="equipment">{fa ? 'تجهیزات' : 'Equipment'}</option>
                <option value="utilities">{fa ? 'آب و برق' : 'Utilities'}</option>
                <option value="marketing">{fa ? 'بازاریابی' : 'Marketing'}</option>
                <option value="other">{fa ? 'سایر' : 'Other'}</option>
              </Select>
            </label>
          )}
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => setOpen(false)}>{t('admin.cancel')}</Button>
            <Button className="flex-1" onClick={submit}>{t('admin.save')}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
