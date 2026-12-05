import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ExternalLink, Pencil, Plus, QrCode, Search, Trash2 } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { uid } from '@/lib/utils';
import { Badge, Button, Card, Input, Modal, PageHeader, Textarea } from '@/components/ui';
import type { Equipment } from '@/types';

const emptyEquipment = (): Equipment => ({
  id: '',
  slug: '',
  nameFa: '',
  nameEn: '',
  categoryFa: 'دستگاه',
  categoryEn: 'Machine',
  musclesFa: [],
  musclesEn: [],
  howFa: [],
  howEn: [],
  mistakesFa: [],
  mistakesEn: [],
  alternatives: [],
  image: ''
});

export default function AdminEquipment() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const saveEquipment = useDatabase((s) => s.saveEquipment);
  const deleteEquipment = useDatabase((s) => s.deleteEquipment);

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Equipment>(emptyEquipment());
  const [lines, setLines] = useState({ muscles: '', how: '', mistakes: '', alternatives: '' });
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const equipment = useMemo(
    () =>
      db.equipment.filter((item) =>
        !query.trim()
          ? true
          : `${item.nameFa} ${item.nameEn} ${item.categoryFa} ${item.slug}`.toLowerCase().includes(query.trim().toLowerCase())
      ),
    [db.equipment, query]
  );

  const openNew = () => {
    setForm(emptyEquipment());
    setLines({ muscles: '', how: '', mistakes: '', alternatives: '' });
    setOpen(true);
  };

  const openEdit = (item: Equipment) => {
    setForm({ ...item });
    setLines({
      muscles: item.musclesFa.join('، '),
      how: item.howFa.join('\n'),
      mistakes: item.mistakesFa.join('\n'),
      alternatives: item.alternatives.join(', ')
    });
    setOpen(true);
  };

  const submit = () => {
    if (!form.nameFa.trim() || !form.slug.trim()) {
      toast(fa ? 'نام و اسلاگ الزامی است.' : 'Name and slug are required.', 'error');
      return;
    }
    const splitLines = (value: string) => value.split('\n').map((line) => line.trim()).filter(Boolean);
    saveEquipment({
      ...form,
      id: form.id || uid('eq'),
      nameEn: form.nameEn || form.nameFa,
      musclesFa: lines.muscles.split(/[,،]/).map((item) => item.trim()).filter(Boolean),
      musclesEn: lines.muscles.split(/[,،]/).map((item) => item.trim()).filter(Boolean),
      howFa: splitLines(lines.how),
      howEn: splitLines(lines.how),
      mistakesFa: splitLines(lines.mistakes),
      mistakesEn: splitLines(lines.mistakes),
      alternatives: lines.alternatives.split(/[,،]/).map((item) => item.trim()).filter(Boolean)
    });
    toast(t('admin.equipmentAdded'), 'success');
    setOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('admin.equipmentTitle')}
        subtitle={fa ? 'هر دستگاه یک صفحه راهنما با QR اختصاصی دارد.' : 'Every machine has a guide page with its own QR code.'}
        action={
          <Button size="sm" onClick={openNew}>
            <Plus className="size-4" /> {t('admin.addEquipment')}
          </Button>
        }
      />

      <div className="relative w-full sm:w-72">
        <Search className="absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-white/25" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('admin.searchPlaceholder')} className="h-9 pr-9 text-xs" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {equipment.map((item) => (
          <Card key={item.id} className="space-y-3">
            <div className="flex items-start gap-3">
              {item.image ? (
                <img src={item.image} alt={item.nameFa} className="size-16 rounded-xl object-cover" />
              ) : (
                <span className="grid size-16 place-items-center rounded-xl bg-white/5 text-white/20">
                  <QrCode className="size-6" />
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white/80">{fa ? item.nameFa : item.nameEn}</p>
                <p className="text-[10px] text-white/35">{fa ? item.categoryFa : item.categoryEn}</p>
                <p className="mt-0.5 text-[9px] text-white/25" dir="ltr">/q/{item.slug}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              {(fa ? item.musclesFa : item.musclesEn).slice(0, 3).map((muscle) => (
                <Badge key={muscle} tone="neutral">{muscle}</Badge>
              ))}
            </div>
            <div className="flex gap-1.5">
              <Link to={`/q/${item.slug}`} className="flex-1">
                <Button size="sm" variant="outline" className="w-full">
                  <ExternalLink className="size-3.5" /> {fa ? 'صفحه راهنما' : 'Guide page'}
                </Button>
              </Link>
              <Button size="sm" variant="ghost" onClick={() => openEdit(item)}>
                <Pencil className="size-3.5" />
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setDeleteId(item.id)}>
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          </Card>
        ))}
        {equipment.length === 0 && <Card className="py-12 text-center text-xs text-white/35 sm:col-span-2 xl:col-span-3">{t('admin.noData')}</Card>}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={form.id ? (fa ? 'ویرایش دستگاه' : 'Edit equipment') : t('admin.addEquipment')} wide>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-[11px] text-white/50">
            {fa ? 'نام' : 'Name'}
            <Input className="mt-1" value={form.nameFa} onChange={(e) => setForm({ ...form, nameFa: e.target.value })} />
          </label>
          <label className="text-[11px] text-white/50">
            {fa ? 'نام انگلیسی' : 'English name'}
            <Input className="mt-1" dir="ltr" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
          </label>
          <label className="text-[11px] text-white/50">
            {fa ? 'اسلاگ صفحه' : 'Page slug'}
            <Input className="mt-1" dir="ltr" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.replace(/\s+/g, '-') })} />
          </label>
          <label className="text-[11px] text-white/50">
            {fa ? 'دسته' : 'Category'}
            <Input className="mt-1" value={form.categoryFa} onChange={(e) => setForm({ ...form, categoryFa: e.target.value, categoryEn: e.target.value })} />
          </label>
          <label className="text-[11px] text-white/50">
            {fa ? 'تصویر (مسیر)' : 'Image path'}
            <Input className="mt-1" dir="ltr" value={form.image ?? ''} onChange={(e) => setForm({ ...form, image: e.target.value })} />
          </label>
          <label className="text-[11px] text-white/50">
            {fa ? 'عضلات (با ویرگول)' : 'Muscles (comma separated)'}
            <Input className="mt-1" value={lines.muscles} onChange={(e) => setLines({ ...lines, muscles: e.target.value })} />
          </label>
          <label className="text-[11px] text-white/50 sm:col-span-2">
            {fa ? 'روش استفاده (هر خط یک مرحله)' : 'How to use (one step per line)'}
            <Textarea className="mt-1" rows={3} value={lines.how} onChange={(e) => setLines({ ...lines, how: e.target.value })} />
          </label>
          <label className="text-[11px] text-white/50 sm:col-span-2">
            {fa ? 'اشتباهات رایج (هر خط یک مورد)' : 'Common mistakes (one per line)'}
            <Textarea className="mt-1" rows={3} value={lines.mistakes} onChange={(e) => setLines({ ...lines, mistakes: e.target.value })} />
          </label>
          <label className="text-[11px] text-white/50 sm:col-span-2">
            {fa ? 'حرکت‌های جایگزین (با ویرگول)' : 'Alternatives (comma separated)'}
            <Input className="mt-1" value={lines.alternatives} onChange={(e) => setLines({ ...lines, alternatives: e.target.value })} />
          </label>
        </div>
        <div className="mt-4 flex gap-2">
          <Button variant="ghost" className="flex-1" onClick={() => setOpen(false)}>{t('admin.cancel')}</Button>
          <Button className="flex-1" onClick={submit}>{t('admin.save')}</Button>
        </div>
      </Modal>

      <Modal open={Boolean(deleteId)} onClose={() => setDeleteId(null)} title={t('admin.equipmentTitle')}>
        <p className="text-xs text-white/55">{t('admin.deleteConfirm')}</p>
        <div className="mt-4 flex gap-2">
          <Button variant="ghost" className="flex-1" onClick={() => setDeleteId(null)}>{t('admin.cancel')}</Button>
          <Button
            variant="danger"
            className="flex-1"
            onClick={() => {
              if (deleteId) deleteEquipment(deleteId);
              setDeleteId(null);
              toast(fa ? 'دستگاه حذف شد' : 'Equipment deleted', 'success');
            }}
          >
            {t('admin.deleteMember')}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
