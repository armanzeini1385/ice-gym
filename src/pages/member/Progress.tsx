import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { Camera, Download, FileText, Lock, Plus, Ruler, Trophy, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import {
  adherencePct,
  latestMeasurement,
  measurementsAsc,
  weightChange30d
} from '@/lib/selectors';
import { personalRecords } from '@/lib/gamification';
import { analyzeProgress } from '@/ai/engines/progress';
import { exerciseById } from '@/data/exercises';
import { downloadFile, uid } from '@/lib/utils';
import { formatNumber, toPersianDigits } from '@/lib/format';
import type { BodyMeasurement } from '@/types';
import { Badge, Button, Card, EmptyState, Modal, PageHeader } from '@/components/ui';
import { cn } from '@/lib/utils';

type MeasureKey = 'weightKg' | 'bodyFat' | 'waist' | 'chest' | 'arm' | 'thigh' | 'hip';

const measureLabels: Record<MeasureKey, string> = {
  weightKg: 'weight',
  bodyFat: 'bodyFat',
  waist: 'waist',
  chest: 'chest',
  arm: 'arm',
  thigh: 'thigh',
  hip: 'hip'
};

export default function Progress() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const addMeasurement = useDatabase((s) => s.addMeasurement);
  const addProgressPhoto = useDatabase((s) => s.addProgressPhoto);
  const deleteProgressPhoto = useDatabase((s) => s.deleteProgressPhoto);

  const me = db.users.find((u) => u.id === db.currentUserId);
  const profile = db.athleteProfiles.find((p) => p.userId === me?.id);
  const series = me ? measurementsAsc(db, me.id) : [];
  const latest = me ? latestMeasurement(db, me.id) : undefined;
  const change = me ? weightChange30d(db, me.id) : 0;
  const photos = me
    ? db.progressPhotos.filter((p) => p.userId === me.id).sort((a, b) => b.date.localeCompare(a.date))
    : [];
  const records = me ? [...personalRecords(db, me.id).entries()] : [];

  const [measure, setMeasure] = useState<MeasureKey>('weightKg');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});
  const [photoNote, setPhotoNote] = useState('');
  const [compareA, setCompareA] = useState('');
  const [compareB, setCompareB] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  if (!me) return null;

  const chartData = series
    .filter((m) => m[measure] != null)
    .map((m) => ({
      date: new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { month: 'short', day: 'numeric' }).format(new Date(m.date)),
      value: m[measure] as number
    }));

  const saveMeasurement = () => {
    const weight = Number(form.weightKg);
    if (!weight || weight < 25 || weight > 300) {
      toast(fa ? 'وزن معتبر وارد کنید' : 'Enter a valid weight', 'error');
      return;
    }
    const entry: BodyMeasurement = {
      id: uid('bm'),
      userId: me.id,
      date: new Date().toISOString().slice(0, 10),
      weightKg: weight,
      bodyFat: form.bodyFat ? Number(form.bodyFat) : undefined,
      waist: form.waist ? Number(form.waist) : undefined,
      chest: form.chest ? Number(form.chest) : undefined,
      arm: form.arm ? Number(form.arm) : undefined,
      thigh: form.thigh ? Number(form.thigh) : undefined,
      hip: form.hip ? Number(form.hip) : undefined
    };
    addMeasurement(entry);
    setOpen(false);
    setForm({});
    toast(t('progress.measurementSaved'), 'success');
  };

  const onPhoto = (file?: File) => {
    if (!file) return;
    if (!/^image\//.test(file.type)) {
      toast(fa ? 'فقط تصویر مجاز است' : 'Images only', 'error');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      toast(fa ? 'حجم تصویر بیشتر از ۳ مگابایت است' : 'Image exceeds 3 MB', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      addProgressPhoto({
        id: uid('pp'),
        userId: me.id,
        date: new Date().toISOString().slice(0, 10),
        dataUrl: String(reader.result),
        note: photoNote.trim() || undefined
      });
      setPhotoNote('');
      toast(t('progress.photoSaved'), 'success');
    };
    reader.readAsDataURL(file);
  };

  const downloadReport = () => {
    if (!profile) {
      toast(fa ? 'ابتدا پروفایل را کامل کنید' : 'Complete your profile first', 'error');
      return;
    }
    const report = analyzeProgress(
      profile,
      db.sessions.filter((s) => s.userId === me.id),
      series,
      adherencePct(db, me.id, 30)
    );
    const lines = [
      fa ? 'گزارش ماهانه پیشرفت — K1 GYM SPORT' : 'Monthly progress report — K1 GYM SPORT',
      `${fa ? 'تاریخ' : 'Date'}: ${new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { dateStyle: 'full' }).format(new Date())}`,
      '',
      fa ? report.summaryFa : report.summaryEn,
      '',
      fa ? 'توصیه‌ها:' : 'Recommendations:',
      ...(fa ? report.recommendationsFa : report.recommendationsEn).map((r) => `- ${r}`),
      '',
      `${fa ? 'تغییر وزن' : 'Weight change'}: ${formatNumber(report.weightChangeKg, fa)} ${fa ? 'کیلوگرم' : 'kg'}`,
      `${fa ? 'جلسات ۳۰ روز' : 'Sessions (30d)'}: ${report.sessionsLast30}`,
      `${fa ? 'پایبندی' : 'Adherence'}: ${report.adherencePct}%`
    ];
    downloadFile(`keivan-progress-${new Date().toISOString().slice(0, 10)}.txt`, lines.join('\n'), 'text/plain;charset=utf-8');
    toast(t('progress.reportGenerated'), 'success');
  };

  const comparePhotoA = photos.find((p) => p.id === compareA);
  const comparePhotoB = photos.find((p) => p.id === compareB);

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('progress.title')}
        subtitle={t('progress.subtitle')}
        action={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="size-4" /> {t('progress.addMeasurement')}
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: t('progress.weight'),
            value: latest ? `${formatNumber(latest.weightKg, fa)} ${fa ? 'کیلوگرم' : 'kg'}` : '—',
            icon: <Ruler className="size-4" />,
            tone: 'text-lime'
          },
          {
            label: t('progress.change'),
            value: `${change > 0 ? '+' : ''}${formatNumber(change, fa)} ${fa ? 'کیلوگرم' : 'kg'}`,
            icon: change >= 0 ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />,
            tone: change === 0 ? 'text-white/60' : change > 0 ? 'text-teal' : 'text-coral'
          },
          {
            label: t('progress.records'),
            value: formatNumber(records.length, fa),
            icon: <Trophy className="size-4" />,
            tone: 'text-warn'
          },
          {
            label: t('progress.sessionsCount'),
            value: formatNumber(
              db.sessions.filter((s) => s.userId === me.id && s.status === 'completed').length,
              fa
            ),
            icon: <FileText className="size-4" />,
            tone: 'text-white/70'
          }
        ].map((item) => (
          <Card key={item.label} className="flex items-center gap-3">
            <div className={cn('grid size-10 place-items-center rounded-xl bg-white/5', item.tone)}>{item.icon}</div>
            <div>
              <p className="text-[11px] text-white/40">{item.label}</p>
              <p className="text-lg font-extrabold">{item.value}</p>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold">{t('progress.chartMeasure')}</p>
            <div className="flex flex-wrap gap-1">
              {(Object.keys(measureLabels) as MeasureKey[]).map((key) => (
                <button
                  key={key}
                  onClick={() => setMeasure(key)}
                  className={cn(
                    'rounded-lg px-2 py-1 text-[10px]',
                    measure === key ? 'bg-lime text-ink-950' : 'bg-white/5 text-white/50'
                  )}
                >
                  {t(`progress.${measureLabels[key]}`)}
                </button>
              ))}
            </div>
          </div>
          {chartData.length > 1 ? (
            <div className="h-64 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="progressFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="rgb(var(--lime))" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="rgb(var(--lime))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} axisLine={false} tickLine={false} domain={['auto', 'auto']} tickFormatter={(v) => toPersianDigits(String(v), fa)} />
                  <Tooltip
                    contentStyle={{ background: 'rgb(var(--surface-1))', border: '1px solid rgb(var(--line) / 0.12)', borderRadius: 14, fontSize: 11, boxShadow: 'var(--float-shadow)' }}
                    labelStyle={{ color: 'rgb(var(--white) / 0.5)' }}
                    formatter={(v) => [formatNumber(Number(v), fa), t(`progress.${measureLabels[measure]}`)]}
                  />
                  <Area type="monotone" dataKey="value" stroke="rgb(var(--lime))" strokeWidth={2} fill="url(#progressFill)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState icon={<Ruler className="size-7" />} title={t('progress.noData')} description={t('progress.reportDesc')} />
          )}
          <div className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-[11px] text-white/45">
            <span>{t('progress.latest')}: {latest ? new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { dateStyle: 'medium' }).format(new Date(latest.date)) : '—'}</span>
            <span>{formatNumber(series.length, fa)} {t('progress.history')}</span>
          </div>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold">{t('progress.prs')}</p>
            <Badge tone="lime">{formatNumber(records.filter(([, v]) => v.improved).length, fa)}</Badge>
          </div>
          {records.length === 0 ? (
            <p className="py-6 text-center text-[11px] text-white/35">{t('progress.noRecordYet')}</p>
          ) : (
            <div className="max-h-64 space-y-1.5 overflow-y-auto">
              {records
                .sort((a, b) => b[1].max - a[1].max)
                .map(([exerciseId, record]) => {
                  const exercise = exerciseById(exerciseId);
                  return (
                    <div key={exerciseId} className="flex items-center justify-between rounded-lg bg-white/5 px-2.5 py-2">
                      <div>
                        <p className="text-[11px] text-white/70">{exercise ? (fa ? exercise.nameFa : exercise.nameEn) : exerciseId}</p>
                        <p className="text-[9px] text-white/30">{t('progress.record')}</p>
                      </div>
                      <div className="text-left">
                        <p className="text-xs font-bold text-lime">{formatNumber(record.max, fa)} {fa ? 'کیلوگرم' : 'kg'}</p>
                        {record.improved && <p className="text-[9px] text-teal">↑</p>}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
          <Button variant="outline" size="sm" className="w-full" onClick={downloadReport}>
            <Download className="size-4" /> {t('progress.downloadReport')}
          </Button>
          <p className="text-[10px] leading-4 text-white/30">{t('progress.reportDesc')}</p>
        </Card>
      </div>

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-bold">{t('progress.photos')}</p>
            <p className="mt-0.5 flex items-center gap-1 text-[10px] text-white/35">
              <Lock className="size-3" /> {t('progress.privateNote')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              className="input w-40 py-1.5 text-[11px]"
              placeholder={t('progress.noteLabel')}
              value={photoNote}
              onChange={(e) => setPhotoNote(e.target.value)}
            />
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onPhoto(e.target.files?.[0])} />
            <Button size="sm" onClick={() => fileRef.current?.click()}>
              <Camera className="size-4" /> {t('progress.uploadPhoto')}
            </Button>
          </div>
        </div>

        {photos.length === 0 ? (
          <EmptyState icon={<Camera className="size-7" />} title={t('progress.noPhotos')} description={t('progress.privateNote')} />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {photos.map((photo) => (
              <div key={photo.id} className="group relative overflow-hidden rounded-xl border border-white/10">
                <img src={photo.dataUrl} alt={photo.note ?? photo.date} className="h-36 w-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-scrim/90 to-transparent p-2 text-on-scrim">
                  <p className="text-[10px] text-on-scrim/70">{new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { dateStyle: 'short' }).format(new Date(photo.date))}</p>
                  {photo.note && <p className="truncate text-[9px] text-on-scrim/40">{photo.note}</p>}
                </div>
                <button
                  onClick={() => deleteProgressPhoto(photo.id)}
                  className="absolute left-1.5 top-1.5 rounded-md bg-scrim/80 p-1 text-on-scrim/60 opacity-0 transition group-hover:opacity-100 hover:text-coral"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {photos.length >= 2 && (
          <div className="grid gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-[11px] font-bold text-white/55">{t('progress.compare')}</p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="mb-1 text-[10px] text-white/35">{t('progress.before')}</p>
                  <select className="select py-1 text-[11px]" value={compareA} onChange={(e) => setCompareA(e.target.value)}>
                    <option value="">—</option>
                    {photos.map((p) => <option key={p.id} value={p.id}>{p.date}</option>)}
                  </select>
                </div>
                <div>
                  <p className="mb-1 text-[10px] text-white/35">{t('progress.after')}</p>
                  <select className="select py-1 text-[11px]" value={compareB} onChange={(e) => setCompareB(e.target.value)}>
                    <option value="">—</option>
                    {photos.map((p) => <option key={p.id} value={p.id}>{p.date}</option>)}
                  </select>
                </div>
              </div>
            </div>
            {comparePhotoA && comparePhotoB && (
              <div className="grid grid-cols-2 gap-2">
                {[comparePhotoA, comparePhotoB].map((photo, i) => (
                  <div key={photo.id} className="overflow-hidden rounded-lg border border-white/10">
                    <img src={photo.dataUrl} alt="compare" className="h-28 w-full object-cover" />
                    <p className="bg-white/5 py-1 text-center text-[9px] text-white/40">{i === 0 ? t('progress.before') : t('progress.after')}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>

      <Card className="space-y-3">
        <p className="text-sm font-bold">{t('progress.history')}</p>
        {series.length === 0 ? (
          <p className="py-3 text-center text-[11px] text-white/35">{t('progress.noData')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-right text-[11px]">
              <thead className="text-white/35">
                <tr>
                  <th className="py-1.5">{t('progress.latest')}</th>
                  <th className="py-1.5">{fa ? 'کیلوگرم' : 'kg'}</th>
                  <th className="py-1.5">{t('progress.bodyFat')}</th>
                  <th className="py-1.5">{t('progress.waist')}</th>
                  <th className="py-1.5">{t('progress.chest')}</th>
                  <th className="py-1.5">{t('progress.arm')}</th>
                  <th className="py-1.5">{t('progress.thigh')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {[...series].reverse().slice(0, 12).map((m) => (
                  <tr key={m.id} className="text-white/60">
                    <td className="py-1.5">{new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { dateStyle: 'short' }).format(new Date(m.date))}</td>
                    <td className="py-1.5 font-bold text-lime">{formatNumber(m.weightKg, fa)}</td>
                    <td className="py-1.5">{m.bodyFat ?? '—'}</td>
                    <td className="py-1.5">{m.waist ?? '—'}</td>
                    <td className="py-1.5">{m.chest ?? '—'}</td>
                    <td className="py-1.5">{m.arm ?? '—'}</td>
                    <td className="py-1.5">{m.thigh ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={t('progress.addMeasurement')}>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            {(['weightKg', 'bodyFat', 'waist', 'chest', 'arm', 'thigh', 'hip'] as MeasureKey[]).map((key) => (
              <label key={key} className="text-xs text-white/55">
                {t(`progress.${measureLabels[key]}`)}
                <input
                  className="input mt-1"
                  inputMode="decimal"
                  value={form[key] ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                />
              </label>
            ))}
          </div>
          <p className="text-[10px] text-white/30">
            {fa ? 'وزن برای ثبت لازم است؛ بقیه اختیاری‌اند.' : 'Weight is required; others are optional.'}
          </p>
          <Button className="w-full" onClick={saveMeasurement}>
            <Plus className="size-4" /> {t('progress.save')}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
