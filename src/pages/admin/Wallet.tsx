import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Minus, Plus, Search, Wallet } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { currentUser } from '@/lib/selectors';
import { useUi } from '@/stores/ui';
import { creditBalance, walletLines, walletTotals } from '@/lib/wallet';
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, Select } from '@/components/ui';
import { formatDate } from '@/lib/format';
import type { WalletServiceType } from '@/types';

const SERVICE_TYPES: { value: WalletServiceType; fa: string; en: string }[] = [
  { value: 'public_training', fa: 'تمرین عمومی', en: 'Public training' },
  { value: 'private_training', fa: 'تمرین خصوصی', en: 'Private training' },
  { value: 'swimming', fa: 'شنا', en: 'Swimming' },
  { value: 'aqua_therapy', fa: 'آکواتراپی', en: 'Aqua therapy' },
  { value: 'snow', fa: 'اتاق برف', en: 'Snow room' },
  { value: 'massage', fa: 'ماساژ', en: 'Massage' },
  { value: 'recovery', fa: 'ریکاوری', en: 'Recovery' },
  { value: 'salon_package', fa: 'پکیج سالن زیبایی', en: 'Salon package' }
];

export default function AdminWallet() {
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const me = currentUser(db);
  const toast = useUi((s) => s.toast);
  const grantWalletCredit = useDatabase((s) => s.grantWalletCredit);
  const adjustWalletCredit = useDatabase((s) => s.adjustWalletCredit);

  const members = db.users.filter((u) => u.role === 'member');
  const [userId, setUserId] = useState(members[0]?.id ?? '');
  const [query, setQuery] = useState('');
  const [serviceType, setServiceType] = useState<WalletServiceType>('swimming');
  const [sessions, setSessions] = useState(8);
  const [expiryDays, setExpiryDays] = useState(90);

  const filteredMembers = useMemo(() => {
    const term = query.trim().toLowerCase();
    return members.filter(
      (m) => !term || m.nameFa.includes(term) || m.nameEn.toLowerCase().includes(term) || m.phone.includes(term)
    );
  }, [members, query]);

  const member = db.users.find((u) => u.id === userId);
  const lines = member ? walletLines(db, member.id) : [];
  const totals = member ? walletTotals(db, member.id) : { remaining: 0, used: 0, expiringSoon: 0 };
  const transactions = db.walletTransactions.filter((t) => t.userId === userId).slice(0, 10);

  const grant = () => {
    if (!member || sessions <= 0) return;
    const label = SERVICE_TYPES.find((s) => s.value === serviceType)!;
    grantWalletCredit(
      member.id,
      {
        serviceType,
        titleFa: `${label.fa} — ${sessions} جلسه`,
        titleEn: `${label.en} — ${sessions} sessions`,
        total: sessions,
        expiryDays,
        source: fa ? 'اعطای دستی پذیرش' : 'Manual reception grant'
      },
      me?.id ?? 'u-admin'
    );
    toast(fa ? 'اعتبار جلسه اضافه شد.' : 'Session credit granted.');
  };

  return (
    <>
      <PageHeader
        eyebrow={fa ? 'کیف اعتبار' : 'Credit wallet'}
        title={fa ? 'اعتبار جلسات اعضا' : 'Member session wallets'}
        subtitle={
          fa
            ? 'موجودی همیشه از تراکنش‌ها بازسازی می‌شود؛ موجودی مستقیم ذخیره نمی‌شود. هر تغییر در گزارش رویدادها ثبت می‌گردد.'
            : 'Balances are always rebuilt from transactions, never stored directly. Every change is audited.'
        }
      />

      <div className="grid gap-5 xl:grid-cols-[320px_1fr]">
        <Card className="h-fit">
          <label className="label" htmlFor="member-search">
            {fa ? 'انتخاب عضو' : 'Select member'}
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-white/30" />
            <Input id="member-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={fa ? 'جستجو' : 'Search'} className="pe-9" />
          </div>
          <div className="mt-2 max-h-72 space-y-1 overflow-y-auto">
            {filteredMembers.map((m) => (
              <button
                key={m.id}
                onClick={() => setUserId(m.id)}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-start text-xs transition ${
                  m.id === userId ? 'bg-lime/15 text-lime' : 'text-white/55 hover:bg-white/[0.05]'
                }`}
              >
                <span className="truncate">{fa ? m.nameFa : m.nameEn}</span>
                <span className="text-[10px] text-white/35">{walletTotals(db, m.id).remaining}</span>
              </button>
            ))}
          </div>
        </Card>

        <div className="space-y-4">
          {member ? (
            <>
              <Card>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold">{fa ? member.nameFa : member.nameEn}</h3>
                    <p className="text-[11px] text-white/40">{member.phone}</p>
                  </div>
                  <div className="flex gap-2 text-center">
                    <div className="rounded-xl bg-lime/10 px-3 py-1.5">
                      <p className="text-lg font-extrabold text-lime">{totals.remaining}</p>
                      <p className="text-[10px] text-white/40">{fa ? 'باقی‌مانده' : 'left'}</p>
                    </div>
                    <div className="rounded-xl bg-white/[0.04] px-3 py-1.5">
                      <p className="text-lg font-extrabold">{totals.used}</p>
                      <p className="text-[10px] text-white/40">{fa ? 'مصرف' : 'used'}</p>
                    </div>
                  </div>
                </div>

                {lines.length ? (
                  <div className="space-y-2">
                    {lines.map((line) => (
                      <div key={line.credit.id} className="flex flex-col gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-xs font-semibold">{fa ? line.credit.titleFa : line.credit.titleEn}</p>
                          <p className="text-[10px] text-white/40">
                            {fa ? 'انقضا' : 'Expires'} {formatDate(line.credit.expiresAt, fa)} · {line.remaining}/{line.total}{' '}
                            {line.expired ? (fa ? '· منقضی' : '· expired') : line.expiringSoon ? (fa ? '· نزدیک انقضا' : '· expiring') : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label="decrease"
                            onClick={() => {
                              adjustWalletCredit(line.credit.id, -1, me?.id ?? 'u-admin', 'اصلاح دستی پذیرش', 'Manual reception adjustment');
                              toast(fa ? 'یک جلسه کسر شد.' : 'One session removed.');
                            }}
                          >
                            <Minus className="size-4" />
                          </Button>
                          <span className="w-8 text-center text-sm font-bold">{creditBalance(db, line.credit.id)}</span>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label="increase"
                            onClick={() => {
                              adjustWalletCredit(line.credit.id, 1, me?.id ?? 'u-admin', 'اصلاح دستی پذیرش', 'Manual reception adjustment');
                              toast(fa ? 'یک جلسه اضافه شد.' : 'One session added.');
                            }}
                          >
                            <Plus className="size-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-white/40">{fa ? 'اعتبار فعالی ندارد.' : 'No active credit.'}</p>
                )}
              </Card>

              <Card>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold">
                  <Wallet className="size-4 text-teal" /> {fa ? 'اعطای اعتبار جدید' : 'Grant new credit'}
                </h3>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label={fa ? 'نوع خدمت' : 'Service'}>
                    <Select value={serviceType} onChange={(e) => setServiceType(e.target.value as WalletServiceType)}>
                      {SERVICE_TYPES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {fa ? s.fa : s.en}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label={fa ? 'تعداد جلسه' : 'Sessions'}>
                    <Input type="number" min={1} value={sessions} onChange={(e) => setSessions(Number(e.target.value))} />
                  </Field>
                  <Field label={fa ? 'اعتبار (روز)' : 'Validity (days)'}>
                    <Input type="number" min={1} value={expiryDays} onChange={(e) => setExpiryDays(Number(e.target.value))} />
                  </Field>
                </div>
                <Button className="mt-3" onClick={grant}>
                  <Plus className="size-4" /> {fa ? 'افزودن اعتبار' : 'Grant credit'}
                </Button>
              </Card>

              <Card>
                <h3 className="mb-3 text-sm font-bold">{fa ? 'آخرین تراکنش‌ها' : 'Recent transactions'}</h3>
                {transactions.length ? (
                  <div className="space-y-1.5">
                    {transactions.map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.03] px-2.5 py-2 text-[11px]">
                        <span className="truncate text-white/55">{fa ? tx.noteFa : tx.noteEn}</span>
                        <span className="flex shrink-0 items-center gap-2">
                          <Badge tone={tx.delta > 0 ? 'lime' : 'coral'}>{tx.delta > 0 ? `+${tx.delta}` : tx.delta}</Badge>
                          <span className="text-white/30">{formatDate(tx.at, fa)}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-white/40">{fa ? 'تراکنشی ثبت نشده.' : 'No transactions.'}</p>
                )}
              </Card>
            </>
          ) : (
            <EmptyState icon={<Wallet className="size-6" />} title={fa ? 'عضوی انتخاب نشده' : 'No member selected'} />
          )}
        </div>
      </div>
    </>
  );
}
