import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { db } from "@/api/base44Client";
import TextThread from "@/components/chat/TextThread";
import ImageThread from "@/components/chat/ImageThread";

export default function ChatPanel({ conversationId, mode, onModeChange, onCreated, onChanged }) {
  const [history, setHistory] = useState(null);

  useEffect(() => {
    let alive = true;
    if (!conversationId) {
      setHistory([]);
      return;
    }
    setHistory(null);
    db.entities.Message.filter(
      { conversation_id: conversationId },
      { sort: "created_date", limit: 200 }
    )
      .then((page) => {
        if (alive) setHistory(page.items ?? []);
      })
      .catch(() => {
        if (alive) setHistory([]);
      });
    return () => {
      alive = false;
    };
  }, [conversationId]);

  if (history === null) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
      </div>
    );
  }

  if (mode === "image") {
    return (
      <ImageThread
        conversationId={conversationId}
        initialMessages={history}
        onModeChange={onModeChange}
        onCreated={onCreated}
        onChanged={onChanged}
      />
    );
  }

  return (
    <TextThread
      conversationId={conversationId}
      mode={mode}
      onModeChange={onModeChange}
      initialMessages={history.map((message) => ({
        id: message.id,
        role: message.role,
        content: message.content || "",
        image_url: message.image_url || null,
        image_meta: message.image_meta || null,
        sources: message.sources || [],
        used_memory: Boolean(message.used_memory),
        parts: [{ type: "text", content: message.content || "" }],
      }))}
      onCreated={onCreated}
      onChanged={onChanged}
    />
  );
}
