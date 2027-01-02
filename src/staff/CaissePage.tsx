import { useEffect, useState } from "react";
import type { Order } from "../types/database";
import { CancelButton } from "./CancelButton";
import { formatDa, minutesSince, PAYMENT_LABEL, STATUS_LABEL } from "./labels";
import { OrderLines } from "./OrderLines";
import { fetchCashierOrders, payOrder, setOrderStatus } from "./orderService";
import { StaffShell } from "./StaffShell";
import { useNow, useOrders } from "./useOrders";

const sum = (orders: Order[]) =>
  orders.reduce((total, order) => total + Number(order.total_amount), 0);

function isToday(date: string | null): boolean {
  return date !== null && new Date(date).toDateString() === new Date().toDateString();
}

export default function CaissePage() {
  const { orders, loading, error, busyId, run } = useOrders(fetchCashierOrders);
  const [table, setTable] = useState("");
  const [payingId, setPayingId] = useState<string | null>(null);
  const now = useNow();

  useEffect(() => {
    document.title = "Caisse · CHIK";
  }, []);

  // Une commande est terminée quand elle est servie ET payée.
  const open = orders
    .filter((order) => !(order.status === "served" && order.paid_at))
    .filter((order) => !table || order.table_number === Number(table));
  const paidToday = orders
    .filter((order) => isToday(order.paid_at))
    .sort((a, b) => String(b.paid_at).localeCompare(String(a.paid_at)));

  const pay = (order: Order, method: "cash" | "card") => {
    setPayingId(null);
    void run(order.id, () => payOrder(order.id, method));
  };

  return (
    <StaffShell title="Caisse">
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}

      <div className="split">
        <section aria-label="Commandes en cours">
          <div className="section-head">
            <h2 className="section-title">
              En cours <span className="count">{open.length}</span>
            </h2>
            <label className="field field-inline">
              Table
              <input
                type="number"
                min={1}
                max={100}
                inputMode="numeric"
                placeholder="Toutes"
                value={table}
                onChange={(event) => setTable(event.target.value)}
              />
            </label>
          </div>

          {loading ? (
            <p className="empty">Chargement des commandes…</p>
          ) : open.length === 0 ? (
            <p className="empty">
              {table
                ? `Aucune commande en cours pour la table ${table}.`
                : "Aucune commande en cours."}
            </p>
          ) : (
            <div className="cards">
              {open.map((order) => {
                const busy = busyId !== null;
                return (
                  <article className="card" key={order.id}>
                    <header>
                      <h3>Table {order.table_number}</h3>
                      <span className={`badge badge-${order.status}`}>
                        {STATUS_LABEL[order.status]}
                      </span>
                    </header>
                    <p className="card-meta">
                      n° {order.order_number}, {minutesSince(order.created_at, now)}
                    </p>
                    <OrderLines order={order} />
                    <p className="order-total">
                      <span>
                        {order.paid_at && order.payment_method
                          ? `Payée (${PAYMENT_LABEL[order.payment_method].toLowerCase()})`
                          : "À payer"}
                      </span>
                      <strong>{formatDa(Number(order.total_amount))}</strong>
                    </p>

                    {payingId === order.id ? (
                      <div className="ask" role="group" aria-label="Moyen de paiement">
                        <span>Encaisser {formatDa(Number(order.total_amount))} en :</span>
                        <button
                          type="button"
                          className="btn btn-main"
                          disabled={busy}
                          onClick={() => pay(order, "cash")}
                        >
                          Espèces
                        </button>
                        <button
                          type="button"
                          className="btn btn-main"
                          disabled={busy}
                          onClick={() => pay(order, "card")}
                        >
                          Carte
                        </button>
                        <button
                          type="button"
                          className="btn btn-quiet"
                          onClick={() => setPayingId(null)}
                        >
                          Retour
                        </button>
                      </div>
                    ) : (
                      <div className="actions">
                        {order.status === "ready" && (
                          <button
                            type="button"
                            className={`btn ${order.paid_at ? "btn-main btn-wide" : ""}`}
                            disabled={busy}
                            onClick={() =>
                              void run(order.id, () => setOrderStatus(order.id, "served"))
                            }
                          >
                            Marquer servie
                          </button>
                        )}
                        {!order.paid_at && (
                          <button
                            type="button"
                            className="btn btn-main"
                            disabled={busy}
                            onClick={() => setPayingId(order.id)}
                          >
                            Encaisser
                          </button>
                        )}
                        {!order.paid_at && order.status !== "served" && (
                          <CancelButton
                            disabled={busy}
                            onCancel={() =>
                              void run(order.id, () => setOrderStatus(order.id, "cancelled"))
                            }
                          />
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <aside className="till" aria-label="Encaissements du jour">
          <h2>Encaissé aujourd’hui</h2>
          <p className="till-total">{formatDa(sum(paidToday))}</p>
          <dl>
            {(["cash", "card"] as const).map((method) => (
              <div key={method}>
                <dt>{PAYMENT_LABEL[method]}</dt>
                <dd>{formatDa(sum(paidToday.filter((o) => o.payment_method === method)))}</dd>
              </div>
            ))}
            <div>
              <dt>Commandes payées</dt>
              <dd>{paidToday.length}</dd>
            </div>
          </dl>
          {paidToday.length > 0 && (
            <ul>
              {paidToday.slice(0, 8).map((order) => (
                <li key={order.id}>
                  <span>
                    n° {order.order_number}, table {order.table_number}
                  </span>
                  <strong>{formatDa(Number(order.total_amount))}</strong>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </StaffShell>
  );
}
