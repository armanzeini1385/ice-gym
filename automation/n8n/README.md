# KEIVAN FITNESS — n8n Workflows

48 گردش‌کار آمادهٔ Import در n8n. هیچ کلید یا رمزی داخل فایل‌های JSON نیست.

## پیش‌نیازها (سمت سرور)

- `KEIVAN_API_BASE` — آدرس سرویس برنامه (بدون اسلش پایانی)
- `SUPABASE_URL` و `SUPABASE_SERVICE_ROLE_KEY` — فقط روی سرور n8n
- `N8N_ENCRYPTION_KEY` — برای رمزنگاری Credentialها

## Import

1. n8n → Workflows → **Import from File**
2. فایل‌های `WF-001…WF-048` را وارد کنید.
3. برای هر گردش‌کار، Credential واقعی را در خود n8n بسازید (هیچ Credentialای در JSON نیست).
4. متغیرهای محیطی را در `docker-compose` یا Environment n8n تنظیم کنید.
5. گردش‌کار **WF-048** را در Settings → Error Workflow سایر گردش‌کارها انتخاب کنید.

## قرارداد API

هر گردش‌کار یک درخواست `POST {KEIVAN_API_BASE}/automation/{slug}` می‌فرستد:

```json
{
  "workflowId": "WF-001",
  "trigger": "webhook",
  "idempotencyKey": "…",
  "source": "n8n:WF-001",
  "agentCode": "onboarding_coach",
  "payload": { }
}
```

پاسخ باید حداقل `{ "ok": true }` باشد. سرویس برنامه باید کلید `idempotencyKey` را برای جلوگیری از اجرای تکراری ذخیره کند.

## رفتار خطا

- هر فراخوانی سه بار با فاصلهٔ ۵ ثانیه تلاش می‌شود.
- خروجی خطا به گره «Raise error» می‌رود و اجرا را ناموفق می‌کند.
- در صورت تنظیم Error Workflow، `WF-048` اجرا و خطا برای مدیر ثبت می‌شود.

## نکتهٔ صداقت فنی

این فایل‌ها لایهٔ اتوماسیون هستند. در حالت نمایشی محلی، سرویس API سمت سرور اجرا نمی‌شود؛ بنابراین اجرای واقعی این گردش‌کارها به استقرار سرویس و تنظیم متغیرهای بالا نیاز دارد. وضعیت هر گردش‌کار در صفحهٔ «اتوماسیون» پنل مدیر نمایش داده می‌شود.
