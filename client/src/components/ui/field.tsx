import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { Label } from "./label";

export function Field({
  label,
  children,
  className,
  hint,
}: {
  label: string;
  children: ReactNode;
  className?: string;
  hint?: ReactNode;
}) {
  return (
    <div className={cn("mb-4", className)}>
      <Label className="mb-1.5 block w-full text-muted-foreground">
        {label}
      </Label>
      {children}
      {hint ? (
        <div className="mt-1 text-xs text-muted-foreground">{hint}</div>
      ) : null}
    </div>
  );
}
