"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DASHBOARD_NAV } from "@/constants";
import { cn } from "@/library/utils";

interface Props {
  slug: string;
  role: MemberRole;
  onNavigate?: () => void;
}

const SidebarNav = ({ slug, role, onNavigate }: Props) => {
  const pathname = usePathname();
  const items = DASHBOARD_NAV.filter((item) => item.roles.includes(role));

  return (
    <nav aria-label="Main" className="grid gap-0.5">
      {items.map((item) => {
        const href = `/app/${slug}${item.href}`;
        const active = pathname === href || pathname.startsWith(`${href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-10 items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
              active && "bg-accent font-medium text-accent-foreground hover:bg-accent hover:text-accent-foreground",
            )}
          >
            <Icon className="size-[18px]" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
};

export default SidebarNav;
