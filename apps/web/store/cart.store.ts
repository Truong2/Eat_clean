import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  sellOptionId: string;
  productName: string;
  variantLabel?: string;
  packageLabel?: string;
  unitPrice: number; // chỉ để hiển thị tạm — KHÔNG dùng làm nguồn sự thật khi checkout (SRS §13)
  quantity: number;
}

interface CartState {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  updateQuantity: (sellOptionId: string, quantity: number) => void;
  removeItem: (sellOptionId: string) => void;
  clear: () => void;
  displaySubtotal: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (item) =>
        set((state) => {
          const existing = state.items.find((i) => i.sellOptionId === item.sellOptionId);
          if (existing) {
            // AC_CART_001_03: cùng sell_option_id thì tăng quantity thay vì tạo dòng trùng
            return {
              items: state.items.map((i) =>
                i.sellOptionId === item.sellOptionId ? { ...i, quantity: i.quantity + item.quantity } : i,
              ),
            };
          }
          return { items: [...state.items, item] };
        }),
      updateQuantity: (sellOptionId, quantity) =>
        set((state) => ({
          items:
            quantity < 1
              ? state.items.filter((i) => i.sellOptionId !== sellOptionId) // AC_CART_002_01
              : state.items.map((i) => (i.sellOptionId === sellOptionId ? { ...i, quantity } : i)),
        })),
      removeItem: (sellOptionId) =>
        set((state) => ({ items: state.items.filter((i) => i.sellOptionId !== sellOptionId) })),
      clear: () => set({ items: [] }),
      displaySubtotal: () => get().items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
    }),
    { name: "eat-clean-guest-cart" },
  ),
);
