# EventCraft — Event Ticket Booking System

A full-stack Event Ticket Booking System built with **Test-Driven Development (TDD)**, **SOLID principles**, **Node.js / TypeScript / Express / Prisma (SQLite)**, and **React / TypeScript / Tailwind CSS**.

---

## Architecture & Engineering Highlights

- **Strict Red-Green-Refactor TDD**: Every backend module was developed test-first with Vitest + Supertest against a real SQLite database, visible in the commit history (`[RED]` -> `[GREEN]` -> `[REFACTOR]`).
- **SOLID & Layered Design**:
  - **Repositories** (`src/repositories/`): `IUserRepository`, `IEventRepository`, `IBookingRepository` abstract persistence behind interfaces (Dependency Inversion).
  - **Services** (`src/services/`): `AuthService`, `EventService`, `BookingService` encapsulate pure domain rules.
  - **Controllers** (`src/controllers/`): Thin HTTP adapters delegating validation to `parseOrThrow` and mapping domain errors via centralized `errorHandler` middleware.
- **Transactional Concurrency Safety**: Ticket booking and cancellation use Prisma `$transaction` with conditional atomic updates (`seatsAvailable >= tickets` and `status === 'confirmed'`) to prevent overbooking or double-cancellation under concurrent requests.
- **Role-Based Access Control (RBAC)**: JWT authentication protects all event and booking routes, with `requireAdmin` enforcing Admin-only permissions on event creation, updates, deletion, and seat replenishment.

---

## Tech Stack

- **Backend**: Node.js, TypeScript, Express, Prisma ORM, SQLite, Zod, bcryptjs, jsonwebtoken
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, React Router, Lucide Icons
- **Testing**: Vitest, Supertest, `@vitest/coverage-v8`, React Testing Library, jsdom
- **CI/CD**: GitHub Actions (`.github/workflows/ci.yml`)

---

## Local Setup & Running

### Prerequisites
- Node.js 20+ and npm

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev
npm run prisma:seed
npm run dev
```
The API server starts at `http://localhost:4000`.

**Seeded Demo Accounts**:
- **Admin**: `admin@incubyte.co` / `Admin123!`
- **Standard User**: `user@incubyte.co` / `User123!`

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
The React SPA starts at `http://localhost:5173` (proxying `/api` requests to `http://localhost:4000`).

### 3. Running Tests
```bash
# Backend tests with coverage
cd backend
npm run test:coverage

# Frontend component tests
cd frontend
npm test
```
See [docs/test-report.md](docs/test-report.md) for the full test breakdown.

---

## API Endpoints

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new user and receive JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive JWT |
| `GET` | `/api/events` | Authenticated | List all upcoming events |
| `GET` | `/api/events/search` | Authenticated | Filter by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `POST` | `/api/events` | Admin | Create a new event (unique `eventCode`) |
| `PUT` | `/api/events/:id` | Admin | Update event details |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/book` | Authenticated | Book tickets (`{ "tickets": 2 }`) |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats to an event (`{ "seats": 50 }`) |
| `GET` | `/api/bookings/me` | Authenticated | View logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Owner | Cancel confirmed booking before event starts |

---

## Screenshots

### Admin Event Studio
![Admin Event Studio](docs/screenshots/admin-studio.png)

---

## My AI Usage

### Which AI Tools I Used
- **Gemini (Antigravity)**: Used selectively as a coding assistant for boilerplate generation and brainstorming.

### How I Used AI
- **Brainstorming & Edge Cases**: Used Gemini to double-check edge cases around concurrent ticket booking (atomic `$transaction` updates) and booking cancellation rules.
- **Boilerplate & Test Scaffolding**: Used AI to generate initial repetitive boilerplate for Express route wiring, Prisma repository methods, and Tailwind CSS card layouts, while I designed the architecture, wrote/verified the TDD test cases, and validated the business rules.

### Reflection on How AI Impacted My Workflow
Keeping AI usage focused on boilerplate and quick sanity checks saved setup time without taking away ownership of the design or test suite. Every AI-assisted commit includes a `Co-authored-by` trailer, and the session log is included in `prompts/`.
