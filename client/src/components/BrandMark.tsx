import { cn } from "../lib/cn";

/** App mark for the sidebar and mobile header. */
export function BrandMark({
  className,
  size = "md",
}: {
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-border/60",
        size === "sm" ? "size-8" : "size-10",
        className,
      )}
      aria-hidden
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        className="size-[62%]"
      >
        <rect x="3" y="5" width="18" height="14" rx="3.5" fill="#111" />
        <path d="M10 9.1v5.8l5-2.9-5-2.9z" fill="#fff" />
      </svg>
    </div>
  );
}
