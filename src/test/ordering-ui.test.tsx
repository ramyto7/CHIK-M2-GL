import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import App from "@/App";
import { CartProvider } from "@/components/customer/cart-context";
import { CartPage } from "@/pages/CartPage";
import { MOCK_MENU } from "@/data/mockData/menu";

describe("customer ordering UI flow", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("allows browsing, filtering, adding to cart, checking out, and tracking an order", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { level: 1, name: /Good food\./i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Table 12/i)).toBeInTheDocument();

    const searchInput = screen.getByLabelText("Search dishes");
    fireEvent.change(searchInput, { target: { value: "Lemonade" } });
    expect(screen.getByText("Fresh Mint Lemonade")).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: "" } });
    fireEvent.click(screen.getByLabelText("Add Fresh Mint Lemonade"));

    fireEvent.click(screen.getByLabelText(/Your cart, 1 item/i));
    expect(screen.getByText(/^1 item$/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Review order/i }));
    expect(screen.getByText(/Make it official/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Confirm order/i }));
    expect(screen.getByText(/Good food is on its way/i)).toBeInTheDocument();
    expect(screen.getByText(/Order received/i)).toBeInTheDocument();
  });

  it("allows removing orphaned cart items that are no longer on the menu", () => {
    window.sessionStorage.setItem(
      "chik_customer_cart_v1",
      JSON.stringify([{ foodId: 9999, quantity: 1, remark: "" }]),
    );

    render(
      <CartProvider>
        <CartPage foods={MOCK_MENU} onBackToMenu={() => {}} onGoToCheckout={() => {}} />
      </CartProvider>,
    );

    expect(screen.getByText("Unavailable dish")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Remove unavailable dish"));
    expect(screen.getByText(/Your cart is waiting for something delicious/i)).toBeInTheDocument();
  });
});
