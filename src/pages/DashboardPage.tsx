import { useCallback, useMemo, useState } from "react";
import { getDishes, getIngredients, getOrders } from "../services/adminService";
import { formatDa as formatCurrency, STATUS_LABEL as statusLabel } from "../staff/labels";
import { errorText } from "../staff/orderService";
import { useLiveOrders } from "../staff/useOrders";
import type { Dish, Ingredient, Order } from "../types/database";
import { Icon } from "../components/admin/Icon";

interface DashboardPageProps {
  searchQuery: string;
}

const paidOrdersOf = (orders: Order[]) => orders.filter((order) => order.paid_at);

export function DashboardPage({ searchQuery }: DashboardPageProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [nextOrders, nextDishes, nextIngredients] = await Promise.all([
        getOrders(),
        getDishes(),
        getIngredients(),
      ]);
      setOrders(nextOrders);
      setDishes(nextDishes);
      setIngredients(nextIngredients);
      setError("");
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setLoading(false);
    }
  }, []);
  useLiveOrders(load);

  const now = new Date();
  const paidOrders = paidOrdersOf(orders);
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const todayRevenue = paidOrders
    .filter((order) => new Date(order.paid_at as string) >= todayStart)
    .reduce((sum, order) => sum + Number(order.total_amount), 0);
  const monthRevenue = paidOrders
    .filter((order) => new Date(order.paid_at as string) >= monthStart)
    .reduce((sum, order) => sum + Number(order.total_amount), 0);
  const lowStock = ingredients.filter((ingredient) => ingredient.is_low);
  const availableDishes = dishes.filter((dish) => dish.is_available).length;

  const topDishes = useMemo(() => {
    const totals = new Map<string, number>();
    paidOrdersOf(orders).forEach((order) => {
      order.order_items?.forEach((item) => {
        totals.set(item.dish_name, (totals.get(item.dish_name) ?? 0) + item.quantity);
      });
    });
    return [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [orders]);

  const statuses = useMemo(() => {
    const result: Record<Order["status"], number> = {
      pending: 0,
      confirmed: 0,
      preparing: 0,
      ready: 0,
      served: 0,
      cancelled: 0,
    };
    orders.forEach((order) => {
      result[order.status] += 1;
    });
    return result;
  }, [orders]);

  const filteredOrders = orders.filter((order) => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return true;
    return [
      String(order.order_number),
      statusLabel[order.status],
      String(order.table_number),
      ...(order.order_items?.map((item) => item.dish_name) ?? []),
    ].some((value) => value.toLowerCase().includes(query));
  });

  if (loading)
    return (
      <div className="dashboard-content">
        <div className="loading-state">Chargement…</div>
      </div>
    );

  return (
    <div className="dashboard-content">
      <div className="page-heading">
        <div>
          <div className="heading-overline">
            <span className="open-indicator" /> EN DIRECT
          </div>
          <h1>Tableau de bord</h1>
          <p>Ventes, commandes et stock du restaurant.</p>
        </div>
        <button className="button button--primary" onClick={() => void load()}>
          <Icon name="clock" size={17} /> Actualiser
        </button>
      </div>

      {error && <div className="form-error">{error}</div>}

      <section className="stats-grid" aria-label="Indicateurs clés">
        {[
          ["CA du jour", formatCurrency(todayRevenue)],
          ["CA du mois", formatCurrency(monthRevenue)],
          ["Commandes payées", String(paidOrders.length)],
          [
            "Commandes en cours",
            String(
              orders.filter((order) =>
                ["pending", "confirmed", "preparing", "ready"].includes(order.status),
              ).length,
            ),
          ],
          ["Plats disponibles", String(availableDishes)],
          ["Alertes de stock", String(lowStock.length)],
        ].map(([label, value], index) => (
          <article className={`stat-card stat-card--${index + 1}`} key={label}>
            <div className="stat-top">
              <span className="stat-icon">
                <Icon
                  name={index === 4 ? "utensils" : index === 5 ? "boxes" : "wallet"}
                  size={19}
                />
              </span>
            </div>
            <p className="stat-label">{label}</p>
            <div className="stat-value-row">
              <strong>{value}</strong>
            </div>
          </article>
        ))}
      </section>

      <section className="analytics-grid">
        <article className="panel revenue-panel">
          <div className="panel-heading">
            <div>
              <h2>Répartition des commandes</h2>
              <p>Statuts actuels enregistrés</p>
            </div>
          </div>
          <div className="status-grid">
            {(Object.keys(statuses) as Order["status"][]).map((status) => (
              <div className="status-row" key={status}>
                <span>{statusLabel[status]}</span>
                <strong>{statuses[status]}</strong>
              </div>
            ))}
          </div>
        </article>
        <article className="panel payments-panel">
          <div className="panel-heading">
            <div>
              <h2>Paiements</h2>
              <p>Moyens enregistrés</p>
            </div>
          </div>
          <div className="payment-legend">
            {(["card", "cash"] as const).map((method) => (
              <div className="payment-row" key={method}>
                <span>{method === "card" ? "Carte" : "Espèces"}</span>
                <strong>
                  {paidOrders.filter((order) => order.payment_method === method).length}
                </strong>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="bottom-grid">
        <article className="panel orders-panel">
          <div className="panel-heading">
            <div>
              <h2>Dernières commandes</h2>
              <p>Actualisation en temps réel</p>
            </div>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>COMMANDE</th>
                  <th>TABLE</th>
                  <th>ARTICLES</th>
                  <th>TOTAL</th>
                  <th>STATUT</th>
                  <th>DATE</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.slice(0, 15).map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong className="order-id">#{order.order_number}</strong>
                    </td>
                    <td>{order.table_number}</td>
                    <td className="order-items">
                      {order.order_items
                        ?.map((item) => `${item.dish_name} × ${item.quantity}`)
                        .join(", ") || "—"}
                    </td>
                    <td className="order-total">{formatCurrency(Number(order.total_amount))}</td>
                    <td>
                      <span className={`status status--${order.status}`}>
                        {statusLabel[order.status]}
                      </span>
                    </td>
                    <td>{new Date(order.created_at).toLocaleString("fr-FR")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
        <div className="side-panels">
          <article className="panel stock-panel">
            <div className="panel-heading">
              <div>
                <h2>Alertes de stock</h2>
                <p>Ingrédients sous le seuil</p>
              </div>
            </div>
            <div className="stock-list">
              {lowStock.map((ingredient) => (
                <div className="stock-row" key={ingredient.id}>
                  <span className="stock-icon stock-icon--critical">
                    <Icon name="alert" size={16} />
                  </span>
                  <span className="stock-copy">
                    <strong>{ingredient.name}</strong>
                    <small>
                      {ingredient.stock_qty} {ingredient.unit}
                    </small>
                  </span>
                  <span className="stock-level stock-level--critical">Faible</span>
                </div>
              ))}
              {lowStock.length === 0 && <p className="empty-state">Aucune alerte de stock.</p>}
            </div>
          </article>
          <article className="panel top-dishes-panel">
            <div className="panel-heading">
              <div>
                <h2>Plats les plus vendus</h2>
                <p>Commandes payées</p>
              </div>
            </div>
            <div className="dish-list">
              {topDishes.map(([name, sold], index) => (
                <div className="dish-row" key={name}>
                  <span className="dish-rank">{String(index + 1).padStart(2, "0")}</span>
                  <span className="dish-copy">
                    <strong>{name}</strong>
                  </span>
                  <span className="dish-sold">
                    {sold}
                    <small>vendus</small>
                  </span>
                </div>
              ))}
              {topDishes.length === 0 && <p className="empty-state">Aucune vente enregistrée.</p>}
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
