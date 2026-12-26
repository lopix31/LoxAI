import { ArrowUpRight } from "lucide-react";
import { getMode } from "@/components/chat/models";
import { useI18n } from "@/lib/i18n";

export default function EmptyChat({ mode, onPick }) {
  const { t } = useI18n();
  const active = getMode(mode);
  const suggestions = t(`modes.${active.id}.suggestions`);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-10 sm:px-6">
      <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-panel/70 px-3 py-1 font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-primary">
        <span className="h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_8px_currentColor]" />
        {t("common.online")} · {t(`modes.${active.id}.name`)}
      </div>

      <h1 className="mt-5 font-heading text-[34px] font-semibold leading-[1.06] tracking-[-0.045em] text-foreground sm:text-[54px]">
        {t(`empty.${active.id}.lead`)}{" "}
        <span className="text-primary">{t(`empty.${active.id}.accent`)}</span>
      </h1>
      <p className="mt-4 max-w-xl text-[14px] leading-relaxed text-muted-foreground">
        {t(`empty.${active.id}.copy`)}
      </p>

      <div className="mt-8 grid gap-2.5 sm:grid-cols-3">
        {(Array.isArray(suggestions) ? suggestions : []).map((suggestion, index) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => onPick(suggestion)}
            className="group flex min-h-[96px] flex-col justify-between gap-3 rounded-2xl border border-border bg-panel/60 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-primary/35 hover:bg-primary/[0.06]"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="font-mono text-[10px] text-primary/65">0{index + 1}</span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
            </div>
            <span className="text-[12.5px] font-medium leading-snug text-foreground/85 group-hover:text-foreground">
              {suggestion}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
