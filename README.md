# 🍏 Nifty: Clothes, Accessories and Skincare

A full-stack online shop with a **web store**, a **native mobile app** and an **admin area**, all running on one Spring Boot API. Shoppers browse, save, order and track; admins run the catalog, offers, stock and orders behind it.

<p align="center">
  <a href="Docs/videos/nifty-desktop.mp4?raw=true"><img src="Docs/videos/nifty-desktop.webp" width="74%" alt="Nifty on a desktop in dark mode: the Clothing category picked, a pair of joggers saved and opened, added to the cart, then ordered and shown in the order list"></a>
  <a href="Docs/videos/nifty-phone.mp4?raw=true"><img src="Docs/videos/nifty-phone.webp" width="23.4%" alt="The Nifty web store on a phone in dark mode: the same path from the shop page to the order list, by tap"></a>
</p>

The previews are silent. Select one to download the full video with sound: [desktop](Docs/videos/nifty-desktop.mp4?raw=true), [phone](Docs/videos/nifty-phone.mp4?raw=true). Both show the web store; the shopper, address and orders in them are placeholders.

---

## ✨ Features

**Shoppers**

- **Product catalog** with clothing, accessories and skincare, filtered by category and type
- **Variants** with their own size, color or volume, price, stock and photos
- **Offers** by percentage or fixed amount, for the whole store, a category or single products; the best one is applied automatically
- **Wishlist, cart and checkout** with saved delivery and billing addresses
- **Orders** with shipment details, and cancellation while an order is still pending
- **Product reviews** with a rating, title, comment and recommendation
- **Accounts** with email verification, password reset, profile and saved payment methods

**Admins**

- **Overview** of sales, purchasing, stock, suppliers and top products by day, month or year
- **Catalog**: categories, products, variants and images
- **Orders**: order status, payment status and shipment
- **Promotions**, and **procurement** with suppliers, responsible staff and stock receipts
- **Users**, **customer feedback** and an append-only **audit log**

> Checkout places an order but does not take a payment. Saved payment methods are provider tokens only, never card numbers.

---

## 🧰 Tech Stack

| Layer    | Technology                                                                  |
|----------|-----------------------------------------------------------------------------|
| Web      | React 19, React Router 7, Vite 7, plain CSS                                 |
| Mobile   | Expo SDK 58, React Native, Expo Router, Reanimated, TypeScript              |
| Backend  | Java 21, Spring Boot 4.1, Spring Security (JWT), Spring Data JPA, Maven     |
| Database | MySQL 8                                                                     |

---

## 📁 Project Structure

```
.
├── backend/                           # Spring Boot API (Maven)
│   └── src/main/
│       ├── java/com/newtin/eco/
│       │   ├── config/                # Async mail and token cleanup job
│       │   ├── controller/            # admin/, publicapi/ and user/ endpoints, plus auth
│       │   ├── dto/                   # Request / response objects
│       │   ├── model/, repository/    # JPA entities and Spring Data repositories
│       │   ├── security/              # JWT, rate limiting, access rules
│       │   └── service/               # Business logic
│       └── resources/application.yaml # Database, mail, JWT and CORS settings
├── database/
│   ├── protype2.sql                   # Full schema (drops and recreates the database)
│   ├── demo_product_seed.sql          # 30 demo products
│   ├── demo_stock_seed.sql            # Demo suppliers and stock
│   ├── demo_promotions_customers_seed.sql  # Demo offers and customers
│   └── protype3s.mwb, schemeS.pdf     # Workbench model and schema diagram
├── frontend/                          # React web store and admin area
│   └── src/
│       ├── api/, auth/                # API client, session and route guards
│       ├── components/, layouts/      # Shared UI, animated logo, navigation
│       └── pages/                     # shop/, user/, admin/, auth/
├── NiftyMobile/mobile/                # Expo app for customers and admins
│   └── src/                           # app/ (routes), api/, auth/, components/
└── Docs/videos/                       # The videos above
```

---

## 🚀 Getting Started

### Prerequisites

- Java 21 (JDK); the Maven wrapper is included
- Node.js 22.13+ and npm
- MySQL 8.0.16+
- [Mailpit](https://mailpit.axllent.org/), a local inbox for the verification and password reset emails

### 1. Database

> ⚠️ `protype2.sql` **deletes the `newtin1` database** and builds it again. Run it only for a clean install.

From the project folder, open the MySQL client with `mysql -u root -p`, then run:

```sql
SOURCE database/protype2.sql;
SOURCE database/demo_product_seed.sql;
SOURCE database/demo_stock_seed.sql;
SOURCE database/demo_promotions_customers_seed.sql;
```

The three `demo_` files are optional, but keep this order. Without them the shop starts empty. Run `demo_product_seed.sql` only once, or the products are added again.

The last file adds five verified customers, `demo.buyer.01@example.test` to `demo.buyer.05@example.test`, with the password `DemoShop!2026`.

### 2. Backend

The settings are in `backend/src/main/resources/application.yaml` and can be replaced with environment variables:

| Variable                          | What it sets                                                       |
|-----------------------------------|--------------------------------------------------------------------|
| `DB_USER`, `DB_PASSWORD`          | MySQL login                                                        |
| `JWT_SECRET`                      | Signing key for access tokens: Base64, at least 32 bytes           |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`   | The first admin, created on startup when there is none             |
| `CORS_ALLOWED_ORIGINS`            | Allowed web origins, separated by commas                           |

> The built-in defaults are for local development only. Set your own values anywhere other people can reach the API.

Start Mailpit, then the API:

```bash
cd backend
./mvnw spring-boot:run          # Windows (PowerShell / CMD): .\mvnw.cmd spring-boot:run
```

- API: `http://localhost:8080`
- Mailpit inbox: `http://localhost:8025` (the API sends mail to port `1025`)

### 3. Web store

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite passes `/api` on to the backend, so nothing else needs setting up. Admins and customers use the same login page.

### 4. Mobile app

```bash
cd NiftyMobile/mobile
npm install
cp .env.example .env            # then set EXPO_PUBLIC_API_URL
npx expo start
```

Set `EXPO_PUBLIC_API_URL` to the backend address without `/api`: `http://localhost:8080` in a browser, or your computer's Wi-Fi address (such as `http://192.168.1.20:8080`) on a phone. More details are in the [mobile README](NiftyMobile/mobile/README.md).

### Useful commands

| Where                | Command                               | What it does                            |
|----------------------|---------------------------------------|-----------------------------------------|
| `frontend`           | `npm run lint`, `npm run build`       | Check the code, build the web store     |
| `NiftyMobile/mobile` | `npm run lint`, `npx tsc --noEmit`    | Check the code and types                |
| `backend`            | `./mvnw test`                         | Run the tests                           |

> The backend tests need the MySQL database from step 1 to be running. The test that writes data rolls it back afterwards.

### Troubleshooting

- **Backend fails with `Access denied` or `Communications link failure`:** MySQL is not running, or `DB_USER` / `DB_PASSWORD` are wrong.
- **No verification email:** start Mailpit and open `http://localhost:8025`.
- **"Cannot reach the server" in the web store:** the backend is not running on port `8080`.
- **"Too many attempts":** sign-in requests are limited to 10 a minute, and 10 wrong passwords lock an account for 15 minutes.
- **The phone cannot reach the API:** use the computer's Wi-Fi address, keep both on the same network, allow port `8080` through the firewall, then restart with `npx expo start -c`.
- **Products show "Out of stock":** run `demo_stock_seed.sql`, or receive stock under **Admin → Procurement & stock**.

---

## 🔌 API

| Path             | Who can use it    | What it covers                                                                          |
|------------------|-------------------|-----------------------------------------------------------------------------------------|
| `/api/public/**` | Everyone          | Sign-in and registration, products, categories, offers, reviews                         |
| `/api/user/**`   | Customers         | Profile, addresses, wishlist, cart, orders, reviews, payment methods, feedback          |
| `/api/admin/**`  | Admins            | Analytics, catalog, orders, promotions, procurement, users, feedback, audit log         |

### How sessions work

- The **access token** lasts 15 minutes and stays in memory, never in browser storage.
- The **refresh token** lasts 14 days in an `HttpOnly` cookie that scripts cannot read. Only its hash is stored in the database.
- The web and mobile apps refresh the session on their own, one request at a time.

---

## 📝 Notes

- Online payment is not connected yet. Admins record the payment status by hand.
- Search covers the products on the current page, not the whole catalog.
- The demo product photos load from Unsplash, so they need an internet connection.
