import { useEffect, useState } from "react";
import { Cpu, Download, Loader2, RefreshCw, Zap } from "lucide-react";
import {
  getLocalLlmState,
  getLocalModelMeta,
  loadLocalModel,
  LOCAL_MODELS,
  subscribeLocalLlm,
} from "@/lib/localLlm";
import { useI18n } from "@/lib/i18n";

function formatMB(bytes) {
  if (!bytes || bytes <= 0) return "";
  return `${Math.round(bytes / (1024 * 1024))} MB`;
}

export default function LocalModelBar({ hidden = false }) {
  const { lang } = useI18n();
  const [llm, setLlm] = useState(getLocalLlmState);

  useEffect(() => subscribeLocalLlm(setLlm), []);

  if (hidden) return null;

  const meta = getLocalModelMeta(llm.modelId);
  const isTr = lang !== "en";

  const handleLoad = (modelId = llm.modelId) => {
    loadLocalModel(modelId).catch(() => {});
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/80 bg-panel/75 px-3 py-1.5 text-[11.5px] backdrop-blur-md">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {llm.status === "ready" || llm.status === "generating" ? (
            <>
              <span className="h-2 w-2 shrink-0 rounded-full bg-primary shadow-[0_0_8px_currentColor]" />
              <span className="truncate font-medium text-foreground">
                {meta.label}{" "}
                <span className="text-muted-foreground">
                  {llm.status === "generating"
                    ? isTr
                      ? "· üretiyor…"
                      : "· generating…"
                    : isTr
                      ? "· tarayıcıda çevrimdışı hazır"
                      : "· ready offline"}
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-primary/25 bg-primary/10 px-1.5 py-0.5 font-mono text-[9.5px] uppercase text-primary">
                {llm.device === "webgpu" ? <Zap className="h-2.5 w-2.5" /> : <Cpu className="h-2.5 w-2.5" />}
                {llm.device === "webgpu" ? "WebGPU" : "CPU"}
              </span>
            </>
          ) : llm.status === "loading" ? (
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-primary" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="truncate text-foreground">
                    {isTr
                      ? "İlk kullanışta tarayıcınıza LoxAI'ın modeli indirilir"
                      : "On first use, LoxAI's model is downloaded to your browser"}{" "}
                    {llm.progress > 0 ? `%${llm.progress}` : "…"}
                  </span>
                  {llm.totalBytes > 0 && (
                    <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                      {formatMB(llm.loadedBytes)} / {formatMB(llm.totalBytes)}
                    </span>
                  )}
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-200"
                    style={{ width: `${Math.max(4, llm.progress)}%` }}
                  />
                </div>
              </div>
            </div>
          ) : llm.status === "error" ? (
            <span className="truncate text-destructive">
              {isTr ? "Model yüklenemedi:" : "Model load failed:"} {llm.error}
            </span>
          ) : (
            <span className="flex items-center gap-1.5 truncate text-muted-foreground">
              <Cpu className="h-3.5 w-3.5 shrink-0 text-primary" />
              {isTr
                ? `İlk kullanışta tarayıcınıza LoxAI'ın modeli indirilir (${meta.sizeLabel}).`
                : `On first use, LoxAI's model is downloaded to your browser (${meta.sizeLabel}).`}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {llm.status !== "loading" && llm.status !== "generating" && (
            <select
              aria-label="Local AI model"
              value={llm.modelId}
              onChange={(e) => handleLoad(e.target.value)}
              className="rounded-md border border-border bg-background px-2 py-1 text-[10.5px] text-foreground focus:border-primary/50 focus:outline-none"
            >
              {LOCAL_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} ({m.sizeLabel})
                </option>
              ))}
            </select>
          )}

          {llm.status === "idle" && (
            <button
              type="button"
              onClick={() => handleLoad(llm.modelId)}
              className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1 text-[10.5px] font-semibold text-primary-foreground transition-opacity hover:brightness-110"
            >
              <Download className="h-3 w-3" />
              {isTr ? "Yükle" : "Load"}
            </button>
          )}

          {llm.status === "error" && (
            <button
              type="button"
              onClick={() => handleLoad(llm.modelId)}
              className="inline-flex items-center gap-1 rounded-md border border-destructive/40 bg-destructive/10 px-2 py-1 text-[10.5px] font-semibold text-destructive hover:bg-destructive/20"
            >
              <RefreshCw className="h-3 w-3" />
              {isTr ? "Tekrar dene" : "Retry"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
