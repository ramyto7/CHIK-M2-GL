import { useState } from "react";
import { ArrowLeft, MapPin, Check, ArrowRight, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/components/customer/cart-context";
import {
  cartTotal,
  createUuid,
  money,
  orderSchema,
  resolveTable,
  type Food,
  type Order,
} from "@/lib/ordering";

export function CheckoutPage({
  foods,
  tableCode,
  onBackToCart,
  onOrderCreated,
}: {
  foods: Food[];
  tableCode?: string | undefined;
  onBackToCart: () => void;
  onOrderCreated: (order: Order) => void;
}) {
  const { items, clear } = useCart();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const table = resolveTable(tableCode);
  const unavailable = items.some((i) => !foods.find((f) => f.id === i.foodId)?.available);
  const total = cartTotal(items, foods);

  const handleConfirmOrder = () => {
    if (!table || items.length === 0 || unavailable || isSubmitting) return;

    const validation = orderSchema.safeParse({
      table: String(table.number),
      items,
      request: createUuid(),
      token: createUuid(),
    });
    if (!validation.success) {
      toast.error("Your order could not be validated. Please review your cart.");
      return;
    }

    setIsSubmitting(true);

    const now = new Date().toISOString();
    const orderItems = items.map((item) => {
      const food = foods.find((f) => f.id === item.foodId);
      return {
        ...item,
        name: food?.name ?? "Unavailable dish",
        price: food?.price ?? 0,
        image_key: food?.image_key ?? "burger",
      };
    });

    const newOrder: Order = {
      id: createUuid(),
      table: table.number,
      items: orderItems,
      total,
      status: "PENDING",
      created_at: now,
      updated_at: now,
    };

    clear();
    setIsSubmitting(false);
    onOrderCreated(newOrder);
  };

  return (
    <main className="inner-page">
      <a
        href="#cart"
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
          {table ? (
            <div className="table-confirmed">
              <MapPin size={23} aria-hidden="true" />
              <div>
                <strong>Table {table.number}</strong>
                <p>Your order will be brought right to you.</p>
              </div>
              <Check size={20} aria-hidden="true" />
            </div>
          ) : (
            <div className="warning" role="alert">
              {!tableCode
                ? "Please scan the QR code at your table before ordering."
                : "This table link is invalid or inactive. Please scan your table’s QR code."}
            </div>
          )}

          <h2 className="review-title">Your dishes</h2>
          {items.length === 0 ? (
            <p>Your cart is empty. Add a dish before ordering.</p>
          ) : (
            items.map((item) => {
              const food = foods.find((f) => f.id === item.foodId);
              return (
                <div className="review-item" key={item.foodId}>
                  <span className="review-qty">{item.quantity}×</span>
                  <div>
                    <h3>{food?.name ?? "Unavailable dish"}</h3>
                    {item.remark && <p>{item.remark}</p>}
                  </div>
                  <strong>{money((food?.price ?? 0) * item.quantity)}</strong>
                </div>
              );
            })
          )}
          <a
            href="#cart"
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
