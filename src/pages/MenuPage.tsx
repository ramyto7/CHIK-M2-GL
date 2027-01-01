import { useEffect, useRef, useState } from "react";
import {
  Search,
  ArrowRight,
  Plus,
  Flame,
  Leaf,
  Utensils,
  Pizza,
  Beef,
  CakeSlice,
  Coffee,
  Grid2X2,
  Clock,
  Heart,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { money, type Food } from "@/lib/ordering";
import { useCart } from "@/components/customer/cart-context";
import { FoodImage } from "@/components/customer/food-image";

const categories = [
  ["All items", Grid2X2],
  ["Starters", Leaf],
  ["Main courses", Utensils],
  ["Pizzas", Pizza],
  ["Burgers", Beef],
  ["Desserts", CakeSlice],
  ["Drinks", Coffee],
] as const;

export function MenuPage({ foods, onGoToCart }: { foods: Food[]; onGoToCart: () => void }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | undefined>(undefined);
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
  const filtered = foods.filter((f) => {
    if (category && category !== "All items" && f.category !== category) {
      return false;
    }
    if (!normalizedQuery) return true;
    return (
      f.name.toLowerCase().includes(normalizedQuery) ||
      f.description.toLowerCase().includes(normalizedQuery) ||
      f.category.toLowerCase().includes(normalizedQuery) ||
      (f.tag?.toLowerCase().includes(normalizedQuery) ?? false)
    );
  });

  const cartCount = items.reduce((s, i) => s + i.quantity, 0);

  const onAdd = (food: Food) => {
    if (!food.available) return;
    add(food.id);
    toast.success(`${food.name} added to your cart`);
  };

  return (
    <main className="menu-page">
      <section className="welcome-intro">
        <div className="eyebrow">
          <span aria-hidden="true" />
          FRESHLY MADE. JUST FOR YOU.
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

      <section className="special-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">
              <Flame size={14} aria-hidden="true" />
              DON’T MISS OUT
            </div>
            <h2>
              Today’s specials
              <span className="tiny-label">Made to make your day</span>
            </h2>
          </div>
          <span className="fresh-note">
            <span className="status-dot" aria-hidden="true" />
            Fresh from our kitchen
          </span>
        </div>
        <div className="special-grid">
          {foods
            .filter((f) => f.special)
            .map((f, i) => (
              <article className={`special-card ${i % 2 === 1 ? "special-1" : ""}`} key={f.id}>
                <FoodImage imageKey={f.image_key} name={f.name} priority={i === 0} />
                <div className="special-info">
                  <span className="special-badge">
                    <Flame size={12} aria-hidden="true" />
                    {i === 0 ? "CHEF’S FAVORITE" : "TODAY’S PICK"}
                  </span>
                  <h3>{f.name}</h3>
                  <p>{f.description}</p>
                  <div className="special-bottom">
                    <strong>{money(f.price)}</strong>
                    <button
                      type="button"
                      className="special-add"
                      disabled={!f.available}
                      onClick={() => onAdd(f)}
                      aria-label={`Add special ${f.name}`}
                    >
                      <Plus size={16} aria-hidden="true" />
                      Add to order
                    </button>
                  </div>
                </div>
              </article>
            ))}
        </div>
      </section>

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
              placeholder="What are you craving?"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <kbd aria-hidden="true">⌘ K</kbd>
          </label>
        </div>

        <div className="category-list" role="group" aria-label="Menu categories">
          {categories.map(([name, Icon]) => (
            <button
              type="button"
              key={name}
              onClick={() => setCategory(name === "All items" ? undefined : name)}
              className={(category ?? "All items") === name ? "selected" : ""}
              aria-pressed={(category ?? "All items") === name}
            >
              <Icon size={18} aria-hidden="true" />
              {name}
            </button>
          ))}
        </div>

        <div className="menu-count">
          <p>
            {category ?? "All items"} <span>({filtered.length})</span>
          </p>
          <span>Find your new favorite.</span>
        </div>

        <div className="food-grid">
          {filtered.map((f) => (
            <article className={`food-card ${!f.available ? "sold-out" : ""}`} key={f.id}>
              <div className="food-photo">
                <FoodImage imageKey={f.image_key} name={f.name} />
                {f.tag && (
                  <span className="food-tag">
                    {f.tag === "VEGETARIAN" && <Leaf size={10} aria-hidden="true" />} {f.tag}
                  </span>
                )}
                {!f.available && <span className="sold-label">SOLD OUT</span>}
              </div>
              <div className="food-info">
                <span className="food-category">{f.category}</span>
                <h3>{f.name}</h3>
                <p>{f.description}</p>
                <div className="food-bottom">
                  <strong>{money(f.price)}</strong>
                  <button
                    type="button"
                    disabled={!f.available}
                    onClick={() => onAdd(f)}
                    aria-label={`Add ${f.name}`}
                    className="add-circle"
                  >
                    {items.some((i) => i.foodId === f.id) ? (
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
                setCategory(undefined);
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </section>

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
          href="#cart"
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
