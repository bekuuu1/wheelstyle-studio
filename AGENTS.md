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

## Rules
- The wheel catalog (names, pictures, visibility, featured) lives in the `wheels` table (src/lib/wheels.ts); price, sizes, cart and checkout come from the linked Shopify product via shopify_handle — checkout must be the Storefront-API-created URL, never mock products.
- Admin access is the `admin` role in `user_roles` checked with `has_role()` in RLS; wheel pictures live in the private `wheel-images` bucket served by long-lived signed links because public buckets are blocked in this workspace.
- AI wheel try-on runs through the server route /api/try-on (streams image edits from the AI gateway) — keeps the API key server-side and allows SSE streaming.
- Image edits use the configured provider's native request format in the server-only image helper; preserve ordered car/wheel references and streaming so provider switches do not drop uploaded images.
- Try-on results are independent entries with their own wheel, creation status, and save state so later selections cannot change prior purchase/save actions.
- Customer accounts use Lovable Cloud auth; saved try-ons live in try_ons table + private try-ons storage bucket under {user_id}/ folders — RLS keeps each user's pictures private.
