import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import App from "../src/App";
import * as eventService from "../src/services/eventService";

describe("EventDetailsPage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("disables booking for sold-out events", async () => {
    vi.spyOn(eventService, "getEventById").mockResolvedValue({
      id: "evt-sold",
      eventCode: "SOLD-1",
      name: "Sold Out Show",
      venue: "Delhi Dome",
      category: "Concert",
      startsAt: "2027-06-01T19:00:00Z",
      ticketPrice: 1200,
      availableSeats: 0,
      posterUrl: null,
      description: "Full house.",
    });

    render(
      <MemoryRouter initialEntries={["/events/evt-sold"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText("Sold Out Show")).toBeInTheDocument();
    const button = screen.getByRole("button", { name: /sold out/i });
    expect(button).toBeDisabled();
  });

  it("disables booking for past/started events", async () => {
    vi.spyOn(eventService, "getEventById").mockResolvedValue({
      id: "evt-past",
      eventCode: "PAST-1",
      name: "Started Show",
      venue: "Pune Stage",
      category: "Concert",
      startsAt: "2020-01-01T19:00:00Z",
      ticketPrice: 500,
      availableSeats: 25,
      posterUrl: null,
      description: "Already started.",
    });

    render(
      <MemoryRouter initialEntries={["/events/evt-past"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText("Started Show")).toBeInTheDocument();
    const button = screen.getByRole("button", { name: /event started/i });
    expect(button).toBeDisabled();
  });
});
