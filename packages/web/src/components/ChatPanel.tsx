import { useState, useRef, useEffect, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import type { GraphPathEvent } from "@gamedesk/shared";
import { ENTITY_COLORS } from "@gamedesk/shared";
import { useChat } from "../hooks/useChat";

interface Props {
  onGraphPath: (path: GraphPathEvent) => void;
  suggestedQuery?: string | null;
  onSuggestedQueryConsumed?: () => void;
}

const TYPE_MAP: Record<string, string> = {
  game: "game",
  player: "player",
  category: "issue_category",
  platform: "platform",
  patch: "patch",
  ticket: "ticket",
  resolution: "resolution",
};

const ENTITY_REGEX = /\[(Game|Player|Category|Platform|Patch|Ticket|Resolution):\s*([^\]]+)\]/g;

/** Replace [Type: Name] with colored spans in a plain string */
function highlightEntities(text: string): ReactNode {
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  ENTITY_REGEX.lastIndex = 0;
  while ((match = ENTITY_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const rawType = match[1].toLowerCase();
    const entityType = TYPE_MAP[rawType] ?? rawType;
    const color = ENTITY_COLORS[entityType as keyof typeof ENTITY_COLORS] ?? "#888";
    parts.push(
      <span key={match.index} style={{ color, fontWeight: 600 }}>
        {match[2]}
      </span>,
    );
    lastIndex = ENTITY_REGEX.lastIndex;
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts.length > 0 ? <>{parts}</> : text;
}

/** Walk React children, applying entity highlighting to any string nodes */
function processChildren(children: ReactNode): ReactNode {
  if (typeof children === "string") return highlightEntities(children);
  if (Array.isArray(children)) return children.map((c, i) => <span key={i}>{processChildren(c)}</span>);
  return children;
}

function AssistantMessage({ content }: { content: string }) {
  return (
    <ReactMarkdown
      components={{
        p: ({ children }) => <p className="mb-2 last:mb-0">{processChildren(children)}</p>,
        strong: ({ children }) => <strong className="text-white font-semibold">{processChildren(children)}</strong>,
        em: ({ children }) => <em className="text-gray-400">{processChildren(children)}</em>,
        ul: ({ children }) => <ul className="list-disc list-inside mb-2 space-y-0.5">{children}</ul>,
        ol: ({ children }) => <ol className="list-decimal list-inside mb-2 space-y-0.5">{children}</ol>,
        li: ({ children }) => <li className="ml-1">{processChildren(children)}</li>,
        code: ({ children }) => (
          <code className="bg-[#0f1117] px-1 py-0.5 rounded text-amber-400 text-[11px]">{children}</code>
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

export function ChatPanel({ onGraphPath, suggestedQuery, onSuggestedQueryConsumed }: Props) {
  const { messages, sendMessage, isLoading } = useChat(onGraphPath);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  // When a graph node is clicked, populate the input
  useEffect(() => {
    if (suggestedQuery && !isLoading) {
      setInput(suggestedQuery);
      onSuggestedQueryConsumed?.();
    }
  }, [suggestedQuery, isLoading, onSuggestedQueryConsumed]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    sendMessage(input.trim());
    setInput("");
  }

  return (
    <aside className="flex-[2] min-w-[320px] bg-[#13151d] border-l border-[#2a2d37] flex flex-col">
      {/* Header */}
      <div className="p-3 border-b border-[#2a2d37]">
        <div className="font-bold text-[13px]">Support Intelligence Agent</div>
        <div className="text-green-500 text-[11px]">● Online — Gemini</div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 p-3 overflow-auto space-y-3">
        {messages.length === 0 && (
          <div className="text-gray-600 text-xs text-center mt-8">
            Ask a question about your support data...
          </div>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`rounded-xl px-3.5 py-2.5 text-[12px] leading-relaxed ${
              msg.role === "user"
                ? "bg-indigo-600 ml-10 rounded-br-sm"
                : "bg-[#1a1d27] mr-5 rounded-bl-sm"
            }`}
          >
            {msg.role === "assistant" ? (
              <div className="text-gray-300">
                <AssistantMessage content={msg.content} />
                {msg.isStreaming && <span className="animate-pulse ml-1">▊</span>}
              </div>
            ) : (
              <div className="text-white">{msg.content}</div>
            )}
          </div>
        ))}
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-3 border-t border-[#2a2d37]">
        <div className="flex items-center bg-[#1a1d27] rounded-lg overflow-hidden">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your support data..."
            className="flex-1 bg-transparent px-3 py-2.5 text-xs text-gray-300 outline-none placeholder-gray-600"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="px-3 text-indigo-500 hover:text-indigo-400 disabled:text-gray-700"
          >
            ➤
          </button>
        </div>
      </form>
    </aside>
  );
}
