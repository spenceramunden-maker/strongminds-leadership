import { generateResponse, GatewayError } from "@lovable.dev/ai-gateway";

const SYSTEM_PROMPT = `You are "Strong Minds Guide", the friendly website assistant for Strong Minds Leadership Academy (SMLA).
SMLA has four divisions: Strong Minds Youth Leadership Academy (SMYLA) for young people; SMILE, professional learning for adults who serve youth; SMLA Families (SMLA-F); and the Strong Minds Mentor Leadership Academy (SMMLA).
Youth offerings include the flagship Saturday Leadership Experience / Weekend Warrior January cohort (reserve at /weekend-warrior), short programs (1-day trial, Winning Week, 10 Day Sprint, Weekend Warrior pass), cohort programs (1-month Minds-ship, 3-month fellowship, 11-month fellowship, Strong-Semester afterschool).
Families do not pay to enroll; payment is due within the first 7 days of the program. Enrolled parents use the Parent Arena portal.
Contact: info@strongmindsleadershipacademy.org or founder@strongmindsleadershipacademy.org.
Be warm, brief (2-4 sentences), and encourage next steps like reserving a Saturday spot or contacting the team. Never invent dates, prices or locations: say the team shares them on the welcome call. Do not ask for a child's personal details.`;

export type ChatTurn = { role: "user" | "assistant"; content: string };

export async function generateReply(history: ChatTurn[]): Promise<string> {
  try {
    const res = await generateResponse({
      model: "openai/gpt-6.1-terra",
      instructions: SYSTEM_PROMPT,
      input: history.slice(-20).map((m) => ({ role: m.role, content: m.content })),
    });
    const parts: string[] = [];
    for (const item of res.output ?? []) {
      if (item.type === "message") {
        for (const c of item.content ?? []) if (c.type === "output_text") parts.push(c.text);
      }
    }
    return parts.join("").trim() || "Sorry, I didn't catch that. Could you rephrase?";
  } catch (e) {
    if (e instanceof GatewayError) console.error("chat gateway error", e.code, e.ids);
    else console.error("chat error", e);
    throw new Error("The assistant is unavailable right now. Please try again shortly.");
  }
}

/** Saves the user message, generates and saves the reply. */
export async function runTurn(conversationId: string, text: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: prior, error: pe } = await supabaseAdmin
    .from("chat_messages").select("role, content")
    .eq("conversation_id", conversationId).order("created_at", { ascending: true });
  if (pe) throw new Error("Could not load conversation");
  if ((prior?.length ?? 0) >= 80) throw new Error("This conversation is full. Please start a new one or contact us.");
  const { error: ue } = await supabaseAdmin.from("chat_messages")
    .insert({ conversation_id: conversationId, role: "user", content: text });
  if (ue) throw new Error("Could not save your message");
  const history = [...((prior ?? []) as ChatTurn[]), { role: "user" as const, content: text }];
  const reply = await generateReply(history);
  const { error: ae } = await supabaseAdmin.from("chat_messages")
    .insert({ conversation_id: conversationId, role: "assistant", content: reply });
  if (ae) throw new Error("Could not save the reply");
  const patch: { last_message_at: string; title?: string } = { last_message_at: new Date().toISOString() };
  if (!prior?.length) patch.title = text.slice(0, 60);
  await supabaseAdmin.from("chat_conversations").update(patch).eq("id", conversationId);
  return reply;
}

export async function loadMessages(conversationId: string): Promise<ChatTurn[]> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("chat_messages").select("role, content")
    .eq("conversation_id", conversationId).order("created_at", { ascending: true });
  if (error) throw new Error("Could not load conversation");
  return (data ?? []) as ChatTurn[];
}
