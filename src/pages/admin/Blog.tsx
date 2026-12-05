import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Eye, Newspaper, Pencil, Plus, Send, Trash2 } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { currentUser } from '@/lib/selectors';
import { useUi } from '@/stores/ui';
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, Tabs, Textarea } from '@/components/ui';
import type { BlogPost } from '@/types';
import { nowIso } from '@/lib/utils';

const CATEGORIES: { value: BlogPost['category']; fa: string; en: string }[] = [
  { value: 'workout', fa: 'تمرین', en: 'Workout' },
  { value: 'nutrition', fa: 'تغذیه', en: 'Nutrition' },
  { value: 'recovery', fa: 'ریکاوری', en: 'Recovery' },
  { value: 'club', fa: 'باشگاه', en: 'Club' },
  { value: 'beauty', fa: 'زیبایی', en: 'Beauty' },
  { value: 'pool', fa: 'استخر', en: 'Pool' }
];

function blank(authorId: string): BlogPost {
  return {
    id: `post-${Date.now()}`,
    slug: '',
    titleFa: '',
    titleEn: '',
    excerptFa: '',
    excerptEn: '',
    contentFa: [],
    contentEn: [],
    category: 'workout',
    tagsFa: [],
    tagsEn: [],
    cover: '',
    authorId,
    readingMin: 3,
    status: 'draft',
    updatedAt: nowIso(),
    views: 0
  };
}

export default function AdminBlog() {
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const me = currentUser(db);
  const toast = useUi((s) => s.toast);
  const saveBlogPost = useDatabase((s) => s.saveBlogPost);
  const deleteBlogPost = useDatabase((s) => s.deleteBlogPost);
  const [tab, setTab] = useState<'all' | 'published' | 'draft'>('all');
  const [editing, setEditing] = useState<BlogPost | null>(null);

  const rows = useMemo(() => {
    const sorted = [...db.blogPosts].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return tab === 'all' ? sorted : sorted.filter((p) => p.status === tab);
  }, [db.blogPosts, tab]);

  const save = (publish = false) => {
    if (!editing) return;
    if (!editing.titleFa.trim() || !editing.slug.trim()) {
      toast(fa ? 'عنوان فارسی و شناسه آدرس الزامی است.' : 'Persian title and slug are required.', 'error');
      return;
    }
    const status = publish ? 'published' : editing.status;
    const words = editing.contentFa.join(' ').split(/\s+/).filter(Boolean).length;
    saveBlogPost(
      {
        ...editing,
        status,
        readingMin: Math.max(1, Math.ceil(words / 200)),
        publishedAt: status === 'published' ? editing.publishedAt ?? nowIso() : editing.publishedAt,
        updatedAt: nowIso()
      },
      me?.id ?? 'u-admin'
    );
    toast(publish ? (fa ? 'مقاله منتشر شد.' : 'Post published.') : fa ? 'پیش‌نویس ذخیره شد.' : 'Draft saved.');
    setEditing(null);
  };

  return (
    <>
      <PageHeader
        eyebrow={fa ? 'مدیریت محتوا' : 'Content management'}
        title={fa ? 'وبلاگ باشگاه' : 'Club blog'}
        subtitle={fa ? 'نوشتن، پیش‌نویس و انتشار مقالات واقعی با ساختار سئو.' : 'Write, draft and publish real articles with SEO structure.'}
        actions={
          <Button onClick={() => setEditing(blank(me?.id ?? 'u-admin'))}>
            <Plus className="size-4" /> {fa ? 'مقاله جدید' : 'New article'}
          </Button>
        }
      />

      <Tabs
        className="mb-4"
        value={tab}
        onChange={(key) => setTab(key as 'all' | 'published' | 'draft')}
        tabs={[
          { key: 'all', label: fa ? 'همه' : 'All', count: db.blogPosts.length },
          { key: 'published', label: fa ? 'منتشرشده' : 'Published', count: db.blogPosts.filter((p) => p.status === 'published').length },
          { key: 'draft', label: fa ? 'پیش‌نویس' : 'Drafts', count: db.blogPosts.filter((p) => p.status === 'draft').length }
        ]}
      />

      {rows.length ? (
        <div className="space-y-2">
          {rows.map((post) => (
            <Card key={post.id} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Newspaper className="size-4 text-teal" />
                  <span className="truncate font-semibold">{fa ? post.titleFa : post.titleEn}</span>
                  <Badge tone={post.status === 'published' ? 'lime' : 'amber'}>
                    {post.status === 'published' ? (fa ? 'منتشرشده' : 'Published') : fa ? 'پیش‌نویس' : 'Draft'}
                  </Badge>
                  <Badge tone="neutral">{CATEGORIES.find((c) => c.value === post.category)?.[fa ? 'fa' : 'en']}</Badge>
                </div>
                <p className="mt-1 text-[11px] text-white/40">
                  /blog/{post.slug} · {post.readingMin} {fa ? 'دقیقه مطالعه' : 'min read'} · {post.views} {fa ? 'بازدید' : 'views'}
                </p>
              </div>
              <div className="flex flex-wrap gap-1">
                <Button size="sm" variant="ghost" onClick={() => setEditing(post)}>
                  <Pencil className="size-3.5" /> {fa ? 'ویرایش' : 'Edit'}
                </Button>
                {post.status === 'draft' ? (
                  <Button
                    size="sm"
                    onClick={() => {
                      saveBlogPost({ ...post, status: 'published', publishedAt: nowIso(), updatedAt: nowIso() }, me?.id ?? 'u-admin');
                      toast(fa ? 'مقاله منتشر شد.' : 'Post published.');
                    }}
                  >
                    <Send className="size-3.5" /> {fa ? 'انتشار' : 'Publish'}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      saveBlogPost({ ...post, status: 'draft', updatedAt: nowIso() }, me?.id ?? 'u-admin');
                      toast(fa ? 'به پیش‌نویس برگشت.' : 'Moved to draft.');
                    }}
                  >
                    {fa ? 'لغو انتشار' : 'Unpublish'}
                  </Button>
                )}
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => {
                    deleteBlogPost(post.id, me?.id ?? 'u-admin');
                    toast(fa ? 'مقاله حذف شد.' : 'Post deleted.');
                  }}
                  aria-label="delete"
                >
                  <Trash2 className="size-4 text-coral" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState icon={<Newspaper className="size-6" />} title={fa ? 'مقاله‌ای نیست' : 'No articles yet'} />
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={fa ? 'ویرایش مقاله' : 'Edit article'} wide>
        {editing ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={fa ? 'عنوان فارسی' : 'Persian title'} className="sm:col-span-2">
              <Input value={editing.titleFa} onChange={(e) => setEditing({ ...editing, titleFa: e.target.value })} />
            </Field>
            <Field label={fa ? 'عنوان انگلیسی' : 'English title'} className="sm:col-span-2">
              <Input dir="ltr" value={editing.titleEn} onChange={(e) => setEditing({ ...editing, titleEn: e.target.value })} />
            </Field>
            <Field label={fa ? 'شناسه آدرس' : 'Slug'}>
              <Input dir="ltr" value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} />
            </Field>
            <Field label={fa ? 'دسته' : 'Category'}>
              <Select value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value as BlogPost['category'] })}>
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {fa ? c.fa : c.en}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={fa ? 'خلاصه فارسی' : 'Persian excerpt'} className="sm:col-span-2">
              <Textarea value={editing.excerptFa} onChange={(e) => setEditing({ ...editing, excerptFa: e.target.value })} />
            </Field>
            <Field label={fa ? 'خلاصه انگلیسی' : 'English excerpt'} className="sm:col-span-2">
              <Textarea dir="ltr" value={editing.excerptEn} onChange={(e) => setEditing({ ...editing, excerptEn: e.target.value })} />
            </Field>
            <Field label={fa ? 'متن فارسی (هر پاراگراف یک خط)' : 'Persian body (one paragraph per line)'} className="sm:col-span-2">
              <Textarea
                className="min-h-40"
                value={editing.contentFa.join('\n')}
                onChange={(e) => setEditing({ ...editing, contentFa: e.target.value.split('\n').map((v) => v.trim()).filter(Boolean) })}
              />
            </Field>
            <Field label={fa ? 'متن انگلیسی' : 'English body'} className="sm:col-span-2">
              <Textarea
                dir="ltr"
                className="min-h-40"
                value={editing.contentEn.join('\n')}
                onChange={(e) => setEditing({ ...editing, contentEn: e.target.value.split('\n').map((v) => v.trim()).filter(Boolean) })}
              />
            </Field>
            <Field label={fa ? 'برچسب‌های فارسی' : 'Persian tags'}>
              <Input value={editing.tagsFa.join('، ')} onChange={(e) => setEditing({ ...editing, tagsFa: e.target.value.split('،').map((v) => v.trim()).filter(Boolean) })} />
            </Field>
            <Field label={fa ? 'برچسب‌های انگلیسی' : 'English tags'}>
              <Input dir="ltr" value={editing.tagsEn.join(', ')} onChange={(e) => setEditing({ ...editing, tagsEn: e.target.value.split(',').map((v) => v.trim()).filter(Boolean) })} />
            </Field>
            <Field label={fa ? 'آدرس تصویر جلد' : 'Cover image URL'} className="sm:col-span-2">
              <Input dir="ltr" value={editing.cover} onChange={(e) => setEditing({ ...editing, cover: e.target.value })} />
            </Field>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button variant="ghost" onClick={() => setEditing(null)}>
                {fa ? 'انصراف' : 'Cancel'}
              </Button>
              <Button variant="outline" onClick={() => save(false)}>
                <Eye className="size-4" /> {fa ? 'ذخیره پیش‌نویس' : 'Save draft'}
              </Button>
              <Button onClick={() => save(true)}>
                <Send className="size-4" /> {fa ? 'انتشار' : 'Publish'}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
