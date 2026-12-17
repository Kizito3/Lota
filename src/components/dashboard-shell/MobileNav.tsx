"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import BusinessSwitcher from "./BusinessSwitcher";
import SidebarNav from "./SidebarNav";

interface Props {
  current: { slug: string; name: string; role: MemberRole };
  businesses: AccountBusiness[];
}

const MobileNav = ({ current, businesses }: Props) => {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
          <Menu aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="no-scrollbar w-72 gap-0 overflow-y-auto border-sidebar-raised bg-sidebar p-4 text-sidebar-foreground [&>button]:text-sidebar-foreground">
        <SheetHeader className="p-0 pb-4">
          <SheetTitle className="text-white">Menu</SheetTitle>
          <SheetDescription className="sr-only">Move between sections of your business.</SheetDescription>
        </SheetHeader>
        <div className="grid gap-5">
          <BusinessSwitcher current={current} businesses={businesses} />
          <SidebarNav slug={current.slug} role={current.role} onNavigate={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default MobileNav;
