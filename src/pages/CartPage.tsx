import { ArrowLeft, ArrowRight, Minus, Plus, Trash2, ShoppingBag, Info } from "lucide-react";
import { useCart } from "@/components/customer/cart-context";
import { FoodImage } from "@/components/customer/food-image";
import { cartTotal, money, type DailySpecial, type Product } from "@/lib/ordering";

export function CartPage({
  products,
  dailySpecial,
  onBackToMenu,
  onGoToCheckout,
}: {
  products: Product[];
  dailySpecial?: DailySpecial | null;
  onBackToMenu: () => void;
  onGoToCheckout: () => void;
}) {
  const { items, update, remove } = useCart();
  const total = cartTotal(items, products, dailySpecial);
  const itemCount = items.reduce((s, i) => s + i.quantity, 0);
  const hasUnavailable = items.some(
    (i) => !products.find((p) => p.id === i.productId)?.is_available,
  );

  const getUnitPrice = (product: Product) =>
    dailySpecial?.is_active &&
    dailySpecial.product_id === product.id &&
    dailySpecial.special_price !== null
      ? dailySpecial.special_price
      : product.price;

  return (
    <main className="inner-page">
      <a
        href="/menu"
        onClick={(e) => {
          e.preventDefault();
          onBackToMenu();
        }}
        className="back-link"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to menu
      </a>
      <div className="eyebrow">YOUR NEXT DELICIOUS MOMENT</div>
      <h1>
        Your cart<span className="heading-dot">.</span>
      </h1>
      <p className="page-subtitle">A few favorites, made just for you.</p>

      {items.length === 0 ? (
        <div className="empty-state">
          <ShoppingBag size={42} aria-hidden="true" />
          <h2>Your cart is waiting for something delicious</h2>
          <p>Find your favorites on our menu.</p>
          <button type="button" onClick={onBackToMenu} className="btn-primary">
            Explore the menu <ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="checkout-grid">
          <div className="cart-items">
            {items.map((item) => {
              const product = products.find((p) => p.id === item.productId);
              if (!product) {
                return (
                  <article className="cart-item" key={item.productId}>
                    <FoodImage name="Unavailable dish" />
                    <div className="cart-item-body">
                      <div className="cart-item-top">
                        <h3>Unavailable dish</h3>
                        <button
                          type="button"
                          className="icon-button"
                          aria-label="Remove unavailable dish"
                          onClick={() => remove(item.productId)}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                      <p>
                        <span className="unavailable">No longer on the menu — please remove</span>
                      </p>
                    </div>
                  </article>
                );
              }

              const unitPrice = getUnitPrice(product);

              return (
                <article className="cart-item" key={item.productId}>
                  <FoodImage src={product.image_url} name={product.name} />
                  <div className="cart-item-body">
                    <div className="cart-item-top">
                      <h3>{product.name}</h3>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Remove ${product.name}`}
                        onClick={() => remove(product.id)}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                    <p>
                      {money(unitPrice)} each{" "}
                      {!product.is_available && (
                        <span className="unavailable">· No longer available — please remove</span>
                      )}
                    </p>
                    <div className="quantity">
                      <button
                        type="button"
                        aria-label={`Decrease ${product.name}`}
                        disabled={item.quantity === 1}
                        onClick={() => update(product.id, { quantity: item.quantity - 1 })}
                      >
                        <Minus size={14} aria-hidden="true" />
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${product.name}`}
                        disabled={item.quantity === 99}
                        onClick={() => update(product.id, { quantity: item.quantity + 1 })}
                      >
                        <Plus size={14} aria-hidden="true" />
                      </button>
                      <strong>{money(unitPrice * item.quantity)}</strong>
                    </div>
                    <label className="remark-label">
                      Special instructions <span>(optional · 200 characters)</span>
                      <input
                        maxLength={200}
                        placeholder="No onions? Sauce on the side?"
                        value={item.remark}
                        onChange={(e) => update(product.id, { remark: e.target.value })}
                      />
                    </label>
                  </div>
                </article>
              );
            })}
          </div>

          <aside className="order-summary">
            <h2>Order summary</h2>
            <div className="summary-row">
              <span>
                {itemCount} {itemCount === 1 ? "item" : "items"}
              </span>
              <span>{money(total)}</span>
            </div>
            <div className="summary-total">
              <span>Total</span>
              <strong>{money(total)}</strong>
            </div>
            <p>All prices in Algerian dinar. Pay at the restaurant.</p>
            {hasUnavailable ? (
              <div className="warning" role="alert">
                <Info size={16} aria-hidden="true" />
                Remove unavailable dishes to continue.
              </div>
            ) : (
              <button type="button" onClick={onGoToCheckout} className="btn-primary">
                Review order <ArrowRight size={17} aria-hidden="true" />
              </button>
            )}
            <a
              href="/menu"
              onClick={(e) => {
                e.preventDefault();
                onBackToMenu();
              }}
              className="continue-link"
            >
              Add something else
            </a>
          </aside>
        </div>
      )}
    </main>
  );
}
