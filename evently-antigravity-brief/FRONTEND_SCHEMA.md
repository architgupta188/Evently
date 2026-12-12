# Evently — Frontend Architecture and UI Schema

## 1. Stack

- React + TypeScript + Vite
- Tailwind CSS
- React Router
- Fetch or Axios through a single API client
- React Context or a small state store for authentication
- Vitest + React Testing Library for frontend tests

Keep dependencies lean. Do not add a state-management library unless the implementation genuinely needs it.

## 2. Routes

| Route | Access | Purpose |
|---|---|---|
| `/` | Public | Homepage and event discovery |
| `/events/:id` | Public | Event details |
| `/login` | Public | Shared login |
| `/register` | Public | User registration |
| `/checkout/:eventId` | Authenticated | Quantity selection and simulated checkout |
| `/booking/success/:bookingId` | Authenticated | Booking confirmation |
| `/my-bookings` | Authenticated | Current user's booking history |
| `/admin` | Admin | Admin dashboard |
| `/admin/events/new` | Admin | Create event |
| `/admin/events/:id/edit` | Admin | Edit event |
| `*` | Public | Not-found page |

Redirect unauthenticated users to login when they attempt a protected route. After login, return them to their intended destination where practical. Non-admin users must not access admin routes.

## 3. Page and component schema

### Shared layout
- `AppLayout`
- `PublicHeader`
- `PublicFooter`
- `AdminLayout`
- `AdminSidebar`
- `ProtectedRoute`
- `AdminRoute`

### Homepage
- `HeroSection`
- `EventSearch`
- `CategoryFilter` (`Live Concerts`, `Stand-up Comedy`, `All categories`, extensible)
- `EventGrid`
- `EventCard` (with `SeatAvailabilityIndicator`)
- `EmptyState`
- `LoadingState`
- `ErrorState`

### Event details
- `EventPoster`
- `EventInformation`
- `SeatAvailabilityIndicator`
- `TicketPrice`
- `BookTicketsButton`

### Seat selection, locks, preview & digital QR ticket
- `SeatMapContainer` (2D / 3D view toggle, group booking helper, `"View from Seat"` trigger, selected seat tray)
- `SeatMap2D` (SVG stage, rows, hover/tap inspection, viewing sightline direction beam, lock states, zoom/pan controls)
- `SeatMap3D` (Three.js / React Three Fiber interactive 3D venue with seat POV camera animation, orbit & touch support)
- `SeatPreviewModal` / `SeatViewPreview` (Seat metadata, stage distance, angle, approximate 3D stage perspective, `"Select This Seat"`)
- `SeatLockTimer` (5-minute countdown banner, `"Release Hold"`, expiration alert & auto-clear)
- `SeatLegend` (Available / Selected by You / Held by Another User / Booked indicators)
- `TicketQuantitySelector` (fallback for unmapped events)
- `OrderSummary` / `CheckoutSummary`
- `SimulatedCheckoutNotice`
- `ConfirmBookingButton`
- `BookingConfirmation` / `DigitalTicket` (QR code + Booking ID + reserved seats breakdown)
- `BookingReference`

### Waitlist & in-app notifications
- `WaitlistForm` (`VIP` / `Premium` / `General` / `Any`, qty `1..4`, join status & error handling)
- `WaitlistStatus` (waiting / notified 15-min countdown / fulfilled / cancelled / expired states)
- `WaitlistCard` (event info, confirm booking action, cancel/leave waitlist)
- Header Notification Bell popover (`PublicHeader`) syncing `/api/notifications/me` and `/api/waitlist/me`

### My bookings & waitlist dashboard
- `BookingList`
- `BookingCard`
- `BookingStatus`
- `CancelBookingButton`
- `CancelConfirmationDialog`
- `My Waitlist & Priority Alerts` dashboard section (`WaitlistCard`)

### Admin
- `DashboardMetricCard`
- `AdminEventTable`
- `EventForm`
- `PosterUploader`
- `AddSeatsForm`
- `AdminEmptyState`

## 4. TypeScript domain types

```ts
export type UserRole = "user" | "admin";
export type BookingStatus = "confirmed" | "cancelled";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface Event {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  venueId?: string | null;
  category: string;
  startsAt: string;
  ticketPrice: number;
  availableSeats: number;
  totalSeats?: number;
  posterUrl: string | null;
  description?: string | null;
}

export interface SeatItem {
  id: string;
  seatId: string;
  sectionId: string;
  sectionName: string;
  zoneType: string;
  colorHex: string;
  rowLabel: string;
  seatNumber: number;
  label: string;
  price: number;
  status: "available" | "booked";
  posX: number;
  posY: number;
  posZ: number;
}

export interface BookingSeatItem {
  eventSeatId: string;
  label: string;
  sectionName: string;
  zoneType: string;
  price: number;
}

export interface Booking {
  id: string;
  eventId: string;
  eventName: string;
  tickets: number;
  unitPriceAtBooking: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  seats?: BookingSeatItem[];
  qrPayload?: string;
}
```

Adapt these types to the actual API response. Do not duplicate backend logic in the browser.

## 5. API client contract

Create one API client in `src/services/api.ts`:
- Read API base URL from `VITE_API_BASE_URL`.
- Attach the access token to protected requests.
- Handle JSON and multipart form uploads.
- Normalize API errors for display.
- Do not hardcode secrets or production URLs.

Suggested service modules:
- `authService.ts`
- `eventService.ts`
- `seatLockService.ts`
- `waitlistService.ts`
- `bookingService.ts`
- `adminService.ts`

## 6. UI behavior

- Visitors can browse and search without login.
- Booking requires login.
- Disable booking when an event is sold out or has started (while surfacing the Smart Waitlist UI for sold-out events/sections).
- Selecting seats acquires a PostgreSQL 5-minute temporary lock and renders a live countdown (`SeatLockTimer`).
- Validate quantity in the UI for usability, but always validate again on the backend.
- Show loading, empty, success and error states.
- Ask for confirmation before cancellation.
- Show a clear message that checkout is simulated and no real payment is taken.
- Display the booking ID after a successful booking.
- Admin-only navigation and controls are shown only to admins; backend authorization remains authoritative.

## 7. Design tokens

Dark Neon palette:
- Primary neon orange: `#FF6B00`
- Secondary neon pink: `#EC4899`
- Accent violet: `#8B5CF6`
- Midnight background: `#0B0F1A`
- Surface slate: `#1E293B` / `#111827`
- Primary text: `#F8FAFC`
- Typography: `Plus Jakarta Sans` (headings) + `Inter` (body text)

Use consistent spacing, rounded cards, subtle borders, accessible contrast, and visible focus states. Restrained Framer Motion transitions enhance usability without affecting performance.

## 8. Suggested frontend folder structure

```text
frontend/
  public/
  src/
    components/
      common/
      events/
      seats/
      waitlist/
      bookings/
      admin/
    layouts/
    pages/
    services/
    context/
    hooks/
    types/
    utils/
    App.tsx
    main.tsx
    index.css
  tests/
  index.html
  package.json
  tsconfig.json
  vite.config.ts
  .env.example
```

## 9. Frontend tests

At minimum test:
- Event card renders event details.
- Search and category/date/price filters update results.
- Booking controls are disabled for sold-out or started events.
- Checkout validates quantity.
- Protected routes redirect signed-out users.
- Admin routes reject normal users.
- Booking success displays the returned booking ID.
- Cancellation confirmation and error states work.

Use mocked API responses for component tests. Backend integration tests must verify actual business rules.
