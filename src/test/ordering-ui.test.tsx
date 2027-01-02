import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { useAuth } from "@/contexts/AuthContext";
import App from "@/App";
import { CartProvider } from "@/components/customer/cart-context";
import { CartPage } from "@/pages/CartPage";
import { MOCK_MENU } from "@/data/mockData/menu";

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: vi.fn(),
}));

describe("application UI", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    vi.mocked(useAuth).mockReset();
  });

  it("shows the login screen when there is no authenticated session", () => {
    vi.mocked(useAuth).mockReturnValue({
      session: null,
      user: null,
      staff: null,
      loading: false,
      signIn: vi.fn(),
      signOut: vi.fn(),
      resetPassword: vi.fn(),
    });

    render(<App />);

    expect(screen.getByRole("heading", { name: "Connexion administrateur" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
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
