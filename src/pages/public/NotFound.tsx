import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Compass } from 'lucide-react';
import { Logo } from '@/components/layout';
import { Button } from '@/components/ui';

export default function NotFound() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <div className="pointer-events-none absolute inset-0 -z-10 mesh" />
      <div className="mb-8"><Logo /></div>
      <p className="text-7xl font-extrabold text-lime/20">404</p>
      <Compass className="mt-2 text-lime" size={36} />
      <h1 className="mt-4 text-2xl font-extrabold">{t('notFound.title')}</h1>
      <p className="mt-2 max-w-sm text-sm text-white/40">{t('notFound.desc')}</p>
      <div className="mt-6 flex gap-2">
        <Link to="/"><Button variant="outline">{lang === 'fa' ? 'صفحه اصلی' : 'Home'}</Button></Link>
        <Link to="/login"><Button>{t('common.login')}</Button></Link>
      </div>
    </div>
  );
}
