import { cn } from "@/lib/utils";

export function LoxLogo({ compact = false, showTagline = false, className }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand shadow-[0_0_24px_rgba(183,255,42,0.18)]">
        <img
          src={`${import.meta.env.BASE_URL || "/"}favicon.png`}
          alt="LoxAI"
          className="h-7 w-7 object-contain brightness-0"
        />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="font-heading text-[18px] font-extrabold tracking-[-0.04em] text-white">
            LoxAI
          </div>
          {showTagline && (
            <div className="font-mono text-[8.5px] font-medium uppercase tracking-[0.22em] text-brand/75">
              Think beyond
            </div>
          )}
        </div>
      )}
    </div>
  );
}
