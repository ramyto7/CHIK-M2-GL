import { useCallback, useEffect, useState } from "react";
import type { Order } from "../types/database";
import { CancelButton } from "./CancelButton";
import { formatDa, minutesSince, STATUS_LABEL } from "./labels";
import { OrderEditor } from "./OrderEditor";
import { OrderLines } from "./OrderLines";
import { fetchWaiterOrders, setOrderStatus } from "./orderService";
import { StaffShell } from "./StaffShell";
import { useNow, useOrders } from "./useOrders";

export default function ServeurPage() {
  const { orders, loading, error, busyId, run, reload } = useOrders(fetchWaiterOrders);
  const [editing, setEditing] = useState<Order | null>(null);
  const now = useNow();

  const pending = orders.filter((order) => order.status === "pending");
  const sent = orders
    .filter((order) => order.status !== "pending")
    .sort((a, b) => Number(b.status === "ready") - Number(a.status === "ready"));

  useEffect(() => {
    document.title = pending.length > 0 ? `(${pending.length}) Serveur · CHIK` : "Serveur · CHIK";
  }, [pending.length]);

  const closeEditor = useCallback(() => setEditing(null), []);

  return (
    <StaffShell title="Serveur">
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}

      <section aria-label="Commandes à confirmer">
        <h2 className="section-title">
          À confirmer <span className="count">{pending.length}</span>
        </h2>
        {loading ? (
          <p className="empty">Chargement des commandes…</p>
        ) : pending.length === 0 ? (
          <p className="empty">Aucune nouvelle commande. Elles s’affichent ici dès leur envoi.</p>
        ) : (
          <div className="cards">
            {pending.map((order) => (
              <article className="card" key={order.id}>
                <header>
                  <h3>Table {order.table_number}</h3>
                  <span>
                    n° {order.order_number}, {minutesSince(order.created_at, now)}
                  </span>
                </header>
                <OrderLines order={order} />
                <p className="order-total">
                  <span>Total</span>
                  <strong>{formatDa(Number(order.total_amount))}</strong>
                </p>
                <div className="actions">
                  <button
                    type="button"
                    className="btn btn-main btn-wide"
                    disabled={busyId !== null}
                    onClick={() => void run(order.id, () => setOrderStatus(order.id, "confirmed"))}
                  >
                    {busyId === order.id ? "Envoi…" : "Confirmer et envoyer en cuisine"}
                  </button>
                  <button
                    type="button"
                    className="btn"
                    disabled={busyId !== null}
                    onClick={() => setEditing(order)}
                  >
                    Modifier
                  </button>
                  <CancelButton
                    disabled={busyId !== null}
                    onCancel={() => void run(order.id, () => setOrderStatus(order.id, "cancelled"))}
                  />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {sent.length > 0 && (
        <section aria-label="Commandes envoyées en cuisine">
          <h2 className="section-title">
            Envoyées en cuisine <span className="count">{sent.length}</span>
          </h2>
          <ul className="rows">
            {sent.map((order) => (
              <li key={order.id}>
                <strong>Table {order.table_number}</strong>
                <span className="row-items">
                  {(order.order_items ?? [])
                    .map((item) => `${item.quantity}× ${item.dish_name}`)
                    .join(", ")}
                </span>
                <span className={`badge badge-${order.status}`}>{STATUS_LABEL[order.status]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {editing && (
        <OrderEditor
          key={editing.id}
          order={editing}
          onClose={closeEditor}
          onSaved={() => {
            closeEditor();
            void reload();
          }}
        />
      )}
    </StaffShell>
  );
}
