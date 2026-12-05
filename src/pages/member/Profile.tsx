import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Activity, History, Save, ShieldCheck, UserRound } from 'lucide-react';
import { Badge, Button, Card, Field, Input, PageHeader, Select, Textarea } from '@/components/ui';
import { useDatabase } from '@/stores/database';
import { currentUser } from '@/lib/selectors';
import { useUi } from '@/stores/ui';
import { formatDate, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { AthleteProfile } from '@/types';

const weekdays = [
  { index: 0, fa: 'شنبه', en: 'Sat' },
  { index: 1, fa: 'یکشنبه', en: 'Sun' },
  { index: 2, fa: 'دوشنبه', en: 'Mon' },
  { index: 3, fa: 'سه‌شنبه', en: 'Tue' },
  { index: 4, fa: 'چهارشنبه', en: 'Wed' },
  { index: 5, fa: 'پنجشنبه', en: 'Thu' },
  { index: 6, fa: 'جمعه', en: 'Fri' }
];

const equipmentOptions = [
  { slug: 'barbell', key: 'eqBarbell' },
  { slug: 'dumbbell', key: 'eqDumbbell' },
  { slug: 'machine', key: 'eqMachine' },
  { slug: 'cable', key: 'eqMachine' },
  { slug: 'bodyweight', key: 'eqBodyweight' },
  { slug: 'cardio', key: 'eqCardio' }
];

const limitationOptions = [
  { value: 'knee', key: 'limKnee' },
  { value: 'back', key: 'limBack' },
  { value: 'shoulder', key: 'limShoulder' },
  { value: 'wrist', key: 'limWrist' }
];

const foodOptions = [
  { value: 'vegetarian', key: 'veg' },
  { value: 'dairy_free', key: 'dairyFree' },
  { value: 'gluten_free', key: 'glutenFree' },
  { value: 'low_carb', key: 'lowCarb' },
  { value: 'high_protein', key: 'highProtein' }
];

const allergyOptions = [
  { value: 'lactose', key: 'noLactose' },
  { value: 'nuts', key: 'nutAllergy' },
  { value: 'seafood', key: 'seafoodAllergy' },
  { value: 'gluten', key: 'glutenFree' }
];

function toggle(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export default function ProfilePage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const db = useDatabase();
  const me = currentUser(db);
  const profile = db.athleteProfiles.find((p) => p.userId === me?.id);
  const updateProfile = useDatabase((s) => s.updateProfile);
  const updateUser = useDatabase((s) => s.updateUser);
  const toast = useUi((s) => s.toast);

  const [form, setForm] = useState<AthleteProfile | null>(profile ? { ...profile } : null);
  const [nameFa, setNameFa] = useState(me?.nameFa ?? '');
  const [nameEn, setNameEn] = useState(me?.nameEn ?? '');
  const [phone, setPhone] = useState(me?.phone ?? '');
  const [email, setEmail] = useState(me?.email ?? '');

  if (!me || !form) return null;

  const set = <K extends keyof AthleteProfile>(key: K, value: AthleteProfile[K]) =>
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));

  const save = () => {
    updateProfile(me.id, form);
    updateUser(me.id, { nameFa, nameEn, phone, email });
    toast(t('profile.savedMsg'));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('nav.profile')}
        title={t('profile.title')}
        subtitle={t('profile.subtitle')}
        actions={<Button onClick={save}><Save size={15} /> {t('common.save')}</Button>}
      />

      <div className="grid gap-4 xl:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-4">
          <Card>
            <h3 className="flex items-center gap-2 text-sm font-bold"><UserRound size={16} className="text-lime" /> {t('profile.personal')}</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label={t('common.name')}><Input value={nameFa} onChange={(e) => setNameFa(e.target.value)} /></Field>
              <Field label={lang === 'fa' ? 'نام لاتین' : 'Name (EN)'}><Input value={nameEn} onChange={(e) => setNameEn(e.target.value)} dir="ltr" /></Field>
              <Field label={t('common.phone')}><Input value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" /></Field>
              <Field label={t('common.email')}><Input value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" type="email" /></Field>
              <Field label={t('profile.age')}><Input type="number" min={12} max={90} value={form.age} onChange={(e) => set('age', Number(e.target.value))} /></Field>
              <Field label={t('profile.gender')}>
                <Select value={form.gender} onChange={(e) => set('gender', e.target.value as AthleteProfile['gender'])}>
                  <option value="male">{t('profile.male')}</option>
                  <option value="female">{t('profile.female')}</option>
                </Select>
              </Field>
            </div>
          </Card>

          <Card>
            <h3 className="flex items-center gap-2 text-sm font-bold"><Activity size={16} className="text-teal" /> {t('profile.body')}</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <Field label={`${t('profile.height')} (${lang === 'fa' ? 'سانتی‌متر' : 'cm'})`}><Input type="number" value={form.heightCm} onChange={(e) => set('heightCm', Number(e.target.value))} /></Field>
              <Field label={`${t('profile.weight')} (${lang === 'fa' ? 'کیلوگرم' : 'kg'})`}><Input type="number" step="0.1" value={form.weightKg} onChange={(e) => set('weightKg', Number(e.target.value))} /></Field>
              <Field label={`${t('profile.targetWeight')} (${lang === 'fa' ? 'کیلوگرم' : 'kg'})`}><Input type="number" step="0.1" value={form.targetWeightKg} onChange={(e) => set('targetWeightKg', Number(e.target.value))} /></Field>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label={t('profile.goal')}>
                <Select value={form.goal} onChange={(e) => set('goal', e.target.value as AthleteProfile['goal'])}>
                  <option value="fat_loss">{t('profile.goalFatLoss')}</option>
                  <option value="muscle_gain">{t('profile.goalMuscle')}</option>
                  <option value="strength">{t('profile.goalStrength')}</option>
                  <option value="endurance">{t('profile.goalEndurance')}</option>
                  <option value="general">{t('profile.goalGeneral')}</option>
                </Select>
              </Field>
              <Field label={t('profile.experience')}>
                <Select value={form.experience} onChange={(e) => set('experience', e.target.value as AthleteProfile['experience'])}>
                  <option value="beginner">{t('profile.expBeginner')}</option>
                  <option value="intermediate">{t('profile.expIntermediate')}</option>
                  <option value="advanced">{t('profile.expAdvanced')}</option>
                </Select>
              </Field>
              <Field label={t('profile.trainingDays')}>
                <Input type="number" min={1} max={6} value={form.trainingDays} onChange={(e) => set('trainingDays', Number(e.target.value))} />
              </Field>
              <Field label={t('profile.activity')}>
                <Select value={form.activityLevel} onChange={(e) => set('activityLevel', e.target.value as AthleteProfile['activityLevel'])}>
                  <option value="sedentary">{t('profile.actSedentary')}</option>
                  <option value="light">{t('profile.actLight')}</option>
                  <option value="moderate">{t('profile.actModerate')}</option>
                  <option value="high">{t('profile.actHigh')}</option>
                </Select>
              </Field>
              <Field label={t('profile.sleep')}>
                <Input type="number" step="0.5" min={3} max={12} value={form.sleepHours} onChange={(e) => set('sleepHours', Number(e.target.value))} />
              </Field>
            </div>
          </Card>

          <Card>
            <h3 className="text-sm font-bold">{t('profile.training')}</h3>
            <div className="mt-4">
              <p className="label">{t('profile.availableDays')}</p>
              <div className="flex flex-wrap gap-2">
                {weekdays.map((day) => {
                  const active = form.availableDays.includes(day.index);
                  return (
                    <button
                      key={day.index}
                      onClick={() => set('availableDays', toggle(form.availableDays.map(String), String(day.index)).map(Number))}
                      className={cn(
                        'rounded-xl border px-3 py-2 text-xs transition',
                        active ? 'border-lime/40 bg-lime/15 text-lime' : 'border-white/10 bg-white/[0.03] text-white/45 hover:text-white'
                      )}
                    >
                      {lang === 'fa' ? day.fa : day.en}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="mt-5">
              <p className="label">{t('profile.equipment')}</p>
              <div className="flex flex-wrap gap-2">
                {equipmentOptions.map((option) => {
                  const active = form.equipment.includes(option.slug);
                  return (
                    <button
                      key={option.slug}
                      onClick={() => set('equipment', toggle(form.equipment, option.slug))}
                      className={cn(
                        'rounded-xl border px-3 py-2 text-xs transition',
                        active ? 'border-teal/40 bg-teal/15 text-teal' : 'border-white/10 bg-white/[0.03] text-white/45 hover:text-white'
                      )}
                    >
                      {t(`profile.${option.key}`)}
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>

          <Card>
            <h3 className="text-sm font-bold">{t('profile.preferences')}</h3>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <div>
                <p className="label">{t('profile.limitations')}</p>
                <div className="flex flex-wrap gap-2">
                  {limitationOptions.map((option) => {
                    const active = form.limitations.includes(option.value);
                    return (
                      <button
                        key={option.value}
                        onClick={() => set('limitations', toggle(form.limitations, option.value))}
                        className={cn(
                          'rounded-xl border px-3 py-2 text-xs transition',
                          active ? 'border-coral/40 bg-coral/10 text-coral' : 'border-white/10 bg-white/[0.03] text-white/45 hover:text-white'
                        )}
                      >
                        {t(`profile.${option.key}`)}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <p className="label">{t('profile.foodPrefs')}</p>
                <div className="flex flex-wrap gap-2">
                  {foodOptions.map((option) => {
                    const active = form.foodPreferences.includes(option.value);
                    return (
                      <button
                        key={option.value}
                        onClick={() => set('foodPreferences', toggle(form.foodPreferences, option.value))}
                        className={cn(
                          'rounded-xl border px-3 py-2 text-xs transition',
                          active ? 'border-lime/40 bg-lime/10 text-lime' : 'border-white/10 bg-white/[0.03] text-white/45 hover:text-white'
                        )}
                      >
                        {t(`profile.${option.key}`)}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <p className="label">{t('profile.allergies')}</p>
                <div className="flex flex-wrap gap-2">
                  {allergyOptions.map((option) => {
                    const active = form.allergies.includes(option.value);
                    return (
                      <button
                        key={option.value}
                        onClick={() => set('allergies', toggle(form.allergies, option.value))}
                        className={cn(
                          'rounded-xl border px-3 py-2 text-xs transition',
                          active ? 'border-warn/40 bg-warn/10 text-warn' : 'border-white/10 bg-white/[0.03] text-white/45 hover:text-white'
                        )}
                      >
                        {t(`profile.${option.key}`)}
                      </button>
                    );
                  })}
                </div>
              </div>
              <Field label={t('profile.notes')}>
                <Textarea
                  value={form.notesFa ?? ''}
                  onChange={(e) => set('notesFa', e.target.value)}
                  rows={4}
                  placeholder={lang === 'fa' ? 'مثلاً شانه چپ حساس است…' : 'e.g. sensitive left shoulder…'}
                />
              </Field>
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <h3 className="flex items-center gap-2 text-sm font-bold"><History size={15} className="text-teal" /> {t('profile.history')}</h3>
            <div className="mt-3 space-y-3">
              {[...form.history].reverse().slice(0, 8).map((item, index) => (
                <div key={`${item.at}-${index}`} className="relative border-s border-white/10 ps-4">
                  <span className="absolute -start-1 top-1.5 h-2 w-2 rounded-full bg-lime" />
                  <p className="text-xs font-semibold">{formatNumber(item.weightKg, lang)} {lang === 'fa' ? 'کیلوگرم' : 'kg'}</p>
                  <p className="text-[10px] text-white/35">{formatDate(item.at, lang)}</p>
                  <p className="text-[10px] text-white/40">{item.note}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-2">
              <ShieldCheck size={15} className="text-teal" />
              <h3 className="text-sm font-bold">{lang === 'fa' ? 'حریم خصوصی داده' : 'Data privacy'}</h3>
            </div>
            <p className="mt-2 text-[11px] leading-6 text-white/45">
              {lang === 'fa'
                ? 'اطلاعات بدنی و پزشکی شما فقط برای شخصی‌سازی برنامه‌ها استفاده می‌شود. تصاویر پیشرفت به‌صورت پیش‌فرض فقط برای خودتان قابل مشاهده است.'
                : 'Your body and medical data is only used to personalize plans. Progress photos are private by default.'}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge tone="teal">{lang === 'fa' ? 'ذخیره محلی' : 'Local storage'}</Badge>
              <Badge tone="lime">{lang === 'fa' ? 'قابل ویرایش' : 'Editable'}</Badge>
              <Badge tone="neutral">{lang === 'fa' ? 'بدون اشتراک‌گذاری' : 'No sharing'}</Badge>
            </div>
          </Card>

          <Card>
            <p className="text-xs font-bold">{t('profile.updated')}</p>
            <p className="mt-1 text-[11px] text-white/40">{formatDate(form.updatedAt, lang)}</p>
            <Button className="mt-4 w-full" onClick={save}><Save size={15} /> {t('common.save')}</Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
