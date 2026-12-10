import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "../src/App";

describe("App shell", () => {
  it("renders the Evently brand heading", () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", { name: /live concert & event tickets/i })
    ).toBeInTheDocument();
  });
});
