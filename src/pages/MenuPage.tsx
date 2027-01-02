import { useEffect, useRef, useState } from "react";
import {
  Search,
  ArrowRight,
  Plus,
  Flame,
  Leaf,
  Utensils,
  Clock,
  Heart,
  Check,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { money, type Category, type DailySpecial, type Product } from "@/lib/ordering";
import { useCart } from "@/components/customer/cart-context";
import { FoodImage } from "@/components/customer/food-image";
import { CategoryIcon } from "@/components/customer/category-icon";

export function MenuPage({
  categories,
  products,
  dailySpecial,
  loading,
  error,
  tableNumber,
  onRetry,
  onGoToCart,
}: {
  categories: Category[];
  products: Product[];
  dailySpecial: DailySpecial | null;
  loading: boolean;
  error: string | null;
  tableNumber?: number | null;
  onRetry: () => void;
  onGoToCart: () => void;
}) {
  const [query, setQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { items, add } = useCart();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "Escape" && document.activeElement === searchInputRef.current) {
        setQuery("");
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = products.filter((p) => {
    if (selectedCategoryId && p.category_id !== selectedCategoryId) {
      return false;
    }
    if (!normalizedQuery) return true;
    return (
      p.name.toLowerCase().includes(normalizedQuery) ||
      p.description.toLowerCase().includes(normalizedQuery) ||
      (p.category_name?.toLowerCase().includes(normalizedQuery) ?? false) ||
      (p.tag?.toLowerCase().includes(normalizedQuery) ?? false) ||
      p.ingredients.some((ing) => ing.toLowerCase().includes(normalizedQuery))
    );
  });

  const selectedCategoryName =
    categories.find((c) => c.id === selectedCategoryId)?.name ?? "All items";
  const cartCount = items.reduce((s, i) => s + i.quantity, 0);

  const onAdd = (product: Product) => {
    if (!product.is_available) return;
    add(product.id);
    toast.success(`${product.name} added to your cart`);
  };

  const specialProduct =
    dailySpecial?.is_active && dailySpecial.product?.is_available ? dailySpecial.product : null;
  const specialPrice =
    dailySpecial?.special_price !== null && dailySpecial?.special_price !== undefined
      ? dailySpecial.special_price
      : (specialProduct?.price ?? 0);

  return (
    <main className="menu-page">
      <section className="welcome-intro">
        <div className="eyebrow">
          <span aria-hidden="true" />
          {tableNumber
            ? `TABLE ${tableNumber} · FRESHLY MADE FOR YOU`
            : "FRESHLY MADE. JUST FOR YOU."}
        </div>
        <h1>
          Good food.
          <br />
          <span>Great moments.</span>
        </h1>
        <p>Take a seat, find your favorites, and let us do the rest.</p>
        <div className="welcome-meta">
          <span>
            <Utensils size={14} aria-hidden="true" />
            Made fresh to order
          </span>
          <span className="meta-divider" aria-hidden="true" />
          <span>
            <Heart size={14} aria-hidden="true" />A little something for everyone
          </span>
        </div>
        <div className="intro-decoration" aria-hidden="true">
          Bon appétit!
        </div>
      </section>

      {error && (
        <div className="empty-state" role="alert">
          <AlertCircle size={36} aria-hidden="true" />
          <h2>Unable to load the menu</h2>
          <p>{error}</p>
          <button type="button" className="btn-primary" onClick={onRetry}>
            <RefreshCw size={16} aria-hidden="true" />
            Try again
          </button>
        </div>
      )}

      {!error && loading && (
        <section className="browse-section" aria-busy="true" aria-label="Loading menu">
          <div className="food-grid">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="food-card"
                style={{ height: 290, opacity: 0.5, background: "var(--secondary)" }}
              />
            ))}
          </div>
        </section>
      )}

      {!error && !loading && specialProduct && dailySpecial && (
        <section className="special-section" aria-label="Plat du jour">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <Flame size={14} aria-hidden="true" />
                PLAT DU JOUR
              </div>
              <h2>
                Today’s special
                <span className="tiny-label">Chef’s daily highlight</span>
              </h2>
            </div>
            <span className="fresh-note">
              <span className="status-dot" aria-hidden="true" />
              Available today
            </span>
          </div>
          <div className="special-grid" style={{ gridTemplateColumns: "1fr" }}>
            <article className="special-card">
              <FoodImage src={specialProduct.image_url} name={specialProduct.name} priority />
              <div className="special-info">
                <span className="special-badge">
                  <Flame size={12} aria-hidden="true" />
                  PLAT DU JOUR
                </span>
                <h3>{dailySpecial.title || specialProduct.name}</h3>
                <p>{dailySpecial.description || specialProduct.description}</p>
                <div className="special-bottom">
                  <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                    <strong>{money(specialPrice)}</strong>
                    {dailySpecial.special_price !== null &&
                      dailySpecial.special_price < specialProduct.price && (
                        <span
                          style={{
                            fontSize: 12,
                            textDecoration: "line-through",
                            opacity: 0.65,
                          }}
                        >
                          {money(specialProduct.price)}
                        </span>
                      )}
                  </div>
                  <button
                    type="button"
                    className="special-add"
                    onClick={() => onAdd(specialProduct)}
                    aria-label={`Add Plat du jour ${specialProduct.name}`}
                  >
                    <Plus size={16} aria-hidden="true" />
                    Add to order
                  </button>
                </div>
              </div>
            </article>
          </div>
        </section>
      )}

      {!error && !loading && (
        <section className="browse-section">
          <div className="section-heading">
            <div>
              <div className="eyebrow">SOMETHING FOR EVERY CRAVING</div>
              <h2>Explore our menu</h2>
            </div>
            <label className="search-field">
              <Search size={17} aria-hidden="true" />
              <input
                ref={searchInputRef}
                aria-label="Search dishes"
                placeholder="Search dishes, ingredients..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <kbd aria-hidden="true">⌘ K</kbd>
            </label>
          </div>

          <div className="category-list" role="group" aria-label="Menu categories">
            <button
              type="button"
              onClick={() => setSelectedCategoryId(null)}
              className={selectedCategoryId === null ? "selected" : ""}
              aria-pressed={selectedCategoryId === null}
            >
              <CategoryIcon name="Grid2X2" />
              All items
            </button>
            {categories.map((cat) => (
              <button
                type="button"
                key={cat.id}
                onClick={() => setSelectedCategoryId(cat.id)}
                className={selectedCategoryId === cat.id ? "selected" : ""}
                aria-pressed={selectedCategoryId === cat.id}
              >
                <CategoryIcon name={cat.icon} />
                {cat.name}
              </button>
            ))}
          </div>

          <div className="menu-count">
            <p>
              {selectedCategoryName} <span>({filtered.length})</span>
            </p>
            <span>Find your new favorite.</span>
          </div>

          <div className="food-grid">
            {filtered.map((p) => (
              <article className={`food-card ${!p.is_available ? "sold-out" : ""}`} key={p.id}>
                <div className="food-photo">
                  <FoodImage src={p.image_url} name={p.name} />
                  {p.tag && (
                    <span className="food-tag">
                      {p.tag === "VEGETARIAN" && <Leaf size={10} aria-hidden="true" />} {p.tag}
                    </span>
                  )}
                  {!p.is_available && <span className="sold-label">SOLD OUT</span>}
                </div>
                <div className="food-info">
                  <span className="food-category">{p.category_name}</span>
                  <h3>{p.name}</h3>
                  <p>{p.description}</p>
                  {(p.prep_time_minutes || p.ingredients.length > 0) && (
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 6,
                        marginTop: 8,
                        fontSize: 9,
                        color: "var(--muted-foreground)",
                      }}
                    >
                      {p.prep_time_minutes && (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                          <Clock size={10} aria-hidden="true" />
                          {p.prep_time_minutes} min
                        </span>
                      )}
                      {p.ingredients.length > 0 && (
                        <span>· {p.ingredients.slice(0, 3).join(", ")}</span>
                      )}
                    </div>
                  )}
                  <div className="food-bottom">
                    <strong>{money(p.price)}</strong>
                    <button
                      type="button"
                      disabled={!p.is_available}
                      onClick={() => onAdd(p)}
                      aria-label={`Add ${p.name}`}
                      className="add-circle"
                    >
                      {items.some((i) => i.productId === p.id) ? (
                        <Check size={18} aria-hidden="true" />
                      ) : (
                        <Plus size={19} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {filtered.length === 0 && (
            <div className="empty-state">
              <Search size={30} aria-hidden="true" />
              <h3>No dishes found</h3>
              <p>Try another craving or browse all items.</p>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setQuery("");
                  setSelectedCategoryId(null);
                }}
              >
                Clear filters
              </button>
            </div>
          )}
        </section>
      )}

      <div className="kitchen-note">
        <span className="kitchen-icon" aria-hidden="true">
          <Utensils size={23} />
        </span>
        <div>
          <h3>A little care in every bite.</h3>
          <p>
            Have an allergy or a special request? Add a note to your dish, or let our team know.
          </p>
        </div>
        <span>
          <Clock size={15} aria-hidden="true" />
          Fresh is worth the wait.
        </span>
      </div>

      {cartCount > 0 && (
        <a
          href="/cart"
          className="mobile-cart"
          onClick={(e) => {
            e.preventDefault();
            onGoToCart();
          }}
        >
          <span>
            View your cart · {cartCount} {cartCount === 1 ? "item" : "items"}
          </span>
          <ArrowRight size={18} aria-hidden="true" />
        </a>
      )}
    </main>
  );
}
