"use client";

import { createContext, useContext, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, LogOut, Stethoscope } from "lucide-react";
import { areas, navFor, roleNames } from "@/components/layout/nav";
import { Messages } from "@/components/shared/page";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { post } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import type { SessionUser } from "@/lib/types";
import { cn } from "@/lib/utils";

const UserContext = createContext<SessionUser | null>(null);

export function useUser(): SessionUser {
  const user = useContext(UserContext);
  if (!user) throw new Error("useUser must be used inside AppShell");
  return user;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: user, error } = useApi<SessionUser>("/auth/me");

  // Another role's area sends the user back to their own dashboard.
  const allowed =
    !user ||
    !Object.values(areas).some((a) => pathname.startsWith(`${a}/`)) ||
    pathname.startsWith(`${areas[user.role]}/`);

  useEffect(() => {
    if (user && !allowed) router.replace(`${areas[user.role]}/dashboard`);
  }, [user, allowed, router]);

  if (error) {
    return (
      <div className="m-6">
        <Messages error={error} />
      </div>
    );
  }
  if (!user || !allowed) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F4F8F8] p-6">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
          <Loader2 className="size-4 animate-spin text-[#0D5C5E]" aria-hidden="true" />
          Loading...
        </div>
      </div>
    );
  }

  async function signOut() {
    await post("/auth/logout").catch(() => {});
    // Full page load on purpose: it drops anything held for the old session.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  }

  const items = navFor(user.role);
  const initials = user.fullName.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const links = items.map(([href, text, Icon]) => {
    const active = pathname === href;
    return (
      <Link
        key={href}
        href={href}
        className={cn(
          buttonVariants({ variant: "ghost" }),
          "h-10 justify-start gap-3 rounded-xl px-3 font-medium transition-colors",
          active
            ? "bg-white/15 text-white ring-1 ring-white/15 shadow-xs hover:bg-white/15 hover:text-white"
            : "text-teal-100/80 hover:bg-white/[0.08] hover:text-white",
        )}
      >
        <Icon className={cn("size-4", active ? "text-teal-300" : "text-teal-200/75")} aria-hidden="true" />
        {text}
      </Link>
    );
  });

  const mobileLinks = items.map(([href, text, Icon]) => {
    const active = pathname === href;
    return (
      <Link
        key={href}
        href={href}
        className={cn(
          buttonVariants({ variant: "ghost", size: "sm" }),
          "shrink-0 gap-2 rounded-lg px-3",
          active
            ? "bg-[#0D5C5E] text-white hover:bg-[#0A484A] hover:text-white"
            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
        )}
      >
        <Icon className="size-3.5" aria-hidden="true" />
        {text}
      </Link>
    );
  });

  return (
    <UserContext.Provider value={user}>
      <div className="flex min-h-dvh bg-[#F4F8F8]">
        <aside className="relative hidden w-64 shrink-0 flex-col overflow-hidden border-r border-white/10 bg-[#0B3B3C] p-4 text-white md:flex">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.14),transparent_55%)]"
          />
          <div className="relative z-10 mb-7 flex items-center gap-2.5 px-2 pt-1 text-lg font-semibold tracking-tight text-white">
            <span className="flex size-8 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/20">
              <Stethoscope className="size-4 text-teal-300" aria-hidden="true" />
            </span>
            MediCare Clinic
          </div>
          <nav className="relative z-10 flex flex-1 flex-col gap-1">{links}</nav>
          <div className="relative z-10 mt-4 border-t border-white/10 pt-3">
            <Button
              variant="ghost"
              className="h-10 w-full justify-start gap-3 rounded-xl px-3 text-teal-100/80 hover:bg-white/[0.08] hover:text-white"
              onClick={signOut}
            >
              <LogOut className="size-4 text-teal-200/75" aria-hidden="true" />
              Sign out
            </Button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-sm sm:px-6">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-lg bg-[#0B3B3C] text-teal-300 md:hidden">
                <Stethoscope className="size-4" aria-hidden="true" />
              </span>
              <h1 className="text-lg font-semibold tracking-tight text-slate-900">
                {items.find(([href]) => href === pathname)?.[1] ?? "MediCare Clinic"}
              </h1>
            </div>
            <div className="flex items-center gap-3 rounded-full border border-slate-200/80 bg-slate-50/75 py-1.5 pr-1.5 pl-3.5 shadow-2xs sm:pl-4">
              <div className="text-right leading-tight">
                <p className="max-w-36 truncate text-sm font-semibold text-slate-900 sm:max-w-none">
                  {user.fullName}
                </p>
                <p className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-teal-700">
                  <span className="size-1.5 rounded-full bg-teal-500" aria-hidden="true" />
                  {roleNames[user.role]}
                </p>
              </div>
              <Avatar className="size-9 after:hidden">
                <AvatarFallback className="bg-gradient-to-br from-[#0D5C5E] to-[#0B3B3C] text-xs font-semibold tracking-wide text-white shadow-xs">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </div>
          </header>
          <nav className="flex gap-1.5 overflow-x-auto border-b border-slate-200/80 bg-white px-3 py-2 md:hidden">
            {mobileLinks}
            <Button
              variant="ghost"
              size="sm"
              className="shrink-0 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              onClick={signOut}
            >
              Sign out
            </Button>
          </nav>
          <main className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </UserContext.Provider>
  );
}
