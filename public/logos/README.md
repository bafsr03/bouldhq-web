# Client logos

One file per project, named for its `slug` in `lib/content/work.ts`, referenced
there as `logo: '/logos/<slug>.png'`.

A project with no `logo` renders a monogram instead of a broken image. That is a
deliberate fallback, not a bug — but a real logo is always better.

## Current state

All present.

**JCK Approved was removed** (September 2026): the storefront is permanently
down, so the card came off Home, Work, and the ecommerce page along with its
logo. If it ever comes back, add the project to `PROJECTS` and re-fetch the
logo with the `curl` in the next section.

**Joon Distribution and ROSN by O's were removed** (December 2026): both Shopify
stores are frozen. Their logos are in git history if either store comes back.

## Adding or replacing one

Most were pulled from each client's live storefront. Two came from bouldhq.com's
own Shopify CDN, which is the better source when a client's site is down or its
asset has a background baked in — it serves exactly the files the old theme
referenced as `shopify://shop_images/`:

```bash
# Example: a client's own storefront returns 403, but the logo the old theme
# referenced as shopify://shop_images/ is still served from Bould's CDN.
curl -L "https://bouldhq.com/cdn/shop/files/<file>.png?width=800" \
  -o public/logos/<slug>.png
```

To refresh one from the client's own site:

```bash
# Shopify's CDN resizes on demand — ask for a large render, not the 36px one
# the site's header happens to use.
curl -L "https://<client-domain>/cdn/shop/files/<file>.png?width=800" \
  -o public/logos/<slug>.png
```

Prefer a transparent PNG at roughly 800px on its longest edge. The card caps
display at 8rem tall and uses `object-fit: contain`, so any aspect ratio works
without distortion — but a logo baked onto a white rectangle will show that
rectangle against the dark card.
