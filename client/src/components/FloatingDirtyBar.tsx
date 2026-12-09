import { Loader2, X } from "lucide-react";
import { createPortal } from "react-dom";
import { cn } from "../lib/cn";

/** Bottom floating bar for unsaved settings, matching pocket-caddy. */
export function FloatingDirtyBar({
  dirty,
  busy,
  error,
  label = "Unsaved changes",
  detail,
  saveLabel = "Save",
  discardLabel = "Discard",
  saveDisabled,
  onSave,
  onDiscard,
  onClearError,
}: {
  dirty: boolean;
  busy?: boolean;
  error?: string | null;
  label?: string;
  detail?: string | null;
  saveLabel?: string;
  discardLabel?: string;
  saveDisabled?: boolean;
  onSave: () => void;
  onDiscard: () => void;
  onClearError?: () => void;
}) {
  if (!dirty && !error) return null;

  // Portal out of animated/layout ancestors (`translate` breaks `position: fixed`).
  return createPortal(
    <div
      className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4"
      role="status"
      aria-live="assertive"
    >
      <div
        className={cn(
          "pointer-events-auto w-full max-w-xl animate-rise overflow-hidden border border-border bg-card/95 shadow-lg backdrop-blur-xl",
          error ? "rounded-2xl" : "rounded-full",
          "dark:bg-[oklch(0.18_0.01_95/0.97)]",
        )}
      >
        {error ? (
          <div className="border-b border-destructive/30 bg-destructive/15 px-4 py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-semibold text-destructive">
                  Could not save
                </p>
                <p className="text-sm leading-snug break-words whitespace-pre-wrap text-destructive/95">
                  {error}
                </p>
              </div>
              {onClearError ? (
                <button
                  type="button"
                  aria-label="Dismiss error"
                  className="shrink-0 rounded-md border-0 bg-transparent p-1 text-destructive/80 shadow-none hover:bg-destructive/10 hover:text-destructive"
                  onClick={onClearError}
                >
                  <X className="size-4" />
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        <div
          className={cn(
            "flex items-center gap-1 py-1.5 pr-1.5 pl-5",
            error && "rounded-b-2xl",
          )}
        >
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{label}</div>
            {detail ? (
              <div className="truncate text-xs text-muted-foreground">
                {detail}
              </div>
            ) : null}
          </div>

          <div className="mx-2 hidden h-6 w-px shrink-0 bg-border sm:block" />

          <button
            type="button"
            disabled={busy || !dirty}
            onClick={onDiscard}
            className="shrink-0 rounded-full border-0 bg-transparent px-3 py-2 text-sm font-medium text-foreground/90 shadow-none transition-colors hover:bg-accent disabled:opacity-50"
          >
            {discardLabel}
          </button>
          <button
            type="button"
            disabled={busy || !dirty || saveDisabled}
            onClick={onSave}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border-0 bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-3.5 animate-spin" /> : null}
            {saveLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
