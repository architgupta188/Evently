import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import App from "../src/App";
import * as eventService from "../src/services/eventService";
import type { Event } from "../src/types/domain";

const mockEvents: Event[] = [
  {
    id: "evt-1",
    eventCode: "CONCERT-001",
    name: "Jaipur Indie Sunset",
    venue: "Jaipur Arena",
    category: "Concert",
    startsAt: "2027-03-15T18:30:00+05:30",
    ticketPrice: 999,
    availableSeats: 120,
    posterUrl: null,
    description: "Evening acoustic showcase.",
  },
  {
    id: "evt-2",
    eventCode: "CONCERT-002",
    name: "Mumbai Midnight Jazz",
    venue: "NCPA Mumbai",
    category: "Concert",
    startsAt: "2027-04-02T20:00:00+05:30",
    ticketPrice: 1499,
    availableSeats: 0,
    posterUrl: null,
    description: "Late night brass quartet.",
  },
];

describe("Homepage event discovery and search filters", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders upcoming event cards and updates results when searching or filtering", async () => {
    vi.spyOn(eventService, "listUpcomingEvents").mockResolvedValue(mockEvents);
    const searchSpy = vi
      .spyOn(eventService, "searchEvents")
      .mockResolvedValue([mockEvents[0]]);

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText("Jaipur Indie Sunset")).toBeInTheDocument();
    expect(screen.getByText("Jaipur Arena")).toBeInTheDocument();
    expect(screen.getByText(/₹999\.00/)).toBeInTheDocument();
    expect(screen.getByText(/120 seats left/i)).toBeInTheDocument();
    expect(screen.getByText("Mumbai Midnight Jazz")).toBeInTheDocument();
    expect(screen.getByText(/sold out/i)).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText(/search by event name/i), "Jaipur");
    await user.type(screen.getByLabelText(/max price/i), "1200");
    await user.click(screen.getByRole("button", { name: /search events/i }));

    await waitFor(() => {
      expect(searchSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Jaipur",
          maxPrice: "1200",
        })
      );
    });

    expect(screen.getByText("Jaipur Indie Sunset")).toBeInTheDocument();
    expect(screen.queryByText("Mumbai Midnight Jazz")).not.toBeInTheDocument();
  });

  it("displays an error state if loading events fails", async () => {
    vi.spyOn(eventService, "listUpcomingEvents").mockRejectedValue(
      new Error("Network error")
    );

    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(/network error/i);
  });
});
