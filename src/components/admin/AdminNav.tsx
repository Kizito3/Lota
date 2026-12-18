"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail, Newspaper, Users } from "lucide-react";
import { cn } from "@/library/utils";

const LINKS = [
  { label: "Users", href: "/admin/users", icon: Users },
  { label: "Email list", href: "/admin/emails", icon: Mail },
  { label: "Blog posts", href: "/admin/blog", icon: Newspaper },
];

/** The admin links: a column in the sidebar, or a row on small screens. */
const AdminNav = ({ row = false }: { row?: boolean }) => {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin" className={cn(row ? "flex min-w-0 gap-1 overflow-x-auto lg:hidden" : "grid gap-0.5")}>
      {LINKS.map(({ label, href, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-10 shrink-0 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
              active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            <Icon className={cn("size-[18px]", row && "hidden sm:block")} aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
};

export default AdminNav;
