import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  Database,
  Download,
  Globe,
  Info,
  LogOut,
  RefreshCw,
  Shield,
  Trash2,
  User
} from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { switchLanguage } from '@/i18n';
import { isSupabaseConfigured } from '@/lib/supabase';
import { downloadFile } from '@/lib/utils';
import { formatNumber, toPersianDigits } from '@/lib/format';
import { Avatar, Badge, Button, Card, Modal, PageHeader } from '@/components/ui';
import { cn } from '@/lib/utils';

export default function Settings() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const navigate = useNavigate();
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const logout = useDatabase((s) => s.logout);
  const resetDemo = useDatabase((s) => s.resetDemo);
  const eraseMember = useDatabase((s) => s.eraseMember);

  const me = db.users.find((u) => u.id === db.currentUserId);
  const [confirm, setConfirm] = useState<'reset' | 'delete' | null>(null);

  if (!me) return null;

  const exportData = () => {
    const { resetDemo: _r, ...state } = useDatabase.getState() as unknown as Record<string, unknown>;
    downloadFile(
      `keivan-data-${me.id}-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify({ user: me, exportedAt: new Date().toISOString(), state }, null, 2),
      'application/json'
    );
    toast(t('settings.dataExported'), 'success');
  };

  const services = [
    { name: t('settings.supabase'), ok: isSupabaseConfigured, icon: <Database className="size-4" /> },
    { name: t('settings.n8n'), ok: Boolean(import.meta.env.VITE_N8N_AI_WEBHOOK), icon: <RefreshCw className="size-4" /> },
    { name: t('settings.openai'), ok: Boolean(import.meta.env.VITE_OPENAI_PROXY_URL), icon: <Globe className="size-4" /> }
  ];

  const roleLabel =
    me.role === 'member'
      ? t('settings.member')
      : me.role === 'coach'
        ? t('settings.coachRole')
        : me.role === 'admin'
          ? t('settings.adminRole')
          : me.role;

  return (
    <div className="space-y-5">
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />

      <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <div className="space-y-4">
          <Card className="space-y-4">
            <div className="flex items-center gap-3">
              <Avatar name={fa ? me.nameFa : me.nameEn} size={52} />
              <div>
                <p className="text-sm font-bold">{fa ? me.nameFa : me.nameEn}</p>
                <p className="text-[11px] text-white/40">{me.email}</p>
                <div className="mt-1 flex gap-1.5">
                  <Badge tone="lime">{roleLabel}</Badge>
                  <Badge tone="neutral">{me.phone}</Badge>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-lg bg-white/5 p-2">
                <p className="text-white/35">{t('settings.signedInAs')}</p>
                <p className="mt-0.5 truncate text-white/70">{me.email}</p>
              </div>
              <div className="rounded-lg bg-white/5 p-2">
                <p className="text-white/35">ID</p>
                <p className="mt-0.5 truncate text-white/70" dir="ltr">{me.id}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Link to="/login" className="flex-1">
                <Button variant="outline" size="sm" className="w-full">
                  <User className="size-4" /> {t('settings.changeUser')}
                </Button>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                className="flex-1"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
              >
                <LogOut className="size-4" /> {t('settings.logout')}
              </Button>
            </div>
          </Card>

          <Card className="space-y-3">
            <p className="flex items-center gap-1.5 text-sm font-bold">
              <Globe className="size-4 text-lime" /> {t('settings.language')}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['fa', t('settings.persian'), 'فارسی'],
                  ['en', t('settings.english'), 'English']
                ] as const
              ).map(([code, label, native]) => (
                <button
                  key={code}
                  onClick={() => switchLanguage(code)}
                  className={cn(
                    'rounded-xl border p-2.5 text-center transition',
                    i18n.language === code ? 'border-lime/40 bg-lime/10 text-lime' : 'border-white/10 text-white/55'
                  )}
                >
                  <p className="text-xs font-bold">{label}</p>
                  <p className="text-[10px] opacity-60">{native}</p>
                </button>
              ))}
            </div>
            <p className="text-[10px] leading-5 text-white/30">
              {fa ? 'زبان انتخابی ذخیره می‌شود و جهت صفحه را تعیین می‌کند.' : 'The selected language is saved and controls page direction.'}
            </p>
          </Card>

          <Card className="space-y-3">
            <p className="flex items-center gap-1.5 text-sm font-bold">
              <Bell className="size-4 text-teal" /> {t('settings.notifications')}
            </p>
            <Link to="/app/notifications">
              <Button variant="outline" size="sm" className="w-full">
                {t('notifications.settings')}
              </Button>
            </Link>
            <p className="text-[10px] text-white/30">{t('settings.dataLocalNote')}</p>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="space-y-3">
            <p className="flex items-center gap-1.5 text-sm font-bold">
              <Shield className="size-4 text-warn" /> {t('settings.privacy')}
            </p>
            <p className="text-[11px] leading-5 text-white/45">{t('settings.dataLocalNote')}</p>
            <Button variant="outline" size="sm" className="w-full" onClick={exportData}>
              <Download className="size-4" /> {t('settings.exportData')}
            </Button>
            <Button variant="ghost" size="sm" className="w-full text-warn" onClick={() => setConfirm('reset')}>
              <RefreshCw className="size-4" /> {t('settings.resetDemo')}
            </Button>
            <Button variant="danger" size="sm" className="w-full" onClick={() => setConfirm('delete')}>
              <Trash2 className="size-4" /> {t('settings.deleteAccount')}
            </Button>
          </Card>

          <Card className="space-y-3">
            <p className="flex items-center gap-1.5 text-sm font-bold">
              <Database className="size-4 text-lime" /> {t('settings.connectedServices')}
            </p>
            {services.map((service) => (
              <div key={service.name} className="flex items-center justify-between rounded-lg bg-white/5 px-2.5 py-2 text-[11px]">
                <span className="flex items-center gap-2 text-white/60">{service.icon} {service.name}</span>
                <Badge tone={service.ok ? 'teal' : 'muted'}>
                  {service.ok ? t('settings.configured') : t('settings.notConfigured')}
                </Badge>
              </div>
            ))}
            <p className="text-[10px] leading-5 text-white/30" dir="auto">{t('settings.docsHint')}</p>
          </Card>

          <Card className="space-y-2">
            <p className="flex items-center gap-1.5 text-sm font-bold">
              <Info className="size-4 text-white/50" /> {t('settings.about')}
            </p>
            <div className="flex items-center justify-between text-[11px] text-white/45">
              <span>K1 GYM SPORT</span>
              <span dir="ltr">{t('settings.version')} 1.0.0</span>
            </div>
            <p className="text-[10px] leading-5 text-white/30">
              {fa
                ? 'مجموعه ورزشی کیوان، شیراز، صدرا — تلفن ۰۹۱۷۳۳۹۰۰۳۲'
                : 'Keivan Sports Complex, Sadra, Shiraz — +98 917 339 0032'}
            </p>
            <Link to="/" className="inline-block text-[11px] text-lime hover:underline">
              {t('settings.backToSite')} →
            </Link>
          </Card>
        </div>
      </div>

      <Modal
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm === 'reset' ? t('settings.resetDemo') : t('settings.deleteAccount')}
      >
        <div className="space-y-4">
          <p className="text-sm leading-6 text-white/65">
            {confirm === 'reset' ? t('settings.resetConfirm') : t('settings.deleteConfirm')}
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => setConfirm(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              onClick={() => {
                if (confirm === 'reset') {
                  resetDemo();
                  toast(t('settings.resetDone'), 'success');
                  setConfirm(null);
                  navigate('/login');
                } else {
                  eraseMember(me.id);
                  toast(t('settings.deleted'), 'info');
                  setConfirm(null);
                  logout();
                  navigate('/login');
                }
              }}
            >
              <Check className="size-4" /> {fa ? 'تأیید' : 'Confirm'}
            </Button>
          </div>
          {confirm === 'delete' && (
            <p className="text-[10px] leading-5 text-white/35">
              {fa
                ? 'پرداخت‌های مالی به‌صورت ناشناس حفظ می‌شوند تا حسابداری باشگاه مختل نشود.'
                : 'Financial payments are anonymized rather than deleted to preserve club accounting.'}
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
}
