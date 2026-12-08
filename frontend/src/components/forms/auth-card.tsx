import { Stethoscope } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function AuthCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="w-full max-w-md rounded-2xl border-0 bg-white py-0 shadow-[0_20px_50px_-12px_rgba(11,59,60,0.12)] ring-1 ring-slate-900/[0.06]">
      <CardHeader className="space-y-2 px-6 pt-7 pb-2 sm:px-8 sm:pt-8">
        <div className="flex items-center gap-2.5 pb-1 font-semibold tracking-tight text-slate-900 lg:hidden">
          <span className="flex size-8 items-center justify-center rounded-lg bg-[#0B3B3C] text-teal-300">
            <Stethoscope className="size-4" aria-hidden="true" />
          </span>
          MediCare Clinic
        </div>
        <CardTitle className="text-2xl font-semibold tracking-[-0.025em] text-slate-900">
          {title}
        </CardTitle>
        <CardDescription className="text-[15px] leading-relaxed text-slate-600">
          {description}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 px-6 pt-3 pb-7 sm:px-8 sm:pb-8">{children}</CardContent>
    </Card>
  );
}
