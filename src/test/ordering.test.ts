import { describe, it, expect } from "vitest";
import {
  orderSchema,
  cartItemSchema,
  cartTotal,
  resolveTable,
  createUuid,
  money,
  type Product,
  type DailySpecial,
} from "@/lib/ordering";
import { getTableMenuUrl, generateTableQrDataUrl } from "@/lib/qrcode";

describe("customer ordering requirements", () => {
  const prod1 = "11111111-1111-4111-8111-111111111111";
  const prod2 = "22222222-2222-4222-8222-222222222222";
  const item = { productId: prod1, quantity: 2, remark: "No onions" };

  it("rejects empty orders", () =>
    expect(
      orderSchema.safeParse({
        table: 12,
        items: [],
        request: "00000000-0000-4000-8000-000000000001",
        token: "00000000-0000-4000-8000-000000000002",
      }).success,
    ).toBe(false));

  it("requires positive whole quantities", () => {
    for (const quantity of [0, -1, 1.5]) {
      expect(cartItemSchema.safeParse({ ...item, quantity }).success).toBe(false);
    }
    expect(cartItemSchema.safeParse(item).success).toBe(true);
  });

  it("limits item remarks", () =>
    expect(cartItemSchema.safeParse({ ...item, remark: "a".repeat(201) }).success).toBe(false));

  it("requires a valid table number", () =>
    expect(
      orderSchema.safeParse({
        table: 0,
        items: [item],
        request: "00000000-0000-4000-8000-000000000001",
        token: "00000000-0000-4000-8000-000000000002",
      }).success,
    ).toBe(false));

  it("calculates quantity times unit price and applies active daily special discount", () => {
    const products = [
      { id: prod1, price: 850 },
      { id: prod2, price: 700 },
    ] as Product[];

    expect(cartTotal([item, { productId: prod2, quantity: 1, remark: "" }], products)).toBe(2400);

    const special: DailySpecial = {
      id: "spec-1",
      product_id: prod1,
      title: "Plat du jour",
      description: null,
      special_price: 750,
      is_active: true,
    };
    expect(
      cartTotal([item, { productId: prod2, quantity: 1, remark: "" }], products, special),
    ).toBe(2200);
  });

  it("resolves valid and invalid table codes consistently", () => {
    expect(resolveTable("12")).toEqual({ id: 12, number: 12 });
    expect(resolveTable("chik-table-12")).toEqual({ id: 12, number: 12 });
    expect(resolveTable("invalid")).toBeNull();
    expect(resolveTable("")).toBeNull();
    expect(resolveTable(undefined)).toBeNull();
  });

  it("formats currency, generates UUIDs, and generates table QR codes", async () => {
    expect(money(1250)).toBe("1,250 DA");
    expect(createUuid()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(getTableMenuUrl(12, "https://chik19.dz")).toBe("https://chik19.dz/menu?table=12");
    const dataUrl = await generateTableQrDataUrl(12, "https://chik19.dz");
    expect(dataUrl.startsWith("data:image/png;base64,")).toBe(true);
  });
});
