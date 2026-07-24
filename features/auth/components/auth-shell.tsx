import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";

import { Brand } from "@/components/layout/brand";

const highlights = [
  "Role-aware inventory access",
  "Traceable lifecycle workflows",
  "Database-enforced security",
];

export function AuthShell({
  title,
  description,
  alternateHref,
  alternateLabel,
  alternateText,
  children,
}: {
  title: string;
  description: string;
  alternateHref: string;
  alternateLabel: string;
  alternateText: string;
  children: ReactNode;
}) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-sidebar p-12 text-sidebar-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 opacity-20 surface-grid" />
        <Brand className="relative text-lg" />
        <div className="relative max-w-xl">
          <p className="mb-4 text-sm font-medium uppercase tracking-[0.24em] text-sidebar-primary">
            Asset operations, under control
          </p>
          <h2 className="text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">
            One reliable record for every asset decision.
          </h2>
          <p className="mt-5 max-w-lg text-base leading-7 text-sidebar-foreground/70">
            AssetFlow connects inventory, custody, returns, depreciation, and
            disposal with a complete, secure audit history.
          </p>
          <ul className="mt-8 space-y-3">
            {highlights.map((highlight) => (
              <li className="flex items-center gap-3 text-sm" key={highlight}>
                <CheckCircle2
                  className="size-4 text-sidebar-primary"
                  aria-hidden="true"
                />
                {highlight}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-sidebar-foreground/45">
          Secure asset lifecycle management
        </p>
      </section>

      <section className="flex min-h-screen items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <Brand className="mb-10 lg:hidden" />
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {description}
          </p>
          <div className="mt-8">{children}</div>
          <p className="mt-6 text-center text-sm text-muted-foreground">
            {alternateText}{" "}
            <Link
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
              href={alternateHref}
            >
              {alternateLabel}
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
