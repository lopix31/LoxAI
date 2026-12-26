import { Gauge } from "lucide-react";
import { useI18n } from "@/lib/i18n";

function formatCompact(num) {
  if (num >= 1000) return `${(num / 1000).toFixed(num % 1000 === 0 ? 0 : 1)}k`;
  return String(num);
}

export default function TokenMeter({ remaining = 0, limit = 50000 }) {
  const { t } = useI18n();
  const safeLimit = Math.max(1, limit);
  const ratio = Math.max(0, Math.min(1, remaining / safeLimit));
  const low = ratio < 0.2;

  return (
    <div
      title={`${t("chat.tokenLabel")}: ${remaining.toLocaleString()} / ${safeLimit.toLocaleString()} ${t("chat.tokenRemaining")}`}
      className={`mb-1.5 hidden items-center gap-1.5 rounded-lg border px-2 py-1 font-mono text-[10.5px] sm:flex ${
        low
          ? "border-destructive/40 bg-destructive/10 text-destructive"
          : "border-border bg-background/50 text-muted-foreground"
      }`}
    >
      <Gauge className="h-3 w-3 shrink-0" />
      <span>{formatCompact(remaining)}</span>
    </div>
  );
}
