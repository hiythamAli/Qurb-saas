# قُرب | Qurb SaaS

Private development source repository. The current owner-only preview is https://qurb-loyalty.yummypenguin.chatgpt.site/preview/.

## Development

The Next.js app lives in `next-qurb/`. Run `cd next-qurb`, `npm ci`, `npm test`, then `npm run dev` (open `/preview/`). Run `npm run build` for the static preview export. The root Worker and migrations back the existing Sites application. Build the Worker from the repository root with `node scripts/build.mjs` after the Next.js build.

Development preview is not production-ready. No customer data, live database exports, environment credentials or `node_modules` belong in this repository. See `next-qurb/DECISIONS.md` for outstanding integrations and security items. Publishing is performed separately on the hosting service.
