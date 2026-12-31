# Pharmacy E-commerce Platform

## Product Requirements Document (PRD)

**Version:** 3.0\
**Project Type:** Personal / Portfolio Project\
**Architecture:** Modular Monolith\
**Status:** MVP Planning

### Changes from version 2.0

| Area | Version 2.0 | Version 3.0 |
| --- | --- | --- |
| Elasticsearch | In MVP | Deferred. MVP search uses PostgreSQL. |
| Wallet | In MVP | Deferred |
| Refunds | In MVP | Deferred |
| Orders | MongoDB | PostgreSQL |
| Cart | PostgreSQL | MongoDB |
| Addresses | PostgreSQL | PostgreSQL (reviewed, unchanged) |
| Payment provider event log | Not specified | MongoDB |
| API endpoints | Initial list | Revised (section 11) |

---

# 1. Product Overview

The Pharmacy E-commerce Platform is a web application where customers browse pharmacy and healthcare products, manage a cart, place orders, pay online, and track their purchases.

It provides two portals in one React application:

1. **Customer Portal**: browse and search products, manage the account and addresses, place orders, track them, and review products.
2. **Admin Portal**: manage products, categories, inventory, customers, orders, payments, and notifications.

The backend is a NestJS modular monolith using two databases:

- **PostgreSQL** for relational and transactional data.
- **MongoDB** for document-oriented data.

---

# 2. Project Objectives

- Build a complete pharmacy e-commerce platform.
- Implement secure customer and admin authentication.
- Provide product browsing, filtering, and searching.
- Implement cart and checkout.
- Integrate an online payment provider through an abstraction layer.
- Maintain reliable order and inventory management.
- Provide customers with order notifications.
- Use each database where it fits the data.
- Build a maintainable, modular backend.

---

# 3. Technology Stack

## 3.1 Frontend

| Technology | Purpose |
| --- | --- |
| React | Frontend library |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| shadcn/ui | UI components |
| React Router | Client-side routing |
| Axios / Fetch | API communication |

Route structure:

```text
/
├── Customer Portal
│   ├── /login
│   ├── /register
│   ├── /products
│   ├── /products/:id
│   ├── /cart
│   ├── /checkout
│   ├── /orders
│   ├── /orders/:id
│   ├── /notifications
│   └── /profile          (includes addresses)
│
└── Admin Portal
    └── /admin
        ├── /dashboard
        ├── /products
        ├── /categories
        ├── /inventory
        ├── /orders
        ├── /customers
        ├── /payments
        └── /notifications
```

## 3.2 Backend

| Technology | Purpose |
| --- | --- |
| NestJS | Backend framework |
| TypeScript | Type safety |
| Prisma | PostgreSQL ORM |
| Mongoose | MongoDB integration |
| Passport | Authentication strategies |
| JWT | Authentication |
| @nestjs/schedule | In-process task to expire unpaid orders |

---

# 4. Database Architecture

## 4.1 How a database is chosen

| Choose PostgreSQL when the data | Choose MongoDB when the data |
| --- | --- |
| Must change atomically with other records | Is read and written as one self-contained document |
| Involves money or stock | Can be rebuilt or lost without financial harm |
| Needs foreign keys or uniqueness across entities | Has a shape that varies from record to record |
| Is queried in many ways and joined for reports | Is accessed mainly by one key, such as the user |

## 4.2 Decision per model

| Model | Database | Reason |
| --- | --- | --- |
| User | PostgreSQL | Unique email, roles, referenced by most records |
| Address | PostgreSQL | Small fixed structure, owned by a user, one default per user enforced by a constraint |
| Category | PostgreSQL | Related to products |
| Product | PostgreSQL | Source of truth for price; variable attributes go in a JSONB column |
| Inventory | PostgreSQL | Stock must never be oversold |
| Order, OrderItem, OrderStatusHistory | PostgreSQL | Must commit together with inventory and payment records |
| Payment | PostgreSQL | Financial record |
| Review | PostgreSQL | One review per user per product; rating averages joined with products |
| Cart | MongoDB | One document per customer, items embedded, no money or stock committed |
| Notification | MongoDB | Append-heavy, varying references, read by user |
| Payment provider event log | MongoDB | Raw callback payloads differ by provider |

### Why addresses stay in PostgreSQL

MongoDB can store addresses, but it would not improve anything here. Addresses have a fixed shape, are few per customer, and are read at checkout together with other PostgreSQL data. Moving them would add a cross-database ownership check. Orders keep their own address snapshot, so later edits do not change order history.

### Why orders move to PostgreSQL

Placing an order changes stock, creates the order, and creates a payment record. With all three in PostgreSQL this is one transaction. With orders in MongoDB, the same step needs compensating actions and reconciliation. Orders still keep product and address snapshots, stored as columns and JSONB.

### Why the cart moves to MongoDB

A cart is a short-lived document that is always loaded and saved as a whole. Prices and stock are validated again at checkout, so the cart needs no transaction with other data.

## 4.3 PostgreSQL models

| Model | Main fields |
| --- | --- |
| User | id, name, email (unique), passwordHash, phone, role, status, timestamps |
| Address | id, userId, recipientName, phone, line1, line2, city, state, postalCode, isDefault |
| Category | id, name (unique), slug, isActive |
| Product | id, categoryId, name, slug, brand, manufacturer, description, price, images, attributes (JSONB), isActive, ratingAverage, ratingCount |
| Inventory | productId (unique), stock, reserved, lowStockThreshold, updatedAt |
| Order | id, orderNumber (unique), userId, status, paymentStatus, subtotal, discount, total, shippingAddress (JSONB snapshot), idempotencyKey, expiresAt, timestamps |
| OrderItem | id, orderId, productId, productName, unitPrice, quantity, subtotal |
| OrderStatusHistory | id, orderId, status, changedBy, note, createdAt |
| Payment | id, orderId, provider, providerReference (unique), amount, status, timestamps |
| Review | id, userId, productId, rating, comment, timestamps; unique on (userId, productId) |

`idempotencyKey` is unique per user. Money is stored as `DECIMAL`, never floating point.

## 4.4 MongoDB collections

**carts** (one per customer, unique index on `userId`):

```json
{
  "_id": "cart_id",
  "userId": "customer_id",
  "items": [
    { "productId": "product_id", "quantity": 2, "addedAt": "timestamp" }
  ],
  "updatedAt": "timestamp"
}
```

Current prices are read from PostgreSQL when the cart is shown.

**notifications** (index on `userId`, `isRead`, `createdAt`):

```json
{
  "_id": "notification_id",
  "userId": "customer_id",
  "type": "ORDER_STATUS_UPDATED",
  "title": "Order Update",
  "message": "Your order has been confirmed.",
  "reference": { "type": "ORDER", "id": "order_id" },
  "isRead": false,
  "createdAt": "timestamp"
}
```

**paymentEvents** (index on `providerReference`): provider name, provider reference, raw callback payload with secrets removed, signature verification result, received timestamp. It is for investigation only. The `Payment` table in PostgreSQL is the source of truth.

## 4.5 Working across the two databases

PostgreSQL and MongoDB do not share a transaction. No MVP flow depends on both succeeding:

- Order, stock, and payment changes happen only in PostgreSQL.
- The cart is cleared after payment succeeds. If clearing fails, the customer can clear it, and no money or stock is affected.
- Notifications are written after the PostgreSQL commit. A failed write is logged and must not roll back the order.
- References from MongoDB to users and products are validated by the application.
- A cart item whose product was deactivated is shown as unavailable and blocks checkout until removed.

---

# 5. Authentication and Authorization

- JWT authentication with Passport strategies.
- Secure password hashing.
- Two roles only: `CUSTOMER` and `ADMIN`. There is no pharmacist role.
- Admin accounts are created by database seeding. Public registration cannot create admins.
- Backend guards enforce roles. Frontend route protection is for user experience only.
- Customers can access only their own profile, addresses, cart, orders, payments, notifications, and reviews.
- Deactivated accounts cannot log in or use existing tokens.
- Logout removes the token on the client. Use short-lived tokens, since no server-side revocation list is planned.
- Email verification and OTP are excluded from the MVP.

---

# 6. Functional Requirements

## 6.1 Customer Portal

**Account:** register, log in, log out, view and update profile.

**Catalogue:** browse products and categories, view details, images, price, and availability.

**Search:** search by keyword, product name, brand, manufacturer, or category; filter by category, price range, and availability; sort by price or relevance. See section 7.

**Cart:** add, update, and remove products; view totals and availability.

**Addresses:** add, update, delete, set a default, and select one at checkout.

**Checkout:**

1. Review the cart.
2. Select a delivery address.
3. Review the order summary calculated by the backend.
4. Place the order.
5. Pay through the payment provider.
6. See the confirmed order once the backend verifies payment.

The backend calculates the final amount. Frontend prices are never trusted.

**Orders:** view history, details, items, pricing, and status history; track status; cancel unpaid orders.

**Notifications:** view all or unread notifications and mark them as read.

**Reviews:** view reviews; rate and review products from a delivered order; edit or delete own reviews.

## 6.2 Admin Portal

**Dashboard:** total customers, products, and orders; revenue overview; pending orders; low-stock products; recent order activity.

**Products:** create, update, deactivate; upload images; set price and category; manage availability.

**Categories:** create, update, activate or deactivate; delete only when no product uses the category.

**Inventory:** view stock levels and low-stock products; adjust stock with backend validation.

**Orders:** view all orders and details; update status; view history; cancel eligible orders.

**Customers:** view accounts and order history; activate or deactivate.

**Payments:** view records, statuses, and provider references; investigate failed payments.

**Notifications:** view notification records.

---

# 7. Product Search

MVP search uses PostgreSQL. No separate search engine is required.

- Full-text search over name, brand, manufacturer, and description, with relevance ranking.
- The `pg_trgm` extension for partial matching and basic typo tolerance.
- Indexes on the searched and filtered columns.
- Paginated results.

Keep search logic behind a service interface so that Elasticsearch can replace it later without changing the API.

---

# 8. Order Management and Inventory

## 8.1 Order statuses

```text
PENDING → CONFIRMED → PROCESSING → SHIPPED → OUT_FOR_DELIVERY → DELIVERED
   └──────────┴────────────┴──→ CANCELLED
```

The backend validates every transition and records it in `OrderStatusHistory`. Orders cannot be cancelled after shipping.

## 8.2 Placing an order

In one PostgreSQL transaction:

1. Validate the products and current prices.
2. Reserve stock with a conditional update that succeeds only if `stock - reserved >= quantity`.
3. Create the order (`PENDING`), its items, and its status history.
4. Create the payment record (`CREATED`).

If any step fails, nothing is saved. A repeated request with the same idempotency key returns the existing order.

## 8.3 Stock changes

| Event | Effect |
| --- | --- |
| Order placed | `reserved` increases |
| Payment succeeds | `stock` and `reserved` decrease; order becomes `CONFIRMED` |
| Unpaid order cancelled or expired | `reserved` decreases |
| Paid order cancelled by admin before shipping | `stock` increases |

A failed payment leaves the order `PENDING` so the customer can retry. Unpaid orders expire after a configurable time (suggested: 30 minutes) and are cancelled automatically.

## 8.4 Cancellation without refunds

Refunds are not part of the MVP, so:

- Customers can cancel only unpaid `PENDING` orders.
- Admins can cancel a paid order before shipping, and must record a note. Any money is returned outside the platform.
- A successful payment that arrives for a cancelled or expired order is recorded, does not reopen the order, and is flagged for admin review.

---

# 9. Payment Management

The application uses a payment-provider abstraction. The provider is chosen based on sandbox eligibility and acceptance of the pharmacy category. A mock provider can be used for local development.

Responsibilities: initiate payment, store attempts, verify status, handle callbacks, verify signatures, and prevent duplicate processing.

Statuses:

```text
CREATED, PENDING, SUCCESS, FAILED, CANCELLED
```

Rules:

- A frontend redirect is never proof of payment.
- Provider secrets stay on the backend.
- Amounts are calculated by the backend and checked against the callback.
- Callbacks are verified and idempotent. A payment moves to `SUCCESS` only once.
- A retry creates a new payment attempt for the same order. An order can have only one successful payment.

---

# 10. Notifications

Notifications are generated for order placement, payment success or failure, order confirmation, shipment, out for delivery, delivery, cancellation, and important account activity. They are stored in MongoDB. Real-time delivery is not part of the MVP.

---

# 11. API Requirements

REST APIs under the prefix `/api/v1`. Admin operations are under `/api/v1/admin` and require the `ADMIN` role. List endpoints are paginated.

**Access:** P = public, C = customer, A = admin, U = any signed-in user.

## Authentication and profile

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | /auth/register | P | Register a customer |
| POST | /auth/login | P | Log in (customer or admin) |
| POST | /auth/logout | U | Log out |
| GET | /users/me | U | Current user's profile |
| PATCH | /users/me | U | Update profile |

## Addresses

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | /addresses | C | List addresses |
| POST | /addresses | C | Add an address |
| PATCH | /addresses/:id | C | Update an address |
| DELETE | /addresses/:id | C | Delete an address |
| PATCH | /addresses/:id/default | C | Set as default |

## Catalogue

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | /products | P | List and search |
| GET | /products/:id | P | Product details |
| GET | /categories | P | List active categories |
| GET | /admin/products | A | List all, including inactive |
| POST | /admin/products | A | Create a product |
| PATCH | /admin/products/:id | A | Update or reactivate |
| DELETE | /admin/products/:id | A | Deactivate |
| POST | /admin/products/:id/images | A | Upload an image |
| DELETE | /admin/products/:id/images/:imageId | A | Remove an image |
| GET | /admin/categories | A | List all categories |
| POST | /admin/categories | A | Create a category |
| PATCH | /admin/categories/:id | A | Update, activate, or deactivate |
| DELETE | /admin/categories/:id | A | Delete if unused |

Search query parameters for `GET /products`:

```text
q, categoryId, brand, minPrice, maxPrice, inStock,
sort (relevance | price_asc | price_desc | newest), page, limit
```

## Inventory

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | /admin/inventory | A | Stock levels; `?lowStock=true` filters |
| PATCH | /admin/inventory/:productId | A | Adjust stock or threshold |

## Cart

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | /cart | C | View the cart with current prices |
| POST | /cart/items | C | Add a product |
| PATCH | /cart/items/:productId | C | Change quantity |
| DELETE | /cart/items/:productId | C | Remove a product |
| DELETE | /cart | C | Empty the cart |

## Checkout and orders

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | /checkout/preview | C | Validate the cart and return totals |
| POST | /orders | C | Place an order (`Idempotency-Key` header) |
| GET | /orders | C | Own order history |
| GET | /orders/:id | C | Own order details and history |
| PATCH | /orders/:id/cancel | C | Cancel an unpaid order |
| GET | /admin/orders | A | All orders, filterable by status |
| GET | /admin/orders/:id | A | Order details |
| PATCH | /admin/orders/:id/status | A | Change status, including cancellation |

## Payments

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | /payments/initiate | C | Start or retry payment for an order |
| GET | /payments/:id | C | Own payment status |
| POST | /payments/callback | P (signature verified) | Provider callback |
| GET | /admin/payments | A | Payment records |
| GET | /admin/payments/:id | A | Payment details and provider events |

## Notifications

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | /notifications | U | Own notifications; `?unread=true` filters |
| GET | /notifications/unread-count | U | Unread count |
| PATCH | /notifications/:id/read | U | Mark one as read |
| PATCH | /notifications/read-all | U | Mark all as read |
| GET | /admin/notifications | A | All notification records |

## Reviews

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | /products/:id/reviews | P | Product reviews |
| POST | /products/:id/reviews | C | Submit a review (delivered purchase only) |
| PATCH | /reviews/:id | C | Edit own review |
| DELETE | /reviews/:id | C | Delete own review |

## Customers and dashboard

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | /admin/customers | A | List customers |
| GET | /admin/customers/:id | A | Customer details |
| GET | /admin/customers/:id/orders | A | Customer order history |
| PATCH | /admin/customers/:id/status | A | Activate or deactivate |
| GET | /admin/dashboard | A | Summary figures |

All endpoints enforce authentication and authorization as listed, plus ownership, validation, and consistent error handling.

---

# 12. Backend Architecture

```text
src/
├── auth/
├── users/
├── addresses/
├── products/
├── categories/
├── inventory/
├── cart/
├── checkout/
├── orders/
├── payments/
├── notifications/
├── reviews/
├── admin/
├── common/
├── database/
│   ├── postgres/
│   └── mongodb/
└── main.ts
```

Each module owns its business logic and exposes well-defined services. Controllers handle HTTP concerns; services handle business rules. Database access stays inside the owning module. Product search lives in the products module.

Product images are stored as files behind a storage abstraction (local disk for the MVP); the database keeps only their paths.

---

# 13. Non-Functional Requirements

**Security**

- Securely hashed passwords and securely implemented JWT.
- Backend role and ownership checks.
- No exposed provider secrets and no sensitive data in logs.
- Input validation and parameterized queries.

**Performance**

- Paginated products, orders, payments, and notifications.
- Appropriate indexes in both databases.

**Reliability**

- Idempotent order placement and payment processing.
- Inventory is never oversold.
- A MongoDB failure never corrupts order, payment, or stock data.

**Maintainability**

- Modular, type-safe NestJS code.
- Centralized error handling and consistent response structure.
- Environment-based configuration.

---

# 14. MVP Scope

## Included

**Customer:** registration and login, profile, catalogue, search, categories and filters, cart, addresses, checkout, payment (sandbox or mock), order history and tracking, notifications, reviews.

**Admin:** login, dashboard, products, categories, inventory, orders, customers, payments, notification visibility.

**Infrastructure:** PostgreSQL, MongoDB, NestJS modular monolith, React frontend, JWT authentication.

## Excluded from the MVP

1. **Prescription functionality** (excluded entirely): no uploads, verification, workflows, or models.
2. **Elasticsearch.**
3. **Wallet**: no balance, ledger, or wallet payment.
4. **Refunds**: no refund requests, approval, or processing.
5. **Email verification and OTP.**
6. **Redis.**
7. **Microservices, message brokers, and distributed job processing.**

---

# 15. Development Phases

1. **Setup:** React, NestJS, TypeScript, Tailwind, shadcn/ui, PostgreSQL, MongoDB, environment variables, project structure.
2. **Authentication and users:** registration, login, JWT, roles, admin seeding, profile, addresses.
3. **Catalogue:** categories, products, images, inventory, PostgreSQL search and filtering.
4. **Cart and orders:** cart, checkout preview, stock reservation, order placement, expiry and cancellation.
5. **Payments:** provider abstraction, mock or sandbox provider, initiation, callbacks, verification, idempotency.
6. **Notifications and reviews.**
7. **Portals:** complete the customer and admin interfaces.
8. **Testing:** unit, integration, API, authorization, payment, inventory concurrency, and order expiry tests.

---

# 16. MVP Acceptance Criteria

1. Customers can register and log in.
2. Admins log in through seeded accounts.
3. Customers can browse, search, and filter products.
4. Admins can manage products, categories, and inventory.
5. Customers can manage their cart and addresses.
6. Carts and notifications persist in MongoDB.
7. Orders, payments, and stock persist in PostgreSQL.
8. Customers can place orders and view their history.
9. The backend verifies payment status.
10. Duplicate callbacks and repeated order requests cause no duplicate processing.
11. Concurrent orders cannot oversell stock.
12. Unpaid orders expire and release stock.
13. Admins can manage order status.
14. Customers can view notifications.
15. Customers can review products from delivered orders.
16. No prescription, wallet, refund, email verification, or OTP functionality exists.
17. Elasticsearch and Redis are not required to run the MVP.

---

# 17. Future Enhancements

- **Elasticsearch** for advanced search, with PostgreSQL remaining the source of truth and a rebuildable index.
- **Refunds**, with request, review, and processing workflows.
- **Wallet** with an immutable transaction ledger, for refund credits and checkout payments.
- Email verification with OTP and Redis.
- Redis caching.
- Real-time notifications and background job processing.
- Durable outbox for reliable events.
- Delivery partner integration.
- Analytics and recommendations.
- Audit logs, deployment, and CI/CD.
