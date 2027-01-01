<<<<<<< HEAD
import { AdminLayout } from "./components/admin/AdminLayout";
import { DashboardPage } from "./pages/DashboardPage";
import { LoginPage } from "./pages/LoginPage";
import { AdminModulesPage } from "./pages/AdminModulesPage";
import { useAuth } from "./contexts/AuthContext";

export default function App() {
  const { session, staff, loading, signOut } = useAuth();

  if (loading) {
    return <main className="login-page"><div className="loading-state">Chargement...</div></main>;
  }

  if (!session) return <LoginPage />;

  if (!staff) {
    return (
      <main className="login-page">
        <section className="login-card">
          <h1>Accès non autorisé</h1>
          <p>Votre compte n’est associé à aucun membre du personnel.</p>
          <button className="button button--primary" onClick={() => void signOut()}>Se déconnecter</button>
        </section>
      </main>
    );
  }

  if (staff.role !== "admin") {
    return (
      <main className="login-page">
        <section className="login-card">
          <h1>Espace réservé aux administrateurs</h1>
          <p>Votre rôle actuel est « {staff.role} ». Cette interface exige le rôle administrateur.</p>
          <button className="button button--primary" onClick={() => void signOut()}>Se déconnecter</button>
        </section>
      </main>
    );
  }

  return (
    <AdminLayout>
      {(searchQuery, activePage) =>
        activePage === "Vue d'ensemble"
          ? <DashboardPage searchQuery={searchQuery} />
          : <AdminModulesPage activePage={activePage} searchQuery={searchQuery} />
      }
    </AdminLayout>
=======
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
>>>>>>> origin/main
  );
}
