import Link from "next/link";
import { Menu } from "lucide-react";
import Logo from "@/components/ui/Logo";
import { MARKETING_NAV } from "@/constants";

const SiteHeader = () => {
  return (
    <header className="sticky top-0 z-40 border-b border-transparent bg-white/80 backdrop-blur-md supports-[backdrop-filter]:bg-white/70 dark:bg-background/80 dark:supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5 sm:px-8">
        <Logo />

        <nav aria-label="Main" className="ml-auto hidden items-center gap-7 md:flex">
          {MARKETING_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              scroll={false}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <Link
            href="/login"
            className="hidden rounded-full px-3 py-2 text-sm text-foreground/80 transition-colors hover:text-foreground sm:inline-flex"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="inline-flex h-9 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try it free
          </Link>

          {/* Small screens: a native disclosure keeps the menu usable without JavaScript. */}
          <details className="group relative md:hidden">
            <summary className="grid size-9 cursor-pointer list-none place-items-center rounded-full hover:bg-secondary [&::-webkit-details-marker]:hidden">
              <Menu className="size-5" aria-hidden="true" />
              <span className="sr-only">Menu</span>
            </summary>
            <nav
              aria-label="Mobile"
              className="absolute right-0 top-11 grid w-56 gap-1 rounded-2xl border bg-card p-2 shadow-lg"
            >
              {MARKETING_NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  scroll={false}
                  className="rounded-lg px-3 py-2.5 text-sm hover:bg-secondary"
                >
                  {item.label}
                </Link>
              ))}
              <Link href="/login" className="rounded-lg px-3 py-2.5 text-sm hover:bg-secondary">
                Sign in
              </Link>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
};

export default SiteHeader;
