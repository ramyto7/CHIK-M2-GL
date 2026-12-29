import { useState } from "react";
import { CartProvider } from "@/components/customer/cart-context";
import { Header, Footer, type AppView } from "@/components/customer/layout";
import { Toaster } from "@/components/ui/sonner";
import { MOCK_MENU } from "@/data/mockData/menu";
import type { Order } from "@/lib/ordering";
import { MenuPage } from "@/pages/MenuPage";
import { CartPage } from "@/pages/CartPage";
import { CheckoutPage } from "@/pages/CheckoutPage";
import { TrackingPage } from "@/pages/TrackingPage";

function getInitialTable(): string {
  if (typeof window !== "undefined") {
    const param = new URLSearchParams(window.location.search).get("table");
    if (param) return param;
  }
  return "chik-table-12";
}

export default function App() {
  const [view, setView] = useState<AppView>("menu");
  const [table] = useState<string>(getInitialTable);
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null);

  const navigateTo = (nextView: AppView) => {
    setView(nextView);
    window.scrollTo({ top: 0 });
  };

  const activeView: AppView = view === "tracking" && !currentOrder ? "menu" : view;

  return (
    <CartProvider>
      <Header table={table} currentView={activeView} onNavigate={navigateTo} />
      {activeView === "menu" && (
        <MenuPage foods={MOCK_MENU} onGoToCart={() => navigateTo("cart")} />
      )}
      {activeView === "cart" && (
        <CartPage
          foods={MOCK_MENU}
          onBackToMenu={() => navigateTo("menu")}
          onGoToCheckout={() => navigateTo("checkout")}
        />
      )}
      {activeView === "checkout" && (
        <CheckoutPage
          foods={MOCK_MENU}
          tableCode={table}
          onBackToCart={() => navigateTo("cart")}
          onOrderCreated={(order) => {
            setCurrentOrder(order);
            navigateTo("tracking");
          }}
        />
      )}
      {activeView === "tracking" && currentOrder && (
        <TrackingPage order={currentOrder} onBackToMenu={() => navigateTo("menu")} />
      )}
      <Footer />
      <Toaster position="bottom-right" />
    </CartProvider>
  );
}
