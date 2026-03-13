# 📚 E-Book Store — Backend API

Production-ready REST API for the E-Book Store platform.  
Built with **Node.js · Express · MongoDB · Mongoose · Stripe · Cloudinary · Nodemailer**

---

## 🗂️ Project Structure

```
server/
├── config/
│   ├── database.js          # MongoDB connection with reconnect handling
│   └── cloudinary.js        # Cloudinary v2 + Multer disk storage
│
├── models/
│   ├── User.js              # Auth, roles, purchases, wishlist, reading progress
│   ├── Book.js              # Full book schema, text index, virtuals
│   ├── Category.js          # Auto-slug, virtual bookCount
│   ├── Order.js             # Stripe order, auto order number
│   ├── Review.js            # Post-save hook auto-recalculates book rating
│   ├── Bookmark.js          # Per-page bookmarks with notes
│   └── Cart.js              # Per-user cart, instance methods
│
├── controllers/
│   ├── authController.js    # register, login, me, profile, password, forgot/reset
│   ├── bookController.js    # CRUD, reader, reviews, featured, popular
│   ├── categoryController.js# CRUD with book-count guard on delete
│   ├── cartController.js    # get, add, remove, clear (auto-sanitizes owned books)
│   ├── orderController.js   # Stripe checkout, confirm (idempotent), webhook, refund
│   └── userController.js    # library, wishlist, progress, bookmarks, admin stats
│
├── routes/
│   ├── auth.js              # /api/auth/*
│   ├── books.js             # /api/books/*
│   ├── cart.js              # /api/cart/*
│   ├── orders.js            # /api/orders/* (webhook uses raw body)
│   ├── users.js             # /api/users/*
│   └── categories.js        # /api/categories/*
│
├── middleware/
│   ├── auth.js              # protect, optionalAuth, authorize(role)
│   ├── errorHandler.js      # Centralized: Mongoose, JWT, Stripe, Multer errors
│   └── validators.js        # express-validator rules per endpoint
│
├── services/
│   └── emailService.js      # Nodemailer: welcome, order receipt, password reset
│
├── utils/
│   ├── seed.js              # Full DB seed with users, books, orders, reviews
│   └── helpers.js           # ApiResponse, asyncHandler, AppError
│
├── .env.example
└── server.js                # App bootstrap, middleware stack, graceful shutdown
```

---

## 🚀 Quick Start

### 1. Install dependencies
```bash
cd server
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Fill in your MongoDB URI, JWT secret, Stripe keys, Cloudinary, Email
```

### 3. Seed the database
```bash
npm run seed
```

### 4. Start development server
```bash
npm run dev
```

The API will be available at: `http://localhost:5000/api`

---

## 🔐 Demo Credentials (after seed)

| Role  | Email             | Password  |
|-------|-------------------|-----------|
| Admin | admin@ebook.com   | Admin123! |
| User  | user@ebook.com    | User123!  |
| User  | bob@ebook.com     | User123!  |

---

## 📡 API Reference

### Base URL
```
http://localhost:5000/api
```

### Authentication
All protected routes require:
```
Authorization: Bearer <JWT_TOKEN>
```

---

### 🔑 Auth  `/api/auth`

| Method | Path                       | Access    | Description              |
|--------|----------------------------|-----------|--------------------------|
| POST   | `/register`                | Public    | Create account           |
| POST   | `/login`                   | Public    | Login, get JWT           |
| GET    | `/me`                      | Protected | Current user (populated) |
| PUT    | `/profile`                 | Protected | Update name/avatar       |
| PUT    | `/password`                | Protected | Change password          |
| POST   | `/forgot-password`         | Public    | Send reset email         |
| PUT    | `/reset-password/:token`   | Public    | Reset with token         |

---

### 📚 Books  `/api/books`

| Method | Path                        | Access    | Description                        |
|--------|-----------------------------|-----------|------------------------------------|
| GET    | `/`                         | Public    | List (search, filter, sort, page)  |
| GET    | `/featured`                 | Public    | Featured books                     |
| GET    | `/popular`                  | Public    | Best sellers                       |
| GET    | `/:id`                      | Optional  | Detail + ownership check           |
| GET    | `/:id/reader`               | Protected | PDF URL — must own book            |
| POST   | `/:id/reviews`              | Protected | Add/edit review (owners only)      |
| DELETE | `/:id/reviews/:reviewId`    | Protected | Delete own review (or admin)       |
| POST   | `/`                         | Admin     | Create book (multipart upload)     |
| PUT    | `/:id`                      | Admin     | Update book                        |
| DELETE | `/:id`                      | Admin     | Delete book + Cloudinary files     |

**Query params for GET /**

| Param      | Type    | Example            |
|------------|---------|---------------------|
| search     | string  | `?search=gatsby`    |
| category   | ObjectId | `?category=...`    |
| minPrice   | number  | `?minPrice=5`       |
| maxPrice   | number  | `?maxPrice=20`      |
| isFree     | boolean | `?isFree=true`      |
| isFeatured | boolean | `?isFeatured=true`  |
| sort       | string  | `?sort=popular`     |
| page       | number  | `?page=2`           |
| limit      | number  | `?limit=20`         |

Sort values: `newest`, `oldest`, `price_asc`, `price_desc`, `rating`, `popular`, `title_asc`

---

### 🛒 Cart  `/api/cart`  *(all protected)*

| Method | Path             | Description                              |
|--------|------------------|------------------------------------------|
| GET    | `/`              | Get cart (filters already-purchased)     |
| POST   | `/add`           | Add book `{ bookId }`                    |
| DELETE | `/remove/:bookId`| Remove book                              |
| DELETE | `/clear`         | Empty cart                               |

---

### 💳 Orders  `/api/orders`

| Method | Path           | Access    | Description                           |
|--------|----------------|-----------|---------------------------------------|
| POST   | `/webhook`     | Stripe    | Webhook — raw body, no auth           |
| POST   | `/checkout`    | Protected | Create Stripe Checkout session        |
| POST   | `/confirm`     | Protected | Confirm payment, grant book access    |
| GET    | `/my`          | Protected | My orders (paginated)                 |
| GET    | `/:id`         | Protected | Single order (owner or admin)         |
| GET    | `/`            | Admin     | All orders (paginated + filterable)   |
| PUT    | `/:id/refund`  | Admin     | Refund order via Stripe               |

---

### 👤 Users  `/api/users`  *(all protected)*

| Method | Path                      | Description                          |
|--------|---------------------------|--------------------------------------|
| GET    | `/library`                | Purchased books + reading progress   |
| GET    | `/wishlist`               | Wishlist books                       |
| POST   | `/wishlist/:bookId`       | Toggle wishlist                      |
| POST   | `/reading-progress`       | Save reading progress                |
| GET    | `/reading-progress/:bookId` | Get progress for a book            |
| GET    | `/bookmarks/:bookId`      | Get bookmarks for a book             |
| POST   | `/bookmarks`              | Add bookmark                         |
| PUT    | `/bookmarks/:id`          | Update bookmark                      |
| DELETE | `/bookmarks/:id`          | Delete bookmark                      |
| GET    | `/admin/stats`            | Dashboard analytics *(admin)*        |
| GET    | `/admin/all`              | All users paginated *(admin)*        |
| GET    | `/admin/:id`              | User detail + orders *(admin)*       |
| PUT    | `/admin/:id/status`       | Activate/deactivate *(admin)*        |
| PUT    | `/admin/:id/role`         | Change role *(admin)*                |

---

### 🏷️ Categories  `/api/categories`

| Method | Path   | Access | Description                         |
|--------|--------|--------|-------------------------------------|
| GET    | `/`    | Public | All categories with book counts     |
| GET    | `/:id` | Public | Single category (by id or slug)     |
| POST   | `/`    | Admin  | Create category                     |
| PUT    | `/:id` | Admin  | Update category                     |
| DELETE | `/:id` | Admin  | Delete (blocks if books exist)      |

---

## 🛡️ Security

| Feature | Implementation |
|---------|----------------|
| Secure headers | `helmet` |
| NoSQL injection | `express-mongo-sanitize` |
| CORS | Origin whitelist via `CLIENT_URL` |
| Rate limiting | 300 req/15min global · 20 req/15min auth |
| Password hashing | `bcryptjs` rounds=12 |
| JWT auth | Signed with `JWT_SECRET`, expiry configurable |
| Input validation | `express-validator` on all write endpoints |
| File validation | MIME type check — images only for cover, PDF only for book |
| Admin guard | `authorize('admin')` middleware on all admin routes |

---

## ⚡ Key Design Decisions

**Idempotent order confirmation** — `confirmOrder` checks `stripeSessionId` before creating an order. Double-clicks or retries never produce duplicate orders.

**Cart auto-sanitization** — `getCart` filters out books the user already owns, keeping the cart consistent across sessions.

**Rating auto-sync** — `Review.post('save')` and `post('findOneAndDelete')` hooks call `recalculateBookRating()` which uses an aggregation pipeline. `Book.rating` is always accurate.

**PDF security** — The PDF URL is never returned in public book endpoints. It is only exposed via `GET /books/:id/reader` which enforces ownership.

**Cloudinary cleanup** — `deleteBook` and `updateBook` (when replacing files) call `deleteFromCloudinary()` to avoid storage orphans.

**Graceful shutdown** — `SIGTERM`/`SIGINT` handlers close the HTTP server cleanly before exiting.
