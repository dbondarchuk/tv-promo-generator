import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

const alertVariants = cva(
  "relative grid w-full items-start gap-y-0.5 rounded-lg border px-4 py-3 text-sm has-[>svg]:grid-cols-[calc(var(--spacing)*4)_1fr] has-[>svg]:gap-x-3 [&>svg]:size-4 [&>svg]:translate-y-0.5 [&>svg]:text-current",
  {
    variants: {
      variant: {
        default: "bg-card text-card-foreground",
        destructive:
          "border-destructive/30 bg-destructive/10 text-destructive *:data-[slot=alert-description]:text-destructive/90 [&>svg]:text-current",
        success: "border-success/30 bg-success/10 text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

const toneVariant = {
  neutral: "default",
  danger: "destructive",
  success: "success",
} as const;

function Alert({
  className,
  variant,
  tone,
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof alertVariants> & {
    tone?: keyof typeof toneVariant;
  }) {
  const resolved = variant ?? (tone ? toneVariant[tone] : "default");

  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ variant: resolved }), className)}
      {...props}
    />
  );
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-title"
      className={cn(
        "col-start-2 line-clamp-1 min-h-4 font-medium tracking-tight",
        className,
      )}
      {...props}
    />
  );
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        "col-start-2 grid justify-items-start gap-1 text-sm text-muted-foreground [&_p]:leading-relaxed",
        className,
      )}
      {...props}
    />
  );
}

export { Alert, AlertDescription, AlertTitle };
