# Qurb: self-service purchase verification
Status: design proposal; not deployed. Keep the existing D1 application accessible via /app during feature-parity migration. The Next preview is a separate training surface, not a replacement ledger.

## Product modes
1. **Integrated checkout (recommended):** when a POS records a completed eligible purchase, a verified connector associates a unique external transaction with the merchant/branch. Qurb creates a random single-use claim token; a supported POS prints it as a QR or provides a digital receipt link. Customer scans, signs in to or opens their existing store membership, and claims. The cashier does not open Qurb. If the POS directly identifies the customer, it may instead accrue automatically; a receipt can never accrue twice.
2. **No POS integration:** owner generates limited batches of one-time claim vouchers, visible as printed single-use codes under scratch-off or individually dispensed by a staff member at actual purchase. Prefer small, auditable batches with an owner-configured value, expiry and per-device issuance limits. This is an operational compromise, not proof of payment. Never place a whole usable batch in public view.
3. **Static printed QR:** join/open the card only. It does not authorize a purchase stamp. A public QR, IP address, GPS, cookie, daily cooldown or receipt photo alone cannot prove a sale. Receipt photo/manual number without a verified transaction is a review request, not automatic credit.
4. **Manual cashier fallback:** keep the scan screen for exceptions, customers without phones and reward fulfillment. Offline issue/claim is pending until server verification, never immediately authoritative.

## Security and consistency
- Trusted, merchant-scoped POS connector; validate webhook signatures and merchant mapping, fetch authoritative paid transaction if needed; deduplicate event IDs and unique external purchase IDs. Handle voids/refunds and partial refunds according to published program rules.
- Generate unpredictable high-entropy claim tokens, save only a cryptographic hash, bind each to a recorded paid transaction, branch, eligible amount/currency/program, issued time and expiry. Avoid exposing payment details in the URL. A GET only displays a confirmation page; POST after membership/session verification claims the reward. No location tracking requirement.
- In a single database transaction, lock/atomically reserve the unclaimed purchase, validate eligibility/expiry/merchant, insert a unique ledger record keyed by purchase ID, mark the token claimed, and return the confirmed balance. A repeated request by the same customer returns the original result; another customer cannot claim it. Rate limit issuance and claim attempts, block malformed tokens, audit rejected attempts, support revocation. Never trust client-provided amount or stamp count.
- First claimant can still misuse a photographed receipt before its legitimate owner; mitigate through short configurable expiry, customer binding at purchase where supported, limited claim amounts, suspicious-activity review and merchant support. Do not promise fraud elimination. Refund reversals must be compensating ledger entries with audit trail.
- Separate payment currency from display locale, use ISO 4217 and minor-unit rules. QR receipt printing requires actual POS capabilities and commercial/provider access; no assumption that all regions or fiscal invoice QR formats support custom links.

## Rollout gates
- Build a provider-independent adapter interface and test with synthetic paid orders and unique receipts before connecting live POS.
- Provide QR claim UX, token expiration, duplicate claim, cross-shop, concurrent claim, replay, canceled/refunded purchase, offline retry and redemption tests. Run load/pentest in isolated staging only.
- Select POS integrations based on merchants' actual systems and availability in each country; retail/e-commerce support varies. Square's payment events are an example of a source for payment status, not evidence that a receipt-printing integration is available for every Square product. Validate receipt customization on each provider.
- Maintain a feature-parity inventory of existing /app functionality (merchant onboarding, ticket configuration, customer wallet, coupons, subscriptions, campaigns, push, data exports, roles and current database). Migrate by feature, with compatibility and tests, not a visual rewrite that silently removes capabilities.

## References
- CAKE loyalty receipt claims: https://university.cake.net/articles/Knowledge/CAKE-Loyalty-Claim-Missing-Points
- Wendy's receipt reward claims: https://www.wendys.com/rewards
- Square payment webhook documentation: https://developer.squareup.com/docs/payments-api/webhooks
- OWASP Transaction Authorization: https://cheatsheetseries.owasp.org/cheatsheets/Transaction_Authorization_Cheat_Sheet.html
