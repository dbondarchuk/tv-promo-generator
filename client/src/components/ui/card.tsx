import { cn } from "@/lib/utils";
import * as React from "react";

function Card({
  className,
  interactive,
  ...props
}: React.ComponentProps<"div"> & { interactive?: boolean }) {
  return (
    <div
      data-slot="card"
      className={cn(
        "flex flex-col gap-6 rounded-xl border bg-card py-6 text-card-foreground shadow-sm",
        interactive && "depth-card",
        className,
      )}
      {...props}
    />
  );
}

function CardHeader({
  className,
  title,
  description,
  action,
  icon,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  const composed =
    title != null || description != null || action != null || icon != null;

  return (
    <div
      data-slot="card-header"
      className={cn(
        composed
          ? "flex flex-row items-center gap-3 border-b px-6 pb-6"
          : "@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-2 px-6 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6",
        className,
      )}
      {...props}
    >
      {composed ? (
        <>
          {icon ? (
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-foreground">
              {icon}
            </div>
          ) : null}
          <div className="min-w-0 flex-1 space-y-1">
            {title != null ? <CardTitle>{title}</CardTitle> : null}
            {description != null ? (
              <CardDescription>{description}</CardDescription>
            ) : null}
          </div>
          {action}
          {children}
        </>
      ) : (
        children
      )}
    </div>
  );
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-title"
      className={cn("leading-none font-semibold", className)}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
        className,
      )}
      {...props}
    />
  );
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-content"
      className={cn("px-6", className)}
      {...props}
    />
  );
}

function CardBody(props: React.ComponentProps<typeof CardContent>) {
  return <CardContent {...props} />;
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn("flex items-center px-6 [.border-t]:pt-6", className)}
      {...props}
    />
  );
}

export {
  Card,
  CardAction,
  CardBody,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
};
