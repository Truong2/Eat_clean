import type { ThemeConfig } from "antd";

// antd chỉ còn dùng cho message toast + Modal.confirm (xem docs/04-DESIGN-SYSTEM.md) —
// theme ở đây chỉ để 2 thành phần đó lấy đúng màu thương hiệu, không chi phối UI chính.
export const theme: ThemeConfig = {
  token: {
    colorPrimary: "#2F7A4C",
    colorError: "#DC2626",
    borderRadius: 10,
    fontFamily: "var(--font-sans)",
  },
};
