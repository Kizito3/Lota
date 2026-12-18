import Link from "next/link";
import Logo from "@/components/ui/Logo";
import { MARKETING_NAV, SITE_DESCRIPTION } from "@/constants";

const ACCOUNT_LINKS = [
  { label: "Create an account", href: "/register" },
  { label: "Sign in", href: "/login" },
];

const LEGAL_LINKS = [
  { label: "Terms of Service", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy" },
];

const SiteFooter = () => {
  return (
    <footer className="border-t">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
        <div className="grid max-w-xs content-start gap-3">
          <Logo />
          <p className="text-sm text-muted-foreground">{SITE_DESCRIPTION}</p>
        </div>

        <nav aria-label="Product" className="grid content-start gap-3 text-sm">
          <p className="text-muted-foreground">Product</p>
          {MARKETING_NAV.map((item) => (
            <Link key={item.href} href={item.href} scroll={false} className="w-fit hover:text-primary">
              {item.label}
            </Link>
          ))}
        </nav>

        <nav aria-label="Account" className="grid content-start gap-3 text-sm">
          <p className="text-muted-foreground">Account</p>
          {ACCOUNT_LINKS.map((item) => (
            <Link key={item.href} href={item.href} className="w-fit hover:text-primary">
              {item.label}
            </Link>
          ))}
        </nav>

        <nav aria-label="Legal" className="grid content-start gap-3 text-sm">
          <p className="text-muted-foreground">Legal</p>
          {LEGAL_LINKS.map((item) => (
            <Link key={item.href} href={item.href} className="w-fit hover:text-primary">
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 border-t px-5 py-6 text-xs text-muted-foreground sm:px-8">
        <p>© LOTA. Made for Nigerian businesses.</p>
        <p>Prices in Nigerian Naira (₦).</p>
      </div>
    </footer>
  );
};

export default SiteFooter;
