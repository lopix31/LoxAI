import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DefaultCatchBoundary({ error, reset }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold">Bir hata oluştu</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {error?.message || "Beklenmeyen bir sorunla karşılaşıldı."}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          {reset && (
            <Button onClick={reset} variant="outline">
              <RotateCcw className="h-4 w-4" />
              Tekrar dene
            </Button>
          )}
          <Button onClick={() => { window.location.href = import.meta.env.BASE_URL || "/"; }}>Ana sayfaya dön</Button>
        </div>
      </div>
    </div>
  );
}
