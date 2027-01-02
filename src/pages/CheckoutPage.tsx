import { useRef, useState } from "react";
import { ArrowLeft, MapPin, Check, ArrowRight, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/components/customer/cart-context";
import { submitOrder } from "@/lib/catalog";
import {
  cartTotal,
  createUuid,
  money,
  orderSchema,
  resolveTable,
  type DailySpecial,
  type Order,
  type Product,
} from "@/lib/ordering";

export function CheckoutPage({
  products,
  dailySpecial,
  tableCode,
  onBackToCart,
  onOrderCreated,
}: {
  products: Product[];
  dailySpecial?: DailySpecial | null;
  tableCode?: string | null | undefined;
  onBackToCart: () => void;
  onOrderCreated: (order: Order) => void;
}) {
  const { items, clear } = useCart();
  const [orderNote, setOrderNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [typedTable, setTypedTable] = useState("");
  // Un identifiant par panier : un envoi répété ne crée pas deux commandes.
  const orderId = useRef(createUuid());

  const tableFromLink = resolveTable(tableCode);
  const table = tableFromLink ?? resolveTable(typedTable);
  const unavailable = items.some((i) => !products.find((p) => p.id === i.productId)?.is_available);
  const total = cartTotal(items, products, dailySpecial);

  const getUnitPrice = (product: Product) =>
    dailySpecial?.is_active &&
    dailySpecial.product_id === product.id &&
    dailySpecial.special_price !== null
      ? dailySpecial.special_price
      : product.price;

  const handleConfirmOrder = async () => {
    if (!table || items.length === 0 || unavailable || isSubmitting) return;

    const validation = orderSchema.safeParse({
      table: table.number,
      items,
      request: createUuid(),
      token: createUuid(),
    });
    if (!validation.success) {
      toast.error("Your order could not be validated. Please review your cart.");
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await submitOrder(
        table.number,
        items,
        orderNote.trim() || undefined,
        orderId.current,
      );
      clear();
      toast.success("Order sent! Our team will confirm it shortly.");
      onOrderCreated(created);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not submit your order.";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="inner-page">
      <a
        href="/cart"
        onClick={(e) => {
          e.preventDefault();
          onBackToCart();
        }}
        className="back-link"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to your cart
      </a>
      <div className="eyebrow">ONE STEP CLOSER TO GOOD FOOD</div>
      <h1>
        Make it official<span className="heading-dot">.</span>
      </h1>
      <p className="page-subtitle">Give your order one last look. We’ll take it from here.</p>

      <div className="checkout-grid">
        <section className="review-panel">
          <h2>Your table</h2>
          {tableFromLink ? (
            <div className="table-confirmed">
              <MapPin size={23} aria-hidden="true" />
              <div>
                <strong>Table {tableFromLink.number}</strong>
                <p>Your order will be brought right to you.</p>
              </div>
              <Check size={20} aria-hidden="true" />
            </div>
          ) : (
            <label className="remark-label">
              Table number <span>(shown on your table)</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={100}
                placeholder="e.g. 4"
                value={typedTable}
                onChange={(e) => setTypedTable(e.target.value)}
              />
              {typedTable !== "" && !table && (
                <span role="alert">Please enter a number between 1 and 100.</span>
              )}
            </label>
          )}

          <h2 className="review-title">Your dishes</h2>
          {items.length === 0 ? (
            <p>Your cart is empty. Add a dish before ordering.</p>
          ) : (
            items.map((item) => {
              const product = products.find((p) => p.id === item.productId);
              const unitPrice = product ? getUnitPrice(product) : 0;
              return (
                <div className="review-item" key={item.productId}>
                  <span className="review-qty">{item.quantity}×</span>
                  <div>
                    <h3>{product?.name ?? "Unavailable dish"}</h3>
                    {item.remark && <p>{item.remark}</p>}
                  </div>
                  <strong>{money(unitPrice * item.quantity)}</strong>
                </div>
              );
            })
          )}

          <label className="remark-label" style={{ marginTop: 22 }}>
            Order note for the kitchen <span>(optional · 300 characters)</span>
            <input
              maxLength={300}
              placeholder="Allergies, cutlery request, or serving preference..."
              value={orderNote}
              onChange={(e) => setOrderNote(e.target.value)}
            />
          </label>

          <a
            href="/cart"
            onClick={(e) => {
              e.preventDefault();
              onBackToCart();
            }}
            className="continue-link"
          >
            Edit your dishes
          </a>
        </section>

        <aside className="order-summary">
          <h2>Order summary</h2>
          <div className="summary-total">
            <span>Total</span>
            <strong>{money(total)}</strong>
          </div>
          <p>Pay at the restaurant. No online payment needed.</p>
          {unavailable && (
            <div className="warning" role="alert">
              A dish is no longer available. Please edit your cart.
            </div>
          )}
          <button
            type="button"
            className="btn-primary"
            disabled={!table || items.length === 0 || unavailable || isSubmitting}
            onClick={handleConfirmOrder}
          >
            {isSubmitting ? "Sending your order…" : "Confirm order"}
            <ArrowRight size={17} aria-hidden="true" />
          </button>
          <div className="secure-note">
            <ShieldCheck size={16} aria-hidden="true" />
            Sent securely to our kitchen
          </div>
        </aside>
      </div>
    </main>
  );
}
