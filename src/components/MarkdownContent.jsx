import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { useI18n } from "@/lib/i18n";

function CodeBlock({ language, code }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-border bg-black/50 text-white">
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] text-white/60">
        <span className="font-mono uppercase tracking-wider">{language || "code"}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 transition-colors hover:bg-white/10 hover:text-white"
        >
          {copied ? <Check className="h-3 w-3 text-brand" /> : <Copy className="h-3 w-3" />}
          {copied ? t("common.copied") : t("common.copy")}
        </button>
      </div>
      <pre className="scrollbar-thin overflow-x-auto p-3.5 text-[12.5px] leading-relaxed">
        <code className="font-mono">{code}</code>
      </pre>
    </div>
  );
}

function renderInline(text, keyPrefix) {
  const parts = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;
  let lastIndex = 0;
  let match;
  let idx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("`")) {
      parts.push(
        <code
          key={`${keyPrefix}-c-${idx++}`}
          className="rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-[12.5px]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**")) {
      parts.push(
        <strong key={`${keyPrefix}-b-${idx++}`} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*")) {
      parts.push(<em key={`${keyPrefix}-i-${idx++}`}>{token.slice(1, -1)}</em>);
    } else if (token.startsWith("[")) {
      const m = token.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
      if (m) {
        parts.push(
          <a
            key={`${keyPrefix}-a-${idx++}`}
            href={m[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary underline underline-offset-2"
          >
            {m[1]}
          </a>
        );
      } else {
        parts.push(token);
      }
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export function MarkdownContent({ content = "" }) {
  const blocks = [];
  const fenceRegex = /```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;

  while ((match = fenceRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      blocks.push({ type: "text", value: content.slice(lastIndex, match.index) });
    }
    blocks.push({ type: "code", language: match[1] || "", value: match[2].replace(/\n$/, "") });
    lastIndex = fenceRegex.lastIndex;
  }
  if (lastIndex < content.length) {
    blocks.push({ type: "text", value: content.slice(lastIndex) });
  }

  return (
    <div className="space-y-2 text-[14px] leading-relaxed break-words">
      {blocks.map((block, bIdx) => {
        if (block.type === "code") {
          return <CodeBlock key={`b-${bIdx}`} language={block.language} code={block.value} />;
        }

        const lines = block.value.split("\n");
        const elements = [];
        let listItems = [];

        const flushList = (key) => {
          if (!listItems.length) return;
          elements.push(
            <ul key={key} className="my-1.5 ml-5 list-disc space-y-1">
              {listItems.map((item, i) => (
                <li key={i}>{renderInline(item, `${key}-${i}`)}</li>
              ))}
            </ul>
          );
          listItems = [];
        };

        lines.forEach((line, lIdx) => {
          const trimmed = line.trim();
          const key = `b-${bIdx}-l-${lIdx}`;
          if (!trimmed) {
            flushList(`${key}-ul`);
            return;
          }
          if (/^[-*]\s+/.test(trimmed)) {
            listItems.push(trimmed.replace(/^[-*]\s+/, ""));
            return;
          }
          if (/^\d+\.\s+/.test(trimmed)) {
            listItems.push(trimmed.replace(/^\d+\.\s+/, ""));
            return;
          }
          flushList(`${key}-ul`);
          if (trimmed.startsWith("### ")) {
            elements.push(
              <h4 key={key} className="pt-2 text-[14.5px] font-semibold text-foreground">
                {renderInline(trimmed.slice(4), key)}
              </h4>
            );
          } else if (trimmed.startsWith("## ")) {
            elements.push(
              <h3 key={key} className="pt-2 text-[16px] font-semibold text-foreground">
                {renderInline(trimmed.slice(3), key)}
              </h3>
            );
          } else if (trimmed.startsWith("# ")) {
            elements.push(
              <h2 key={key} className="pt-2 text-[18px] font-bold text-foreground">
                {renderInline(trimmed.slice(2), key)}
              </h2>
            );
          } else if (trimmed.startsWith("> ")) {
            elements.push(
              <blockquote
                key={key}
                className="border-l-2 border-primary/50 pl-3 italic text-muted-foreground"
              >
                {renderInline(trimmed.slice(2), key)}
              </blockquote>
            );
          } else {
            elements.push(
              <p key={key} className="whitespace-pre-wrap">
                {renderInline(line, key)}
              </p>
            );
          }
        });

        flushList(`b-${bIdx}-end-ul`);
        return <div key={`b-${bIdx}`} className="space-y-1.5">{elements}</div>;
      })}
    </div>
  );
}
