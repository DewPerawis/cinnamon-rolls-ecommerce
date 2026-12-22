# Cinnamon Rolls Co. | Keyboard E-Commerce Web Application

A full-stack prototype of an online mechanical keyboard store: a Bootstrap storefront, an Express REST API and a relational MySQL database.

It began as a group project for **ITCS223 Introduction to Web Development** at the Faculty of ICT, Mahidol University. This repository is a **Showcase Edition**: the course project with its integration bugs fixed, plus token-guarded admin routes, Docker Compose and automated tests.

## Live demo

**<https://dewperawis.github.io/cinnamon-rolls-ecommerce/>**

GitHub Pages can only host static files, so the live demo has no Express server or MySQL behind it. A small in-browser stand-in for the API ([`frontend/js/demo-api.js`](frontend/js/demo-api.js)) serves the same sample data. You can browse, search, use the cart, and log in with the [demo admin account](#demo-admin-login) to create, edit and delete products. Product changes stay in your own browser tab, and **Reset Demo Data** restores the originals.

To run the real full-stack application with Express and MySQL 8, use [Docker Compose](#docker-compose).

## Features

- **Catalogue and product pages** rendered from the database, with an image carousel and each product's own colour and switch options
- **Search** by name, type, brand and price range, combined with six specification dimensions: switch, case, key language, size, connection and colour
- **Admin inventory management**: log in, then create, edit and delete products with their specifications and pictures
- **Shopping cart prototype** stored in the browser's `localStorage`

## Architecture

```mermaid
flowchart LR
    B["Browser<br/>HTML, Bootstrap, Fetch API"]
    F["Frontend server<br/>Express :3000"]
    A["REST API<br/>Express :5000"]
    D[("MySQL 8<br/>18 tables")]
    B -- "pages, CSS, JS" --> F
    B -- "JSON" --> A
    A -- "mysql2 pool" --> D
```

`Product` has many `ProductPicture` rows and a many-to-many relationship with each of the six specification tables:

```mermaid
erDiagram
    Product ||--o{ ProductPicture : has
    Product ||--o{ ProductSwitch : ""
    Switch ||--o{ ProductSwitch : ""
    Product ||--o{ ProductCase : ""
    CaseTable ||--o{ ProductCase : ""
    Product ||--o{ ProductKeylang : ""
    Keylang ||--o{ ProductKeylang : ""
    Product ||--o{ ProductSize : ""
    Size ||--o{ ProductSize : ""
    Product ||--o{ ProductConnection : ""
    Connection ||--o{ ProductConnection : ""
    Product ||--o{ ProductColor : ""
    Color ||--o{ ProductColor : ""
```

The other four tables are `Administrator`, `LoginLogs`, `Customer` and `Cart`. Of these, the application only uses `Administrator`; the rest come from the original course schema.

```text
backend/     Express API: routes, controllers, auth middleware, MySQL pool, tests
frontend/    Page server, HTML pages, CSS, browser JavaScript, static demo build, tests
database/    init.sql with the schema and demo data
```

## Tech stack

| Area | Technology |
|---|---|
| Frontend | HTML5, CSS3, JavaScript (Fetch API), Bootstrap 5.3, Owl Carousel 2 |
| Backend | Node.js 22, Express 5, mysql2 |
| Database | MySQL 8 |
| Tooling | Docker Compose, GitHub Actions, Node.js built-in test runner |

## Quick start

### Docker Compose

```bash
docker compose up --build
```

Open <http://localhost:3000>. The first start takes longer while MySQL imports the demo data. Ports 3000 and 5000 must be free. To reset the data, run `docker compose down -v`.

### Demo admin login

| Email | Password |
|---|---|
| `admin@cinnamonrolls.demo` | `demo1234` |

This account exists only in the demo seed data.

### Manual setup

Requires Node.js 20.12 or later and a MySQL 8 server.

1. Copy `.env.example` to `.env` and set `DB_USER` and `DB_PASSWORD`.
2. Import the database. **This drops any existing `cinnamonRolls_db` database.**

   ```bash
   mysql -u root -p < database/init.sql
   ```

3. Start each server in its own terminal:

   ```bash
   cd backend && npm install && npm start
   ```

   ```bash
   cd frontend && npm install && npm start
   ```

The Google Maps view on the contact page is optional. Without `GOOGLE_MAPS_API_KEY`, the page shows a plain location box.

## API

| Method | Endpoint | Admin token | Description |
|---|---|:---:|---|
| GET | `/api/health` | | Health check |
| POST | `/api/auth/login` | | Returns a signed token that lasts 8 hours |
| GET | `/api/search` | | Filters: `name`, `type`, `brand`, `color`, `size`, `switch`, `case`, `connection`, `keylang`, `lowestPrice`, `highestPrice` |
| GET | `/api/detail` | | All products |
| GET | `/api/detail/options` | | Values for the search and edit forms |
| GET | `/api/detail/:id` | | One product with its specifications and pictures |
| POST | `/api/detail` | Yes | Create a product |
| PUT | `/api/detail/:id` | Yes | Update a product |
| DELETE | `/api/detail/:id` | Yes | Delete a product |

Send the token as `Authorization: Bearer <token>`.

```bash
curl "http://localhost:5000/api/search?switch=Red%20Linear&lowestPrice=3000"
```

## Tests

Run `npm test` in `backend/` and in `frontend/`. These tests do not need a database.

To also run the integration tests, which include a full create, update and delete cycle, import `database/init.sql` into a MySQL server and set `TEST_WITH_MYSQL=1`:

```bash
cd backend && TEST_WITH_MYSQL=1 npm test
```

The GitHub Actions workflow is set up to run both suites, using a MySQL 8 service container.

## Static demo build

```bash
node frontend/scripts/build-pages.js
```

This writes the demo to `dist-pages/`, which is not committed. The script copies the pages, makes their links relative and loads the in-browser API. The [Pages workflow](.github/workflows/pages.yml) runs it on every push to `main`.

The tests check the demo data against `database/init.sql` and every link in the built pages.

## Scope and limitations

- The cart is client-side only. There is no checkout, payment, order tracking or customer account.
- Admin authentication is deliberately lightweight: a signed token with an expiry time. Demo passwords are stored as plain text in the seed data, so this is not production-ready authentication.
- The contact form is a demo and does not send messages.
- Product pictures are linked from third-party sites. A bundled image is shown when one is no longer available.

## My role and contribution

**Perawis Buranasing, Full-Stack Developer**

I worked across the whole stack with my team: the frontend pages and their Fetch API integration, the Node.js/Express REST API, and the MySQL relational schema.

The Showcase Edition adds to the original group submission:

- Search connected to the correct endpoint, with type, brand and key language filters
- Product creation, and updates that save all six specification groups and pictures in one transaction
- Token checks on every route that changes data
- A working cart, delete button and create form in place of unfinished pages
- Configuration through environment variables, Docker Compose, automated tests and a CI workflow

## Team

Section 3, Group 9:

- Perawis Buranasing
- Phana Mahachairachun
- Pitinon Piyachareonwattana
- Pathompong Prasitphol
- Rittipak Pakseepang

This is an academic project. Product names and pictures belong to their respective owners.
