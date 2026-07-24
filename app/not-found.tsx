import Link from "next/link";
import { SearchX } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <section>
        <SearchX className="mx-auto mb-5 size-12 text-muted-foreground" />
        <h1 className="text-2xl font-semibold">Page not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The record or page you requested does not exist.
        </p>
        <Link className={cn(buttonVariants(), "mt-6")} href="/dashboard">
          Return to dashboard
        </Link>
      </section>
    </main>
  );
}
