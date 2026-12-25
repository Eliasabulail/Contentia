import Link from "next/link";
import { brand } from "@/lib/brand";
import { logoStyles } from "./Logo.styles";
import type { LogoProps } from "./Logo.types";

export function Logo({ light = false }: LogoProps) {
  return (
    <Link href="/" className={logoStyles.root}>
      <span className={logoStyles.mark}>C</span>
      <span className={logoStyles.wordmark(light)}>{brand.name}</span>
    </Link>
  );
}
