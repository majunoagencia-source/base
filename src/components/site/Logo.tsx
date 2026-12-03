import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function Logo({ size = "lg", className }: { size?: "lg" | "sm"; className?: string }) {
  return (
    <Link
      to="/"
      className={cn("inline-flex flex-col items-center text-center", className)}
      aria-label="BASE — Portal Gastronômico, página inicial"
    >
      <span
        className={cn(
          "font-serif font-semibold leading-none tracking-[0.09em]",
          size === "lg" ? "text-7xl sm:text-8xl md:text-[7rem]" : "text-3xl",
        )}
      >
        BASE
      </span>
      <span className={cn("eyebrow mt-2 text-muted-foreground", size === "sm" && "text-[0.55rem]")}>
        Portal Gastronômico
      </span>
    </Link>
  );
}
