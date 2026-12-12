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
- **Antigravity (Gemini)**: Used as my AI coding assistant inside the IDE while building this project.

### How I Used AI
- **Planning & Architecture**: I used Gemini to structure the backend into clean layers (Repositories, Services, Controllers, and custom domain errors) and to design the Prisma SQLite schema for users, events, and bookings.
- **Test-Driven Development (TDD)**: I followed a strict Red-Green-Refactor loop—writing failing Vitest + Supertest integration tests first (`[RED]`), implementing the backend logic to make them pass (`[GREEN]`), and refactoring shared validation logic (`[REFACTOR]`). I also used AI to think through edge cases like preventing overbooking under concurrent requests using Prisma `$transaction` and conditional `updateMany`.
- **Frontend UI & Verification**: I used AI to scaffold the React + Tailwind CSS components (`AuthPage`, `EventsPage`, `BookingModal`, `MyBookingsPage`, `AdminPage`), write component tests for `EventCard`, and verify the live application end-to-end.

### Reflection on How AI Impacted My Workflow
Using AI sped up repetitive setup tasks like Prisma configuration, Express route wiring, and Tailwind styling, which gave me more time to focus on business rules, edge-case testing, and clean separation of concerns. Writing tests before implementation kept me in control of the requirements and made it easy to catch and verify behavior at every step. In line with the assessment policy, every AI-assisted commit includes the `Co-authored-by` trailer, and the complete, unedited session history is stored in `prompts/antigravity-session.jsonl`.
