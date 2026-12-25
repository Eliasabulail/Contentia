import Link from "next/link";
import { Logo } from "@/components/Logo";
import { brand } from "@/lib/brand";
import { homeScreenStyles as s } from "./HomeScreen.styles";
import type { HomeScreenProps } from "./HomeScreen.types";
import { resolveHomeScreen } from "./useHomeScreen";

export async function HomeScreen(props: HomeScreenProps) {
  const home = await resolveHomeScreen(props);
  const c = home.copy;
  return (
    <div dir={c.dir} className={s.root}>
      <header className={s.header}>
        <Logo />
        <nav className={s.nav}>
          <Link className={s.navLink} href={home.languageToggle.href}>
            {home.languageToggle.label}
          </Link>
          <Link className={s.navLink} href="/login">
            {c.login}
          </Link>
          <Link className={s.navCta} href="/signup">
            {c.cta}
          </Link>
        </nav>
      </header>
      <main className={s.main}>
        <section className={s.hero}>
          <span className={s.badge}>{c.badge}</span>
          <h1 className={s.headline}>{c.h1}</h1>
          <p className={s.subheadline}>{c.sub}</p>
          <div className={s.heroActions}>
            <Link className={s.primaryCta} href="/signup">
              {c.cta}
            </Link>
            <Link className={s.secondaryCta} href="/login">
              {c.demo}
            </Link>
          </div>
          <div className={s.preview} dir="ltr">
            <div className={s.previewBar}>
              <span className={s.previewDotRed} />
              <span className={s.previewDotAmber} />
              <span className={s.previewDotGreen} />
              <span className={s.previewDomain}>studio.{brand.domain}</span>
            </div>
            <div className={s.previewBody}>
              <div className={s.previewSidebar}>
                <p className={s.previewSidebarTitle}>{brand.name} Studio</p>
                {home.previewNav.map((item) => (
                  <p
                    key={item.label}
                    className={item.active ? s.previewNavActive : s.previewNavItem}
                  >
                    {item.label}
                  </p>
                ))}
              </div>
              <div className={s.previewDocs}>
                {home.previewDocs.map((doc) => (
                  <div key={doc.en} className={s.previewDoc}>
                    <div>
                      <p className={s.previewDocTitle}>{doc.en}</p>
                      <p className={s.previewDocArabic}>{doc.ar}</p>
                    </div>
                    <span className={s.previewDocStatus(doc.published)}>
                      {doc.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
        <section className={s.section}>
          <h2 className={s.sectionTitle}>{c.features}</h2>
          <div className={s.featureGrid}>
            {home.features.map((feature) => (
              <div key={feature.title} className={s.featureCard}>
                <h3 className={s.featureTitle}>{feature.title}</h3>
                <p className={s.featureBody}>{feature.body}</p>
              </div>
            ))}
          </div>
        </section>
        <section className={s.section}>
          <h2 className={s.sectionTitle}>{c.pricing}</h2>
          <div className={s.planGrid}>
            {home.plans.map((plan) => (
              <div key={plan.name} className={s.planCard(plan.hot)}>
                <p className={s.planName}>{plan.name}</p>
                <p className={s.planPrice}>
                  {plan.price}
                  <span className={s.planPriceSuffix}>{plan.priceSuffix}</span>
                </p>
                <p className={s.planBlurb}>{plan.blurb}</p>
                <ul className={s.planItems}>
                  {plan.items.map((item) => (
                    <li key={item}>✓ {item}</li>
                  ))}
                </ul>
                <Link className={s.planCta(plan.hot)} href="/signup">
                  {c.cta}
                </Link>
              </div>
            ))}
          </div>
          <p className={s.pricingNote}>{c.note}</p>
        </section>
      </main>
      <footer className={s.footer}>{home.footerLine}</footer>
    </div>
  );
}
