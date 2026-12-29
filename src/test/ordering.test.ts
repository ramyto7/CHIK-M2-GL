import { describe, it, expect } from "vitest";
import {
  orderSchema,
  cartItemSchema,
  cartTotal,
  resolveTable,
  createUuid,
  money,
  type Food,
} from "@/lib/ordering";

describe("customer ordering requirements", () => {
  const item = { foodId: 1, quantity: 2, remark: "No onions" };

  it("rejects empty orders", () =>
    expect(
      orderSchema.safeParse({
        table: "12",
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

  it("requires a table", () =>
    expect(
      orderSchema.safeParse({
        table: "",
        items: [item],
        request: "00000000-0000-4000-8000-000000000001",
        token: "00000000-0000-4000-8000-000000000002",
      }).success,
    ).toBe(false));

  it("calculates quantity times unit price", () =>
    expect(
      cartTotal([item, { foodId: 2, quantity: 1, remark: "" }], [
        { id: 1, price: 850 },
        { id: 2, price: 700 },
      ] as Food[]),
    ).toBe(2400));

  it("resolves valid and invalid table codes consistently", () => {
    expect(resolveTable("chik-table-12")).toEqual({ id: 12, number: 12 });
    expect(resolveTable("chik-table-99")).toEqual({ id: 99, number: 99 });
    expect(resolveTable("invalid")).toBeNull();
    expect(resolveTable("")).toBeNull();
    expect(resolveTable(undefined)).toBeNull();
  });

  it("formats currency and generates valid UUIDs", () => {
    expect(money(1250)).toBe("1,250 DA");
    expect(createUuid()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });
});
