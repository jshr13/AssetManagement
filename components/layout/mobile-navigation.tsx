"use client";

import { useState } from "react";
import { Menu } from "lucide-react";

import { AppNav } from "@/components/layout/app-nav";
import { Brand } from "@/components/layout/brand";
import type { NavigationItem } from "@/components/layout/navigation";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export function MobileNavigation({
  items,
}: {
  items: readonly NavigationItem[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            aria-label="Open navigation"
            className="lg:hidden"
            size="icon"
            variant="ghost"
          />
        }
      >
        <Menu className="size-5" />
      </SheetTrigger>
      <SheetContent className="bg-sidebar text-sidebar-foreground" side="left">
        <SheetHeader className="border-b border-sidebar-border">
          <SheetTitle className="text-sidebar-foreground">
            <Brand />
          </SheetTitle>
          <SheetDescription className="sr-only">
            AssetFlow main navigation
          </SheetDescription>
        </SheetHeader>
        <div className="p-3">
          <AppNav items={items} onNavigate={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
