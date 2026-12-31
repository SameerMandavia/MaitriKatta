# Maitri Katta API

Spring Boot 4.1, Java 17+, MySQL 8, Flyway.

To put the site online, see [HOSTING.md](../HOSTING.md).

## Run locally

1. Create the database and its user (run as the MySQL root user, with your own password):

   ```sql
   CREATE DATABASE maitri_katta CHARACTER SET utf8mb4;
   CREATE USER 'maitri'@'localhost' IDENTIFIED BY 'choose-a-password';
   GRANT ALL ON maitri_katta.* TO 'maitri'@'localhost';
   ```

2. Copy `.env.example` to `.env` and fill in `DB_PASSWORD`, `JWT_SECRET`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
3. Start the app from this folder (PowerShell needs the quotes):

   ```
   ./mvnw spring-boot:run "-Dspring-boot.run.profiles=dev"
   ```

Flyway creates the tables and seed data on first start. Swagger UI is at <http://localhost:8080/swagger-ui.html>
(dev profile only).

## Profiles

| Profile | Use |
|---|---|
| `dev` | Swagger UI on, session cookie allowed over plain HTTP |
| `prod` | JSON logs, HTTPS-only cookie, trusts `X-Forwarded-*` from a private-network proxy |

With no profile the app uses the secure settings, so browser logins over plain HTTP may not persist.

## Tests

- `./mvnw test`: unit tests.
- `./mvnw verify`: unit and integration tests. Testcontainers needs Docker. Without Docker, set `TEST_DB_URL`,
  `TEST_DB_USERNAME` and `TEST_DB_PASSWORD` to an **empty throwaway** MySQL database, and use a new one for each run.

## Endpoints

| Method and path | Access |
|---|---|
| `POST /api/auth/register`, `/login`, `/logout` | Public. `code` is the code from the text message for a sign-up, and that of the authenticator app for staff who have one |
| `POST /api/auth/codes` | Public. Sends a code by text message. `purpose`: `SIGN_UP` or `PASSWORD_RESET` |
| `POST /api/auth/password-reset` | Public. A new password for a customer, with the code |
| `POST /api/problems` | Public. An error in somebody's browser. At most 20 an hour per visitor |
| `GET /api/categories`, `/api/dishes`, `/api/dishes/{id}` | Public. Dish filters: `q`, `category` (slug), `veg`, `popular`, `minPricePaise`, `maxPricePaise` |
| `GET /api/restaurant/status`, `/api/restaurant/delivery-slots` | Public. Open or closed now, next opening, times for scheduled orders |
| `GET /api/offers`, `/api/testimonials` | Public. Running offers and approved testimonials |
| `POST /api/contact-messages` | Public. At most 5 an hour per visitor |
| `GET /api/auth/me` | Logged in |
| `GET /api/settings`, `/api/policies`, `/api/policies/{slug}` | Public |
| `PATCH /api/admin/settings` | Admin. Send only the settings to change |
| `PUT /api/admin/policies/{slug}` | Admin |
| `GET /api/admin/audit-logs` | Admin. Filters: `q`, `action` (repeatable), `actorId`, `from`, `to`, plus `page`, `size`, `sort` |
| `GET`, `POST`, `PUT`, `DELETE` on `/api/admin/categories` | Admin |
| `GET`, `POST`, `PUT`, `DELETE` on `/api/admin/dishes` | Admin. Also filters by `active` and `lowStock` |
| `PATCH /api/admin/dishes/{id}/active` | Admin |
| `POST /api/admin/dishes/{id}/image` | Admin. Multipart field `file`: JPG, PNG or WebP up to 2 MB |
| `POST /api/admin/dishes/{id}/stock` | Admin. Restock or adjust |
| `POST /api/checkout/quote` | Customer. Prices a cart and lists every problem |
| `POST /api/orders` | Customer. Needs an `Idempotency-Key` header |
| `GET /api/orders`, `/api/orders/{orderNumber}` | Customer. Own orders only |
| `POST /api/orders/{orderNumber}/cancel` | Customer. Free, while the order is `PLACED`. Safe to repeat |
| `PUT /api/orders/{orderNumber}/review` | Customer. 1 to 5 stars and an optional comment, once the order is delivered |
| `PATCH /api/account` | Customer. Changes the name |
| `GET`, `POST`, `PUT`, `DELETE` on `/api/account/addresses` | Customer. Up to 10 saved addresses |
| `POST /api/account/delete` | Customer. Needs the password. Refused while an order is in progress |
| `GET /api/admin/orders`, `/api/admin/orders/{orderNumber}` | Admin. Filters: `q` (order number, name or last phone digits), `status` (repeatable), `cash`, `from`, `to`, `customerId` |
| `PATCH /api/admin/orders/{orderNumber}/status` | Admin. One step at a time, optionally with `cashCollected` on delivery |
| `PUT /api/admin/orders/{orderNumber}/cash` | Admin. Marks the cash as collected or not |
| `POST /api/admin/orders/{orderNumber}/cancel` | Admin. Needs a `reason`, which the customer sees. Before delivery only |
| `PUT`, `DELETE` on `/api/admin/ordering-pause` | Admin. `{"length":"HALF_HOUR"}` or `"TODAY"` stops new orders, `DELETE` accepts them again |
| `GET`, `POST /api/admin/push`, `GET /api/admin/push/news` | Admin. Alerts on this device, and what the last one is about |
| `GET`, `POST`, `PUT` on `/api/admin/promo-codes`, and `PATCH .../{id}/active` | Admin |
| `GET`, `POST`, `PUT`, `DELETE` on `/api/admin/offers`, and `POST`, `DELETE .../{id}/image` | Admin |
| `GET /api/admin/reviews`, `/api/admin/reviews/summary` | Admin. Filter: `status` |
| `PUT /api/admin/reviews/{id}/status` | Admin. `APPROVED` (with the `updatedAt` that was read) or `HIDDEN` |
| `GET`, `POST`, `PUT`, `DELETE` on `/api/admin/testimonials`, and `PUT .../order` | Admin |
| `GET /api/admin/overview` | Admin. What is waiting, and today's sales |
| `GET /api/admin/sales`, `/api/admin/sales/export` | Admin. `from` and `to`, at most a year. The export is a CSV file |
| `GET /api/admin/contact-messages`, `PUT .../{id}/handled`, `DELETE .../{id}` | Admin. Filter: `handled` |
| `GET /api/admin/customers`, `/api/admin/customers/{id}` | Admin. Filter: `q` (name or last phone digits). `order`: `LATEST_ORDER`, `MOST_SPENT` or `NEWEST` |
| `POST /api/admin/customers/{id}/reveal-phone` | Admin. Returns the full number, and writes to the audit log who asked |
| `GET`, `POST` on `/api/admin/staff` | Admin. A new account needs `yourPassword`, that of the admin who asks |
| `PUT /api/admin/staff/{id}/enabled` | Admin. Switching an account off logs that person out at once |
| `PUT /api/admin/staff/{id}/password` | Admin. Your own, or a new one for somebody who forgot theirs. Needs `yourPassword` |
| `POST /api/admin/staff/me/two-step`, and `.../confirm` | Admin. Sets up a second step for your own login |
| `POST /api/admin/staff/{id}/two-step/off` | Admin. For yourself, or for somebody who lost their phone. Needs `yourPassword` |
| `GET /api/admin/problems`, `DELETE .../{id}` | Admin. Errors of the server and the website |
| `GET /api/admin/stock-movements` | Admin. Filters: `dishId`, `reason` |

List endpoints take `page`, `size` (at most 100) and `sort`, for example `sort=pricePaise,desc`.

Customers log in with their mobile number, admins with their email. The JWT is only ever sent as an HTTP-only cookie,
so the frontend must call the API with credentials included.

## Ordering

Set the restaurant's latitude and longitude in the settings first. Until then every order is refused with
`ORDERING_NOT_SET_UP`.

1. The checkout page calls `/api/checkout/quote` and shows the prices, distance, fee and any `problems`.
2. It then calls `/api/orders` with the quoted total as `expectedTotalPaise`. The server checks everything again inside
   one transaction and answers `409` with a code such as `TOTAL_CHANGED` or `INSUFFICIENT_STOCK` if anything changed.
3. Use a new random `Idempotency-Key` for each checkout and repeat it on retries. A repeated key returns the first order.

Rules:

- Distance is a straight line, not the road distance.
- Each started kilometre beyond the free radius is charged.
- The minimum order value is compared with the food total before any discount.
- GST, when set, is added to the food total after the discount. The delivery fee is not taxed.

### Address lookup

Addresses are found with OpenStreetMap's free Nominatim service. Its
[usage policy](https://operations.osmfoundation.org/policies/nominatim/) applies: at most one request per second (the
app enforces this), a `NOMINATIM_USER_AGENT` that identifies your site, and a visible "© OpenStreetMap contributors"
credit. To use another provider, implement `Geocoder`. Set `GEOCODER=fake` to work offline.

### Order statuses

An order goes through `PLACED`, `PREPARING`, `OUT_FOR_DELIVERY` and `DELIVERED`, one step at a time. Customers can
cancel their own order for free while it is `PLACED`, which returns the dishes to stock. An admin can cancel it at any
point before delivery and says whether the dishes go back into stock. Cancelling always gives a used promo code back.

The `cancellationFeePercent` setting is kept for a later online fee. Nothing uses it yet.

### Pausing new orders

A pause lasts 30 minutes from now, or until the last closing time of today, and then ends by itself. Orders that were
already placed carry on. While it lasts, `/api/restaurant/status` has a `pausedUntil`, new orders are refused with
`PAUSED`, and delivery slots before its end are not offered. Each pause is written to the audit log.

### Sales and phone numbers

Sales are the totals of delivered orders, on the day in India on which they were delivered. Open and cancelled orders
do not count. The CSV file has one line per order and nothing about the customer.

Lists show only the last 4 digits of a customer's phone number. The page of one order shows all of it, for the delivery,
and a contact message shows the number to call back. On a customer's page it takes a request that is written to the
audit log.

### Staff accounts

All admins have the same rights. The first account comes from `ADMIN_EMAIL` and `ADMIN_PASSWORD`; admins add the others.
Accounts are switched off, not deleted, so the audit log stays complete. Nobody can switch off their own account, so one
always works. If every password is lost, there is no way back in through the website.

A second step is optional for each account: codes of an authenticator app (TOTP), with 8 recovery codes that work once
each. Switching it on ends the other sessions of that account. The secrets are encrypted with a key made from
`JWT_SECRET`, so after changing `JWT_SECRET` everybody
gets in with a recovery code and sets it up again. How to get in without a phone is in
[HOSTING.md](../HOSTING.md).

### Text messages

`SMS_PROVIDER` is `off`, `msg91`, or `fake`, which writes the messages to the log and only works for development. While
it is off, phone numbers are not checked at sign-up and customers cannot reset a password. Codes have 6 digits, last 10
minutes and allow 5 tries. The number of messages is limited per phone, per visitor and in total, as each costs money.
Set the two `TURNSTILE_` keys (Cloudflare Turnstile) as well: without that check, a script with many addresses can use
up the messages of an hour.
With `MSG91_ORDER_TEMPLATE_ID` set, customers also get a message when their order is on its way or was cancelled by the
restaurant. To use another provider, implement `SmsSender`.

### Problems

Unexpected errors of the server, and those that browsers report, are kept for 30 days and shown in the dashboard. The
same error is counted instead of listed again. They hold no messages of the database, which could contain details of
customers.

### Reviews and deleted accounts

A review starts as `PENDING`, and goes back to `PENDING` when the customer changes it. Nothing is shown to the public
until an admin approves it. Approving copies the words to the landing page's quotes, under the customer's first name.
Hiding the review, or the customer changing it, takes the quote off again.

An offer is only an advert on the landing page. It changes no prices; promo codes do that.

Deleting an account removes the name, phone number, saved addresses, contact messages and review comments, and any
testimonial made from a review. Orders stay for accounting, without the name, phone number, address and notes.

## Conventions

- Money is integer paise. Setting names that hold money end in `Paise`.
- Timestamps are stored and returned in UTC. Business days are calculated in Asia/Kolkata.
- `imageUrl` is either a full URL (an uploaded image) or a path starting with `/images/` (a file in the frontend's
  `public` folder).
- Stock only changes through `StockService`, which logs a movement for every change.
- Back up `UPLOAD_DIR` together with the database.
- Settings, their validation rules and defaults are defined in `SettingKey.java`.
- Never edit a Flyway migration that has already run. Add a new one.
