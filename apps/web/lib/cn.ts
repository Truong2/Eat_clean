/** Ghép class Tailwind, bỏ qua giá trị falsy — thay cho clsx (giữ bundle nhẹ). */
export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}
