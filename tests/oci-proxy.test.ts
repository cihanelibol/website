import { expect, it, vi } from "vitest";
import { headers } from "next/headers";
import { requestIdentity } from "../lib/security";

it("uses only the address supplied by the configured reverse proxy", async () => {
  const incoming = new Headers({
    "x-forwarded-for": "192.0.2.5",
    "x-gri-client-ip": "192.0.2.6",
  });
  vi.spyOn(await import("next/headers"), "headers").mockResolvedValue(incoming as Awaited<ReturnType<typeof headers>>);
  try {
    vi.stubEnv("TRUST_CADDY", "");
    expect(await requestIdentity()).toBe("local");
    vi.stubEnv("TRUST_CADDY", "1");
    expect(await requestIdentity()).toBe("192.0.2.6");
    incoming.delete("x-gri-client-ip");
    expect(await requestIdentity()).toBe("unknown");
  } finally {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  }
});
