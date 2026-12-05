import { useId } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const control =
  "w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function Field({ label, ...props }: { label: string } & React.ComponentProps<"input">) {
  const id = useId();
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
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
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <select id={id} className={cn(control, "h-8")} {...props}>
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
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <textarea id={id} rows={4} className={cn(control, "py-2")} {...props} />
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
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {options.map(([value, text]) => (
          <label key={value} className="flex items-center gap-2 text-sm">
            <input type="checkbox" name={name} value={value} defaultChecked={selected.includes(value)} />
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
