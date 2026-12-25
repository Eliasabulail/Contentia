import { brand } from "@/lib/brand";
import {
  HOME_COPY,
  HOME_FEATURES,
  HOME_PLANS,
  HOME_PREVIEW_DOCS,
  HOME_PREVIEW_NAV,
} from "./HomeScreen.constants";
import type { HomeScreenProps } from "./HomeScreen.types";

// Server screen: plain async resolver, not a React hook, so the page stays a
// server component and is never client-ified for the folder pattern.
export async function resolveHomeScreen({ searchParams }: HomeScreenProps) {
  const lang = (await searchParams).lang === "ar" ? "ar" : "en";
  const copy = HOME_COPY[lang];
  const languageToggle = {
    href: lang === "ar" ? "/" : "/?lang=ar",
    label: lang === "ar" ? "English" : "العربية",
  };
  const previewNav = HOME_PREVIEW_NAV.map((label, index) => ({
    label,
    active: index === 0,
  }));
  const previewDocs = HOME_PREVIEW_DOCS.map(([en, ar, status]) => ({
    en,
    ar,
    status,
    published: status === "Published",
  }));
  const features = HOME_FEATURES.map(([title, body]) => ({ title, body }));
  const plans = HOME_PLANS.map((plan) => ({
    ...plan,
    priceSuffix: plan.name === "Business" ? " / project / month" : copy.perSeat,
  }));
  const footerLine = `${brand.name} - ${brand.tagline} - ${brand.supportEmail}`;
  return { copy, languageToggle, previewNav, previewDocs, features, plans, footerLine };
}
