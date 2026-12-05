import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Camera, Download, Image as ImageIcon, ShieldCheck, Trash2, Timer, X } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { currentStreak, prCount, totalVolume } from '@/lib/gamification';
import { formatDateTime, formatNumber, toPersianDigits } from '@/lib/format';
import { nowIso, uid } from '@/lib/utils';
import { Badge, Button, Card, EmptyState, PageHeader } from '@/components/ui';
import { cn } from '@/lib/utils';

const FILTERS = [
  { id: 'neon', fa: 'نئون سبز', en: 'Neon green', tint: 'rgba(116,244,1,0.14)', border: '#74F401', hours: 24 },
  { id: 'forest', fa: 'سبز عمیق', en: 'Deep green', tint: 'rgba(2,71,20,0.35)', border: '#2CBE17', hours: 72 },
  { id: 'gold', fa: 'طلایی', en: 'Gold', tint: 'rgba(212,175,55,0.18)', border: '#d4af37', hours: 72 },
  { id: 'mono', fa: 'تک‌رنگ', en: 'Mono', tint: 'rgba(255,255,255,0.08)', border: '#e5e7eb', hours: 24 },
  { id: 'film', fa: 'فیلم قدیمی', en: 'Vintage film', tint: 'rgba(120,80,40,0.2)', border: '#c08552', hours: 168 }
] as const;

const brandMark = typeof Image === 'undefined' ? null : Object.assign(new Image(), { src: `${import.meta.env.BASE_URL}brand/k1-mark-192.png` });

export default function PhotoBoothPage() {
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const savePhotoBooth = useDatabase((s) => s.savePhotoBooth);
  const deletePhotoBooth = useDatabase((s) => s.deletePhotoBooth);

  const me = db.users.find((u) => u.id === db.currentUserId);
  const [filterId, setFilterId] = useState<(typeof FILTERS)[number]['id']>('neon');
  const [consent, setConsent] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [error, setError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(
    () => () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    },
    []
  );

  if (!me) return null;

  const metrics = {
    volumeKg: Math.round(totalVolume(db, me.id)),
    sessions: db.sessions.filter((s) => s.userId === me.id && s.status === 'completed').length,
    streak: currentStreak(db, me.id),
    records: prCount(db, me.id)
  };
  const activeFilter = FILTERS.find((f) => f.id === filterId) ?? FILTERS[0];
  const mySessions = db.photoBooth.filter((s) => s.userId === me.id).sort((a, b) => b.at.localeCompare(a.at));

  const startCamera = async () => {
    setError('');
    if (!consent) {
      setError(fa ? 'برای روشن‌کردن دوربین، رضایت لازم است.' : 'Consent is required to start the camera.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      streamRef.current = stream;
      setCameraOn(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch {
      setError(fa ? 'دسترسی به دوربین ممکن نشد.' : 'Camera access was not available.');
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOn(false);
  };

  const capture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    const size = Math.min(video.videoWidth, video.videoHeight);
    canvas.width = 900;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const sx = (video.videoWidth - size) / 2;
    const sy = (video.videoHeight - size) / 2;
    ctx.drawImage(video, sx, sy, size, size, 0, 0, 900, 900);

    const gradient = ctx.createLinearGradient(0, 650, 0, 900);
    gradient.addColorStop(0, 'rgba(11,18,14,0)');
    gradient.addColorStop(1, 'rgba(11,18,14,0.92)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 900, 900);

    if (filterId === 'mono') {
      ctx.globalCompositeOperation = 'saturation';
      ctx.fillStyle = `rgba(128,128,128,0.85)`;
      ctx.fillRect(0, 0, 900, 900);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.fillStyle = activeFilter.tint;
    ctx.fillRect(0, 0, 900, 900);

    ctx.strokeStyle = activeFilter.border;
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 872, 872);

    if (brandMark?.complete && brandMark.naturalWidth) {
      const markH = 116;
      ctx.drawImage(brandMark, 48, 900 - 48 - markH, (markH * brandMark.naturalWidth) / brandMark.naturalHeight, markH);
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px "Space Grotesk", Peyda, Vazirmatn, sans-serif';
    ctx.fillText('K1 GYM SPORT', 846, 790);
    ctx.font = '30px Peyda, Vazirmatn, sans-serif';
    ctx.fillStyle = activeFilter.border;
    ctx.fillText(fa ? activeFilter.fa : activeFilter.en, 846, 834);
    ctx.font = '26px Peyda, Vazirmatn, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const statLine = fa
      ? `${formatNumber(metrics.sessions, true)} جلسه · ${formatNumber(metrics.streak, true)} روز پیوسته · ${formatNumber(metrics.volumeKg, true)} کیلوگرم`
      : `${metrics.sessions} sessions · ${metrics.streak}-day streak · ${Math.round(metrics.volumeKg)} kg`;
    ctx.fillText(statLine, 846, 872);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    const session = {
      id: uid('pb'),
      userId: me.id,
      at: nowIso(),
      filterId,
      filterExpiresAt: new Date(Date.now() + activeFilter.hours * 3600000).toISOString(),
      consent: true,
      dataUrl,
      metrics
    };
    savePhotoBooth(session);
    toast(fa ? 'عکس در همین مرورگر ذخیره شد.' : 'Photo saved in this browser.', 'success');
  };

  const hoursLeft = (iso: string) => Math.max(0, (new Date(iso).getTime() - Date.now()) / 3600000);

  return (
    <div className="space-y-5">
      <PageHeader
        title={fa ? 'فتوبوت باشگاه' : 'Club photo booth'}
        subtitle={
          fa
            ? 'فیلترها و پردازش تصویر کاملاً محلی است؛ بدون رضایت شما هیچ تصویری به سرویس بیرونی ارسال نمی‌شود.'
            : 'Filters and processing are fully local; without your consent no image leaves this browser.'
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <Card className="space-y-3">
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black/60">
            {cameraOn ? (
              <video ref={videoRef} playsInline muted className="aspect-square w-full object-cover" />
            ) : (
              <div className="flex aspect-square w-full flex-col items-center justify-center gap-2 text-white/30">
                <Camera className="size-10" />
                <p className="text-[11px]">{fa ? 'دوربین خاموش است' : 'Camera is off'}</p>
              </div>
            )}
            {cameraOn ? (
              <div
                className="pointer-events-none absolute inset-0 border-[10px]"
                style={{ borderColor: activeFilter.border, backgroundColor: activeFilter.tint }}
              />
            ) : null}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-scrim/95 to-transparent p-4 text-on-scrim">
              <p className="k1-wordmark text-sm">K1 GYM SPORT</p>
              <p className="text-[10px]" style={{ color: activeFilter.border }}>
                {fa ? activeFilter.fa : activeFilter.en}
              </p>
              <p className="text-[9px] text-on-scrim/60">
                {fa
                  ? `${formatNumber(metrics.sessions, true)} جلسه · ${formatNumber(metrics.streak, true)} روز پیوسته`
                  : `${metrics.sessions} sessions · ${metrics.streak}-day streak`}
              </p>
            </div>
          </div>
          {error ? <p className="text-[11px] text-coral">{error}</p> : null}
          <div className="flex flex-wrap gap-2">
            {cameraOn ? (
              <>
                <Button onClick={capture}>
                  <Camera className="size-4" /> {fa ? 'ثبت عکس' : 'Capture'}
                </Button>
                <Button variant="ghost" onClick={stopCamera}>
                  <X className="size-4" /> {fa ? 'بستن دوربین' : 'Stop camera'}
                </Button>
              </>
            ) : (
              <Button onClick={startCamera}>
                <Camera className="size-4" /> {fa ? 'روشن‌کردن دوربین' : 'Start camera'}
              </Button>
            )}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="space-y-3">
            <p className="text-sm font-bold">{fa ? 'فیلترها' : 'Filters'}</p>
            <div className="grid grid-cols-2 gap-2">
              {FILTERS.map((filter) => (
                <button
                  key={filter.id}
                  onClick={() => setFilterId(filter.id)}
                  className={cn(
                    'rounded-xl border p-2 text-start text-[10px] transition',
                    filterId === filter.id ? 'border-lime/60 bg-lime/10 text-lime' : 'border-white/10 bg-white/[0.03] text-white/50'
                  )}
                >
                  <span className="block font-bold">{fa ? filter.fa : filter.en}</span>
                  <span className="mt-0.5 block text-[9px] text-white/30">
                    {formatNumber(filter.hours, fa)} {fa ? 'ساعت اعتبار' : 'h expiry'}
                  </span>
                </button>
              ))}
            </div>
          </Card>

          <Card className="space-y-2">
            <p className="flex items-center gap-2 text-sm font-bold">
              <ShieldCheck className="size-4 text-teal" /> {fa ? 'حریم خصوصی' : 'Privacy'}
            </p>
            <label className="flex items-start gap-2 text-[10px] leading-5 text-white/50">
              <input type="checkbox" className="mt-0.5" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>
                {fa
                  ? 'رضایت می‌دهم دوربین فقط برای همین عکس روشن شود و تصویر در حافظه همین مرورگر بماند.'
                  : 'I consent to the camera being used only for this photo; the image stays in this browser.'}
              </span>
            </label>
            <p className="text-[9px] leading-4 text-white/30">
              {fa
                ? 'اعتبار فیلتر پس از پایان شمارش معکوس منقضی می‌شود و عکس‌ها قابل حذف دستی هستند.'
                : 'Filters expire when the countdown ends; photos can be deleted manually.'}
            </p>
          </Card>
        </div>
      </div>

      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 text-sm font-bold">
            <ImageIcon className="size-4 text-lime" /> {fa ? 'گالری من' : 'My gallery'}
          </p>
          <Badge tone="teal">{formatNumber(mySessions.length, fa)}</Badge>
        </div>
        {mySessions.length === 0 ? (
          <EmptyState title={fa ? 'هنوز عکسی ثبت نشده است' : 'No photos yet'} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {mySessions.map((session) => {
              const filter = FILTERS.find((f) => f.id === session.filterId) ?? FILTERS[0];
              const left = hoursLeft(session.filterExpiresAt);
              return (
                <div key={session.id} className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
                  {session.dataUrl ? (
                    <img src={session.dataUrl} alt={fa ? 'عکس فتوبوت' : 'Photo booth image'} className="aspect-square w-full object-cover" />
                  ) : (
                    <div className="aspect-square" style={{ backgroundColor: filter.tint }} />
                  )}
                  <div className="space-y-1 p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold">{fa ? filter.fa : filter.en}</span>
                      <Badge tone={left > 0 ? 'lime' : 'coral'}>
                        {left > 0 ? `${formatNumber(Math.ceil(left), fa)} ${fa ? 'ساعت' : 'h'}` : fa ? 'منقضی' : 'Expired'}
                      </Badge>
                    </div>
                    <p className="text-[9px] text-white/30">{formatDateTime(session.at, fa ? 'fa' : 'en')}</p>
                    <div className="flex gap-1.5 pt-1">
                      {session.dataUrl ? (
                        <a
                          href={session.dataUrl}
                          download={`keivan-photo-${session.id}.jpg`}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-lime/15 py-1.5 text-[9px] font-bold text-lime"
                        >
                          <Download className="size-3" /> {fa ? 'دانلود' : 'Download'}
                        </a>
                      ) : null}
                      <button
                        onClick={() => {
                          deletePhotoBooth(session.id);
                          toast(fa ? 'عکس حذف شد.' : 'Photo deleted.', 'info');
                        }}
                        className="inline-flex items-center justify-center gap-1 rounded-lg bg-coral/10 px-2 py-1.5 text-[9px] font-bold text-coral"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <p className="flex items-center gap-1.5 text-[9px] text-white/25">
        <Timer className="size-3" />
        {fa ? 'فیلترهای ۲۴ ساعته، ۷۲ ساعته و ۷ روزه؛ شمارش معکوس در همین صفحه نمایش داده می‌شود.' : '24h, 72h and 7-day filters; the countdown is shown on this page.'}
      </p>
    </div>
  );
}
