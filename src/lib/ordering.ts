import { z } from "zod";

export const cartItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(50),
  remark: z.string().max(200),
});

export const orderSchema = z.object({
  table: z.number().int().min(1).max(100),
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
  if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 100) {
    return { id: parsed, number: parsed };
  }
  return null;
}

export function createUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // randomUUID est absent hors HTTPS (téléphone sur le réseau local, par exemple).
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
