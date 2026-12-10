import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import App from "../src/App";
import * as adminService from "../src/services/adminService";
import * as authService from "../src/services/authService";
import * as eventService from "../src/services/eventService";
import type { Event } from "../src/types/domain";

const sampleEvent: Event = {
  id: "evt-admin-1",
  eventCode: "CONCERT-101",
  name: "Jaipur Midnight Live",
  venue: "Jaipur Arena",
  category: "Concert",
  startsAt: "2027-07-15T19:00:00Z",
  ticketPrice: 1299,
  availableSeats: 150,
  posterUrl: null,
  description: "Headline concert.",
};

describe("Admin Dashboard and event management", () => {
  beforeEach(() => {
    localStorage.setItem("evently_token", "admin-jwt-token");
    vi.spyOn(authService, "fetchCurrentUser").mockResolvedValue({
      id: "admin-1",
      name: "Evently Admin",
      email: "admin@evently.local",
      role: "admin",
    });
  });

  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("renders dashboard metrics, adds seats, and surfaces delete conflict errors", async () => {
    vi.spyOn(adminService, "getAdminDashboardMetrics").mockResolvedValue({
      totalEvents: 1,
      totalBookings: 4,
      availableSeats: 150,
    });
    vi.spyOn(adminService, "listAdminEvents").mockResolvedValue([sampleEvent]);
    const addSeatsSpy = vi
      .spyOn(adminService, "addEventSeats")
      .mockResolvedValue({ ...sampleEvent, availableSeats: 200 });
    vi.spyOn(adminService, "deleteEvent").mockRejectedValue(
      new Error("Cannot delete an event that has existing bookings")
    );

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText("Jaipur Midnight Live")).toBeInTheDocument();
    expect(screen.getByText("Total Events")).toBeInTheDocument();
    expect(screen.getByText("Total Bookings")).toBeInTheDocument();
    expect(screen.getByText("Available Seats")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /add seats/i }));
    const seatsInput = screen.getByLabelText(/seats to add/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, "50");
    await user.click(screen.getByRole("button", { name: /confirm seats/i }));

    await waitFor(() => {
      expect(addSeatsSpy).toHaveBeenCalledWith("evt-admin-1", 50, "admin-jwt-token");
    });
    expect(await screen.findAllByText("200")).not.toHaveLength(0);

    await user.click(screen.getByRole("button", { name: /delete/i }));
    await user.click(screen.getByRole("button", { name: /confirm delete/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /cannot delete an event that has existing bookings/i
    );
  });

  it("allows creating an event on /admin/events/new", async () => {
    vi.spyOn(adminService, "getAdminDashboardMetrics").mockResolvedValue({
      totalEvents: 1,
      totalBookings: 0,
      availableSeats: 100,
    });
    vi.spyOn(adminService, "listAdminEvents").mockResolvedValue([sampleEvent]);
    const createSpy = vi
      .spyOn(adminService, "createEvent")
      .mockResolvedValue(sampleEvent);

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/admin/events/new"]}>
        <App />
      </MemoryRouter>
    );

    const codeInput = await screen.findByLabelText(/event code/i);
    await user.type(codeInput, "CONCERT-101");
    await user.type(screen.getByLabelText(/event name/i), "Jaipur Midnight Live");
    await user.type(screen.getByLabelText(/venue/i), "Jaipur Arena");
    await user.type(screen.getByLabelText(/start date & time/i), "2027-07-15T19:00");
    await user.clear(screen.getByLabelText(/ticket price/i));
    await user.type(screen.getByLabelText(/ticket price/i), "1299");
    await user.clear(screen.getByLabelText(/available seats/i));
    await user.type(screen.getByLabelText(/available seats/i), "150");

    await user.click(screen.getByRole("button", { name: /create event/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalled();
    });
    expect(await screen.findByText("Jaipur Midnight Live")).toBeInTheDocument();
  });

  it("uploads a poster on /admin/events/:id/edit", async () => {
    vi.spyOn(eventService, "getEventById").mockResolvedValue(sampleEvent);
    const uploadSpy = vi
      .spyOn(adminService, "uploadEventPoster")
      .mockResolvedValue({
        ...sampleEvent,
        posterUrl: "/uploads/posters/uploaded.png",
      });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/admin/events/evt-admin-1/edit"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByDisplayValue("CONCERT-101")).toBeInTheDocument();
    const file = new File(["pngbytes"], "poster.png", { type: "image/png" });
    const fileInput = screen.getByLabelText(/event poster image/i);
    await user.upload(fileInput, file);
    await user.click(screen.getByRole("button", { name: /upload poster/i }));

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledWith(
        "evt-admin-1",
        file,
        "admin-jwt-token"
      );
    });
    expect(await screen.findByText(/poster updated/i)).toBeInTheDocument();
  });
});
