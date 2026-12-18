# Qurb development preview
Next.js App Router, TypeScript, local Arabic fonts, static export with base path /preview.

```sh
npm ci
npm test
npm run build
```
The parent Site Worker packages the exported application alongside its existing production routes. The preview is a separate training environment; it does not migrate or modify live records. Configure Supabase only after applying and auditing the migrations and implementing the required service API. See DECISIONS.md.
