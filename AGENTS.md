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
- Products, cart and checkout come only from Shopify Storefront API (src/lib/shopify.ts, src/stores/cartStore.ts) — no mock products; checkout must be the API-created URL.
- AI wheel try-on runs through the server route /api/try-on (streams image edits from the AI gateway) — keeps the API key server-side and allows SSE streaming.
