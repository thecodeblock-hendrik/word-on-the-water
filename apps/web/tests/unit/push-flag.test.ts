import { describe, expect, it } from "vitest";

import { pushPublicKey } from "@/lib/push/flag";

describe("pushPublicKey", () => {
  const key = { NEXT_PUBLIC_VAPID_PUBLIC_KEY: "public" };

  it("gives the key only when WEB_PUSH_ENABLED is exactly 1", () => {
    expect(pushPublicKey(key)).toBeUndefined();
    expect(pushPublicKey({ ...key, WEB_PUSH_ENABLED: "0" })).toBeUndefined();
    expect(pushPublicKey({ ...key, WEB_PUSH_ENABLED: "1" })).toBe("public");
  });

  it("is off without a key", () => {
    expect(
      pushPublicKey({ WEB_PUSH_ENABLED: "1", NEXT_PUBLIC_VAPID_PUBLIC_KEY: "" }),
    ).toBeUndefined();
  });
});
