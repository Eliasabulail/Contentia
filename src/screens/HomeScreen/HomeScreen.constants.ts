export const HOME_COPY = {
  en: { dir: "ltr", badge: "Headless CMS - English + Arabic, first-class", h1: "Model content once. Publish it everywhere, in both languages.", sub: "Contentia gives your team a structured studio, safe draft/publish workflow, visual page building, and a fast delivery API - without the enterprise price tag.", cta: "Start free", demo: "Try the demo studio", features: "Everything a modern content team needs", pricing: "Simple pricing", perSeat: "/ seat / month", note: "Billing via Paddle is being wired - plans are not charged yet.", login: "Sign in" },
  ar: { dir: "rtl", badge: "نظام إدارة محتوى - الإنجليزية والعربية أولاً", h1: "نمذج المحتوى مرة واحدة. وانشره في كل مكان، باللغتين.", sub: "يمنح كونتينتيا فريقك استوديو منظماً وسير عمل آمناً للمسودات والنشر ومنشئ صفحات مرئياً وواجهة توصيل سريعة - دون أسعار الشركات الكبرى.", cta: "ابدأ مجاناً", demo: "جرّب الاستوديو التجريبي", features: "كل ما يحتاجه فريق محتوى حديث", pricing: "أسعار بسيطة", perSeat: "/ مستخدم / شهر", note: "الدفع عبر Paddle قيد التوصيل - لا تُحتسب الخطط بعد.", login: "تسجيل الدخول" },
} as const;

export const HOME_FEATURES: [string, string][] = [
  ["Structured schemas", "Document types, references, validation and schema versioning - content as data, not HTML blobs."],
  ["Drafts that never leak", "Published snapshots are separate from drafts. The delivery API only ever serves published content."],
  ["Arabic RTL built in", "Per-field English/Arabic localization with fallback, and a fully RTL studio - not an afterthought."],
  ["Visual page builder", "Compose pages from registered sections with live responsive preview. No arbitrary HTML, ever."],
  ["Roles & audit", "Owner to viewer roles, server-side permission checks on every operation, full audit log."],
  ["API keys & webhooks", "Hashed, scoped, revocable delivery keys. HMAC-signed webhooks with retries via an outbox."],
];

export interface HomePlan {
  name: string;
  price: string;
  blurb: string;
  items: string[];
  hot?: boolean;
}

export const HOME_PLANS: HomePlan[] = [
  { name: "Free", price: "$0", blurb: "For side projects", items: ["1 project", "3 seats", "10k documents", "EN + AR localization", "Community support"] },
  { name: "Pro", price: "$9", blurb: "For growing teams - under Sanity's $15/seat", items: ["Unlimited projects", "Visual builder + scheduling", "Webhooks & audit log", "100k documents", "Priority support"], hot: true },
  { name: "Business", price: "$99", blurb: "Per project - a third of Contentful Lite ($300)", items: ["Everything in Pro", "SSO & custom roles (roadmap)", "1M API calls included", "99.9% uptime SLA (roadmap)"] },
];

export const HOME_PREVIEW_NAV = ["Content", "Page builder", "Media", "Schemas", "API keys"];

export const HOME_PREVIEW_DOCS: [string, string, string][] = [
  ["Welcome to Contentia", "مرحباً بكم في كونتينتيا", "Published"],
  ["Pricing announcement", "إعلان الأسعار", "Draft"],
  ["Home page", "الصفحة الرئيسية", "Published"],
];
