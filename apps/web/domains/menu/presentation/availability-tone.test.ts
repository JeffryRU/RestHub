import { describe, expect, it } from "vitest";
import { describeAvailabilityTone } from "./availability-tone";

describe("describeAvailabilityTone", () => {
  it("returns 'available' when the item can be ordered", () => {
    expect(describeAvailabilityTone(true)).toBe("available");
  });

  it("returns 'soldOut' when the item is sold out", () => {
    expect(describeAvailabilityTone(false)).toBe("soldOut");
  });
});
