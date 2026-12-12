import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import App from "../src/App";
import { SeatLockTimer } from "../src/components/seats/SeatLockTimer";
import * as authService from "../src/services/authService";
import * as bookingService from "../src/services/bookingService";
import * as eventService from "../src/services/eventService";
import * as seatLockService from "../src/services/seatLockService";
import type { Event, EventSeatsResponse } from "../src/types/domain";

const sampleEvent: Event = {
  id: "evt-lock-1",
  eventCode: "LIVE-505",
  name: "Jaipur Indie Sunset Live",
  venue: "Grand Concert Arena",
  venueId: "ven-1",
  category: "Live Concerts",
  startsAt: "2027-08-10T18:30:00Z",
  ticketPrice: 999,
  availableSeats: 4,
  posterUrl: null,
  description: "Concert night.",
};

const sampleSeatMap: EventSeatsResponse = {
  eventId: "evt-lock-1",
  venueName: "Grand Concert Arena",
  stageLabel: "MAIN STAGE",
  layoutType: "arena",
  totalSeats: 3,
  availableSeats: 2,
  bookedSeats: 0,
  sections: [
    {
      id: "sec-vip",
      name: "VIP",
      zoneType: "VIP",
      colorHex: "#F97316",
      availableCount: 1,
      totalCount: 2,
      minPrice: 1999,
      maxPrice: 1999,
    },
    {
      id: "sec-gen",
      name: "General",
      zoneType: "General",
      colorHex: "#10B981",
      availableCount: 1,
      totalCount: 1,
      minPrice: 999,
      maxPrice: 999,
    },
  ],
  seats: [
    {
      id: "es-avail",
      seatId: "s-101",
      sectionId: "sec-vip",
      sectionName: "VIP",
      zoneType: "VIP",
      colorHex: "#F97316",
      rowLabel: "A",
      seatNumber: 1,
      label: "VIP-A1",
      posX: -1.5,
      posY: 0.4,
      posZ: 1.5,
      viewAngle: -14,
      stageDistance: 8.5,
      price: 1999,
      status: "available",
      lockedByMe: false,
      lockExpiresAt: null,
    },
    {
      id: "es-other-locked",
      seatId: "s-102",
      sectionId: "sec-vip",
      sectionName: "VIP",
      zoneType: "VIP",
      colorHex: "#F97316",
      rowLabel: "A",
      seatNumber: 2,
      label: "VIP-A2",
      posX: 1.5,
      posY: 0.4,
      posZ: 1.5,
      viewAngle: 14,
      stageDistance: 8.5,
      price: 1999,
      status: "locked",
      lockedByMe: false,
      lockExpiresAt: new Date(Date.now() + 240_000).toISOString(),
    },
    {
      id: "es-gen",
      seatId: "s-103",
      sectionId: "sec-gen",
      sectionName: "General",
      zoneType: "General",
      colorHex: "#10B981",
      rowLabel: "D",
      seatNumber: 1,
      label: "GEN-D1",
      posX: 0,
      posY: 0.8,
      posZ: 4.5,
      viewAngle: 0,
      stageDistance: 15,
      price: 999,
      status: "available",
      lockedByMe: false,
      lockExpiresAt: null,
    },
  ],
};

function setupAuth() {
  localStorage.setItem("evently_token", "jwt-lock-user");
  vi.spyOn(authService, "fetchCurrentUser").mockResolvedValue({
    id: "user-1",
    name: "Aarav",
    email: "aarav@example.com",
    role: "user",
  });
}

describe("Advanced booking features — Temporary 5-minute seat locks", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("acquires a temporary backend lock on seat selection, disables seats held by others, releases holds, and passes lockId to booking", async () => {
    setupAuth();
    vi.spyOn(eventService, "getEventById").mockResolvedValue(sampleEvent);
    vi.spyOn(eventService, "getEventSeats").mockResolvedValue(sampleSeatMap);
    vi.spyOn(eventService, "getEventSeatAvailability").mockResolvedValue(sampleSeatMap);
    vi.spyOn(seatLockService, "listMySeatLocks").mockResolvedValue([]);

    const expiresAt = new Date(Date.now() + 299_000).toISOString();
    const acquireSpy = vi
      .spyOn(seatLockService, "acquireSeatLock")
      .mockResolvedValue({
        lockId: "lock-uuid-555",
        eventId: "evt-lock-1",
        seatIds: ["es-avail"],
        status: "active",
        expiresAt,
        remainingSeconds: 299,
      });

    const releaseSpy = vi
      .spyOn(seatLockService, "releaseSeatLock")
      .mockResolvedValue(undefined);

    const bookSpy = vi.spyOn(bookingService, "bookTickets").mockResolvedValue({
      id: "bkg-lock-1",
      eventId: "evt-lock-1",
      eventName: "Jaipur Indie Sunset Live",
      eventCode: "LIVE-505",
      venue: "Grand Concert Arena",
      eventStartsAt: "2027-08-10T18:30:00Z",
      tickets: 1,
      unitPriceAtBooking: 1999,
      totalPrice: 1999,
      bookedAt: new Date().toISOString(),
      status: "confirmed",
      seats: [
        {
          eventSeatId: "es-avail",
          label: "VIP-A1",
          sectionName: "VIP",
          zoneType: "VIP",
          price: 1999,
        },
      ],
      qrPayload: "EVENTLY|booking:bkg-lock-1",
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/checkout/evt-lock-1"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText(/main stage/i)).toBeInTheDocument();

    // Seat held by another user must be disabled and labeled honestly
    const lockedOtherBtn = screen.getByRole("button", {
      name: /vip-a2 .* locked by another user/i,
    });
    expect(lockedOtherBtn).toBeDisabled();

    // Clicking an available seat acquires a 5-minute seat lock
    await user.click(screen.getByRole("button", { name: /vip-a1/i }));

    await waitFor(() => {
      expect(acquireSpy).toHaveBeenCalledWith(
        "evt-lock-1",
        ["es-avail"],
        "jwt-lock-user"
      );
    });
    expect(screen.getByText(/Your seats are reserved for/i)).toBeInTheDocument();
    expect(screen.getByTestId("order-total")).toHaveTextContent(/₹1,999\.00/);

    // Manual release clears selection and invokes backend release
    await user.click(screen.getByRole("button", { name: /release hold/i }));
    await waitFor(() => {
      expect(releaseSpy).toHaveBeenCalledWith("lock-uuid-555", "jwt-lock-user");
    });
    expect(screen.getByTestId("order-total")).toHaveTextContent(/₹0\.00/);

    // Re-select seat and confirm booking passes lockId to backend
    await user.click(screen.getByRole("button", { name: /vip-a1/i }));
    expect(await screen.findByText(/Your seats are reserved for/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /confirm booking/i }));
    await waitFor(() => {
      expect(bookSpy).toHaveBeenCalledWith(
        "evt-lock-1",
        { seatIds: ["es-avail"], lockId: "lock-uuid-555" },
        "jwt-lock-user"
      );
    });
  });

  it("fires expiry handler when countdown reaches zero and renders expired message", () => {
    vi.useFakeTimers();
    const onExpire = vi.fn();
    const expiresAt = new Date(Date.now() + 2000).toISOString();

    const { rerender } = render(
      <SeatLockTimer
        expiresAt={expiresAt}
        onExpire={onExpire}
        expiredMessage={null}
      />
    );

    expect(screen.getByText(/Your seats are reserved for/i)).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(onExpire).toHaveBeenCalledTimes(1);

    rerender(
      <SeatLockTimer
        expiresAt={null}
        onExpire={onExpire}
        expiredMessage="Your 5-minute seat reservation has expired. Any held seats have been released — please select your seats again."
      />
    );

    expect(screen.getByRole("alert")).toHaveTextContent(/Seat reservation expired/i);
    expect(screen.getByRole("alert")).toHaveTextContent(/select your seats again/i);
  });
});
