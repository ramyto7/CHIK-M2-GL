import { useCallback, useEffect, useState } from "react";
import { CartProvider } from "@/components/customer/cart-context";
import { Header, Footer, type AppView } from "@/components/customer/layout";
import { Toaster } from "@/components/ui/sonner";
import { fetchPublicMenu } from "@/lib/catalog";
import {
  resolveTable,
  type Category,
  type DailySpecial,
  type Order,
  type Product,
} from "@/lib/ordering";
import { AdminPage } from "@/pages/AdminPage";
import { CartPage } from "@/pages/CartPage";
import { CheckoutPage } from "@/pages/CheckoutPage";
import { MenuPage } from "@/pages/MenuPage";
import { TrackingPage } from "@/pages/TrackingPage";

function parseLocation(): { view: AppView; tableCode: string | null } {
  if (typeof window === "undefined") {
    return { view: "menu", tableCode: null };
  }
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  const tableCode = params.get("table");

  let view: AppView = "menu";
  if (path.startsWith("/admin")) view = "admin";
  else if (path.startsWith("/cart")) view = "cart";
  else if (path.startsWith("/checkout")) view = "checkout";
  else if (path.startsWith("/tracking")) view = "tracking";

  return { view, tableCode };
}

export default function App() {
  const initial = parseLocation();
  const [view, setView] = useState<AppView>(initial.view);
  const [tableCode, setTableCode] = useState<string | null>(initial.tableCode);
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [dailySpecial, setDailySpecial] = useState<DailySpecial | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const resolvedTable = resolveTable(tableCode);

  const loadMenu = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPublicMenu(resolvedTable?.number);
      setCategories(data.categories);
      setProducts(data.products);
      setDailySpecial(data.dailySpecial);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the menu.");
    } finally {
      setLoading(false);
    }
  }, [resolvedTable?.number]);

  useEffect(() => {
    void loadMenu();
  }, [loadMenu]);

  useEffect(() => {
    const onPopState = () => {
      const next = parseLocation();
      setView(next.view);
      setTableCode(next.tableCode);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigateTo = (nextView: AppView, nextTable?: string | null) => {
    const targetTable = nextTable !== undefined ? nextTable : tableCode;
    const query = targetTable ? `?table=${encodeURIComponent(targetTable)}` : "";
    const pathMap: Record<AppView, string> = {
      menu: `/menu${query}`,
      cart: `/cart${query}`,
      checkout: `/checkout${query}`,
      tracking: `/tracking${query}`,
      admin: "/admin",
    };

    if (typeof window !== "undefined") {
      window.history.pushState({}, "", pathMap[nextView]);
      window.scrollTo({ top: 0 });
    }
    if (nextTable !== undefined) {
      setTableCode(nextTable);
    }
    setView(nextView);
  };

  const activeView: AppView = view === "tracking" && !currentOrder ? "menu" : view;

  return (
    <CartProvider>
      <Header table={tableCode} currentView={activeView} onNavigate={(v) => navigateTo(v)} />
      {activeView === "menu" && (
        <MenuPage
          categories={categories}
          products={products}
          dailySpecial={dailySpecial}
          loading={loading}
          error={error}
          tableNumber={resolvedTable?.number ?? null}
          onRetry={loadMenu}
          onGoToCart={() => navigateTo("cart")}
        />
      )}
      {activeView === "cart" && (
        <CartPage
          products={products}
          dailySpecial={dailySpecial}
          onBackToMenu={() => navigateTo("menu")}
          onGoToCheckout={() => navigateTo("checkout")}
        />
      )}
      {activeView === "checkout" && (
        <CheckoutPage
          products={products}
          dailySpecial={dailySpecial}
          tableCode={tableCode}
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
      {activeView === "admin" && (
        <AdminPage
          onCatalogChanged={loadMenu}
          onOpenTableMenu={(num) => navigateTo("menu", String(num))}
        />
      )}
      <Footer />
      <Toaster position="bottom-right" />
    </CartProvider>
  );
}
