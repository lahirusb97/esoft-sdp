"use client";

import { createContext, useContext, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Stethoscope } from "lucide-react";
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
    return <p className="m-6 text-sm text-muted-foreground">Loading...</p>;
  }

  async function signOut() {
    await post("/auth/logout").catch(() => {});
    // Full page load on purpose: it drops anything held for the old session.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  }

  const items = navFor(user.role);
  const initials = user.fullName.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const links = items.map(([href, text, Icon]) => (
    <Link
      key={href}
      href={href}
      className={cn(
        buttonVariants({ variant: pathname === href ? "secondary" : "ghost" }),
        "justify-start gap-3",
      )}
    >
      <Icon className="size-4" />
      {text}
    </Link>
  ));

  return (
    <UserContext.Provider value={user}>
      <div className="flex min-h-screen">
        <aside className="hidden w-64 flex-col border-r bg-card p-4 md:flex">
          <div className="mb-8 flex items-center gap-2 px-2 text-lg font-semibold">
            <Stethoscope className="size-5 text-primary" />
            MediCare Clinic
          </div>
          <nav className="flex flex-1 flex-col gap-1">{links}</nav>
          <Button variant="ghost" className="justify-start gap-3" onClick={signOut}>
            <LogOut className="size-4" />
            Sign out
          </Button>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col bg-muted/30">
          <header className="flex h-16 items-center justify-between border-b bg-card px-6">
            <h1 className="text-lg font-semibold">
              {items.find(([href]) => href === pathname)?.[1] ?? "MediCare Clinic"}
            </h1>
            <div className="flex items-center gap-3">
              <div className="text-right text-sm">
                <p className="font-medium">{user.fullName}</p>
                <p className="text-muted-foreground">{roleNames[user.role]}</p>
              </div>
              <Avatar>
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
            </div>
          </header>
          <nav className="flex gap-1 overflow-x-auto border-b bg-card p-2 md:hidden">
            {links}
            <Button variant="ghost" onClick={signOut}>
              Sign out
            </Button>
          </nav>
          <main className="space-y-6 p-4 md:p-6">{children}</main>
        </div>
      </div>
    </UserContext.Provider>
  );
}
