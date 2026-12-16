import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, ArrowLeft, CheckCircle2, Dumbbell, Repeat2, ShieldCheck } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Logo, LanguageToggle } from '@/components/layout';
import { Badge, Button, Card } from '@/components/ui';
import { useDatabase } from '@/stores/database';
import { toPersianDigits } from '@/lib/format';

export default function PublicEquipment() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const { slug } = useParams();
  const db = useDatabase();
  const equipment = db.equipment.find((e) => e.slug === slug);
  const alternatives = equipment?.alternatives
    .map((alt) => db.equipment.find((e) => e.slug === alt))
    .filter(Boolean) ?? [];

  return (
    <div className="relative min-h-screen">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[500px] mesh" />
      <header className="flex h-16 items-center justify-between border-b border-white/10 px-4 sm:px-6">
        <Logo />
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <Link to="/">
            <Button variant="ghost" size="sm">{t('nav.backToSite')}</Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {!equipment ? (
          <Card className="text-center">
            <Dumbbell className="mx-auto text-white/25" size={42} />
            <h1 className="mt-3 text-xl font-bold">{lang === 'fa' ? 'تجهیز یافت نشد' : 'Equipment not found'}</h1>
            <p className="mt-2 text-sm text-white/40">
              {lang === 'fa' ? 'کد QR معتبر نیست یا تجهیز حذف شده است.' : 'The QR code is invalid or the equipment was removed.'}
            </p>
            <Link to="/" className="mt-5 inline-block">
              <Button>{t('common.back')}</Button>
            </Link>
          </Card>
        ) : (
          <div className="space-y-5 animate-rise">
            <div className="glass overflow-hidden">
              <div className="relative h-56 sm:h-72">
                {equipment.image ? (
                  <img src={equipment.image} alt={lang === 'fa' ? equipment.nameFa : equipment.nameEn} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center bg-ink-800">
                    <Dumbbell size={60} className="text-white/15" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-scrim to-transparent" />
                <div className="absolute inset-x-5 bottom-4 text-on-scrim">
                  <Badge tone="teal">{lang === 'fa' ? equipment.categoryFa : equipment.categoryEn}</Badge>
                  <h1 className="mt-2 text-2xl font-extrabold text-on-scrim">{lang === 'fa' ? equipment.nameFa : equipment.nameEn}</h1>
                </div>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-[1.55fr_0.45fr]">
              <div className="space-y-4">
                <Card>
                  <h2 className="flex items-center gap-2 text-sm font-bold"><CheckCircle2 size={16} className="text-lime" /> {lang === 'fa' ? 'نحوه استفاده صحیح' : 'How to use'}</h2>
                  <ol className="mt-3 space-y-3">
                    {(lang === 'fa' ? equipment.howFa : equipment.howEn).map((step, index) => (
                      <li key={step} className="flex gap-3 text-xs leading-6 text-white/60">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-lime/10 text-[11px] font-bold text-lime">
                          {toPersianDigits(String(index + 1), lang === 'fa')}
                        </span>
                        {step}
                      </li>
                    ))}
                  </ol>
                </Card>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Card>
                    <h3 className="flex items-center gap-2 text-sm font-bold"><AlertTriangle size={15} className="text-coral" /> {lang === 'fa' ? 'اشتباهات رایج' : 'Common mistakes'}</h3>
                    <ul className="mt-3 space-y-2 text-xs leading-6 text-white/55">
                      {(lang === 'fa' ? equipment.mistakesFa : equipment.mistakesEn).map((m) => (
                        <li key={m} className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-coral" />{m}</li>
                      ))}
                    </ul>
                  </Card>
                  <Card>
                    <h3 className="flex items-center gap-2 text-sm font-bold"><Repeat2 size={15} className="text-teal" /> {lang === 'fa' ? 'عضلات درگیر' : 'Muscles worked'}</h3>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {(lang === 'fa' ? equipment.musclesFa : equipment.musclesEn).map((m) => (
                        <span key={m} className="chip text-[10px]">{m}</span>
                      ))}
                    </div>
                    {equipment.alternatives.length > 0 ? (
                      <div className="mt-4">
                        <p className="text-[10px] text-white/35">{lang === 'fa' ? 'جایگزین‌ها' : 'Alternatives'}</p>
                        <p className="mt-1 text-[11px] text-white/60">
                          {alternatives.map((a) => (lang === 'fa' ? a!.nameFa : a!.nameEn)).join('، ')}
                        </p>
                      </div>
                    ) : null}
                  </Card>
                </div>

                <div className="flex items-start gap-2 rounded-2xl border border-teal/20 bg-teal/[0.04] px-4 py-3 text-[11px] leading-6 text-teal/80">
                  <ShieldCheck size={15} className="mt-0.5 shrink-0" />
                  {lang === 'fa'
                    ? 'اگر درد غیرعادی حس کردید تمرین را متوقف کنید. برای فرم صحیح حرکت از مربی حاضر در سالن کمک بگیرید.'
                    : 'Stop if you feel unusual pain. Ask a floor coach to check your form.'}
                </div>
              </div>

              <div className="space-y-4">
                <Card className="text-center">
                  <p className="text-xs font-bold">{lang === 'fa' ? 'اشتراک‌گذاری راهنما' : 'Share this guide'}</p>
                  <div className="mt-3 flex justify-center rounded-xl bg-white p-3">
                    <QRCodeSVG value={window.location.href} size={120} bgColor="#ffffff" fgColor="#061F30" />
                  </div>
                  <p className="mt-3 text-[10px] leading-5 text-white/40">
                    {lang === 'fa' ? 'این کد روی دستگاه نصب شده است.' : 'This code is mounted on the machine.'}
                  </p>
                </Card>
                <Card>
                  <p className="text-xs font-bold">{lang === 'fa' ? 'باشگاه آیس جیم' : 'ICE GYM'}</p>
                  <p className="mt-2 text-[11px] leading-6 text-white/45">{lang === 'fa' ? db.settings.addressFa : db.settings.addressEn}</p>
                  {db.settings.phone ? <p className="text-[11px] text-white/45">{db.settings.phone}</p> : null}
                  {db.settings.mapUrl ? (
                    <a href={db.settings.mapUrl} target="_blank" rel="noreferrer" className="mt-3 flex items-center gap-1 text-[11px] text-lime hover:underline">
                      {lang === 'fa' ? 'مسیریابی' : 'Directions'} <ArrowLeft size={12} />
                    </a>
                  ) : null}
                </Card>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
