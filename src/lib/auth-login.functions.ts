import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const USERNAME_RE = /^[a-zA-Z0-9_.]{3,30}$/;

export const checkUsername = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ username: z.string().regex(USERNAME_RE) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: taken, error } = await supabaseAdmin.rpc("is_username_taken", { _username: data.username });
    if (error) throw new Error("Could not check username");
    return { available: !taken };
  });

/** Signs in with an email, phone number or username plus password. Returns session tokens; never reveals the email. */
export const signInWithIdentifier = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ identifier: z.string().trim().min(3).max(254), password: z.string().min(1).max(200) }).parse(d),
  )
  .handler(async ({ data }) => {
    const fail = { ok: false as const, error: "That sign-in didn't match our records. Check your details and password." };
    let email = data.identifier;
    if (!email.includes("@")) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: found, error } = await supabaseAdmin.rpc("resolve_login_email", { _identifier: email });
      if (error || !found) return fail;
      email = found;
    }
    const { createClient } = await import("@supabase/supabase-js");
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const client = createClient(process.env["SUPABASE_URL"]!, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const h = new Headers(init?.headers);
          if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
          h.set("apikey", key);
          return fetch(input, { ...init, headers: h });
        },
      },
    });
    const { data: res, error } = await client.auth.signInWithPassword({ email, password: data.password });
    if (error || !res.session) {
      if (error?.message?.toLowerCase().includes("confirm")) {
        return { ok: false as const, error: "Please confirm your email first. Check your inbox for the link." };
      }
      return fail;
    }
    return { ok: true as const, access_token: res.session.access_token, refresh_token: res.session.refresh_token };
  });
