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

### Seat selection, checkout & digital QR ticket
- `SeatMapContainer` (2D / 3D view toggle, zone legend, selected seat tray)
- `SeatMap2D` (SVG stage, rows, hover/tap inspection, zoom/pan controls)
- `SeatMap3D` (Three.js / React Three Fiber interactive 3D venue with orbit & touch support)
- `TicketQuantitySelector` (fallback for unmapped events)
- `OrderSummary`
- `SimulatedCheckoutNotice`
- `ConfirmBookingButton`
- `BookingConfirmation`
- `DigitalTicket` (QR code + Booking ID + reserved seats breakdown)
- `BookingReference`

### My bookings
- `BookingList`
- `BookingCard`
- `BookingStatus`
- `CancelBookingButton`
- `CancelConfirmationDialog`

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
- `bookingService.ts`
- `adminService.ts`

## 6. UI behavior

- Visitors can browse and search without login.
- Booking requires login.
- Disable booking when an event is sold out or has started.
- Validate quantity in the UI for usability, but always validate again on the backend.
- Show loading, empty, success and error states.
- Ask for confirmation before cancellation.
- Show a clear message that checkout is simulated and no real payment is taken.
- Display the booking ID after a successful booking.
- Admin-only navigation and controls are shown only to admins; backend authorization remains authoritative.

## 7. Design tokens

Use a restrained palette:
- Brand orange: `#F97316` (or a consistent accessible orange variant).
- Warm white background: `#FAFAF9`.
- Main text: `#171717`.
- Muted text: `#737373`.
- Borders: `#E7E5E4`.
- Admin surfaces: deep charcoal/navy with orange accents.

Use consistent spacing, rounded cards, clear typography and visible focus states. Avoid excessive gradients, shadows and motion.

## 8. Suggested frontend folder structure

```text
frontend/
  public/
  src/
    components/
      common/
      events/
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
