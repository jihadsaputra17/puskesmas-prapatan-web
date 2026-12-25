// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UnauthorizedError } from "@/lib/admin-auth";

const { mockPut, mockRequireAdmin } = vi.hoisted(() => ({
  mockPut: vi.fn(),
  mockRequireAdmin: vi.fn(),
}));

vi.mock("@vercel/blob", () => ({
  put: mockPut,
}));

vi.mock("@/lib/admin-auth", async () => {
  const actual = await vi.importActual<typeof import("@/lib/admin-auth")>(
    "@/lib/admin-auth",
  );
  return {
    ...actual,
    requireAdmin: mockRequireAdmin,
  };
});

import { POST } from "./route";

describe("POST /api/upload", () => {
  const originalToken = process.env.BLOB_READ_WRITE_TOKEN;

  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdmin.mockResolvedValue({ id: "u1", role: "admin" });
    process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_test";
  });

  afterEach(() => {
    if (originalToken === undefined) {
      delete process.env.BLOB_READ_WRITE_TOKEN;
    } else {
      process.env.BLOB_READ_WRITE_TOKEN = originalToken;
    }
  });

  it("returns 401 when unauthenticated", async () => {
    mockRequireAdmin.mockRejectedValue(new UnauthorizedError());
    const form = new FormData();
    const res = await POST(
      new Request("http://localhost/api/upload", { method: "POST", body: form }),
    );
    expect(res.status).toBe(401);
    expect(mockPut).not.toHaveBeenCalled();
  });

  it("returns 503 BLOB_NOT_CONFIGURED when token is missing", async () => {
    delete process.env.BLOB_READ_WRITE_TOKEN;
    const form = new FormData();
    const res = await POST(
      new Request("http://localhost/api/upload", { method: "POST", body: form }),
    );
    expect(res.status).toBe(503);
    const json = (await res.json()) as { code?: string };
    expect(json.code).toBe("BLOB_NOT_CONFIGURED");
    expect(mockPut).not.toHaveBeenCalled();
  });

  it("rejects non-image MIME types", async () => {
    const form = new FormData();
    form.append(
      "file",
      new File(["hello"], "notes.txt", { type: "text/plain" }),
    );
    const res = await POST(
      new Request("http://localhost/api/upload", { method: "POST", body: form }),
    );
    expect(res.status).toBe(400);
    expect(mockPut).not.toHaveBeenCalled();
  });

  it("uploads valid image to Vercel Blob and returns public url", async () => {
    mockPut.mockResolvedValue({
      url: "https://example.public.blob.vercel-storage.com/uploads/test.webp",
      pathname: "uploads/test.webp",
    });

    const form = new FormData();
    form.append(
      "file",
      new File([new Uint8Array([1, 2, 3])], "photo.webp", {
        type: "image/webp",
      }),
    );
    form.append("folder", "berita");

    const res = await POST(
      new Request("http://localhost/api/upload", { method: "POST", body: form }),
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as { url: string; pathname: string };
    expect(json.url).toBe(
      "https://example.public.blob.vercel-storage.com/uploads/test.webp",
    );
    expect(mockPut).toHaveBeenCalledTimes(1);
    const [pathname, , opts] = mockPut.mock.calls[0] as [
      string,
      File,
      { access: string; contentType: string },
    ];
    expect(pathname).toMatch(/^berita\/\d+-[0-9a-f-]+\.webp$/);
    expect(opts.access).toBe("public");
    expect(opts.contentType).toBe("image/webp");
  });
});
