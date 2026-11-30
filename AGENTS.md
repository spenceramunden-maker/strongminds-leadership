<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Website chat: AI calls and all chat table writes go through server functions using the admin client (src/lib/chat.*); tables are staff-read-only via RLS. Why: anonymous visitors must chat without accounts while transcripts stay private to founder tools.
- Chat model is openai/gpt-6.1-terra (Responses). Why: it's allowed by the workspace retention policy.
- Parent sign-in accepts email, phone or username: the server resolves it via service-role-only SQL function resolve_login_email and returns session tokens, never the email. Why: avoid exposing parent emails to anonymous callers.
