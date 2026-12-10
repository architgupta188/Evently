# Evently — Product Requirements Document

**Project type:** Full-stack Event Ticket Booking System  
**Assessment basis:** Incubyte TDD Kata — Event Ticket Booking System  
**Product name:** Evently  
**Version:** 1.0

## 1. Product overview

Evently is a responsive event discovery and ticket-booking web application. Visitors can browse upcoming events without signing in. Registered users can pick interactive seats in 2D or 3D venue views across pricing zones, book tickets, view digital QR-coded tickets, view their bookings, and cancel eligible bookings. Administrators use the same login system and receive role-based access to event and venue-layout management features.

The release highlights **Live Concerts** and **Stand-up Comedy** as primary categories while keeping the event category field extensible for future event types without schema changes.

## 2. Goals

- Meet every functional and technical requirement in the Incubyte assessment.
- Make event discovery and booking straightforward.
- Prevent overselling and preserve booking records accurately.
- Demonstrate Test-Driven Development (TDD), readable code and sound engineering decisions.
- Provide a polished, responsive user experience.
- Include setup instructions, tests, AI-use disclosure and complete AI conversation exports.

## 3. Users and roles

### Visitor
- Browse upcoming events.
- Search and filter events.
- Open event details.
- Must sign in before booking.

### Registered user
- Register and log in.
- Book one or more tickets for an eligible event.
- View their own bookings.
- Cancel their own booking before the event starts.
- View confirmation details and booking ID.

### Administrator
- Log in through the same authentication flow.
- Create, update and delete events.
- Add seats to an event.
- View the admin dashboard metrics: total events, total bookings and available seats.
- Upload event poster images.

Authorization must be enforced by the backend, not only by hiding frontend controls.

## 4. Design direction

- Visual style: premium, modern and uncluttered.
- User-facing experience: light theme with white surfaces and orange accents.
- Admin experience: dark dashboard theme, retaining the white/orange brand accents.
- Homepage: prominent hero area followed by event cards.
- Motion: subtle hover states and restrained transitions; avoid distracting animation.
- Responsive layouts for mobile, tablet and desktop.
- Accessible labels, keyboard focus states, readable contrast and clear validation messages.

## 5. Functional requirements

### 5.1 Authentication
- `POST /api/auth/register`: create a user account.
- `POST /api/auth/login`: authenticate and return a token.
- Use secure password hashing; never store plain-text passwords.
- Use token-based authentication (JWT).
- Support user and admin roles.
- Public event browsing does not require authentication.

### 5.2 Events & Venue Seating
- `GET /api/events`: list upcoming events.
- `GET /api/events/search`: search by name, venue, category, date range and price range.
- `GET /api/events/{id}`: get event details.
- `GET /api/events/{id}/seats`: fetch venue stage, pricing sections (`VIP`, `Premium`, `General`), individual seat coordinates, zone prices, and authoritative PostgreSQL availability (`available` / `booked`).
- `GET /api/venues`: list reusable venue seating templates.
- `POST /api/events`: create an event (admin only), optionally attaching a venue layout and zone pricing.
- `PUT /api/events/{id}`: update an event (admin only).
- `DELETE /api/events/{id}`: delete an event (admin only).
- `POST /api/events/{id}/add-seats`: add seats (admin only).
- `POST /api/events/{id}/poster`: upload event poster image (admin only).

Each event must have:
- Unique ID.
- Unique event code.
- Name.
- Venue (display name plus optional linked venue layout ID).
- Category (`Live Concerts`, `Stand-up Comedy`, and extensible custom categories).
- Date and time.
- Ticket price (base price, with zone-specific pricing on event seats such as `VIP`, `Premium`, and `General`).
- Number of seats available and seat availability indicator.
- Poster image reference/URL.
- Optional description and created/updated timestamps.

### 5.3 Bookings & Interactive Seat Selection
- `POST /api/events/{id}/book`: book requested seats (`seat_ids`) or quantity (`tickets` for legacy/general events).
- `GET /api/bookings/me`: list the authenticated user's bookings with reserved seat details and QR ticket payload.
- `GET /api/bookings/{id}`: retrieve a specific booking owned by the authenticated user.
- `POST /api/bookings/{id}/cancel`: cancel a booking owned by the authenticated user and release reserved seats.

Each successful booking stores:
- Booking ID.
- User ID.
- Event ID.
- Ticket quantity.
- Total price calculated server-side from locked seat prices (or event price at booking time).
- Booking timestamp.
- Status: `confirmed` or `cancelled`.
- Reserved seat relationships (`booking_seats`) capturing seat reference and price snapshot.

### 5.4 Interactive 2D/3D Seat Map, Simulated Checkout & Digital QR Ticket
- Interactive venue seat map with a **2D (SVG)** and **3D (Three.js / React Three Fiber)** view toggle.
- Displays a stage, clearly organized rows grouped by pricing zone (`VIP`, `Premium`, `General`), and distinct colors for `available`, `selected`, and `booked` seats.
- Supports hover/focus seat inspection (seat number, section, price), smooth zoom/rotation/selection animations, mobile touch gestures, and live total price calculation.
- Clearly labels checkout as simulated; no real payment is processed.
- On successful booking (and in My Bookings), displays a digital ticket with Booking ID, seat details, and a scannable QR code.

### 5.5 Admin dashboard
Show these three required metrics:
- Total events.
- Total bookings.
- Available seats.

Admin can create, edit, delete events and add seats. Include poster upload support. Store uploaded files using a deployment-compatible object/image storage service or use a configurable storage adapter; do not rely on ephemeral local disk in production.

## 6. Business rules and validation

These rules are mandatory:

1. Event codes must be unique. Duplicate codes are rejected with a clear error.
2. Ticket quantity must be a whole number of at least 1.
3. Quantity cannot exceed available seats.
4. Invalid booking attempts must not change seat inventory.
5. Past events cannot be booked.
6. A booking records the ticket price at the time of booking.
7. Only the booking owner can cancel.
8. Cancellation is allowed only before the event starts.
9. Cancellation marks the booking as cancelled and restores its tickets to available inventory.
10. A booking cannot be cancelled twice.
11. Only admins can create, update, delete events or add seats.
12. Booking and seat inventory updates must be atomic. Use a database transaction and suitable row locking or an equivalent concurrency-safe update to prevent overselling.

Define and test the policy for deleting events that already have bookings. Prefer preventing deletion when confirmed bookings exist, and return a clear error rather than silently deleting booking history.

## 7. Non-functional requirements

- Clean, readable and maintainable code.
- Clear separation of API routes, schemas, business services and persistence.
- Validate request bodies and query parameters.
- Return consistent HTTP status codes and useful error responses.
- Protect secrets with environment variables.
- Configure CORS for the deployed frontend origin.
- Use database migrations.
- Add automated tests and a CI workflow.
- Keep the UI usable on mobile and desktop.
- Do not expose stack traces or secrets in production responses.

## 8. Required assessment practices and deliverables

### Test-Driven Development
Use Red → Green → Refactor. Write a failing test before implementing each important business rule. Keep meaningful commits that show this progression.

### AI usage transparency
- Document AI tools used and how they were used in a `My AI Usage` section in `README.md`.
- Add the required `Co-authored-by` trailer to commits where AI tools were used, following the assessment instructions.
- Store complete, unedited AI conversation exports in the repository's `prompts/` directory. Redact credentials, personal information and local file paths where necessary. Do not replace full histories with summaries.

### Repository deliverables
- Fresh repository created for this assessment; first commit dated after receiving the assessment.
- Public Git repository or verified Git bundle.
- Comprehensive `README.md` with project overview, local setup for frontend and backend, screenshots and `My AI Usage`.
- Test report.
- Screenshots of the running application.
- Complete AI chat history in `prompts/`.
- Live deployment is optional but recommended.

## 9. Out of scope for this release

- Real payment processing.
- Hardware QR scanner / venue turnstile hardware integration.
- Email/SMS notifications.
- Refund processing.
- Complex analytics beyond the three requested admin metrics.

Do not build out-of-scope features before the assessment requirements are complete.

## 10. Acceptance criteria

The release is acceptable when:
- A visitor can browse, search and filter upcoming events without logging in.
- A user can register, log in and receive an authenticated session/token.
- An admin can create, update, delete eligible events and add seats.
- Duplicate event codes are rejected.
- A user can book valid quantities and see a confirmation with a booking ID.
- Invalid, past-event and oversubscribed bookings are rejected without changing inventory.
- Concurrent bookings cannot oversell the event.
- Users can view their own bookings and cancel eligible bookings.
- Unauthorized users cannot access admin actions or cancel another user's booking.
- Cancellation restores seats exactly once.
- Admin dashboard displays total events, total bookings and available seats.
- Tests cover core business rules and pass in CI.
- README, test report, screenshots, AI-use documentation and complete AI history are present.
