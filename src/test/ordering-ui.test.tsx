import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import App from "@/App";
import { CartProvider } from "@/components/customer/cart-context";
import { submitOrder } from "@/lib/catalog";
import { CartPage } from "@/pages/CartPage";
import type { Category, DailySpecial, Product } from "@/lib/ordering";

const mockCategories: Category[] = [
  {
    id: "cat-burgers",
    name: "Burgers",
    slug: "burgers",
    icon: "Beef",
    image_url: null,
    position: 1,
    is_active: true,
  },
  {
    id: "cat-drinks",
    name: "Cold Drinks",
    slug: "cold-drinks",
    icon: "CupSoda",
    image_url: null,
    position: 2,
    is_active: true,
  },
];

const mockProducts: Product[] = [
  {
    id: "prod-burger",
    category_id: "cat-burgers",
    category_name: "Burgers",
    name: "Signature CHIK Smash Burger",
    description: "Double seared beef patties and aged cheddar.",
    price: 1250,
    image_url: null,
    is_available: true,
    ingredients: ["Beef patty", "Aged cheddar"],
    prep_time_minutes: 15,
    tag: "BESTSELLER",
  },
  {
    id: "prod-lemonade",
    category_id: "cat-drinks",
    category_name: "Cold Drinks",
    name: "Sparkling Mint Lemonade",
    description: "Pressed lemons and crushed garden mint.",
    price: 400,
    image_url: null,
    is_available: true,
    ingredients: ["Fresh lemon", "Garden mint"],
    prep_time_minutes: 4,
    tag: "REFRESHING",
  },
];

const mockDailySpecial: DailySpecial = {
  id: "spec-1",
  product_id: "prod-burger",
  title: "Plat du jour — Smash Burger",
  description: "Special chef combo today only.",
  special_price: 1100,
  is_active: true,
  product: mockProducts[0]!,
};

vi.mock("@/lib/catalog", () => ({
  fetchPublicMenu: vi.fn(async () => ({
    categories: mockCategories,
    products: mockProducts,
    dailySpecial: mockDailySpecial,
    tableRecord: {
      id: "tab-12",
      table_number: 12,
      label: "Table 12",
      qr_code_path: "/menu?table=12",
      is_active: true,
    },
  })),
  submitOrder: vi.fn(async (tableNumber: number) => ({
    id: "order-1",
    order_number: 101,
    table: tableNumber,
    tracking_token: "token-1",
    items: [
      {
        productId: "prod-lemonade",
        name: "Sparkling Mint Lemonade",
        price: 400,
        quantity: 1,
        remark: "",
        image_url: null,
      },
    ],
    total: 400,
    status: "PENDING",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  })),
  fetchOrderStatus: vi.fn(async () => null),
  checkIsAdmin: vi.fn(async () => ({ authenticated: false, email: null })),
}));

describe("customer ordering UI flow", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
    window.history.replaceState({}, "", "/menu?table=12");
  });

  it("reads /menu?table=12, renders Plat du jour, filters categories, and completes an order", async () => {
    render(<App />);

    expect(screen.getByRole("heading", { level: 1, name: /Good food\./i })).toBeInTheDocument();
    expect(screen.getAllByText(/Table 12/i).length).toBeGreaterThanOrEqual(1);

    await waitFor(() => {
      expect(screen.getByText("Plat du jour — Smash Burger")).toBeInTheDocument();
    });

    const searchInput = screen.getByLabelText("Search dishes");
    fireEvent.change(searchInput, { target: { value: "Lemonade" } });
    expect(screen.getByText("Sparkling Mint Lemonade")).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: "" } });
    fireEvent.click(screen.getByLabelText("Add Sparkling Mint Lemonade"));

    fireEvent.click(screen.getByLabelText(/Your cart, 1 item/i));
    expect(screen.getByText(/^1 item$/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Review order/i }));
    expect(screen.getByText(/Make it official/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Confirm order/i }));
    await waitFor(() => {
      expect(screen.getByText(/Good food is on its way/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/Order received/i)).toBeInTheDocument();
  });

  it("asks for the table number when the QR code does not include it", async () => {
    window.history.replaceState({}, "", "/menu");
    render(<App />);
    fireEvent.click(await screen.findByLabelText("Add Sparkling Mint Lemonade"));
    fireEvent.click(screen.getByLabelText(/Your cart, 1 item/i));
    fireEvent.click(screen.getByRole("button", { name: /Review order/i }));

    const confirm = screen.getByRole("button", { name: /Confirm order/i });
    expect(confirm).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Table number/i), { target: { value: "101" } });
    expect(confirm).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Table number/i), { target: { value: "8" } });
    fireEvent.click(confirm);
    expect(await screen.findByText(/Good food is on its way/i)).toBeInTheDocument();
    expect(submitOrder).toHaveBeenLastCalledWith(
      8,
      expect.any(Array),
      undefined,
      expect.stringMatching(/^[0-9a-f-]{36}$/),
    );
  });

  it("allows removing orphaned cart items that are no longer on the menu", () => {
    window.sessionStorage.setItem(
      "chik_customer_cart_v2",
      JSON.stringify([{ productId: "missing-id", quantity: 1, remark: "" }]),
    );

    render(
      <CartProvider>
        <CartPage products={mockProducts} onBackToMenu={() => {}} onGoToCheckout={() => {}} />
      </CartProvider>,
    );

    expect(screen.getByText("Unavailable dish")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Remove unavailable dish"));
    expect(screen.getByText(/Your cart is waiting for something delicious/i)).toBeInTheDocument();
  });
});
