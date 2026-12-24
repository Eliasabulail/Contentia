import Link from "next/link";
import { Logo } from "@/components/Logo";
import { brand } from "@/lib/brand";

const copy = {
  en: { dir: "ltr", badge: "Headless CMS - English + Arabic, first-class", h1: "Model content once. Publish it everywhere, in both languages.", sub: "Contentia gives your team a structured studio, safe draft/publish workflow, visual page building, and a fast delivery API - without the enterprise price tag.", cta: "Start free", demo: "Try the demo studio", features: "Everything a modern content team needs", pricing: "Simple pricing", perSeat: "/ seat / month", note: "Billing via Paddle is being wired - plans are not charged yet.", login: "Sign in" },
  ar: { dir: "rtl", badge: "نظام إدارة محتوى - الإنجليزية والعربية أولاً", h1: "نمذج المحتوى مرة واحدة. وانشره في كل مكان، باللغتين.", sub: "يمنح كونتينتيا فريقك استوديو منظماً وسير عمل آمناً للمسودات والنشر ومنشئ صفحات مرئياً وواجهة توصيل سريعة - دون أسعار الشركات الكبرى.", cta: "ابدأ مجاناً", demo: "جرّب الاستوديو التجريبي", features: "كل ما يحتاجه فريق محتوى حديث", pricing: "أسعار بسيطة", perSeat: "/ مستخدم / شهر", note: "الدفع عبر Paddle قيد التوصيل - لا تُحتسب الخطط بعد.", login: "تسجيل الدخول" },
} as const;
const features = [
  ["Structured schemas", "Document types, references, validation and schema versioning - content as data, not HTML blobs."],
  ["Drafts that never leak", "Published snapshots are separate from drafts. The delivery API only ever serves published content."],
  ["Arabic RTL built in", "Per-field English/Arabic localization with fallback, and a fully RTL studio - not an afterthought."],
  ["Visual page builder", "Compose pages from registered sections with live responsive preview. No arbitrary HTML, ever."],
  ["Roles & audit", "Owner to viewer roles, server-side permission checks on every operation, full audit log."],
  ["API keys & webhooks", "Hashed, scoped, revocable delivery keys. HMAC-signed webhooks with retries via an outbox."],
];
const plans = [
  { name: "Free", price: "$0", blurb: "For side projects", items: ["1 project", "3 seats", "10k documents", "EN + AR localization", "Community support"] },
  { name: "Pro", price: "$9", blurb: "For growing teams - under Sanity's $15/seat", items: ["Unlimited projects", "Visual builder + scheduling", "Webhooks & audit log", "100k documents", "Priority support"], hot: true },
  { name: "Business", price: "$99", blurb: "Per project - a third of Contentful Lite ($300)", items: ["Everything in Pro", "SSO & custom roles (roadmap)", "1M API calls included", "99.9% uptime SLA (roadmap)"] },
];

export default async function Home({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const lang = (await searchParams).lang === "ar" ? "ar" : "en";
  const c = copy[lang];
  return (
    <div dir={c.dir} className="min-h-screen bg-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Logo />
        <nav className="flex items-center gap-3 text-sm font-semibold">
          <Link className="text-slate-600 hover:text-slate-900" href={lang === "ar" ? "/" : "/?lang=ar"}>{lang === "ar" ? "English" : "العربية"}</Link>
          <Link className="text-slate-600 hover:text-slate-900" href="/login">{c.login}</Link>
          <Link className="btn" href="/signup">{c.cta}</Link>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-6">
        <section className="py-16 text-center">
          <span className="rounded-full bg-brand-50 px-4 py-1 text-xs font-bold text-brand-700">{c.badge}</span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-black tracking-tight sm:text-5xl">{c.h1}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">{c.sub}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link className="btn px-6 py-3 text-base" href="/signup">{c.cta}</Link>
            <Link className="btn-ghost px-6 py-3 text-base" href="/login">{c.demo}</Link>
          </div>
          <div className="mx-auto mt-14 max-w-4xl overflow-hidden rounded-2xl border border-slate-200 shadow-xl" dir="ltr">
            <div className="flex items-center gap-2 bg-slate-900 px-4 py-3 text-start text-xs text-slate-300"><span className="h-3 w-3 rounded-full bg-red-400" /><span className="h-3 w-3 rounded-full bg-amber-400" /><span className="h-3 w-3 rounded-full bg-green-400" /><span className="ms-3 font-mono">studio.{brand.domain}</span></div>
            <div className="grid text-start sm:grid-cols-[180px_1fr]">
              <div className="bg-slate-900 p-4 text-sm text-slate-300"><p className="font-bold text-white">{brand.name} Studio</p><p className="mt-4 rounded-lg bg-brand-600 px-3 py-2 text-white">Content</p><p className="px-3 py-2">Page builder</p><p className="px-3 py-2">Media</p><p className="px-3 py-2">Schemas</p><p className="px-3 py-2">API keys</p></div>
              <div className="space-y-3 bg-slate-50 p-5">
                {[["Welcome to Contentia","مرحباً بكم في كونتينتيا","Published"],["Pricing announcement","إعلان الأسعار","Draft"],["Home page","الصفحة الرئيسية","Published"]].map(([en, ar, st]) => (
                  <div key={en} className="flex items-center justify-between rounded-xl bg-white p-4 shadow-sm"><div><p className="font-semibold">{en}</p><p className="text-sm text-slate-500">{ar}</p></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${st === "Published" ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>{st}</span></div>
                ))}
              </div>
            </div>
          </div>
        </section>
        <section className="py-12">
          <h2 className="text-center text-3xl font-extrabold">{c.features}</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(([title, body]) => <div key={title} className="card"><h3 className="font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{body}</p></div>)}
          </div>
        </section>
        <section className="py-12">
          <h2 className="text-center text-3xl font-extrabold">{c.pricing}</h2>
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {plans.map((p) => (
              <div key={p.name} className={`card ${p.hot ? "border-brand-500 ring-2 ring-brand-100" : ""}`}>
                <p className="font-bold">{p.name}</p>
                <p className="mt-2 text-4xl font-black">{p.price}<span className="text-sm font-semibold text-slate-500">{p.name === "Business" ? " / project / month" : c.perSeat}</span></p>
                <p className="mt-1 text-sm text-slate-500">{p.blurb}</p>
                <ul className="mt-5 space-y-2 text-sm text-slate-700">{p.items.map((i) => <li key={i}>✓ {i}</li>)}</ul>
                <Link className={`${p.hot ? "btn" : "btn-ghost"} mt-6 w-full`} href="/signup">{c.cta}</Link>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-sm text-slate-500">{c.note}</p>
        </section>
      </main>
      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-500">{brand.name} - {brand.tagline} - {brand.supportEmail}</footer>
    </div>
  );
}
