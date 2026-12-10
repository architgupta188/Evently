import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import App from "../src/App";
import * as authService from "../src/services/authService";
import * as bookingService from "../src/services/bookingService";
import * as eventService from "../src/services/eventService";
import type { Event, EventSeatsResponse } from "../src/types/domain";

const sampleEvent: Event = {
  id: "evt-seat-1",
  eventCode: "LIVE-101",
  name: "Jaipur Live Concert",
  venue: "Grand Concert Arena",
  venueId: "ven-1",
  category: "Live Concerts",
  startsAt: "2027-08-10T18:30:00Z",
  ticketPrice: 999,
  availableSeats: 2,
  posterUrl: null,
  description: "Full arena concert.",
};

const sampleSeatMap: EventSeatsResponse = {
  eventId: "evt-seat-1",
  venueName: "Grand Concert Arena",
  stageLabel: "MAIN STAGE",
  layoutType: "arena",
  totalSeats: 3,
  availableSeats: 2,
  bookedSeats: 1,
  sections: [
    {
      id: "sec-vip",
      name: "VIP",
      zoneType: "VIP",
      colorHex: "#F97316",
      availableCount: 1,
      totalCount: 2,
      minPrice: 2000,
      maxPrice: 2000,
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
      id: "es-1",
      seatId: "s-1",
      sectionId: "sec-vip",
      sectionName: "VIP",
      zoneType: "VIP",
      colorHex: "#F97316",
      rowLabel: "A",
      seatNumber: 1,
      label: "VIP-A1",
      price: 2000,
      status: "available",
      posX: -1.5,
      posY: 0.2,
      posZ: -2.0,
    },
    {
      id: "es-2",
      seatId: "s-2",
      sectionId: "sec-vip",
      sectionName: "VIP",
      zoneType: "VIP",
      colorHex: "#F97316",
      rowLabel: "A",
      seatNumber: 2,
      label: "VIP-A2",
      price: 2000,
      status: "booked",
      posX: 1.5,
      posY: 0.2,
      posZ: -2.0,
    },
    {
      id: "es-3",
      seatId: "s-3",
      sectionId: "sec-gen",
      sectionName: "General",
      zoneType: "General",
      colorHex: "#10B981",
      rowLabel: "F",
      seatNumber: 1,
      label: "GEN-F1",
      price: 999,
      status: "available",
      posX: 0,
      posY: 1.8,
      posZ: 3.0,
    },
  ],
};

describe("Categories, 2D/3D seat selection, and QR digital ticket", () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("displays Live Concerts and Stand-up Comedy category filters on Homepage", async () => {
    vi.spyOn(eventService, "listUpcomingEvents").mockResolvedValue([sampleEvent]);
    const searchSpy = vi
      .spyOn(eventService, "searchEvents")
      .mockResolvedValue([]);

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole("button", { name: /^live concerts$/i })
    ).toBeInTheDocument();
    const comedyBtn = screen.getByRole("button", { name: /^stand-up comedy$/i });
    expect(comedyBtn).toBeInTheDocument();

    await user.click(comedyBtn);
    await waitFor(() => {
      expect(searchSpy).toHaveBeenCalledWith(
        expect.objectContaining({ category: "Stand-up Comedy" })
      );
    });
  });

  it("selects seats in 2D SVG map, updates price automatically, toggles 3D view, books seats, and shows QR ticket", async () => {
    localStorage.setItem("evently_token", "valid-jwt");
    vi.spyOn(authService, "fetchCurrentUser").mockResolvedValue({
      id: "u-1",
      name: "Asha Rao",
      email: "asha@example.com",
      role: "user",
    });
    vi.spyOn(eventService, "getEventById").mockResolvedValue(sampleEvent);
    vi.spyOn(eventService, "getEventSeats").mockResolvedValue(sampleSeatMap);

    const bookSpy = vi.spyOn(bookingService, "bookTickets").mockResolvedValue({
      id: "bkg-qr-777",
      eventId: "evt-seat-1",
      eventName: "Jaipur Live Concert",
      eventCode: "LIVE-101",
      venue: "Grand Concert Arena",
      eventStartsAt: "2027-08-10T18:30:00Z",
      tickets: 2,
      unitPriceAtBooking: 1499.5,
      totalPrice: 2999,
      bookedAt: "2027-01-01T10:00:00Z",
      status: "confirmed",
      seats: [
        {
          eventSeatId: "es-1",
          label: "VIP-A1",
          sectionName: "VIP",
          zoneType: "VIP",
          price: 2000,
        },
        {
          eventSeatId: "es-3",
          label: "GEN-F1",
          sectionName: "General",
          zoneType: "General",
          price: 999,
        },
      ],
      qrPayload: "EVENTLY|booking:bkg-qr-777|event:LIVE-101|status:confirmed|seats:GEN-F1,VIP-A1",
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/checkout/evt-seat-1"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText(/main stage/i)).toBeInTheDocument();

    const vipSeatBtn = screen.getByRole("button", { name: /vip-a1/i });
    const bookedSeatBtn = screen.getByRole("button", { name: /vip-a2/i });
    const genSeatBtn = screen.getByRole("button", { name: /gen-f1/i });

    expect(bookedSeatBtn).toBeDisabled();

    // Hover displays seat inspector info
    await user.hover(vipSeatBtn);
    expect(screen.getByText(/VIP-A1/)).toBeInTheDocument();

    // Select two seats across different pricing zones
    await user.click(vipSeatBtn);
    await user.click(genSeatBtn);

    expect(screen.getByTestId("order-total")).toHaveTextContent(/₹2,999\.00/);

    // Toggle to 3D view (renders fallback cleanly in headless jsdom without crashing) and back to 2D
    await user.click(screen.getByRole("button", { name: /3d view/i }));
    expect(screen.getByRole("button", { name: /^2d view$/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^2d view$/i }));

    // Deselect and re-select works after remounting 2D view
    await user.click(screen.getByRole("button", { name: /gen-f1 •/i }));
    expect(screen.getByTestId("order-total")).toHaveTextContent(/₹2,000\.00/);
    await user.click(screen.getByRole("button", { name: /gen-f1 •/i }));
    expect(screen.getByTestId("order-total")).toHaveTextContent(/₹2,999\.00/);

    await user.click(screen.getByRole("button", { name: /confirm booking/i }));

    await waitFor(() => {
      expect(bookSpy).toHaveBeenCalledWith(
        "evt-seat-1",
        { seatIds: ["es-1", "es-3"] },
        "valid-jwt"
      );
    });

    expect(await screen.findByText("bkg-qr-777")).toBeInTheDocument();
    expect(screen.getByLabelText(/digital ticket qr code/i)).toBeInTheDocument();
    expect(screen.getByText(/VIP-A1/)).toBeInTheDocument();
    expect(screen.getByText(/GEN-F1/)).toBeInTheDocument();
  });

  it("shows seat availability zones on EventDetailsPage and QR modal on MyBookingsPage", async () => {
    localStorage.setItem("evently_token", "valid-jwt");
    vi.spyOn(authService, "fetchCurrentUser").mockResolvedValue({
      id: "u-1",
      name: "Asha Rao",
      email: "asha@example.com",
      role: "user",
    });
    vi.spyOn(eventService, "getEventById").mockResolvedValue(sampleEvent);
    vi.spyOn(eventService, "getEventSeats").mockResolvedValue(sampleSeatMap);

    const user = userEvent.setup();
    const { unmount } = render(
      <MemoryRouter initialEntries={["/events/evt-seat-1"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText(/filling fast/i)).toBeInTheDocument();
    expect(screen.getByText(/2 \/ 3 seats left/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /select seats & book/i })).toBeInTheDocument();
    unmount();

    vi.spyOn(bookingService, "listMyBookings").mockResolvedValue([
      {
        id: "bkg-modal-88",
        eventId: "evt-seat-1",
        eventName: "Jaipur Live Concert",
        eventCode: "LIVE-101",
        venue: "Grand Concert Arena",
        eventStartsAt: "2027-08-10T18:30:00Z",
        tickets: 1,
        unitPriceAtBooking: 2000,
        totalPrice: 2000,
        bookedAt: "2027-01-01T10:00:00Z",
        status: "confirmed",
        seats: [
          {
            eventSeatId: "es-1",
            label: "VIP-A1",
            sectionName: "VIP",
            zoneType: "VIP",
            price: 2000,
          },
        ],
      },
    ]);

    render(
      <MemoryRouter initialEntries={["/my-bookings"]}>
        <App />
      </MemoryRouter>
    );

    await user.click(await screen.findByRole("button", { name: /view digital ticket/i }));
    expect(await screen.findByRole("dialog", { name: /digital booking ticket/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/digital ticket qr code/i)).toBeInTheDocument();
  });
});
