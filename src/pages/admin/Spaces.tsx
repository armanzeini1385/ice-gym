import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pencil, Plus, Store } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { currentUser } from '@/lib/selectors';
import { useUi } from '@/stores/ui';
import { Badge, Button, Card, Field, Input, Modal, PageHeader, Select, Textarea } from '@/components/ui';
import type { ClubSpace, SpaceCategory } from '@/types';

const CATEGORIES: { value: SpaceCategory; fa: string; en: string }[] = [
  { value: 'gym_men', fa: 'سالن بدنسازی آقایان', en: 'Men’s gym' },
  { value: 'gym_women', fa: 'سالن بدنسازی بانوان', en: 'Women’s gym' },
  { value: 'functional', fa: 'تمرین عملکردی', en: 'Functional' },
  { value: 'pilates', fa: 'پیلاتس', en: 'Pilates' },
  { value: 'pool', fa: 'استخر', en: 'Pool' },
  { value: 'snow', fa: 'اتاق برف', en: 'Snow room' },
  { value: 'sauna', fa: 'سونا', en: 'Sauna' },
  { value: 'massage', fa: 'ماساژ', en: 'Massage' },
  { value: 'salon', fa: 'سالن زیبایی', en: 'Salon' },
  { value: 'carwash', fa: 'کارواش', en: 'Carwash' },
  { value: 'recovery', fa: 'ریکاوری', en: 'Recovery' },
  { value: 'cafe', fa: 'کافه', en: 'Cafe' }
];

function blank(): ClubSpace {
  return {
    id: `space-${Date.now()}`,
    slug: '',
    nameFa: '',
    nameEn: '',
    category: 'gym_men',
    summaryFa: '',
    summaryEn: '',
    descriptionFa: '',
    descriptionEn: '',
    images: [],
    hoursFa: '۰۶:۰۰ تا ۲۳:۰۰',
    hoursEn: '06:00 – 23:00',
    capacity: 20,
    amenitiesFa: [],
    amenitiesEn: [],
    rulesFa: [],
    rulesEn: [],
    basePrice: 0,
    occupancy: 'low',
    accessFa: '',
    accessEn: '',
    active: true,
    order: 99
  };
}

export default function AdminSpaces() {
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const me = currentUser(db);
  const toast = useUi((s) => s.toast);
  const saveSpace = useDatabase((s) => s.saveSpace);
  const [editing, setEditing] = useState<ClubSpace | null>(null);

  const save = () => {
    if (!editing) return;
    if (!editing.nameFa.trim() || !editing.slug.trim()) {
      toast(fa ? 'نام و شناسه فضای باشگاه الزامی است.' : 'Space name and slug are required.', 'error');
      return;
    }
    saveSpace(editing, me?.id ?? 'u-admin');
    toast(fa ? 'فضای باشگاه ذخیره شد.' : 'Space saved.');
    setEditing(null);
  };

  return (
    <>
      <PageHeader
        eyebrow={fa ? 'مدیریت فضاها' : 'Space management'}
        title={fa ? 'فضاهای باشگاه' : 'Club spaces'}
        subtitle={fa ? 'اطلاعات هر فضا در صفحه عمومی و رزرو اعضا استفاده می‌شود.' : 'Each space feeds the public details page and member booking.'}
        actions={
          <Button onClick={() => setEditing(blank())}>
            <Plus className="size-4" /> {fa ? 'فضای جدید' : 'New space'}
          </Button>
        }
      />

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {db.spaces.map((space) => {
          const category = CATEGORIES.find((c) => c.value === space.category);
          return (
            <Card key={space.id} className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Store className="size-4 text-teal" />
                    <span className="font-semibold">{fa ? space.nameFa : space.nameEn}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-white/40">
                    {category ? (fa ? category.fa : category.en) : space.category} · {space.slug}
                  </p>
                </div>
                <Badge tone={space.active ? 'lime' : 'muted'}>{space.active ? (fa ? 'فعال' : 'Active') : fa ? 'غیرفعال' : 'Inactive'}</Badge>
              </div>
              <p className="line-clamp-2 text-xs text-white/50">{fa ? space.summaryFa : space.summaryEn}</p>
              <div className="mt-auto flex items-center justify-between gap-2 text-[11px] text-white/40">
                <span>
                  {fa ? 'ظرفیت' : 'Capacity'} {space.capacity} · {fa ? 'پایه' : 'Base'} {space.basePrice.toLocaleString(fa ? 'fa-IR' : 'en-US')}
                </span>
                <Button size="sm" variant="outline" onClick={() => setEditing(space)}>
                  <Pencil className="size-3.5" /> {fa ? 'ویرایش' : 'Edit'}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={fa ? 'اطلاعات فضا' : 'Space details'} wide>
        {editing ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={fa ? 'نام فارسی' : 'Persian name'}>
              <Input value={editing.nameFa} onChange={(e) => setEditing({ ...editing, nameFa: e.target.value })} />
            </Field>
            <Field label={fa ? 'نام انگلیسی' : 'English name'}>
              <Input value={editing.nameEn} onChange={(e) => setEditing({ ...editing, nameEn: e.target.value })} />
            </Field>
            <Field label={fa ? 'شناسه آدرس' : 'Slug'}>
              <Input dir="ltr" value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} />
            </Field>
            <Field label={fa ? 'دسته' : 'Category'}>
              <Select value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value as SpaceCategory })}>
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {fa ? c.fa : c.en}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={fa ? 'ساعت کاری (فارسی)' : 'Hours (Persian)'}>
              <Input value={editing.hoursFa} onChange={(e) => setEditing({ ...editing, hoursFa: e.target.value })} />
            </Field>
            <Field label={fa ? 'ساعت کاری (انگلیسی)' : 'Hours (English)'}>
              <Input dir="ltr" value={editing.hoursEn} onChange={(e) => setEditing({ ...editing, hoursEn: e.target.value })} />
            </Field>
            <Field label={fa ? 'ظرفیت' : 'Capacity'}>
              <Input type="number" min={1} value={editing.capacity} onChange={(e) => setEditing({ ...editing, capacity: Number(e.target.value) })} />
            </Field>
            <Field label={fa ? 'قیمت پایه (تومان)' : 'Base price (Toman)'}>
              <Input type="number" min={0} value={editing.basePrice} onChange={(e) => setEditing({ ...editing, basePrice: Number(e.target.value) })} />
            </Field>
            <Field label={fa ? 'تراکم فعلی' : 'Occupancy'}>
              <Select value={editing.occupancy} onChange={(e) => setEditing({ ...editing, occupancy: e.target.value as ClubSpace['occupancy'] })}>
                <option value="low">{fa ? 'سبک' : 'Low'}</option>
                <option value="medium">{fa ? 'متوسط' : 'Medium'}</option>
                <option value="high">{fa ? 'سنگین' : 'High'}</option>
              </Select>
            </Field>
            <Field label={fa ? 'ترتیب نمایش' : 'Order'}>
              <Input type="number" value={editing.order} onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })} />
            </Field>
            <Field label={fa ? 'خلاصه فارسی' : 'Persian summary'} className="sm:col-span-2">
              <Input value={editing.summaryFa} onChange={(e) => setEditing({ ...editing, summaryFa: e.target.value })} />
            </Field>
            <Field label={fa ? 'خلاصه انگلیسی' : 'English summary'} className="sm:col-span-2">
              <Input dir="ltr" value={editing.summaryEn} onChange={(e) => setEditing({ ...editing, summaryEn: e.target.value })} />
            </Field>
            <Field label={fa ? 'توضیح فارسی' : 'Persian description'} className="sm:col-span-2">
              <Textarea value={editing.descriptionFa} onChange={(e) => setEditing({ ...editing, descriptionFa: e.target.value })} />
            </Field>
            <Field label={fa ? 'توضیح انگلیسی' : 'English description'} className="sm:col-span-2">
              <Textarea dir="ltr" value={editing.descriptionEn} onChange={(e) => setEditing({ ...editing, descriptionEn: e.target.value })} />
            </Field>
            <Field label={fa ? 'تصاویر (هر خط یک آدرس)' : 'Images (one URL per line)'} className="sm:col-span-2">
              <Textarea
                dir="ltr"
                value={editing.images.join('\n')}
                onChange={(e) => setEditing({ ...editing, images: e.target.value.split('\n').map((v) => v.trim()).filter(Boolean) })}
              />
            </Field>
            <Field label={fa ? 'امکانات فارسی (هر خط یک مورد)' : 'Amenities FA (one per line)'}>
              <Textarea value={editing.amenitiesFa.join('\n')} onChange={(e) => setEditing({ ...editing, amenitiesFa: e.target.value.split('\n').filter(Boolean) })} />
            </Field>
            <Field label={fa ? 'امکانات انگلیسی' : 'Amenities EN'}>
              <Textarea dir="ltr" value={editing.amenitiesEn.join('\n')} onChange={(e) => setEditing({ ...editing, amenitiesEn: e.target.value.split('\n').filter(Boolean) })} />
            </Field>
            <Field label={fa ? 'قوانین فارسی' : 'Rules FA'}>
              <Textarea value={editing.rulesFa.join('\n')} onChange={(e) => setEditing({ ...editing, rulesFa: e.target.value.split('\n').filter(Boolean) })} />
            </Field>
            <Field label={fa ? 'قوانین انگلیسی' : 'Rules EN'}>
              <Textarea dir="ltr" value={editing.rulesEn.join('\n')} onChange={(e) => setEditing({ ...editing, rulesEn: e.target.value.split('\n').filter(Boolean) })} />
            </Field>
            <Field label={fa ? 'نحوه دسترسی فارسی' : 'Access FA'}>
              <Input value={editing.accessFa} onChange={(e) => setEditing({ ...editing, accessFa: e.target.value })} />
            </Field>
            <Field label={fa ? 'نحوه دسترسی انگلیسی' : 'Access EN'}>
              <Input dir="ltr" value={editing.accessEn} onChange={(e) => setEditing({ ...editing, accessEn: e.target.value })} />
            </Field>
            <label className="flex items-center gap-2 text-xs sm:col-span-2">
              <input
                type="checkbox"
                className="size-4 accent-lime"
                checked={editing.active}
                onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
              />
              {fa ? 'این فضا فعال و قابل رزرو باشد' : 'Space is active and bookable'}
            </label>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button variant="ghost" onClick={() => setEditing(null)}>
                {fa ? 'انصراف' : 'Cancel'}
              </Button>
              <Button onClick={save}>{fa ? 'ذخیره فضا' : 'Save space'}</Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
