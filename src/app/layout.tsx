import "./globals.css";
import type { Metadata } from "next";
import { brand } from "@/lib/brand";
export const metadata: Metadata = { title: `${brand.name} - Headless CMS for English & Arabic teams`, description: brand.tagline };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
