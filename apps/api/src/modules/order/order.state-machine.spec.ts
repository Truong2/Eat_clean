import { assertValidTransition } from "./order.state-machine";

describe("order state machine", () => {
  it("allows NEW -> CONFIRMED", () => {
    expect(() => assertValidTransition("NEW", "CONFIRMED")).not.toThrow();
  });

  it("rejects COMPLETED -> CONFIRMED", () => {
    expect(() => assertValidTransition("COMPLETED", "CONFIRMED")).toThrow();
  });

  it("allows cancel from PREPARING", () => {
    expect(() => assertValidTransition("PREPARING", "CANCELLED")).not.toThrow();
  });

  it("rejects transition out of a terminal CANCELLED state", () => {
    expect(() => assertValidTransition("CANCELLED", "NEW")).toThrow();
  });
});
