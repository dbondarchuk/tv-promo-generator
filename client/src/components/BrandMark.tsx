import { cn } from "../lib/cn";

/** App mark for the sidebar and mobile header. */
export function BrandMark({
  className,
  size = "md",
}: {
  className?: string;
  size?: "xs" | "sm" | "md" | "lg";
}) {
  const box =
    size === "xs"
      ? "size-6 rounded-md"
      : size === "sm"
        ? "size-8 rounded-xl"
        : size === "lg"
          ? "size-11 rounded-xl"
          : "size-10 rounded-xl";

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden bg-white shadow-sm ring-1 ring-border/60",
        box,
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
