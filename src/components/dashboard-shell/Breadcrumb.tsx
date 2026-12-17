"use client";

import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { DASHBOARD_NAV } from "@/constants";

interface Props {
  slug: string;
}

/** "Workspace > Dashboard": the section heading and the page the visitor is on. */
const Breadcrumb = ({ slug }: Props) => {
  const pathname = usePathname();
  const current = DASHBOARD_NAV.find((item) => {
    const href = `/app/${slug}${item.href}`;
    return pathname === href || pathname.startsWith(`${href}/`);
  });
  if (!current) return null;

  return (
    <nav aria-label="Breadcrumb" className="hidden items-center gap-2 text-[13px] lg:flex">
      <span className="text-muted-foreground">{current.group}</span>
      <ChevronRight className="size-[13px] text-muted-foreground" aria-hidden="true" />
      <span aria-current="page" className="font-semibold text-foreground">
        {current.label}
      </span>
    </nav>
  );
};

export default Breadcrumb;
