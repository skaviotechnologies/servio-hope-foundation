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

## Project rules
- Programme detail collections are stored on programme records and edited through the shared collection editor; projects link by programme ID and stories by selected IDs with public publication filters. Why: additional programme categories need no code changes and drafts never leak into related content.
- Public pages live under the `_site` pathless layout; admin pages under `_authenticated/admin*`. Why: shared header/footer vs. separate dashboard shell.
- All site content (settings, programs, projects, posts, messages) is read/written via the browser Supabase client with RLS; staff access via `has_role`/`is_staff`. Why: CMS editable without code.
- The `media` storage bucket is private (workspace blocks public buckets); uploads store 10-year signed URLs. Why: public images without a public bucket.
- First account to sign up becomes admin (DB trigger); later accounts need a role row. Why: bootstrap without manual DB work.
- About subsections and leadership profiles use dedicated publication-gated CMS records; only admins may modify them, and public queries filter published rows with deterministic display ordering. Why: draft approval must never expose unverified content or identities.
- AI features run in server functions (`*.functions.ts` + `*.server.ts`) via the AI Gateway and ground answers only in published CMS records. Why: keeps keys server-side and prevents invented claims.
- Project financial source records are staff-only; public reads use the masked public_project_finances view and published, unarchived project queries. Why: undisclosed budgets and unverified achievements must never reach public clients, including related-project listings.
- Project supporting documents use PDF uploads in the existing private media bucket and explicit external HTTPS links. Why: reuses staff-only storage permissions and avoids executable document uploads.
- Assistance requests are insert-only for the public (RLS forces new/unassigned/no notes); staff read/update, admins alone delete. Why: applicant data must stay private and cases can't be pre-filled by visitors.
- Articles use Tiptap JSON with an allowlisted React renderer; plain body text remains a compatibility fallback. Why: professional editing without rendering executable stored HTML.
- Article publication uses status plus a due timestamp enforced in RLS and all public queries; scheduled rows become visible on reads when due. Why: no background job is required and staff sessions cannot leak drafts through public pages.
- Event dates/times are stored as Kampala-local date+time with deadlines as instants; registration capacity, deadline and start cutoff are enforced by a locking DB trigger. Why: Uganda timezone consistency and no overbooking.
- Partner listings are admin-only writes with publication gating; partnership inquiries are public insert-only with staff review. Why: only approved partnerships are public and inquiries stay private.
