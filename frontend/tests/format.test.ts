import { formatCurrency } from "../src/utils/format";

describe("formatCurrency", () => {
  it("formats numeric ticket prices in INR with the rupee symbol", () => {
    expect(formatCurrency(999)).toBe("₹999.00");
    expect(formatCurrency("1998.5")).toBe("₹1,998.50");
    expect(formatCurrency(0)).toBe("₹0.00");
  });
});
