import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { MessageCircle, Plus, X } from "lucide-react";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  type PromptInputMessage,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { useSupabaseUser } from "@/hooks/useSupabaseUser";
import {
  getMemberChat,
  getVisitorChat,
  listMemberChats,
  sendMemberMessage,
  sendVisitorMessage,
} from "@/lib/chat.functions";

type Turn = { role: "user" | "assistant"; content: string };
type Thread = { id: string; title: string; last_message_at: string };

const VISITOR_KEY = "smla_chat_visitor";
const AUTO_OPENED = "smla_chat_auto_opened";
const AUTO_OPEN_MS = 10_000;

function getVisitorKey() {
  let k = localStorage.getItem(VISITOR_KEY);
  if (!k) {
    k = crypto.randomUUID();
    localStorage.setItem(VISITOR_KEY, k);
  }
  return k;
}

function Monogram({ size = 32 }: { size?: number }) {
  return (
    <img src="/favicon.png" alt="" width={size} height={size} className="shrink-0 rounded-md" />
  );
}

export function ChatWidget() {
  const { user, loading } = useSupabaseUser();
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [status, setStatus] = useState<"ready" | "submitted" | "error">("ready");
  const [error, setError] = useState<string | null>(null);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const loadedFor = useRef<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const fetchVisitor = useServerFn(getVisitorChat);
  const sendVisitor = useServerFn(sendVisitorMessage);
  const fetchThreads = useServerFn(listMemberChats);
  const fetchThread = useServerFn(getMemberChat);
  const sendMember = useServerFn(sendMemberMessage);

  // Pop up once per browser session after 10 seconds on the site.
  useEffect(() => {
    if (sessionStorage.getItem(AUTO_OPENED)) return;
    const t = window.setTimeout(() => {
      sessionStorage.setItem(AUTO_OPENED, "1");
      setOpen(true);
    }, AUTO_OPEN_MS);
    return () => window.clearTimeout(t);
  }, []);

  const refreshThreads = useCallback(async () => {
    const list = await fetchThreads();
    setThreads(list);
    return list;
  }, [fetchThreads]);

  // Load history when opened (visitor: single chat; member: latest thread).
  useEffect(() => {
    if (!open || loading) return;
    const who = user ? `u:${user.id}` : "visitor";
    if (loadedFor.current === who) return;
    loadedFor.current = who;
    setTurns([]);
    setThreadId(null);
    (async () => {
      try {
        if (user) {
          const list = await refreshThreads();
          if (list[0]) {
            setThreadId(list[0].id);
            setTurns((await fetchThread({ data: { id: list[0].id } })).messages);
          }
        } else {
          setTurns((await fetchVisitor({ data: { visitorKey: getVisitorKey() } })).messages);
        }
      } catch {
        setError("Couldn't load your earlier messages.");
      }
    })();
  }, [open, loading, user, refreshThreads, fetchThread, fetchVisitor]);

  useEffect(() => {
    if (open) textareaRef.current?.focus();
  }, [open, threadId, status]);

  const selectThread = async (id: string | null) => {
    setThreadId(id);
    setError(null);
    setTurns(id ? (await fetchThread({ data: { id } })).messages : []);
  };

  const handleSubmit = async (msg: PromptInputMessage) => {
    const text = msg.text.trim();
    if (!text || status === "submitted") return;
    setInput("");
    setError(null);
    setTurns((t) => [...t, { role: "user", content: text }]);
    setStatus("submitted");
    try {
      if (user) {
        const res = await sendMember({ data: { id: threadId, text } });
        setTurns((t) => [...t, { role: "assistant", content: res.reply }]);
        if (res.id !== threadId) setThreadId(res.id);
        void refreshThreads();
      } else {
        const res = await sendVisitor({ data: { visitorKey: getVisitorKey(), text } });
        setTurns((t) => [...t, { role: "assistant", content: res.reply }]);
      }
      setStatus("ready");
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Chat with Strong Minds"
        className="fixed bottom-5 right-5 z-50 flex size-14 items-center justify-center rounded-full bg-foreground text-background shadow-lg ring-2 ring-primary"
      >
        <MessageCircle className="size-6" />
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-label="Strong Minds chat"
      className="fixed inset-x-3 bottom-3 z-50 flex h-[min(600px,calc(100dvh-1.5rem))] flex-col overflow-hidden rounded-xl border border-border bg-background shadow-2xl sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[380px]"
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 bg-foreground px-4 py-3 text-background">
        <div className="flex min-w-0 items-center gap-3">
          <Monogram />
          <div className="min-w-0">
            <p className="truncate font-serif text-base">Strong Minds Guide</p>
            <p className="truncate text-xs opacity-70">Ask about programs & enrollment</p>
          </div>
        </div>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="shrink-0 rounded p-1 hover:bg-background/10">
          <X className="size-5" />
        </button>
      </div>

      {user && (
        <div className="flex items-center gap-2 border-b border-border px-3 py-2">
          <select
            aria-label="Your conversations"
            value={threadId ?? ""}
            onChange={(e) => void selectThread(e.target.value || null)}
            className="min-w-0 flex-1 truncate rounded-md border border-input bg-background px-2 py-1 text-sm"
          >
            {!threadId && <option value="">New conversation</option>}
            {threads.map((t) => (
              <option key={t.id} value={t.id}>{t.title}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void selectThread(null)}
            className="flex shrink-0 items-center gap-1 rounded-md border border-input px-2 py-1 text-xs font-medium"
          >
            <Plus className="size-3.5" /> New
          </button>
        </div>
      )}

      <Conversation className="min-h-0 flex-1">
        <ConversationContent>
          {turns.length === 0 ? (
            <ConversationEmptyState
              icon={<Monogram size={48} />}
              title="Hi! I'm the Strong Minds Guide."
              description="Curious about our Saturday Leadership Experience, programs or enrolling? Ask me anything."
            />
          ) : (
            turns.map((t, i) => (
              <Message key={i} from={t.role}>
                <MessageContent className="group-[.is-user]:bg-foreground group-[.is-user]:text-background">
                  {t.role === "assistant" ? <MessageResponse>{t.content}</MessageResponse> : t.content}
                </MessageContent>
              </Message>
            ))
          )}
          {status === "submitted" && (
            <Message from="assistant">
              <MessageContent>
                <Shimmer>Thinking…</Shimmer>
              </MessageContent>
            </Message>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="border-t border-border p-3">
        <PromptInput onSubmit={handleSubmit}>
          <PromptInputTextarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your question…"
          />
          <PromptInputFooter className="justify-end">
            <PromptInputSubmit status={status === "submitted" ? "submitted" : "ready"} disabled={!input.trim() || status === "submitted"} />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </div>
  );
}
