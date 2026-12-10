import { vi } from "vitest";
import { ApiError, apiRequest } from "../src/services/api";

describe("apiRequest", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("attaches bearer token and JSON content type for JSON requests", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await apiRequest<{ ok: boolean }>("/api/health", {
      method: "POST",
      token: "jwt-token-123",
      body: JSON.stringify({ hello: "world" }),
    });

    expect(result).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://localhost:8000/api/health");
    const headers = init.headers as Headers;
    expect(headers.get("Authorization")).toBe("Bearer jwt-token-123");
    expect(headers.get("Content-Type")).toBe("application/json");
  });

  it("does not force JSON content type for FormData uploads", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ poster_url: "/uploads/p.png" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const formData = new FormData();
    formData.append("file", new Blob(["abc"], { type: "image/png" }), "poster.png");

    await apiRequest("/api/events/1/poster", {
      method: "POST",
      token: "admin-token",
      body: formData,
    });

    const [, init] = fetchMock.mock.calls[0];
    const headers = init.headers as Headers;
    expect(headers.get("Content-Type")).toBeNull();
    expect(headers.get("Authorization")).toBe("Bearer admin-token");
  });

  it("normalizes JSON error responses into ApiError", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: "Insufficient seats available" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    try {
      await apiRequest("/api/events/1/book", { method: "POST" });
      expect.fail("Expected apiRequest to throw ApiError");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({
        name: "ApiError",
        status: 400,
        message: "Insufficient seats available",
      });
    }
  });
});
