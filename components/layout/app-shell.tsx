"use client";

import type { ReactNode } from "react";

import { AppHeader } from "@/components/layout/app-header";
import { AppNav } from "@/components/layout/app-nav";
import { Brand } from "@/components/layout/brand";
import { navigationForRole } from "@/components/layout/navigation";
import type { CurrentProfile } from "@/features/users/types/profile";

export function AppShell({
  profile,
  children,
}: {
  profile: CurrentProfile;
  children: ReactNode;
}) {
  const navigation = navigationForRole(profile.role);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex">
        <div className="flex h-16 items-center border-b border-sidebar-border px-5">
          <Brand className="text-lg" />
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <AppNav items={navigation} />
        </div>
        <div className="border-t border-sidebar-border p-4">
          <p className="text-xs text-sidebar-foreground/45">
            Signed in as {profile.role}
          </p>
        </div>
      </aside>
      <div className="min-w-0 lg:col-start-2">
        <AppHeader items={navigation} profile={profile} />
        <main className="mx-auto w-full max-w-[96rem] p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
