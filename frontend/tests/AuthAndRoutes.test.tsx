import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import App from "../src/App";
import * as authService from "../src/services/authService";
import * as bookingService from "../src/services/bookingService";
import * as eventService from "../src/services/eventService";

describe("Authentication and route protection", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("redirects signed-out users from protected checkout to login and returns after sign-in", async () => {
    vi.spyOn(eventService, "getEventById").mockResolvedValue({
      id: "evt-1",
      eventCode: "CONCERT-001",
      name: "Acoustic Evening",
      venue: "Jaipur Arena",
      category: "Concert",
      startsAt: "2027-08-10T18:30:00Z",
      ticketPrice: 999,
      availableSeats: 40,
      posterUrl: null,
      description: "Live concert.",
    });
    vi.spyOn(authService, "loginUser").mockResolvedValue({
      accessToken: "jwt-user-token",
      user: {
        id: "user-1",
        name: "Asha Rao",
        email: "asha@example.com",
        role: "user",
      },
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/checkout/evt-1"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByRole("heading", { name: /sign in/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/email/i), "asha@example.com");
    await user.type(screen.getByLabelText(/^password$/i), "StrongPassword123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(
      await screen.findByText(/complete your reservation/i)
    ).toBeInTheDocument();
  });

  it("rejects standard users from admin routes", async () => {
    localStorage.setItem("evently_token", "user-jwt");
    vi.spyOn(authService, "fetchCurrentUser").mockResolvedValue({
      id: "user-1",
      name: "Normal User",
      email: "user@example.com",
      role: "user",
    });

    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <App />
      </MemoryRouter>
    );

    expect(
      await screen.findByText(/admin access required/i)
    ).toBeInTheDocument();
  });

  it("navigates to homepage when logging out from a protected page", async () => {
    localStorage.setItem("evently_token", "user-jwt");
    vi.spyOn(authService, "fetchCurrentUser").mockResolvedValue({
      id: "user-1",
      name: "Asha Rao",
      email: "asha@example.com",
      role: "user",
    });
    vi.spyOn(bookingService, "listMyBookings").mockResolvedValue([]);
    vi.spyOn(eventService, "listUpcomingEvents").mockResolvedValue([]);

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/my-bookings"]}>
        <App />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole("heading", { name: /my bookings/i })
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /log out/i }));

    expect(
      await screen.findByRole("heading", { name: /live concert & event tickets/i })
    ).toBeInTheDocument();
  });
});
