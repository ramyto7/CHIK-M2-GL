import { z } from "zod";
import { MOCK_TABLES } from "@/data/mockData/menu";

export const cartItemSchema = z.object({
  foodId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(99),
  remark: z.string().max(200),
});

export const orderSchema = z.object({
  table: z.string().min(1),
  items: z.array(cartItemSchema).min(1).max(50),
  request: z.uuid(),
  token: z.uuid(),
});

export type CartItem = z.infer<typeof cartItemSchema>;

export type Food = {
  id: number;
  name: string;
  description: string;
  category: string;
  price: number;
  available: boolean;
  special: boolean;
  image_key: string;
  tag: string | null;
};

export type Order = {
  id: string;
  table: number;
  items: (CartItem & { name: string; price: number; image_key: string })[];
  total: number;
  status: string;
  created_at: string;
  updated_at: string;
};

export const money = (value: number) => `${new Intl.NumberFormat("en-US").format(value)} DA`;

export const cartTotal = (cart: CartItem[], foods: Food[]) =>
  cart.reduce(
    (sum, item) =>
      sum + (foods.find((food) => food.id === item.foodId)?.price ?? 0) * item.quantity,
    0,
  );

export function resolveTable(tableCode?: string): { id: number; number: number } | null {
  if (!tableCode) return null;
  const trimmed = tableCode.trim();
  if (!trimmed) return null;
  if (MOCK_TABLES[trimmed]) return MOCK_TABLES[trimmed];
  const parsed = Number(trimmed.replace("chik-table-", ""));
  if (Number.isInteger(parsed) && parsed > 0) {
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
