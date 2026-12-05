# Mobile Mechanic

A working mobile-first garage, 3D component explorer, educational symptom guide, and inquiry-based parts marketplace. The initial catalog uses a **sample 2017 Acura MDX, Technology Package, 3.5L V6, SH-AWD**.

## Run locally

Requires **Node.js 22.13+** (tested with 22.23.1). Node 22 may print an experimental SQLite notice.

```sh
npm ci
npm start
```

Open **http://localhost:3000**. Create an account from the account menu; there are no shared demo credentials. Use `npm run dev` for server reload on file changes. Optional environment variables are documented in [.env.example](.env.example); copy it to `.env` to customize them.

The database is created automatically at `data/app.sqlite` and uploaded photos at `data/photos/`. These are persistent across restarts and excluded from Git. Do not delete this directory to update the app. `DATA_DIR` overrides its location. Do not expose it as a static directory.

## What works

- Registration, login, logout, profile name updates, scrypt password hashing, expiring HttpOnly sessions, same-origin write checks and request limits.
- Private multi-vehicle garages: manual entry, optional VIN, review before save, edit, remove and active-vehicle switching. VINs never appear on public listings or seller profiles.
- A **real server-side NHTSA vPIC lookup** with timeout, format checks, decoded-field disclosure and manual fallback. NHTSA may return incomplete results. A valid format and ISO 3779 check digit catch common typos before lookup, though they are not proof of vehicle identity. [NHTSA API documentation](https://vpic.nhtsa.dot.gov/api/).
- Camera **barcode** scanning on browsers with `BarcodeDetector`, camera permission and a secure context (HTTPS or localhost). Manual entry remains available. Printed-text OCR is not connected.
- Uploaded MDX model in Three.js, optimized to a 1.59 MB GLB. Smooth rotation/zoom, animated camera focus on selected parts, brake-assembly reveal, reset, eight system categories and an unobstructed part panel. Reduced-motion mode snaps directly; missing assets use the schematic and no-WebGL devices retain the component list. Model year and internal hotspots are **not verified MDX service information**. See [asset provenance and conversion](docs/assets.md).
- Component search by name, system, symptom and sample part number; related components, learning lessons, glossary, warning-light and maintenance concepts.
- A guided, rule-based symptom flow with free text, follow-up questions, possible causes, simple next observations, safety flags and acknowledgment before researching listings. No diagnosis or confidence scores are generated.
- Marketplace search and filters (category, price, condition, location, rating, fitment, saved); detail pages, saved listings, seller profiles, inventory creation/preview/edit/archive/sold status, photo upload/reordering and quantity updates.
- Buyer/seller private conversations and replies for real user-created listings. Reopen to refresh; no live push or email notifications. Create a second account in another browser to try the buyer flow.
- Review eligibility enforced server-side: completed order, trusted payment reference, correct buyer, no self-reviews and one review per order. Seller responses, reporting, and actual completed-order counts. **No payment provider is connected, so the public UI cannot create an eligible order.** Tests create trusted order fixtures directly.
- Role-protected administrator tools for reports, listing/review moderation, shared configuration data, sources and lessons.

## Sample data and compatibility

The initial dataset has one example configuration, nine component types, four fictional purchasable parts/listings, three general issue examples, nine component lessons and one explicitly labeled sample review. The sample seller and buyer cannot sign in. Sample orders use `demonstration`, never `completed`, and do not count as actual sales. No verified-purchase badge is shown. No sample listing can receive messages or payments.

The component library describes general systems. Shared lessons are general education; no other make/model has model-specific catalog coverage. Common-problem examples are labeled **general automotive issues**, not documented MDX defects or frequency rankings. Sources and review dates are displayed. No prevalence dataset is connected.

Compatibility has three states: `confirmed`, `not compatible`, `needs verification`. Exact configuration comparison includes year, trim, engine and drivetrain, with production-date restrictions checked where provided. Unknown build dates remain uncertain for date-restricted records. Seller configuration claims are shown separately from curated part-fitment records. **Sample products can never establish confirmed fitment.** Differences are conservatively excluded, even if a manufacturer might later document interchangeability. A user-created listing without verified manufacturer data remains uncertain. Only trusted data import should create confirmed records.

## Database and application structure

- [migrations/001_initial.sql](migrations/001_initial.sql): initial, idempotent schema, applied on startup; foreign keys and WAL enabled.
- [lib/catalog.js](lib/catalog.js): original sample data and educational content.
- [server.js](server.js): validation, authentication, ownership checks, catalog, fitment and marketplace APIs.
- [public/app.js](public/app.js): connected single-page screens and forms.
- [public/explorer.js](public/explorer.js): uploaded-model loader, schematic fallback, camera transitions and component highlighting; renders only while needed, with capped pixel density and resource cleanup.
- [docs/data-model.md](docs/data-model.md): entities, privacy and integration contracts.

All application data is server-persisted in SQLite. The frontend uses native ES modules without a separate build step. Express, Zod and SQLite keep this small app easy to run; Three.js provides GPU rendering with an accessible list fallback. This is a single-server stack; use a managed relational database and object store if scaling to multiple application replicas.

## Test

```sh
npm test
npx playwright install chromium
npm run test:e2e
```

API tests use an isolated temporary database and exercise ownership, VIN errors, garage switching, listing updates, compatibility, messages, photo validation, review eligibility, duplicate/self-review prevention, reports and session behavior. Browser tests cover mobile navigation, parts search, symptom results, uncertain sample fitment, signup, garage persistence, listing creation/editing, uploaded-model loading, camera transitions/reset, reduced motion, hotspot picking and model/WebGL fallbacks. Browser test accounts are kept in `data/e2e`, separate from your normal data. Screenshots and other runtime artifacts belong in ignored `data/` or `test-results/`.

## Deployment

Deploy to a Node host or container with a persistent disk. An ephemeral/serverless filesystem will lose SQLite and photo data; this app is **not a static export**.

```sh
docker build -t mobilemechanic .
docker run --name mobilemechanic -p 3000:3000 -v mechanic-data:/app/data mobilemechanic
```

Terminate HTTPS at a reverse proxy. Set `HOST=0.0.0.0`, `NODE_ENV=production`, `SECURE_COOKIES=1`, and `TRUST_PROXY=1` only when exactly one trusted proxy fronts the app. Keep the proxy-to-app network private, preserve Host and forwarded protocol, and restrict filesystem access to the application account. Use one running app instance per SQLite volume. Take consistent SQLite backups (SQLite backup tooling, or stop the app before copying the DB), back up the photo directory too, and test restores. Docker is provided as a deployment recipe; it was not executed in this Windows session.

Create your own account before granting administrator access:

```sh
npm run admin -- your-account@example.com
```

This local, privileged CLI changes an existing user’s role. No public endpoint grants admin rights. Never promote a sample account. The admin interface appears in the account menu after signing in again.

## External services, credentials and remaining integrations

| Integration                 | Current behavior                                                                                       | Needed for production extension                                                                                                               |
| --------------------------- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| VIN decoding                | NHTSA vPIC, real server-side public API; no key                                                        | Network access, provider availability; respect provider limits                                                                                |
| Fitment and vehicle catalog | Small labeled sample set                                                                               | Licensed catalog, manufacturer part numbers, configuration/production records and provenance                                                  |
| 3D MDX asset                | User-supplied MDX converted to compressed GLB; schematic fallback                                      | Original source/attribution link, verified model year and internal-component meshes; see [asset notes](docs/assets.md)                        |
| Camera                      | Browser barcode detection where supported                                                              | OCR provider or on-device OCR for printed VIN text; HTTPS on phones                                                                           |
| Authentication              | Local passwords and database sessions                                                                  | Email verification, password reset/recovery, account deletion policy, optional managed auth/MFA                                               |
| Photos                      | Server validation, randomized filenames, protected private-disk origin, public active-listing delivery | For scale: private S3/R2 bucket, scoped signed URLs, metadata removal, image resizing and scanning                                            |
| Messaging                   | Real database conversations, participant-only access                                                   | Notifications, live updates, blocking and abuse operations                                                                                    |
| Payments and orders         | No checkout; inquiry only; eligibility enforcement implemented                                         | Payment provider credentials, signature-verified/idempotent webhooks, trusted completed-order creation, refunds, disputes, shipping/tax rules |
| Reviews                     | Labeled sample plus purchase-linked API and UI                                                         | Live eligible orders from a trusted payment provider; no fabricated purchase badges                                                           |
| Moderation                  | Reports, role-protected review/listing actions                                                         | Staff operations, audit retention and broader abuse tooling                                                                                   |

Any future API keys belong in server environment variables or a secret manager, never `public/`. No credentials are required for the local core. Before a public marketplace launch, complete the services above, production security review, privacy/retention policies and operational monitoring. This implementation does not claim those integrations are live.
