import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { runTurn, loadMessages } from "./chat.server";

const visitorKey = z.string().uuid();
const text = z.string().trim().min(1).max(2000);

async function findVisitorConversation(key: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.from("chat_conversations").select("id")
    .eq("visitor_key", key).is("user_id", null).maybeSingle();
  return data?.id ?? null;
}

export const getVisitorChat = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ visitorKey }).parse(d))
  .handler(async ({ data }) => {
    const id = await findVisitorConversation(data.visitorKey);
    return { messages: id ? await loadMessages(id) : [] };
  });

export const sendVisitorMessage = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ visitorKey, text }).parse(d))
  .handler(async ({ data }) => {
    let id = await findVisitorConversation(data.visitorKey);
    if (!id) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: row, error } = await supabaseAdmin.from("chat_conversations")
        .insert({ visitor_key: data.visitorKey }).select("id").single();
      if (error) throw new Error("Could not start chat");
      id = row.id;
    }
    return { reply: await runTurn(id, data.text) };
  });

export const listMemberChats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("chat_conversations")
      .select("id, title, last_message_at").eq("user_id", context.userId)
      .order("last_message_at", { ascending: false }).limit(30);
    if (error) throw new Error("Could not load chats");
    return data ?? [];
  });

async function ownedConversation(id: string, userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.from("chat_conversations").select("id")
    .eq("id", id).eq("user_id", userId).maybeSingle();
  if (!data) throw new Error("Conversation not found");
}

export const getMemberChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await ownedConversation(data.id, context.userId);
    return { messages: await loadMessages(data.id) };
  });

export const sendMemberMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid().nullable(), text }).parse(d))
  .handler(async ({ data, context }) => {
    let id = data.id;
    if (id) await ownedConversation(id, context.userId);
    else {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: row, error } = await supabaseAdmin.from("chat_conversations")
        .insert({ user_id: context.userId }).select("id").single();
      if (error) throw new Error("Could not start chat");
      id = row.id;
    }
    return { id, reply: await runTurn(id, data.text) };
  });
