"use client";

import Link from "next/link";
import { Check, ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROLE_LABELS } from "@/constants";

interface Props {
  current: { slug: string; name: string; role: MemberRole };
  businesses: AccountBusiness[];
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");

const BusinessSwitcher = ({ current, businesses }: Props) => {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex w-full items-center gap-2.5 rounded-[9px] bg-sidebar-raised p-2.5 text-left text-white outline-none transition-colors hover:bg-sidebar-raised/80 focus-visible:ring-2 focus-visible:ring-sidebar-brand">
        <span
          aria-hidden="true"
          className="grid size-[31px] shrink-0 place-items-center rounded-[7px] bg-sidebar-active text-[11px] font-semibold text-sidebar-active-foreground"
        >
          {initials(current.name)}
        </span>
        <span className="grid min-w-0 flex-1">
          <span className="truncate text-xs font-semibold">{current.name}</span>
          <span className="truncate text-[11px] text-sidebar-muted">{ROLE_LABELS[current.role]}</span>
        </span>
        <ChevronDown className="size-[15px] shrink-0 text-sidebar-muted" aria-hidden="true" />
        <span className="sr-only">Switch business</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          Your businesses
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {businesses.map((business) => (
          <DropdownMenuItem key={business.id} asChild>
            <Link href={`/app/${business.slug}/dashboard`} className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate">{business.name}</span>
              {business.slug === current.slug ? (
                <Check className="size-4 text-primary" aria-label="Current business" />
              ) : null}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default BusinessSwitcher;
