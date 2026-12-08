import { CalendarCheck, ShieldCheck, Stethoscope } from "lucide-react";

const highlights = [
  { icon: CalendarCheck, text: "Book and manage patient appointments in seconds" },
  { icon: Stethoscope, text: "Keep doctor schedules and clinic operations in sync" },
  { icon: ShieldCheck, text: "Patient records protected with role-based access" },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-[#0B3B3C] p-12 text-white lg:flex xl:p-16">
        {/* Subtle ambient glow and architectural grid pattern */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(45,212,191,0.16),transparent_48%),radial-gradient(circle_at_bottom_left,rgba(15,118,110,0.28),transparent_55%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgb(255 255 255) 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20 backdrop-blur-sm">
            <Stethoscope className="size-5 text-teal-300" aria-hidden="true" />
          </div>
          <span className="text-xl font-semibold tracking-tight text-white">
            MediCare Clinic
          </span>
        </div>

        <div className="relative z-10 my-auto max-w-lg space-y-10 py-10">
          <h1 className="text-balance text-3xl font-semibold leading-[1.15] tracking-[-0.03em] text-white xl:text-[2.5rem]">
            Healthcare appointments and clinic management, simplified.
          </h1>
          <ul className="space-y-3.5">
            {highlights.map(({ icon: Icon, text }) => (
              <li
                key={text}
                className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3.5 backdrop-blur-sm"
              >
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-400/15 text-teal-300 ring-1 ring-teal-300/20">
                  <Icon className="size-5" aria-hidden="true" />
                </div>
                <span className="text-[15px] leading-snug text-teal-50/90">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 border-t border-white/10 pt-6 text-sm text-teal-100/70">
          &copy; 2026 MediCare Clinic. All rights reserved.
        </p>
      </section>

      <section className="relative flex items-center justify-center bg-[#F4F8F8] px-4 py-10 sm:px-8 lg:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(13,148,136,0.07),transparent_60%)]"
        />
        <div className="relative z-10 flex w-full justify-center">{children}</div>
      </section>
    </main>
  );
}
