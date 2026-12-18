"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSetMarketingOptIn } from "@/features/account/mutations";
import { authClient } from "@/library/auth/client";
import { showError } from "@/library/toast";

interface Props {
  name: string;
  email: string;
  /** Whether they agreed to marketing email. Leave out to hide the setting. */
  marketingOptIn?: boolean;
}

const UserMenu = ({ name, email, marketingOptIn }: Props) => {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [optedIn, setOptedIn] = useState(marketingOptIn);
  const setMarketing = useSetMarketingOptIn();

  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");

  const signOut = async () => {
    setSigningOut(true);
    const { error } = await authClient.signOut();
    if (error) {
      setSigningOut(false);
      showError("We couldn't sign you out. Please try again.");
      return;
    }
    router.replace("/login");
    router.refresh();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
        <Avatar className="size-8">
          <AvatarFallback className="bg-sidebar text-[11px] font-semibold text-white">{initials}</AvatarFallback>
        </Avatar>
        <span className="sr-only">Open account menu</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="grid gap-0.5">
          <span className="truncate text-sm font-medium">{name}</span>
          <span className="truncate text-xs font-normal text-muted-foreground">{email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {optedIn === undefined ? null : (
          <DropdownMenuCheckboxItem
            checked={optedIn}
            disabled={setMarketing.isPending}
            onSelect={(event) => event.preventDefault()}
            onCheckedChange={(next) => setMarketing.mutate(next, { onSuccess: () => setOptedIn(next) })}
          >
            Email me news and offers
          </DropdownMenuCheckboxItem>
        )}
        <DropdownMenuItem
          disabled={signingOut}
          onSelect={(event) => {
            event.preventDefault();
            void signOut();
          }}
        >
          <LogOut aria-hidden="true" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default UserMenu;
