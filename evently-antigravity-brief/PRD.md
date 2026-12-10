# Evently — Product Requirements Document

**Project type:** Full-stack Event Ticket Booking System  
**Assessment basis:** Incubyte TDD Kata — Event Ticket Booking System  
**Product name:** Evently  
**Version:** 1.0

## 1. Product overview

Evently is a responsive event discovery and ticket-booking web application. Visitors can browse upcoming events without signing in. Registered users can book tickets, view their bookings and cancel eligible bookings. Administrators use the same login system but receive role-based access to event-management features.

The first release focuses on concerts. The data model should allow additional event categories later without requiring a redesign.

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

### 5.2 Events
- `GET /api/events`: list upcoming events.
- `GET /api/events/search`: search by name, venue, category, date range and price range.
- `POST /api/events`: create an event (admin only).
- `PUT /api/events/{id}`: update an event (admin only).
- `DELETE /api/events/{id}`: delete an event (admin only).
- `POST /api/events/{id}/add-seats`: add seats (admin only).

Each event must have:
- Unique ID.
- Unique event code.
- Name.
- Venue.
- Category (initially Concert; support other categories in the model).
- Date and time.
- Ticket price.
- Number of seats available.
- Poster image reference/URL.
- Optional description and created/updated timestamps.

### 5.3 Bookings
- `POST /api/events/{id}/book`: book a requested number of tickets.
- `GET /api/bookings/me`: list the authenticated user's bookings.
- `POST /api/bookings/{id}/cancel`: cancel a booking owned by the authenticated user.

Each successful booking stores:
- Booking ID.
- User ID.
- Event ID.
- Ticket quantity.
- Total price calculated using the event price at booking time.
- Booking timestamp.
- Status: `confirmed` or `cancelled`.

### 5.4 Booking confirmation and simulated checkout
- User selects a ticket quantity.
- Show a price summary before confirmation.
- No real payment gateway is required.
- Clearly label the action as a simulated checkout/booking confirmation; do not imply that money was charged.
- On successful booking, show a confirmation page with the booking ID and booking details.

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

## 9. Out of scope for the first release

- Real payment processing.
- Seat-map selection.
- QR ticket scanning.
- Email/SMS notifications.
- Refund processing.
- Multiple event categories in the initial UI beyond Concerts.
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
