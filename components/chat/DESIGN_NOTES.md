# Chat UI Kit (`components/chat/`) — Design Notes

لایهٔ UI چت مبتنی بر **React Aria (`react-aria-components`)** و **HeroUI v3** برای استفادهٔ آینده در `/lofi`، `/classroom` و `/mistakes` بدون تغییر در منطق بک‌اند یا دیتابیس.

## اصول معماری
- **بدون `@radix-ui/*` مستقیم** و بدون اجرای `shadcn init`.
- **بدون رنگ Hard-coded:** همهٔ رنگ‌ها از توکن‌های معنایی OKLCH موجود پروژه (`bg-surface`, `bg-surface-secondary`, `bg-accent`, `text-accent-foreground`, `text-foreground`, `text-muted`, `border-separator`, `bg-success`, `bg-danger`) خوانده می‌شوند.
- **RTL/LTR منطقی:** تراز پیام با `align="start" | "end"` (در فارسی: `start` راست برای دستیار/لوپی، `end` چپ برای کاربر). محتوای آلمانی از `dir="ltr"` مستقل همراه `fontFeatureSettings: "normal"` استفاده می‌کند.
- **اعداد هم‌عرض:** مدت پیوست‌ها و شمارندهٔ پرسشنامه با `.font-tabular`.
- **ایمنی اسکرول و لمس:** `touch-action: pan-y` و `overscroll-behavior-x: contain` روی `MessageScroller` و `data-no-drag` روی تمام عناصر تعاملی.
- **تم روشن/تاریک و کاهش حرکت:** همهٔ استایل‌های محلی (`chat-utilities.css`) از `var(--foreground)` / `var(--muted)` و `@media (prefers-reduced-motion: reduce)` تبعیت می‌کنند.

## منبع الگوها
همهٔ فایل‌ها به‌عنوان **adapted-equivalent** با لایسنس مفهومی MIT روی `react-aria-components` و `@heroui/react` (نسخهٔ `3.2.8`) ساخته شده‌اند:

| فایل | الگوی مرجع مفهومی | پریمی‌تیوهای HeroUI v3 / React Aria |
| --- | --- | --- |
| `chat-types.ts` | قرارداد محلی رجیستری چت | TypeScript types فقط |
| `cn.ts` | ابزار ادغام کلاس محلی | `clsx` (موجود در `package.json`) |
| `message-scroller.tsx` | shadcn/ui Chat `message-scroller` | `Button`, `ScrollShadow` |
| `message.tsx` | shadcn/ui Chat `message` | `Avatar` (`Avatar.Image`, `Avatar.Fallback`) |
| `bubble.tsx` | shadcn/ui Chat `bubble` | توکن‌های معنایی OKLCH |
| `attachment.tsx` | shadcn/ui Chat `attachment` | `Button` + `sanitizeAttachmentUrl` |
| `marker.tsx` | shadcn/ui Chat `marker` | توکن‌های معنایی OKLCH |
| `shimmer.tsx` | AI Elements `shimmer` | CSS keyframe محلی با reduced-motion |
| `prompt-input.tsx` | shadcn/ui Chat & AI Elements `prompt-input` | `Button` + IME-safe textarea |
| `suggestion.tsx` | AI Elements `suggestion` | `Button` |
| `questionnaire.tsx` | AI Elements `question` / shadcn/ui Chat | `RadioGroup`, `CheckboxGroup`, `TextField` + HeroUI `Button` |

## نقاط سفارشی‌سازی سریع
- **رنگ و گوشهٔ حباب‌ها:** `VARIANT_CLASSES` و `cornerClass` در `bubble.tsx`.
- **اسلات‌های کامپوزر:** `headerSlot` (برای `GermanCharBar` یا نوار ضبط صدا)، `leadingActions` و `trailingActions` در `prompt-input.tsx`.
- **اتصال به موتور نمره‌دهی واقعی:** `Questionnaire` هیچ کلید جواب سخت‌کدشده‌ای ندارد و صرفاً `onSubmit(answers)` و `state` را دریافت/ارسال می‌کند تا مستقیم به `grading.ts` / `POST /api/v1/attempts` متصل شود.
- **اتصال آینده به Generative UI:** `ChatPartRendererMap` در `chat-types.ts` امکان سوار کردن رندررهای سفارشی (مثل `@openuidev/react-lang`) را بدون بازنویسی کامپوننت‌ها فراهم می‌کند.
