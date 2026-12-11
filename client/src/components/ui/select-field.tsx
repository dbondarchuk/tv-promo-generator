import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./select";

const EMPTY = "__pc_empty__";

export type SelectFieldOption = {
  value: string;
  label: ReactNode;
  disabled?: boolean;
};

/** Form select built on the shadcn Select. Empty string values stay valid. */
export function SelectField({
  value,
  onValueChange,
  options,
  disabled,
  className,
  id,
  "aria-label": ariaLabel,
  placeholder,
}: {
  value: string;
  onValueChange: (value: string) => void;
  options: SelectFieldOption[];
  disabled?: boolean;
  className?: string;
  id?: string;
  "aria-label"?: string;
  placeholder?: string;
}) {
  return (
    <Select
      value={value === "" ? EMPTY : value}
      onValueChange={(next) => onValueChange(next === EMPTY ? "" : next)}
      disabled={disabled}
    >
      <SelectTrigger
        id={id}
        aria-label={ariaLabel}
        className={cn("w-full", className)}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent position="popper">
        {options.map((option) => {
          const itemValue = option.value === "" ? EMPTY : option.value;

          return (
            <SelectItem
              key={itemValue}
              value={itemValue}
              disabled={option.disabled}
            >
              {option.label}
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}
