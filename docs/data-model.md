# Data model and access boundaries

```mermaid
erDiagram
  USERS ||--o{ VEHICLES : owns
  CONFIGURATIONS ||--o{ VEHICLES : describes
  CATEGORIES ||--o{ COMPONENTS : groups
  COMPONENTS ||--o{ PARTS : describes
  PARTS ||--o{ COMPATIBILITY : has
  CONFIGURATIONS ||--o{ COMPATIBILITY : constrains
  CONFIGURATIONS ||--o{ ISSUES : scopes
  COMPONENTS ||--o{ LESSONS : explains
  SOURCES ||--o{ ISSUES : supports
  SOURCES ||--o{ LESSONS : supports
  USERS ||--o{ LISTINGS : sells
  PARTS ||--o{ LISTINGS : identifies
  LISTINGS ||--o{ PHOTOS : displays
  USERS ||--o{ SAVED_LISTINGS : saves
  LISTINGS ||--o{ CONVERSATIONS : concerns
  CONVERSATIONS ||--o{ MESSAGES : contains
  LISTINGS ||--o{ ORDERS : purchased
  ORDERS ||--o| REVIEWS : qualifies
  USERS ||--o{ REPORTS : files
  REPORTS ||--o{ MODERATION_ACTIONS : resolves
```

`users` contains private email and password hash alongside the public display name. Public seller responses use an explicit field allowlist. `sessions` stores SHA-256 digests of cryptographically random tokens with seven-day expiry; cookies are HttpOnly and SameSite=Lax. Session rows are invalid after expiry or logout. There is no shared demo login. Sample identities cannot log in.

`vehicles` is always queried with the authenticated owner. Its VIN is private and never joined into marketplace/public profile responses. Mileage and nickname are optional. Editing a saved vehicle creates a fresh configuration so it cannot silently rewrite a shared catalog configuration. Only admins can alter shared records through the admin routes. Production dates are ISO dates; known build date is stored in `production_start` for the individual vehicle configuration. The shared configuration model also supports an end date.

`components` are general types (for example, alternator), while `parts` are manufacturer/part-number records. `compatibility` connects those specific parts to exact configurations. Confirmed records must come from a trusted catalog with provenance in `basis`. Date restrictions require a known in-range build date. Sample products never produce a confirmed result. Unmatched records remain uncertain; a mismatching claimed configuration conservatively produces not compatible. This is not an interchange database.

`listings` can reference a specific catalog part or describe an owner-supplied part with no verified catalog link. The latter's fitment statement is always a seller claim. Mutations require the seller ID from the authenticated session; request bodies cannot set seller, sample status or catalog part links. Active listings and their photos are public. Archived/sold listing details and photos require their owner. Photo upload authorization runs before multipart parsing; limit is six images per listing, five MB each. JPEG/PNG/WebP signatures are checked, SVG and client filenames are not trusted. Files are outside the static root. Photos are served only through listing-aware access checks.

Conversations are unique per listing/buyer. Only buyer and seller can read or append messages, and the sender ID comes from the session. A third party receives 404. Sample sellers and self-messaging are blocked. Messaging has no automatic polling, delivery receipts or notification integration.

There is deliberately **no public order-creation endpoint**. A future trusted payment webhook must verify the provider signature and amount, currency, seller, inventory and buyer, then transactionally create/update an order. Use a unique provider reference and idempotency for retries. Only `completed` orders with a nonempty trusted `payment_reference` can qualify for reviews. The server verifies the reviewer is that order's buyer, is not the seller and has not reviewed it already; the database enforces unique `order_id`. Sample reviews are explicitly marked and linked to a `demonstration` order that cannot qualify through the API or count as a sale. Marking inventory sold never creates an order.

`reports` can target listings or reviews; admins see reports and can dismiss, archive a reported listing or remove a reported review. These actions write an audit record. Regular users cannot use administrator routes. The privileged local CLI is the only included role-grant mechanism.

The initial migration is safe to apply repeatedly to the same schema. For future schema changes, add numbered migrations and a runner that checks the migrations table before applying each transaction. Never replace a deployed database with the sample database. SQLite foreign keys are enabled and all user values use bound SQL parameters; dynamic column/table identifiers come from server-owned allowlists or parsed object schemas.
