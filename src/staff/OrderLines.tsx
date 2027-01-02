import type { Order } from "../types/database";

/** Plats et remarques d'une commande. */
export function OrderLines({ order }: { order: Order }) {
  return (
    <>
      <ul className="lines">
        {(order.order_items ?? []).map((item) => (
          <li key={item.id}>
            <strong>{item.quantity}×</strong>
            <div>
              {item.dish_name}
              {item.note && <em>{item.note}</em>}
            </div>
          </li>
        ))}
      </ul>
      {order.note && (
        <p className="order-note">
          <strong>Remarque :</strong> {order.note}
        </p>
      )}
    </>
  );
}
