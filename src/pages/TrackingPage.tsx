import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Clock,
  ChefHat,
  Utensils,
  Bell,
  ArrowRight,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import { fetchOrderStatus } from "@/lib/catalog";
import { money, type Order } from "@/lib/ordering";

const stages = [
  ["PENDING", "Order received", "Your order is waiting for our team.", Clock],
  ["ACCEPTED", "Order accepted", "Our team has confirmed your order.", Check],
  ["PREPARING", "In the kitchen", "Freshly prepared, just for you.", ChefHat],
  ["READY", "Ready to serve", "Your food is on its way to your table.", Bell],
  ["SERVED", "Enjoy your meal", "Good food. Great moments.", Utensils],
] as const;

export function TrackingPage({
  order: initialOrder,
  onBackToMenu,
}: {
  order: Order;
  onBackToMenu: () => void;
}) {
  const [order, setOrder] = useState<Order>(initialOrder);
  const prev = useRef(order.status);

  useEffect(() => {
    setOrder(initialOrder);
  }, [initialOrder]);

  useEffect(() => {
    if (!order.tracking_token || order.status === "SERVED" || order.status === "CANCELLED") {
      return;
    }

    const interval = window.setInterval(async () => {
      try {
        const latest = await fetchOrderStatus(order.id);
        if (latest) {
          setOrder(latest);
        }
      } catch {
        // Silently retry on next interval
      }
    }, 10000);

    return () => window.clearInterval(interval);
  }, [order.id, order.tracking_token, order.status]);

  useEffect(() => {
    if (prev.current !== order.status) {
      toast.info(`Order update: ${order.status.toLowerCase()}`);
      prev.current = order.status;
    }
  }, [order.status]);

  const active = stages.findIndex((s) => s[0] === order.status);
  const stopped = active === -1;

  return (
    <main className="inner-page tracking-page">
      <div className="tracking-heading">
        <span className={`tracking-icon ${stopped ? "unavailable" : ""}`}>
          {stopped ? (
            <AlertCircle size={30} aria-hidden="true" />
          ) : (
            <Check size={30} aria-hidden="true" />
          )}
        </span>
        <div className="eyebrow">{stopped ? "ORDER UPDATE" : "THANK YOU FOR ORDERING"}</div>
        <h1>{stopped ? "An update on your order." : "Good food is on its way."}</h1>
        <p>
          Order #{order.order_number ?? order.id.slice(0, 8).toUpperCase()}{" "}
          <span aria-hidden="true">·</span> <MapPin size={14} aria-hidden="true" /> Table{" "}
          {order.table}
        </p>
        <span className="tracking-live">
          <span className="status-dot" aria-hidden="true" />
          Automatically checking for kitchen updates
        </span>
      </div>

      <div className="tracking-grid">
        <section className="timeline-panel">
          <h2>Your order’s journey</h2>
          {stopped ? (
            <div role="alert" className="warning">
              Your order was {order.status.toLowerCase()}. Please speak to our team for assistance.
            </div>
          ) : (
            stages.map(([status, title, description, Icon], i) => (
              <div
                className={`timeline-step ${i <= active ? "step-active" : ""} ${i === active ? "step-current" : ""}`}
                key={status}
              >
                <span className="timeline-icon" aria-hidden="true">
                  {i < active ? <Check size={18} /> : <Icon size={18} />}
                </span>
                <div>
                  <h3>
                    {title}
                    {i === active && <span>NOW</span>}
                  </h3>
                  <p>{description}</p>
                </div>
              </div>
            ))
          )}
          <p className="staff-note">
            Our restaurant team controls order progress. You’ll see their latest update here
            automatically.
          </p>
        </section>

        <aside className="order-summary">
          <h2>Your order</h2>
          {order.items.map((item) => (
            <div className="summary-row" key={item.productId}>
              <div>
                <span>
                  {item.quantity}× {item.name}
                </span>
                {item.remark && <small>{item.remark}</small>}
              </div>
              <strong>{money(item.price * item.quantity)}</strong>
            </div>
          ))}
          <div className="summary-total">
            <span>Total</span>
            <strong>{money(order.total)}</strong>
          </div>
          <p>Keep this page open or save your private order link to follow updates.</p>
          <button type="button" onClick={onBackToMenu} className="btn-secondary">
            Back to menu
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </aside>
      </div>
    </main>
  );
}
