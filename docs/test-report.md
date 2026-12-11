# Test Report

## Summary

| Suite | Framework | Test Files | Tests Passed | Status |
| --- | --- | --- | --- | --- |
| Backend API & Business Rules | Vitest + Supertest + SQLite | 3 | 26 / 26 | Passed |
| Frontend UI Components | Vitest + React Testing Library | 1 | 3 / 3 | Passed |

## Backend Coverage (`vitest run --coverage`)

- **Statements / Lines**: `92.07%`
- **Branches**: `82.73%`
- **Functions**: `94.52%`

### Breakdown by Suite

1. **`tests/auth.test.ts` (6 tests)**:
   - User registration returns `201` with JWT and omits `passwordHash`
   - Duplicate email registration rejected with `409 Conflict`
   - Invalid email / short password rejected with `400 ValidationError`
   - Valid login returns `200` with JWT
   - Wrong password and unknown email rejected with `401 Unauthorized`

2. **`tests/events.test.ts` (10 tests)**:
   - Unauthenticated `POST /api/events` rejected with `401`
   - Non-admin `POST /api/events` rejected with `403`
   - Admin event creation succeeds with `201`
   - Duplicate `eventCode` rejected with `409 Conflict`
   - `GET /api/events` returns only upcoming events and excludes past events
   - `GET /api/events/search` filters by `category`, `minPrice`/`maxPrice`, `name`, `venue`, and `startDate`/`endDate`
   - `PUT /api/events/:id` updates details and rejects duplicate `eventCode` with `409`
   - `DELETE /api/events/:id` deletes event (Admin only)

3. **`tests/bookings.test.ts` (10 tests)**:
   - `POST /api/events/:id/book` creates confirmed booking, calculates `totalPrice`, and decrements `seatsAvailable`
   - Rejects `0`, negative, non-integer, and non-numeric ticket counts without modifying `seatsAvailable`
   - Rejects booking more tickets than `seatsAvailable` without modifying `seatsAvailable`
   - Rejects booking past events
   - `POST /api/events/:id/add-seats` increments `seatsAvailable` for Admin and rejects non-admin with `403`
   - `GET /api/bookings/me` returns only the logged-in user's bookings with event details
   - `POST /api/bookings/:id/cancel` cancels booking, restores `seatsAvailable`, rejects double cancellation, rejects cancelling another user's booking (`403`), and rejects cancelling after the event has started (`400`)

4. **`frontend/src/test/EventCard.test.tsx` (3 tests)**:
   - Enables `Book` button for upcoming events with available seats and triggers callback
   - Disables `Book` button and displays `Sold Out` when `seatsAvailable === 0`
   - Disables `Book` button and displays `Event Started` when `dateTime` is in the past
