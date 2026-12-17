"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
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
  const groups = [...new Set(items.map((item) => item.group))];

  return (
    <nav aria-label="Main" className="grid gap-5">
      {groups.map((group) => (
        <div key={group} className="grid gap-[3px]">
          <p className="px-2 pb-1 pt-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-sidebar-muted">{group}</p>
          {items
            .filter((item) => item.group === group)
            .map((item) => {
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
                    "flex h-[37px] items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium text-sidebar-foreground outline-none transition-colors hover:bg-sidebar-raised focus-visible:ring-2 focus-visible:ring-sidebar-brand",
                    active && "bg-sidebar-active font-semibold text-sidebar-active-foreground hover:bg-sidebar-active",
                  )}
                >
                  <Icon className="size-[17px] shrink-0" aria-hidden="true" />
                  <span className="flex-1 truncate">{item.label}</span>
                  {active ? <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" /> : null}
                </Link>
              );
            })}
        </div>
      ))}
    </nav>
  );
};

export default SidebarNav;
