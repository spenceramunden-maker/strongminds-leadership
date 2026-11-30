import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin/chats")({
  component: AdminChats,
});

function AdminChats() {
  const [selected, setSelected] = useState<string | null>(null);
  const convos = useQuery({
    queryKey: ["admin-chats"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("chat_conversations")
        .select("id, title, user_id, last_message_at")
        .order("last_message_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
  });
  const messages = useQuery({
    queryKey: ["admin-chat", selected],
    enabled: !!selected,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("chat_messages")
        .select("id, role, content, created_at")
        .eq("conversation_id", selected!)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="container-page py-10">
      <h1 className="text-2xl text-foreground">Website chats</h1>
      <p className="mt-2 text-sm text-muted-foreground">Conversations visitors and members had with the website assistant.</p>
      <div className="mt-6 grid gap-6 md:grid-cols-[320px_minmax(0,1fr)]">
        <ul className="max-h-[70vh] space-y-1 overflow-y-auto rounded-lg border border-border p-2">
          {convos.isLoading && <li className="p-2 text-sm text-muted-foreground">Loading…</li>}
          {convos.data?.length === 0 && <li className="p-2 text-sm text-muted-foreground">No chats yet.</li>}
          {convos.data?.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => setSelected(c.id)}
                className={`w-full rounded-md p-2 text-left text-sm ${selected === c.id ? "bg-foreground text-background" : "hover:bg-muted"}`}
              >
                <span className="block truncate font-medium">{c.title}</span>
                <span className="block text-xs opacity-70">
                  {c.user_id ? "Member" : "Visitor"} · {new Date(c.last_message_at).toLocaleString()}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="min-h-[300px] rounded-lg border border-border p-4">
          {!selected && <p className="text-sm text-muted-foreground">Pick a conversation to read it.</p>}
          <div className="space-y-3">
            {messages.data?.map((m) => (
              <div key={m.id} className={m.role === "user" ? "ml-auto max-w-[85%] rounded-lg bg-foreground px-3 py-2 text-sm text-background" : "max-w-[85%] text-sm text-foreground"}>
                <p className="whitespace-pre-wrap">{m.content}</p>
                <p className="mt-1 text-[10px] opacity-60">{new Date(m.created_at).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
