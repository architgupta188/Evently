import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import App from "../src/App";
import * as authService from "../src/services/authService";
import * as bookingService from "../src/services/bookingService";
import * as eventService from "../src/services/eventService";

describe("Checkout confirmation and My Bookings cancellation", () => {
  beforeEach(() => {
    localStorage.setItem("evently_token", "valid-user-token");
    vi.spyOn(authService, "fetchCurrentUser").mockResolvedValue({
      id: "user-1",
      name: "Asha Rao",
      email: "asha@example.com",
      role: "user",
    });
  });

  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("validates ticket quantity, displays simulated checkout notice, and shows booking ID after confirmation", async () => {
    vi.spyOn(eventService, "getEventById").mockResolvedValue({
      id: "evt-1",
      eventCode: "CONCERT-001",
      name: "Jaipur Indie Sunset",
      venue: "Jaipur Arena",
      category: "Concert",
      startsAt: "2027-08-10T18:30:00Z",
      ticketPrice: 999,
      availableSeats: 3,
      posterUrl: null,
      description: "Live music.",
    });
    const bookSpy = vi.spyOn(bookingService, "bookTickets").mockResolvedValue({
      id: "booking-uuid-999",
      eventId: "evt-1",
      eventName: "Jaipur Indie Sunset",
      eventCode: "CONCERT-001",
      venue: "Jaipur Arena",
      eventStartsAt: "2027-08-10T18:30:00Z",
      tickets: 2,
      unitPriceAtBooking: 999,
      totalPrice: 1998,
      bookedAt: "2027-01-01T10:00:00Z",
      status: "confirmed",
    });
    vi.spyOn(bookingService, "getBookingById").mockResolvedValue({
      id: "booking-uuid-999",
      eventId: "evt-1",
      eventName: "Jaipur Indie Sunset",
      eventCode: "CONCERT-001",
      venue: "Jaipur Arena",
      eventStartsAt: "2027-08-10T18:30:00Z",
      tickets: 2,
      unitPriceAtBooking: 999,
      totalPrice: 1998,
      bookedAt: "2027-01-01T10:00:00Z",
      status: "confirmed",
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/checkout/evt-1"]}>
        <App />
      </MemoryRouter>
    );

    expect(
      await screen.findByText(/no real payment is processed/i)
    ).toBeInTheDocument();

    const qtyInput = await screen.findByLabelText(/^ticket quantity$/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, "5");
    await user.click(screen.getByRole("button", { name: /confirm booking/i }));

    expect(
      await screen.findByText(/cannot exceed 3 available seats/i)
    ).toBeInTheDocument();
    expect(bookSpy).not.toHaveBeenCalled();

    await user.clear(qtyInput);
    await user.type(qtyInput, "2");
    await user.click(screen.getByRole("button", { name: /confirm booking/i }));

    expect(await screen.findByText("booking-uuid-999")).toBeInTheDocument();
    expect(screen.getByText(/booking confirmed/i)).toBeInTheDocument();
  });

  it("opens cancellation confirmation dialog and handles cancellation errors", async () => {
    vi.spyOn(bookingService, "listMyBookings").mockResolvedValue([
      {
        id: "bkg-1",
        eventId: "evt-1",
        eventName: "Jaipur Indie Sunset",
        eventCode: "CONCERT-001",
        venue: "Jaipur Arena",
        eventStartsAt: "2027-08-10T18:30:00Z",
        tickets: 2,
        unitPriceAtBooking: 999,
        totalPrice: 1998,
        bookedAt: "2027-01-01T10:00:00Z",
        status: "confirmed",
      },
    ]);
    const cancelSpy = vi
      .spyOn(bookingService, "cancelBooking")
      .mockRejectedValueOnce(new Error("Cannot cancel after event start"))
      .mockResolvedValueOnce({
        id: "bkg-1",
        eventId: "evt-1",
        eventName: "Jaipur Indie Sunset",
        eventCode: "CONCERT-001",
        venue: "Jaipur Arena",
        eventStartsAt: "2027-08-10T18:30:00Z",
        tickets: 2,
        unitPriceAtBooking: 999,
        totalPrice: 1998,
        bookedAt: "2027-01-01T10:00:00Z",
        status: "cancelled",
      });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/my-bookings"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText("Jaipur Indie Sunset")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /cancel booking/i }));
    expect(
      screen.getByRole("dialog", { name: /cancel booking/i })
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /confirm cancellation/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /cannot cancel after event start/i
    );

    await user.click(screen.getByRole("button", { name: /cancel booking/i }));
    await user.click(screen.getByRole("button", { name: /confirm cancellation/i }));
    expect(cancelSpy).toHaveBeenCalledTimes(2);
    expect(
      await screen.findByRole("button", { name: /^cancelled$/i })
    ).toBeDisabled();
  });
});
