import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import App from "../src/App";
import * as authService from "../src/services/authService";
import * as bookingService from "../src/services/bookingService";
import * as eventService from "../src/services/eventService";
import type { Event, EventSeatsResponse } from "../src/types/domain";

const futureIso = (days: number) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

const catalogEvents: Event[] = [
  {
    id: "evt-c1",
    eventCode: "CONCERT-101",
    name: "Jaipur Indie Sunset Live",
    venue: "Jaipur Arena",
    venueId: "ven-1",
    category: "Live Concerts",
    startsAt: futureIso(10),
    ticketPrice: 999,
    availableSeats: 80,
    posterUrl: null,
    description: "Indie night under the stars.",
  },
  {
    id: "evt-c2",
    eventCode: "CONCERT-102",
    name: "Mumbai Midnight Jazz Collective",
    venue: "NCPA Mumbai",
    venueId: "ven-1",
    category: "Live Concerts",
    startsAt: futureIso(24),
    ticketPrice: 1299,
    availableSeats: 64,
    posterUrl: null,
    description: "Brass & noir rhythms.",
  },
  {
    id: "evt-s1",
    eventCode: "COMEDY-201",
    name: "Bengaluru Late Night Stand-up",
    venue: "Bengaluru Comedy Canvas",
    venueId: "ven-2",
    category: "Stand-up Comedy",
    startsAt: futureIso(15),
    ticketPrice: 599,
    availableSeats: 40,
    posterUrl: null,
    description: "Club headliners live.",
  },
  {
    id: "evt-s2",
    eventCode: "COMEDY-202",
    name: "Delhi Crowd Work Special",
    venue: "Delhi Laugh House",
    venueId: "ven-2",
    category: "Stand-up Comedy",
    startsAt: futureIso(30),
    ticketPrice: 499,
    availableSeats: 48,
    posterUrl: null,
    description: "Unscripted comedy night.",
  },
];

const groupSeatMap: EventSeatsResponse = {
  eventId: "evt-c1",
  venueName: "Grand Concert Arena",
  stageLabel: "MAIN STAGE",
  layoutType: "arena",
  totalSeats: 4,
  availableSeats: 3,
  bookedSeats: 1,
  sections: [
    {
      id: "sec-prem",
      name: "Premium",
      zoneType: "Premium",
      colorHex: "#0EA5E9",
      availableCount: 3,
      totalCount: 4,
      minPrice: 1500,
      maxPrice: 1500,
    },
  ],
  seats: [
    {
      id: "es-1",
      seatId: "s-1",
      sectionId: "sec-prem",
      sectionName: "Premium",
      zoneType: "Premium",
      colorHex: "#0EA5E9",
      rowLabel: "C",
      seatNumber: 1,
      label: "PREM-C1",
      price: 1500,
      status: "available",
      posX: -2,
      posY: 0.8,
      posZ: 0.5,
    },
    {
      id: "es-2",
      seatId: "s-2",
      sectionId: "sec-prem",
      sectionName: "Premium",
      zoneType: "Premium",
      colorHex: "#0EA5E9",
      rowLabel: "C",
      seatNumber: 2,
      label: "PREM-C2",
      price: 1500,
      status: "available",
      posX: -0.7,
      posY: 0.8,
      posZ: 0.5,
    },
    {
      id: "es-3",
      seatId: "s-3",
      sectionId: "sec-prem",
      sectionName: "Premium",
      zoneType: "Premium",
      colorHex: "#0EA5E9",
      rowLabel: "C",
      seatNumber: 3,
      label: "PREM-C3",
      price: 1500,
      status: "booked",
      posX: 0.7,
      posY: 0.8,
      posZ: 0.5,
    },
    {
      id: "es-4",
      seatId: "s-4",
      sectionId: "sec-prem",
      sectionName: "Premium",
      zoneType: "Premium",
      colorHex: "#0EA5E9",
      rowLabel: "C",
      seatNumber: 4,
      label: "PREM-C4",
      price: 1500,
      status: "available",
      posX: 2,
      posY: 0.8,
      posZ: 0.5,
    },
  ],
};

describe("Evently Dark Neon modernization features", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("renders separate concert & stand-up sections, curated artwork posters, wishlist toggles, and smart For You recommendations", async () => {
    vi.spyOn(eventService, "listUpcomingEvents").mockResolvedValue(catalogEvents);

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole("region", { name: /featured event spotlight/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /^live concerts$/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /^stand-up comedy$/i })
    ).toBeInTheDocument();

    const comedyPoster = screen.getByAltText("Delhi Crowd Work Special poster");
    expect(comedyPoster).toHaveAttribute("src", "/posters/comedy-crowd.jpg");

    await user.click(
      screen.getByRole("button", {
        name: /save delhi crowd work special to wishlist/i,
      })
    );
    await user.click(screen.getByRole("button", { name: /wishlist \(1\)/i }));

    expect(screen.getByText("Delhi Crowd Work Special")).toBeInTheDocument();
    expect(
      screen.queryByText("Mumbai Midnight Jazz Collective")
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /for you/i }));
    expect(screen.getAllByText(/for you/i).length).toBeGreaterThanOrEqual(1);
  });

  it("shows live event countdown and Waitlist alert signup synced to the header notifications bell", async () => {
    const soldOutEvent: Event = {
      ...catalogEvents[2],
      availableSeats: 0,
    };
    vi.spyOn(eventService, "getEventById").mockResolvedValue(soldOutEvent);
    vi.spyOn(eventService, "listUpcomingEvents").mockResolvedValue([soldOutEvent]);

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/events/evt-s1"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByLabelText(/event countdown/i)).toBeInTheDocument();

    const emailInput = screen.getByLabelText(/waitlist notification email/i);
    await user.type(emailInput, "fan@example.com");
    await user.click(screen.getByRole("button", { name: /notify me/i }));

    expect(
      await screen.findByText(/waitlist notification active/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /waitlist alerts/i }));
    expect(
      await screen.findByRole("region", { name: /waitlist notifications/i })
    ).toHaveTextContent(/Bengaluru Late Night Stand-up/i);
    expect(screen.getByText(/fan@example\.com/i)).toBeInTheDocument();
  });

  it("supports Group Booking adjacent seat selection, Stage Sightline Preview, and Download QR pass", async () => {
    localStorage.setItem("evently_token", "valid-jwt");
    vi.spyOn(authService, "fetchCurrentUser").mockResolvedValue({
      id: "u-1",
      name: "Asha Rao",
      email: "asha@example.com",
      role: "user",
    });
    vi.spyOn(eventService, "getEventById").mockResolvedValue(catalogEvents[0]);
    vi.spyOn(eventService, "getEventSeats").mockResolvedValue(groupSeatMap);
    vi.spyOn(bookingService, "bookTickets").mockResolvedValue({
      id: "bkg-mod-99",
      eventId: "evt-c1",
      eventName: "Jaipur Indie Sunset Live",
      eventCode: "CONCERT-101",
      venue: "Jaipur Arena",
      eventStartsAt: catalogEvents[0].startsAt,
      tickets: 2,
      unitPriceAtBooking: 1500,
      totalPrice: 3000,
      bookedAt: new Date().toISOString(),
      status: "confirmed",
      seats: [
        {
          eventSeatId: "es-1",
          label: "PREM-C1",
          sectionName: "Premium",
          zoneType: "Premium",
          price: 1500,
        },
        {
          eventSeatId: "es-2",
          label: "PREM-C2",
          sectionName: "Premium",
          zoneType: "Premium",
          price: 1500,
        },
      ],
      qrPayload: "EVENTLY|booking:bkg-mod-99|event:CONCERT-101|seats:PREM-C1,PREM-C2",
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/checkout/evt-c1"]}>
        <App />
      </MemoryRouter>
    );

    await screen.findByRole("button", { name: /2 together/i });
    await user.click(screen.getByRole("button", { name: /2 together/i }));

    expect(screen.getByTestId("order-total")).toHaveTextContent(/₹3,000\.00/);

    vi.spyOn(eventService, "getSeatPreview").mockResolvedValue({
      seatId: "es-1",
      label: "PREM-C1",
      section: "Premium",
      zoneType: "Premium",
      row: "C",
      seatNumber: "1",
      price: 1500,
      status: "available",
      posX: -2,
      posY: 0.8,
      posZ: 0.5,
      stageDistance: 14.3,
      viewAngle: -16.8,
    });

    await user.click(screen.getByRole("button", { name: /view stage from prem-c1/i }));
    const preview = await screen.findByRole("dialog", {
      name: /view from seat/i,
    });
    expect(preview).toHaveTextContent(/PREM-C1/);
    expect(preview).toHaveTextContent(/~14\.3 m/);
    await user.click(screen.getByRole("button", { name: /return to seat map/i }));

    const originalCreateObj = URL.createObjectURL;
    const originalRevokeObj = URL.revokeObjectURL;
    const createObjSpy = vi.fn().mockReturnValue("blob:mock-ticket");
    const revokeSpy = vi.fn();
    URL.createObjectURL = createObjSpy;
    URL.revokeObjectURL = revokeSpy;
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    await user.click(screen.getByRole("button", { name: /confirm booking/i }));
    await waitFor(() => {
      expect(screen.getByText("bkg-mod-99")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /download qr/i }));
    expect(createObjSpy).toHaveBeenCalled();
    expect(anchorClickSpy).toHaveBeenCalled();
    anchorClickSpy.mockRestore();
    URL.createObjectURL = originalCreateObj;
    URL.revokeObjectURL = originalRevokeObj;
  });
});
