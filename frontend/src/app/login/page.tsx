import { CalendarCheck, ShieldCheck, Stethoscope } from "lucide-react";
import { LoginForm } from "@/components/login-form";

const highlights = [
  { icon: CalendarCheck, text: "Book and manage patient appointments in seconds" },
  { icon: Stethoscope, text: "Keep doctor schedules and clinic operations in sync" },
  { icon: ShieldCheck, text: "Patient records protected with role-based access" },
];

export default function LoginPage() {
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="hidden flex-col justify-between bg-primary p-12 text-primary-foreground lg:flex">
        <div className="flex items-center gap-2 text-xl font-semibold">
          <Stethoscope className="size-6" />
          MediCare Clinic
        </div>
        <div className="space-y-8">
          <h1 className="max-w-md text-4xl font-semibold leading-tight">
            Healthcare appointments and clinic management, simplified.
          </h1>
          <ul className="space-y-4">
            {highlights.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-primary-foreground/80">
                <Icon className="size-5 shrink-0" />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-primary-foreground/60">
          &copy; 2026 MediCare Clinic. All rights reserved.
        </p>
      </section>

      <section className="flex items-center justify-center p-6">
        <LoginForm />
      </section>
    </main>
  );
}
