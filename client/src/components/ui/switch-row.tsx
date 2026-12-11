import { cn } from "@/lib/utils";
import { useId } from "react";
import { Label } from "./label";
import { Switch } from "./switch";

export function SwitchRow({
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  const id = useId();

  return (
    <div
      className={cn(
        "mb-3 flex items-center justify-between gap-4 rounded-md border border-border bg-fill/40 px-3.5 py-3",
        disabled && "opacity-60",
      )}
    >
      <Label htmlFor={id} className="block min-w-0 font-normal">
        <span className="block text-sm font-medium">{label}</span>
        {description ? (
          <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
            {description}
          </span>
        ) : null}
      </Label>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        disabled={disabled}
        aria-label={label}
      />
    </div>
  );
}
