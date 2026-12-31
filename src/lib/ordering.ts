import { z } from "zod";

export const cartItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(99),
  remark: z.string().max(200),
});

export const orderSchema = z.object({
  table: z.number().int().min(1).max(200),
  items: z.array(cartItemSchema).min(1).max(50),
  request: z.uuid(),
  token: z.uuid(),
});

export type CartItem = z.infer<typeof cartItemSchema>;

export type Category = {
  id: string;
  name: string;
  slug: string;
  icon: string;
  image_url: string | null;
  position: number;
  is_active: boolean;
};

export type Product = {
  id: string;
  category_id: string;
  category_name?: string;
  name: string;
  description: string;
  price: number;
  image_url: string | null;
  is_available: boolean;
  ingredients: string[];
  prep_time_minutes: number | null;
  tag: string | null;
};

export type DailySpecial = {
  id: string;
  product_id: string;
  title: string | null;
  description: string | null;
  special_price: number | null;
  is_active: boolean;
  product?: Product;
};

export type RestaurantTable = {
  id: string;
  table_number: number;
  label: string | null;
  qr_code_path: string | null;
  is_active: boolean;
};

export type OrderItemSnapshot = CartItem & {
  name: string;
  price: number;
  image_url: string | null;
};

export type Order = {
  id: string;
  order_number?: number;
  table: number;
  tracking_token?: string;
  items: OrderItemSnapshot[];
  total: number;
  status: string;
  created_at: string;
  updated_at: string;
};

export const money = (value: number) => `${new Intl.NumberFormat("en-US").format(value)} DA`;

export const cartTotal = (
  cart: CartItem[],
  products: Product[],
  activeSpecial?: DailySpecial | null,
) =>
  cart.reduce((sum, item) => {
    const product = products.find((p) => p.id === item.productId);
    if (!product) return sum;
    const unitPrice =
      activeSpecial?.is_active &&
      activeSpecial.product_id === product.id &&
      activeSpecial.special_price !== null
        ? activeSpecial.special_price
        : product.price;
    return sum + unitPrice * item.quantity;
  }, 0);

export function resolveTable(tableCode?: string | null): { id: number; number: number } | null {
  if (!tableCode) return null;
  const trimmed = tableCode.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed.replace(/^chik-table-/i, ""));
  if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 200) {
    return { id: parsed, number: parsed };
  }
  return null;
}

export function createUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
