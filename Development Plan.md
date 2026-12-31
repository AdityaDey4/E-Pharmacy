# Development Plan

Based on PRD version 3.0. This file is the working tracker: tick steps as you finish them and write notes in the log at the bottom. The PRD stays unchanged, so any new decision is recorded here.

## How to use this plan

1. Do the steps in order. Each step depends only on earlier ones.
2. A step is done only when its **Check** passes.
3. At the end of a phase, complete the **Gate**, then commit to Git.
4. When something breaks, use the debugging guide near the end.

Unlike PRD section 15, this plan builds each feature's screens right after its API, and tests it in the same phase. Problems then show up while the code is still fresh.

## Progress

| Phase | Name | Status |
| --- | --- | --- |
| 0 | Project setup | Done |
| 1 | Authentication and users | Done; gate tests pass, commit pending |
| 2 | Catalogue, inventory, search | Not started |
| 3 | Cart | Not started |
| 4 | Checkout and orders | Not started |
| 5 | Payments | Not started |
| 6 | Notifications | Not started |
| 7 | Reviews and dashboard | Not started |
| 8 | Final testing | Not started |

## Decisions that fill gaps in the PRD

| # | Decision |
| --- | --- |
| D1 | `idempotencyKey` is unique together with `userId`. |
| D2 | A partial unique index allows only one default address per user, and another only one `SUCCESS` payment per order. |
| D3 | The database also enforces `stock >= 0`, `reserved >= 0`, and `reserved <= stock`. |
| D4 | After payment, remove only the ordered items from the cart, so items added in the meantime survive. |
| D5 | Only a verified payment can move an order from `PENDING` to `CONFIRMED`. Admins cannot do it by hand. |
| D6 | `/payments/initiate` uses the order's existing `CREATED` payment, and creates a new one only after a failed or cancelled attempt. |
| D7 | `STORAGE_DRIVER` chooses where images and documents are stored: `PUBLIC` (the backend's public folder) or `S3`. |

## File storage setting

```text
# Where documents are stored: S3 or PUBLIC (public folder)
STORAGE_DRIVER=PUBLIC

# Needed only when STORAGE_DRIVER=S3
S3_BUCKET=
S3_REGION=
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=
```

- Allowed values are exactly `PUBLIC` and `S3`, with no trailing comma or quotes. Any other value stops startup.
- One storage interface (`save`, `delete`, `getUrl`) with one class per driver. Only the storage module reads this variable.
- The database stores the file key (for example `products/<uuid>.jpg`), never a full URL, so the URL is built by the active driver.
- `PUBLIC` saves under `backend/public/uploads/`, served by the backend. Anything there can be opened by anyone with the link, so keep private documents out of it.
- Changing the driver does not move existing files. Copy them to the new location with the same keys.

---

## API conventions

Every API follows `.claude/skills/write-api/SKILL.md`. Where that skill and the PRD differ, the PRD wins:

| Topic | Use in this project, not the skill's choice |
| --- | --- |
| Database | Prisma + PostgreSQL. Migrations are Prisma migrations, not per-module TypeORM files. |
| Redis, BullMQ | Not used. Rate limits are kept in memory. |
| Routes | PRD section 11 (`GET /products`, `PATCH`), under `/api/v1` |
| Access | Roles `CUSTOMER` and `ADMIN`; no organisations or permission keys. Ownership means the row's `userId` is the signed-in user. |
| Files | `STORAGE_DRIVER` (see File storage setting) |

From the skill: modules in `src/modules/<feature>/`, request and response DTOs, mappers, the `{ status, message, data }` envelope, one Swagger decorator file per endpoint, `AppLoggerService`, transactions and row locks, controller and service specs, and its new-endpoint checklist. Activity logs are skipped, since the PRD does not ask for them.

Login tokens are kept in `httpOnly` cookies.

---

## UI conventions

Every screen follows `.claude/skills/ui-ux-pro-max/skill.md`.

**Design system:** `design-system/e-pharmacy/MASTER.md` sets colours, fonts, components and page layouts. A file in `design-system/e-pharmacy/pages/` overrides it for one page. Apply its tokens and fonts to the frontend at the start of step 1.8.

Rules for every screen:

- Accessibility: text contrast 4.5:1, alt text, full keyboard use, visible focus, labelled icon buttons.
- Touch: targets at least 44×44px with 8px spacing, loading feedback, nothing that works only on hover.
- Layout: mobile first, no horizontal scroll, zoom stays enabled.
- Type and colour: 16px base, line height 1.5, semantic colour tokens, no raw hex values in components.
- Forms: visible labels, errors next to their field, helper text.
- Motion: purposeful, respects reduced motion, no animating width or height.
- Images and icons: reserve space, lazy load, SVG icons rather than emoji.
- Navigation: predictable back button, deep links for screens.

Apply these to every screen step (1.8, 2.8, 3.4, 4.10, 5.7, 6.4, 7.5) and check them in 8.4.

---

## Frontend state

State shared between screens lives in Zustand stores in `frontend/src/stores/` (`auth`, `address`; `cart` comes in Phase 3).

- Form input, open panels and other screen-only state stay in the component.
- Read with selectors (`useAuthStore((s) => s.auth)`), not the whole store.
- A store holding one user's data must empty itself when the user changes, and ignore late replies (see `address.store.ts`).

---

## Phase 0: Project setup

Installed already: Node 22, npm, Git, Docker, mongosh. `psql` is not installed; use it from inside the PostgreSQL container.

Target layout:

```text
e-pharmacy/
├── backend/          NestJS
├── frontend/         React (Vite)
└── docker-compose.yml
```

- [x] **0.1 Git.** Run `git init`. Add `.gitignore` covering `node_modules`, `dist`, `.env`, `backend/public/uploads`.
  **Check:** `git status` lists no `.env` or `node_modules`.
- [x] **0.2 Databases.** Write `docker-compose.yml` with PostgreSQL and MongoDB, each with a named volume. Run `docker compose up -d`.
  **Check:** `docker compose ps` shows both running. `mongosh` connects. `docker compose exec <postgres-service> psql -U <user> -d <db>` connects.
- [x] **0.3 Backend.** Create the NestJS app in `backend/`. Add global prefix `api/v1`, a global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`), one exception filter, and request logging.
  **Check:** the app starts and an unknown route returns your error format.
- [x] **0.4 Configuration.** Use `@nestjs/config`. Validate variables at startup, including `STORAGE_DRIVER` (see File storage setting). Commit `.env.example`, never `.env`.
  **Check:** removing a required variable stops startup with a clear message; `STORAGE_DRIVER=PUBLIC,` is rejected.
- [x] **0.5 Connections.** Add Prisma and Mongoose modules under `src/database/`. Add `GET /api/v1/health` that pings both.
  **Check:** health is OK; stopping either container makes it report that database.
- [x] **0.6 Frontend.** Create a React + TypeScript app with Vite in `frontend/`. Add Tailwind, shadcn/ui, React Router, and one Axios client with the base URL from `.env`. Enable CORS in the backend for the frontend origin.
  **Check:** a test page shows the health result with no console or CORS errors.

**Gate:** both apps start from a clean clone by following the README. Commit.

---

## Phase 1: Authentication and users

- [x] **1.1 User model.** Add `User` to the Prisma schema and migrate.
  **Check:** the table appears in `npx prisma studio`; a duplicate email is rejected.
- [x] **1.2 Admin seed.** Seed one admin from environment variables. Make it safe to run twice.
  **Check:** run the seed twice; exactly one admin exists.
- [x] **1.3 Register.** `POST /auth/register`. Hash with argon2 or bcrypt. Lowercase the email.
  **Check:** the stored value is a hash; sending `"role": "ADMIN"` is rejected; a duplicate email returns 409.
- [x] **1.4 Login and JWT.** `POST /auth/login`, Passport JWT strategy, short expiry, token set in an `httpOnly`, `SameSite=Lax` cookie (`Secure` in production). `POST /auth/logout` clears it. Add `JWT_SECRET` to the environment schema.
  **Check:** wrong password and unknown email give the same 401; scripts cannot read the cookie; a weak or missing secret stops startup.
- [x] **1.5 Guards.** Access-token guard registered as `APP_GUARD`, so routes are private by default, plus a role guard. Mark health, register and login `@Public()`, and rate-limit register and login. The JWT guard also loads the user and rejects inactive accounts.
  **Check:** no token gives 401; a customer on an admin route gives 403; a deactivated user's old token gives 401.
- [x] **1.6 Profile.** `GET` and `PATCH /users/me`. Never return `passwordHash`.
  **Check:** the response has no hash, and `role` or `status` cannot be changed.
- [x] **1.7 Addresses.** Model, the D2 index (add it as SQL in the migration), and the five address endpoints.
  **Check:** user B gets 404 on user A's address; setting a new default clears the old one.
- [x] **1.8 Screens.** Register, login, profile with addresses, admin layout, protected routes, 401 handling.
  **Check:** refresh keeps you logged in (`GET /users/me` restores the user); a customer cannot open `/admin`.

**Gate:** automated tests for 1.3, 1.5 and the ownership check in 1.7 pass. Commit.

---

## Phase 2: Catalogue, inventory, search

- [ ] **2.1 Categories.** Model, public list, admin create, update, delete.
  **Check:** deleting a category that has products is refused.
- [ ] **2.2 Products.** `Product` and `Inventory` models with D3 constraints. Creating a product also creates its inventory row in one transaction. `DELETE` only deactivates.
  **Check:** an inactive product is hidden from public endpoints but visible to admins.
- [ ] **2.3 Images (`PUBLIC` driver).** Build the storage interface and the `PUBLIC` driver, then upload and remove. Limit type and size; generate the file name yourself.
  **Check:** a non-image and an oversized file are rejected; the file appears in `backend/public/uploads/` and its URL loads; removing the image deletes the file.
- [ ] **2.3a `S3` driver.** Add it behind the same interface. It can wait until the `PUBLIC` driver works and you have a bucket.
  **Check:** with `STORAGE_DRIVER=S3`, upload, view, and delete work with no change to product code; a missing S3 variable stops startup.
- [ ] **2.4 Inventory.** List, low-stock filter, adjust.
  **Check:** an adjustment that would make stock negative or below `reserved` fails.
- [ ] **2.5 Listing and filters.** Pagination, category, brand, price range, in-stock, sorting.
  **Check:** `inStock` means `stock - reserved > 0`; page size has a maximum.
- [ ] **2.6 Search.** Add `pg_trgm` and a full-text index in a SQL migration. Implement `q` with relevance ranking behind a search service.
  **Check:** an exact name ranks first, part of a name matches, a small typo still finds it. Run `EXPLAIN` on seeded data.
- [ ] **2.7 Seed catalogue.** Several categories and at least 30 products with stock.
- [ ] **2.8 Screens.** Product list with search and filters, product details, admin category, product and inventory pages.
  **Check:** filters stay in the URL after refresh.

**Gate:** an admin can create a product in the UI and a visitor can find it by searching. Commit.

---

## Phase 3: Cart

- [ ] **3.1 Cart schema.** Mongoose schema with a unique index on `userId`.
- [ ] **3.2 Cart endpoints.** View, add, change, remove, empty. Validate the product in PostgreSQL and read current prices there.
  **Check:** adding the same product twice increases quantity; zero, negative, and more than available are rejected; a price change shows in the cart.
- [ ] **3.3 Unavailable items.** Mark deactivated or out-of-stock items.
  **Check:** deactivate a product that is in a cart and view the cart.
- [ ] **3.4 Screens.** Add-to-cart button and cart page.

**Gate:** each customer sees only their own cart, and it survives logout and login. Commit.

---

## Phase 4: Checkout and orders

This phase and the next carry the most risk. Write tests as you go.

- [ ] **4.1 Order models.** `Order`, `OrderItem`, `OrderStatusHistory`, `Payment`, with D1 and D2. Use `DECIMAL` for money.
- [ ] **4.2 Checkout preview.** `POST /checkout/preview` returns items, current prices, totals, and problems. It changes nothing.
  **Check:** totals are correct to the paisa; another user's address is rejected.
- [ ] **4.3 Place order.** `POST /orders` in one transaction, as in PRD 8.2. Reserve stock with a single conditional `UPDATE` in raw SQL and check that one row changed. Process products in a fixed order to avoid deadlocks.
  **Check:** order, items, history and payment all exist; `reserved` went up.
- [ ] **4.4 Rollback test.** Order two items where the second lacks stock.
  **Check:** no order, no payment, and `reserved` unchanged for both.
- [ ] **4.5 Repeat request.** Send the same `Idempotency-Key` twice, then twice at the same moment.
  **Check:** one order each time, and no 500 error.
- [ ] **4.6 Oversell test.** With stock 1, send 10 orders in parallel.
  **Check:** exactly one succeeds.
- [ ] **4.7 History, details, cancel.** Customer endpoints. Cancel releases the reservation only if the order is still `PENDING`.
  **Check:** cancelling twice releases stock once.
- [ ] **4.8 Expiry task.** Scheduled task cancels unpaid orders past `expiresAt`, using the same code as cancel.
  **Check:** set expiry to 1 minute and watch stock return.
- [ ] **4.9 Admin orders.** List, details, status changes with a transition table, notes. Cancelling a paid order requires a note and restores stock.
  **Check:** skipping a status, cancelling after shipping, and confirming a `PENDING` order (D5) are all refused.
- [ ] **4.10 Screens.** Checkout, order history, order details, admin orders. Create one idempotency key per checkout attempt and disable the button while sending.

**Gate:** tests 4.4, 4.5, 4.6 and 4.8 are automated and pass. Commit.

---

## Phase 5: Payments

- [ ] **5.1 Provider interface.** Methods to initiate, verify a callback, and query status. Build the mock provider first; it signs callbacks with a secret and can return success or failure.
- [ ] **5.2 Initiate.** `POST /payments/initiate` following D6.
  **Check:** refused for another user's order, or a paid or cancelled order.
- [ ] **5.3 Callback.** Keep the raw request body, verify the signature, compare the amount, then log the event to `paymentEvents`.
  **Check:** a bad signature or wrong amount changes nothing.
- [ ] **5.4 Apply success.** In one transaction: move the payment to `SUCCESS` only if it is not already, confirm the order only if `PENDING`, reduce `stock` and `reserved`, add history. Then remove ordered cart items (D4).
  **Check:** send the same callback five times, also in parallel; stock drops once.
- [ ] **5.5 Failure and retry.**
  **Check:** the order stays `PENDING`; a second attempt can succeed.
- [ ] **5.6 Late success.** Expire an order, then send a success callback.
  **Check:** payment recorded, order stays `CANCELLED`, flagged for admin review, stock unchanged.
- [ ] **5.7 Screens.** Pay, result page that asks the backend for status, admin payment list and details.
  **Check:** opening the success URL by hand does not mark anything paid.
- [ ] **5.8 Sandbox provider (optional).** Add it behind the same interface only after the mock passes.

**Gate:** a full purchase works in the UI, and tests 5.3 to 5.6 pass. Commit.

---

## Phase 6: Notifications

- [ ] **6.1 Schema and service.** Collection, index, one `notify()` method that logs errors and never throws to its caller.
- [ ] **6.2 Events.** Order placed, payment success and failure, each status change, cancellation, account changes. Call after the transaction commits.
  **Check:** stop MongoDB, then change an order's status as admin. The change still saves and the error is logged.
- [ ] **6.3 Endpoints.** List, unread count, mark one, mark all, admin list.
  **Check:** user B cannot mark user A's notification.
- [ ] **6.4 Screens.** Bell with count, notification page, admin view.

**Gate:** one purchase produces the expected notifications with no duplicates from repeated callbacks. Commit.

---

## Phase 7: Reviews, customers, dashboard

- [ ] **7.1 Reviews.** Endpoints with delivered-purchase check, one per user and product, rating 1 to 5.
  **Check:** refused before delivery and on a second attempt.
- [ ] **7.2 Rating summary.** Recalculate `ratingAverage` and `ratingCount` in the same transaction as any review change.
  **Check:** create, edit, and delete all update the numbers.
- [ ] **7.3 Admin customers.** List, details, orders, activate or deactivate.
  **Check:** a deactivated customer is blocked at once.
- [ ] **7.4 Dashboard.** Counts, revenue, pending orders, low stock, recent activity. Revenue counts successful payments and excludes cancelled orders.
  **Check:** compare the figures with direct database queries.
- [ ] **7.5 Screens.** Review section, admin customers, dashboard.

**Gate:** every route in PRD section 3.1 works. Commit.

---

## Phase 8: Final testing

- [ ] **8.1** Go through PRD section 16, one criterion at a time, and note the proof for each.
- [ ] **8.2** Try every endpoint as visitor, customer, and admin.
- [ ] **8.3** Run the full journey: register, search, cart, order, pay, ship, deliver, review.
- [ ] **8.4** Check empty, loading, and error states, and mobile width.
- [ ] **8.5** Check logs for passwords, tokens, or secrets.
- [ ] **8.6** Delete the database volumes, then set up again from the README. This erases local data.

**Gate:** all criteria pass. Tag the release.

---

## Debugging guide

Work from the outside in and stop at the first wrong value:

1. **Browser:** Network tab. Check URL, method, body, token, status code.
2. **Controller:** is the route reached, and is the DTO what you expect?
3. **Guard:** which user and role were attached?
4. **Service:** log the inputs and each decision.
5. **Database:** enable Prisma query logging and `mongoose.set('debug', true)` locally, then inspect the rows.

| Symptom | Likely cause |
| --- | --- |
| 404 on every API call | Missing `api/v1` prefix |
| Dev server stops with `Cannot find module` | `npm run build` cleared `dist` while `start:dev` was running; restart it |
| CORS error | Frontend origin not allowed, or the server crashed |
| 401 after logging in | Cookie not sent (`withCredentials`, CORS origin, or `Secure` over http), token expired, or secret differs |
| Body fields disappear or are rejected | DTO lacks validation decorators |
| Prisma field not found | Run `npx prisma generate` and restart |
| Prices joined as text in the UI | `Decimal` values arrive as strings |
| Stock numbers drift | A status change ran twice; make the update conditional on the old status |
| Image uploads but does not load | Public folder not served, or `STORAGE_DRIVER` changed after the file was saved |
| Signature never matches | Verifying parsed JSON instead of the raw body |
| Order stays `PENDING` after payment | Callback not received, rejected, or transaction rolled back; check `paymentEvents` |

Useful commands, run from `backend/`:

```powershell
npm run start:dev
```

```powershell
npx prisma studio
```

```powershell
npm run test
```

```powershell
npm run test:e2e
```

---

## Log

| Date | Step | Problem or decision | Fix or result |
| --- | --- | --- | --- |
| 2026-12-31 | 0.2 | Other projects use the default database ports | PostgreSQL on 5440, MongoDB on 27027 |
| 2026-12-31 | 0.3 | NestJS 12 tools need a newer Node than 22.20.0 | Using NestJS 11 |
| 2026-12-31 | 0.5 | Jest failed to load the database drivers | Test scripts run Jest with `--experimental-vm-modules`; run tests through `npm`, not `npx jest` |
| 2026-12-31 | 0.3 | Adopted the `write-api` skill; PRD wins on conflicts | Health moved to `src/modules/`; response envelope, Swagger at `/api-doc`, helmet, cookies, Joi and Winston added |
| 2026-12-31 | 2.3 | helmet may block images loaded from the frontend origin | Check `Cross-Origin-Resource-Policy` when serving the public folder |
| 2026-12-31 | 0.3 | `npm audit` reports 4 high findings under the Prisma CLI packages | Left as is; the suggested fix is a breaking move to Prisma 8. Review before any deployment |
| 2026-12-31 | 1.1 | Choice of id type | UUIDs; use `ParseUUIDPipe` on id parameters |
| 2026-12-31 | 1.4 | Access token lifetime | 1 hour (`JWT_EXPIRES_IN_SECONDS`), no refresh token |
| 2026-12-31 | 1.5 | No admin route exists yet | Guards tested through routes defined in `test/auth.e2e-spec.ts` |
| 2026-12-31 | 1.5 | Rate limit | 5 a minute per IP on register and login, kept in memory; revisit behind a proxy |
| 2026-12-31 | 1.6 | What a user can edit | Name and phone only; email, role and status are refused |
| 2026-12-31 | 1.7 | Address rules | 6-digit PIN code, at most 20 per customer, first one is the default, deleting the default promotes the newest |
| 2026-12-31 | 1.7 | Pagination shape | `page` and `limit` (PRD names), returning `{ items, pageInfo }`; reuse `src/utils/pagination.ts` |
| 2026-12-31 | 1.8 | Design tokens in code | `frontend/src/index.css`. shadcn `primary` is the design system's blue action colour; `brand` is its green |
| 2026-12-31 | 1.8 | Screens to build on | `useForm`, `FormField`, `Notice`, `RequireAuth` and the stores are the shared pieces; health page moved to `/health` |
| 2026-12-31 | 1.8 | Bugs found in browser testing | Fixed: dark styles followed the system setting, duplicate field ids across forms, login returning to the previous user's page |
| 2026-12-31 | 1.8 | No automated frontend tests yet | Screens checked by hand in the browser; consider adding tests before checkout (4.10) |
| 2026-12-31 | 1.8 | State management: Zustand chosen over Redux | Auth context replaced by `auth.store.ts`; addresses moved to `address.store.ts` |
