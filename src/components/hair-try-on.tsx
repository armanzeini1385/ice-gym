import { useEffect, useRef, useState } from 'react';
import { Camera, Download, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui';

const COLORS = [
  { id: 'graphite', fa: 'گرافیتی', en: 'Graphite', hex: '#2b2b2b' },
  { id: 'chestnut', fa: 'بلوطی', en: 'Chestnut', hex: '#6b3f24' },
  { id: 'caramel', fa: 'کاراملی', en: 'Caramel', hex: '#a9683a' },
  { id: 'ash', fa: 'دودی', en: 'Ash', hex: '#8f8a84' },
  { id: 'burgundy', fa: 'زرشکی', en: 'Burgundy', hex: '#6d1f33' }
];

export function HairTryOn({ fa }: { fa: boolean }) {
  const [consent, setConsent] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [color, setColor] = useState(COLORS[0]);
  const [style, setStyle] = useState<'crop' | 'bob' | 'long'>('crop');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (photo) URL.revokeObjectURL(photo);
    };
  }, [photo]);

  const pick = (file?: File) => {
    if (!file) return;
    if (photo) URL.revokeObjectURL(photo);
    setPhoto(URL.createObjectURL(file));
  };

  const download = async () => {
    if (!photo) return;
    const img = new Image();
    img.src = photo;
    await new Promise((resolve) => {
      img.onload = resolve;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(img, 0, 0);
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height * 0.42);
    gradient.addColorStop(0, `${color.hex}cc`);
    gradient.addColorStop(1, `${color.hex}22`);
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = gradient;
    const curve =
      style === 'long'
        ? canvas.height * 0.55
        : style === 'bob'
          ? canvas.height * 0.38
          : canvas.height * 0.24;
    ctx.beginPath();
    ctx.ellipse(canvas.width / 2, canvas.height * 0.18, canvas.width * 0.32, curve / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `keivan-hair-${color.id}.png`;
    link.click();
  };

  if (!consent) {
    return (
      <div className="rounded-2xl border border-warn/20 bg-warn/5 p-4">
        <p className="text-xs font-semibold text-warn">{fa ? 'پروت زنده مو — پیش از شروع' : 'Live hair try-on — before you start'}</p>
        <p className="mt-1.5 text-[11px] leading-6 text-white/50">
          {fa
            ? 'عکس شما فقط در همین مرورگر پردازش می‌شود و به هیچ سروری ارسال نمی‌شود. با بستن صفحه یا حذف عکس، تصویر از بین می‌رود.'
            : 'Your photo is processed only in this browser and is never uploaded. Closing the page or deleting the photo removes it.'}
        </p>
        <label className="mt-3 flex items-start gap-2 text-[11px] text-white/65">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 accent-lime" />
          {fa ? 'رضایت می‌دهم عکسم فقط به‌صورت محلی برای پیش‌نمایش استفاده شود.' : 'I consent to my photo being used locally for preview only.'}
        </label>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-ink-950">
        {photo ? (
          <>
            <img src={photo} alt="preview" className="max-h-[360px] w-full object-cover" />
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[42%] mix-blend-multiply"
              style={{
                background: `linear-gradient(to bottom, ${color.hex}cc, ${color.hex}00)`,
                clipPath:
                  style === 'crop'
                    ? 'ellipse(46% 26% at 50% 18%)'
                    : style === 'bob'
                      ? 'ellipse(48% 38% at 50% 22%)'
                      : 'ellipse(50% 55% at 50% 30%)'
              }}
            />
          </>
        ) : (
          <button
            onClick={() => inputRef.current?.click()}
            className="flex h-56 w-full flex-col items-center justify-center gap-2 text-white/40"
          >
            <Camera className="size-7" />
            <span className="text-xs">{fa ? 'عکس بگیرید یا بارگذاری کنید' : 'Take or upload a photo'}</span>
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture="user"
          className="hidden"
          onChange={(e) => pick(e.target.files?.[0])}
        />
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {COLORS.map((c) => (
          <button
            key={c.id}
            onClick={() => setColor(c)}
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10px] transition ${
              color.id === c.id ? 'border-lime/50 text-white' : 'border-white/10 text-white/50'
            }`}
          >
            <span className="size-3 rounded-full" style={{ background: c.hex }} />
            {fa ? c.fa : c.en}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {([
          { id: 'crop', fa: 'کوتاه', en: 'Crop' },
          { id: 'bob', fa: 'باب', en: 'Bob' },
          { id: 'long', fa: 'بلند', en: 'Long' }
        ] as const).map((s) => (
          <button
            key={s.id}
            onClick={() => setStyle(s.id)}
            className={`rounded-lg border px-3 py-1.5 text-[10px] ${
              style === s.id ? 'border-lime/40 bg-lime/10 text-lime' : 'border-white/10 text-white/50'
            }`}
          >
            {fa ? s.fa : s.en}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => inputRef.current?.click()}>
          <Camera className="size-4" /> {fa ? 'تغییر عکس' : 'Change photo'}
        </Button>
        <Button size="sm" onClick={download} disabled={!photo}>
          <Download className="size-4" /> {fa ? 'دانلود پیش‌نمایش' : 'Download preview'}
        </Button>
        <Button
          size="sm"
          variant="danger"
          onClick={() => {
            if (photo) URL.revokeObjectURL(photo);
            setPhoto(null);
          }}
          disabled={!photo}
        >
          <Trash2 className="size-4" /> {fa ? 'حذف عکس' : 'Delete photo'}
        </Button>
      </div>
      <p className="text-[10px] leading-5 text-white/30">
        {fa
          ? 'این پیش‌نمایش محلی و تقریبی است؛ مدل هوش مصنوعی بیرونی فراخوانی نمی‌شود.'
          : 'This is a local approximate preview; no external AI model is called.'}
      </p>
    </div>
  );
}
