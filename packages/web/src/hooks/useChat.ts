import { useState, useCallback } from "react";
import type { GraphPathEvent } from "@gamedesk/shared";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  toolCalls?: Array<{ tool: string; args: string }>;
  isStreaming?: boolean;
}

export function useChat(onGraphPath: (path: GraphPathEvent) => void) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const sendMessage = useCallback(async (text: string) => {
    const userMsg: ChatMessage = { id: Date.now().toString(), role: "user", content: text };
    const assistantMsg: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: "assistant",
      content: "",
      toolCalls: [],
      isStreaming: true,
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let currentEventType = "text";
      const accumulatedNodeIds = new Set<string>();

      if (!reader) return;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (line.startsWith("event: ")) {
            currentEventType = line.slice(7).trim();
            continue;
          }
          if (line.startsWith("data: ")) {
            const data = line.slice(6);

            if (currentEventType === "text") {
              setMessages((prev) => {
                const updated = [...prev];
                const last = updated[updated.length - 1];
                if (last.role !== "assistant") return prev;
                return [
                  ...updated.slice(0, -1),
                  { ...last, content: last.content + data },
                ];
              });
            } else if (currentEventType === "tool_call") {
              setMessages((prev) => {
                const updated = [...prev];
                const last = updated[updated.length - 1];
                if (last.role !== "assistant") return prev;
                const parsed = JSON.parse(data);
                return [
                  ...updated.slice(0, -1),
                  { ...last, toolCalls: [...(last.toolCalls ?? []), { tool: parsed.tool, args: JSON.stringify(parsed.args) }] },
                ];
              });
            } else if (currentEventType === "graph_path") {
              const pathData = JSON.parse(data) as GraphPathEvent;
              for (const id of pathData.nodeIds) accumulatedNodeIds.add(id);
              onGraphPath({ nodeIds: Array.from(accumulatedNodeIds), edgePairs: pathData.edgePairs });
            }
          }
        }
      }

      // Mark streaming complete
      setMessages((prev) => {
        const updated = [...prev];
        const last = updated[updated.length - 1];
        return [...updated.slice(0, -1), { ...last, isStreaming: false }];
      });
    } catch (err) {
      setMessages((prev) => {
        const updated = [...prev];
        const last = updated[updated.length - 1];
        return [
          ...updated.slice(0, -1),
          { ...last, content: "Error connecting to the agent.", isStreaming: false },
        ];
      });
    } finally {
      setIsLoading(false);
    }
  }, [onGraphPath]);

  return { messages, sendMessage, isLoading };
}
