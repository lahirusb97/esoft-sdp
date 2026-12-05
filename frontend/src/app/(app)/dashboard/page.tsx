"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@/components/layout/app-shell";
import { areas } from "@/components/layout/nav";

export default function DashboardRedirect() {
  const { role } = useUser();
  const router = useRouter();
  useEffect(() => router.replace(`${areas[role]}/dashboard`), [role, router]);
  return null;
}
