import { useId } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const control =
  "w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-slate-900 shadow-2xs transition-all outline-none placeholder:text-slate-400 hover:border-slate-300 focus-visible:border-teal-600 focus-visible:ring-3 focus-visible:ring-teal-600/15 md:text-sm";

export function Field({ label, ...props }: { label: string } & React.ComponentProps<"input">) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-[13px] font-medium text-slate-700">
        {label}
      </Label>
      <Input id={id} {...props} />
    </div>
  );
}

export function SelectField({
  label,
  options,
  placeholder,
  ...props
}: {
  label: string;
  options: [value: string, text: string][];
  placeholder?: string;
} & React.ComponentProps<"select">) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-[13px] font-medium text-slate-700">
        {label}
      </Label>
      <select id={id} className={cn(control, "h-10")} {...props}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}

export function TextAreaField({
  label,
  ...props
}: { label: string } & React.ComponentProps<"textarea">) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-[13px] font-medium text-slate-700">
        {label}
      </Label>
      <textarea id={id} rows={4} className={cn(control, "py-2.5")} {...props} />
    </div>
  );
}

export function CheckList({
  legend,
  name,
  options,
  selected = [],
}: {
  legend: string;
  name: string;
  options: [value: string, text: string][];
  selected?: string[];
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1.5 text-[13px] font-medium text-slate-700">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([value, text]) => (
          <label
            key={value}
            className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-sm text-slate-700 transition-colors hover:border-teal-600/30 hover:bg-teal-50/50 has-checked:border-teal-600/50 has-checked:bg-teal-50 has-checked:text-teal-950"
          >
            <input
              type="checkbox"
              name={name}
              value={value}
              defaultChecked={selected.includes(value)}
              className="size-4 accent-[#0D5C5E]"
            />
            {text}
          </label>
        ))}
        {!options.length && <span className="text-sm text-muted-foreground">None created yet</span>}
      </div>
    </fieldset>
  );
}

export const checked = (form: HTMLFormElement, name: string) =>
  new FormData(form).getAll(name).map(String);
