import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { MODES, getMode } from "@/components/chat/models";
import { useI18n } from "@/lib/i18n";

export function ModePicker({ mode, onChange, align = "up" }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const active = getMode(mode);
  const ActiveIcon = active.icon;

  return (
    <div className="relative z-30">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[12px] font-semibold transition-all",
          open
            ? "border-primary/40 bg-primary/10 text-foreground"
            : "border-border bg-background/40 text-foreground/85 hover:border-primary/30 hover:bg-accent"
        )}
      >
        <ActiveIcon className="h-3.5 w-3.5 text-primary" />
        <span className="max-w-[130px] truncate">{t(`modes.${active.id}.name`)}</span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 text-muted-foreground transition-transform",
            open && "rotate-180 text-primary"
          )}
        />
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close mode menu"
            className="fixed inset-0 z-20 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div
            role="listbox"
            className={cn(
              "absolute left-0 z-30 w-[290px] max-w-[calc(100vw-2rem)] rounded-2xl border border-primary/20 bg-popover p-1.5 shadow-2xl backdrop-blur-xl",
              align === "up" ? "bottom-[calc(100%+10px)]" : "top-[calc(100%+10px)]"
            )}
          >
            {MODES.map((item) => {
              const Icon = item.icon;
              const selected = item.id === active.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange(item.id);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-colors",
                    selected
                      ? "border-primary/20 bg-primary/10"
                      : "border-transparent hover:bg-accent"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                      selected
                        ? "border-primary/30 bg-primary/15 text-primary"
                        : "border-border bg-background/50 text-muted-foreground"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12.5px] font-semibold text-foreground">
                      {t(`modes.${item.id}.name`)}
                    </span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {t(`modes.${item.id}.description`)}
                    </span>
                  </span>
                  {selected && (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
