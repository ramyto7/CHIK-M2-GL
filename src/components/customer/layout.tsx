import { ShoppingBag, UtensilsCrossed, MapPin, ArrowUpRight } from "lucide-react";
import { resolveTable } from "@/lib/ordering";
import { useCart } from "./cart-context";

export type AppView = "menu" | "cart" | "checkout" | "tracking" | "admin";

export function Header({
  table,
  currentView = "menu",
  hasOrder = false,
  onNavigate,
}: {
  table?: string | null | undefined;
  currentView?: AppView;
  /** Une commande est en cours : affiche le lien de suivi. */
  hasOrder?: boolean;
  onNavigate: (view: AppView) => void;
}) {
  const { items } = useCart();
  const count = items.reduce((s, i) => s + i.quantity, 0);
  const resolvedTable = resolveTable(table);

  return (
    <header className="site-header">
      <a
        href="/menu"
        onClick={(e) => {
          e.preventDefault();
          onNavigate("menu");
        }}
        className="brand"
      >
        <span className="brand-icon" aria-hidden="true">
          <UtensilsCrossed size={20} />
        </span>
        CHIK<span className="brand-dot">.</span>
      </a>
      <nav aria-label="Main navigation">
        <a
          href="/menu"
          onClick={(e) => {
            e.preventDefault();
            onNavigate("menu");
          }}
          className={currentView === "menu" ? "nav-menu" : undefined}
          aria-current={currentView === "menu" ? "page" : undefined}
        >
          Our menu
        </a>
        {hasOrder && (
          <a
            href="/tracking"
            onClick={(e) => {
              e.preventDefault();
              onNavigate("tracking");
            }}
            className={currentView === "tracking" ? "nav-menu" : undefined}
            aria-current={currentView === "tracking" ? "page" : undefined}
          >
            Your order
          </a>
        )}
        <span className="table-pill">
          <MapPin size={14} aria-hidden="true" />
          {resolvedTable ? `Table ${resolvedTable.number}` : "Dine in"}
          <span className="status-dot" aria-hidden="true" />
        </span>
        <a
          href="/cart"
          onClick={(e) => {
            e.preventDefault();
            onNavigate("cart");
          }}
          className="cart-link"
          aria-label={`Your cart, ${count} ${count === 1 ? "item" : "items"}`}
          aria-current={currentView === "cart" ? "page" : undefined}
        >
          <ShoppingBag size={17} aria-hidden="true" />
          <span>Your cart</span>
          <b>{count}</b>
        </a>
      </nav>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div>
        <span className="footer-brand">CHIK.</span>
        <span>Good food. Great moments.</span>
      </div>
      <p>
        Made with love. Served with a smile. <ArrowUpRight size={14} aria-hidden="true" />
      </p>
      <small>
        Prices in Algerian dinar (DA) · <a href="/personnel">Espace personnel</a>
      </small>
    </footer>
  );
}
