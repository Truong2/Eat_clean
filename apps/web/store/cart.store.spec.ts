import { beforeEach, describe, expect, it } from "vitest";
import { useCartStore } from "./cart.store";

const sampleItem = {
  sellOptionId: "so-1",
  productName: "Ức gà sốt BBQ",
  unitPrice: 75000,
  quantity: 1,
};

describe("cart store", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [] });
  });

  it("adds a new item", () => {
    useCartStore.getState().addItem(sampleItem);
    expect(useCartStore.getState().items).toHaveLength(1);
  });

  it("increments quantity instead of duplicating when same sellOptionId is added again (AC_CART_001_03)", () => {
    useCartStore.getState().addItem(sampleItem);
    useCartStore.getState().addItem(sampleItem);
    const items = useCartStore.getState().items;
    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(2);
  });

  it("removes item when quantity drops below 1 (AC_CART_002_01)", () => {
    useCartStore.getState().addItem(sampleItem);
    useCartStore.getState().updateQuantity("so-1", 0);
    expect(useCartStore.getState().items).toHaveLength(0);
  });
});
