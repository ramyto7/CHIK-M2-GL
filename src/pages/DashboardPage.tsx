import { useState } from "react";
import { dashboardStats, monthlyRevenue, paymentMix, recentOrders, stockAlerts, todayRevenue, topDishes, weeklyRevenue } from "../data/dashboardDemo";
import type { DashboardPeriod, DashboardStat, RecentOrder } from "../types/dashboard";
import { Icon, type IconName } from "../components/admin/Icon";

interface DashboardPageProps {
  searchQuery: string;
}

const statIcons: Record<DashboardStat["icon"], IconName> = {
  revenue: "wallet",
  orders: "receipt",
  preparing: "clock",
  menu: "utensils",
};

const statusClass: Record<RecentOrder["status"], string> = {
  "En préparation": "status status--preparing",
  Prête: "status status--ready",
  Servie: "status status--served",
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 2 }).format(value);
}

function exportDashboardCsv() {
  const rows = [
    ["Indicateur", "Valeur"],
    ...dashboardStats.map((stat) => [stat.label, stat.value]),
    [],
    ["Commande", "Client", "Table", "Articles", "Total", "Statut", "Heure"],
    ...recentOrders.map((order) => [order.id, order.customer, order.table, order.items, formatCurrency(order.total), order.status, order.time]),
  ];
  const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(";")).join("\r\n");
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "chik-19-tableau-de-bord-demo.csv";
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function RevenueChart({ period, chartView }: { period: DashboardPeriod; chartView: "Chiffre d'affaires" | "Commandes" }) {
  const rows = period === "Aujourd'hui" ? todayRevenue : period === "Cette semaine" ? weeklyRevenue : monthlyRevenue;
  const values = rows.map((row) => chartView === "Chiffre d'affaires" ? row.amount : row.orders);
  const maxValue = chartView === "Chiffre d'affaires"
    ? period === "Ce mois" ? 10000 : 3000
    : period === "Ce mois" ? 250 : 80;
  const points = values.map((value, index) => {
    const x = 48 + index * (704 / (values.length - 1));
    const y = 188 - (value / maxValue) * 145;
    return `${x},${y}`;
  }).join(" ");
  const areaPoints = `48,188 ${points} 752,188`;
  const xLabels = rows.map((row) => row.day);

  return (
    <div className="chart-wrap">
      <div className="chart-y-labels">
        {chartView === "Chiffre d'affaires"
          ? <><span>{period === "Ce mois" ? "10 000 €" : "3 000 €"}</span><span>{period === "Ce mois" ? "6 700 €" : "2 000 €"}</span><span>{period === "Ce mois" ? "3 300 €" : "1 000 €"}</span><span>0 €</span></>
          : <><span>{period === "Ce mois" ? "250" : "80"}</span><span>{period === "Ce mois" ? "167" : "53"}</span><span>{period === "Ce mois" ? "83" : "27"}</span><span>0</span></>}
      </div>
      <svg className="revenue-chart" viewBox="0 0 800 210" role="img" aria-label={`${chartView} ${period.toLocaleLowerCase("fr")}`}>
        <defs>
          <linearGradient id="revenue-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#d78a42" stopOpacity=".22" />
            <stop offset="100%" stopColor="#d78a42" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[32, 82, 132, 182].map((y) => <line key={y} x1="42" x2="760" y1={y} y2={y} className="chart-gridline" />)}
        <polygon points={areaPoints} fill="url(#revenue-fill)" />
        <polyline points={points} fill="none" stroke="#d78a42" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {values.map((value, index) => <circle key={index} cx={48 + index * (704 / (values.length - 1))} cy={188 - (value / maxValue) * 145} r={index === 5 ? 5 : 3.5} className={index === 5 ? "chart-point chart-point--active" : "chart-point"} />)}
      </svg>
      <div className="chart-x-labels">{xLabels.map((label) => <span key={label}>{label}</span>)}</div>
    </div>
  );
}

export function DashboardPage({ searchQuery }: DashboardPageProps) {
  const [period, setPeriod] = useState<DashboardPeriod>("Aujourd'hui");
  const [chartView, setChartView] = useState<"Chiffre d'affaires" | "Commandes">("Chiffre d'affaires");
  const chartRows = period === "Aujourd'hui" ? todayRevenue : period === "Cette semaine" ? weeklyRevenue : monthlyRevenue;
  const periodTotal = chartRows.reduce((total, row) => total + (chartView === "Chiffre d'affaires" ? row.amount : row.orders), 0);
  const filteredOrders = recentOrders.filter((order) => {
    const query = searchQuery.trim().toLocaleLowerCase("fr");
    return !query || [order.id, order.customer, order.table, order.items].some((value) => value.toLocaleLowerCase("fr").includes(query));
  });

  return (
    <div className="dashboard-content">
      <div className="page-heading">
        <div>
          <div className="heading-overline"><span className="open-indicator" /> SERVICE EN COURS <span className="heading-separator">·</span> {new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date())}</div>
          <h1>Bonjour, Fatou <span className="wave">👋</span></h1>
          <p>Voici ce qui se passe dans votre restaurant aujourd'hui.</p>
        </div>
        <div className="heading-actions">
          <label className="period-select">
            <Icon name="calendar" size={17} />
            <select aria-label="Période du tableau de bord" value={period} onChange={(event) => setPeriod(event.target.value as DashboardPeriod)}>
              <option>Aujourd'hui</option>
              <option>Cette semaine</option>
              <option>Ce mois</option>
            </select>
            <Icon name="chevronDown" size={15} />
          </label>
          <button className="button button--primary" onClick={exportDashboardCsv}><Icon name="arrowDown" size={17} /> <span>Exporter le rapport</span></button>
        </div>
      </div>

      <div className="demo-banner">
        <span className="demo-badge">DÉMO</span>
        <span>Les chiffres affichés sont des exemples et ne proviennent pas encore de Supabase.</span>
        <span className="demo-banner-end">Données de démonstration</span>
      </div>

      <section className="stats-grid" aria-label="Indicateurs clés">
        {dashboardStats.map((stat, index) => (
          <article className={`stat-card stat-card--${index + 1}`} key={stat.label}>
            <div className="stat-top">
              <span className="stat-icon"><Icon name={statIcons[stat.icon]} size={19} /></span>
              <button className="icon-button stat-more" aria-label={`Plus d'options pour ${stat.label}`}><Icon name="more" size={18} /></button>
            </div>
            <p className="stat-label">{stat.label}</p>
            <div className="stat-value-row"><strong>{stat.value}</strong></div>
            <div className="stat-foot">
              <span className={`stat-change stat-change--${stat.direction}`}>
                {stat.direction === "up" && <Icon name="arrowUp" size={13} />}
                {stat.change}
              </span>
              <span>{stat.note}</span>
            </div>
          </article>
        ))}
      </section>

      <section className="analytics-grid">
        <article className="panel revenue-panel">
          <div className="panel-heading">
            <div><h2>Performance du restaurant</h2><p>Suivez vos ventes et votre activité</p></div>
            <div className="chart-controls">
              <div className="segmented-control" role="group" aria-label="Indicateur du graphique">
                <button className={chartView === "Chiffre d'affaires" ? "selected" : ""} onClick={() => setChartView("Chiffre d'affaires")}>Revenus</button>
                <button className={chartView === "Commandes" ? "selected" : ""} onClick={() => setChartView("Commandes")}>Commandes</button>
              </div>
              <button aria-label="Plus d'options" className="icon-button"><Icon name="more" /></button>
            </div>
          </div>
          <div className="chart-summary"><strong>{chartView === "Chiffre d'affaires" ? formatCurrency(periodTotal) : periodTotal.toLocaleString("fr-FR")}</strong><span className="stat-change stat-change--up"><Icon name="arrowUp" size={13} /> 12,8 %</span><span>{period.toLocaleLowerCase("fr")}</span></div>
          <RevenueChart period={period} chartView={chartView} />
          <div className="chart-legend"><span><i className="legend-dot legend-dot--accent" />{chartView}</span><span><i className="legend-dot legend-dot--muted" />Période précédente</span></div>
        </article>

        <article className="panel payments-panel">
          <div className="panel-heading">
            <div><h2>Moyens de paiement</h2><p>Répartition des encaissements</p></div>
            <button className="icon-button" aria-label="Plus d'options"><Icon name="more" /></button>
          </div>
          <div className="donut-wrap">
            <div className="donut-chart"><div className="donut-center"><strong>2 845 €</strong><span>Encaissé</span></div></div>
          </div>
          <div className="payment-legend">
            {paymentMix.map((item) => (
              <div className="payment-row" key={item.label}><span><i style={{ backgroundColor: item.color }} />{item.label}</span><strong>{item.amount}</strong></div>
            ))}
          </div>
        </article>
      </section>

      <section className="bottom-grid">
        <article className="panel orders-panel">
          <div className="panel-heading panel-heading--table">
            <div><h2>Commandes récentes <span className="heading-count">12</span></h2><p>Les dernières commandes de votre restaurant</p></div>
            <button className="text-button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>Voir toutes <Icon name="chevron" size={15} /></button>
          </div>
          <div className="table-scroll">
            <table>
              <thead><tr><th>COMMANDE</th><th>CLIENT / TABLE</th><th>ARTICLES</th><th>TOTAL</th><th>STATUT</th><th>HEURE</th></tr></thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <td><strong className="order-id">{order.id}</strong></td>
                    <td><span className="customer-name">{order.customer}</span><small className="table-name">{order.table}</small></td>
                    <td className="order-items">{order.items}</td>
                    <td className="order-total">{formatCurrency(order.total)}</td>
                    <td><span className={statusClass[order.status]}><i />{order.status}</span></td>
                    <td className="order-time">{order.time}</td>
                  </tr>
                ))}
                {filteredOrders.length === 0 && <tr><td className="empty-orders" colSpan={6}>Aucune commande ne correspond à « {searchQuery} ».</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="table-footer"><span>Affichage de <strong>{filteredOrders.length}</strong> commandes récentes</span><button className="table-next" aria-label="Page suivante"><Icon name="chevron" size={16} /></button></div>
        </article>

        <div className="side-panels">
          <article className="panel stock-panel">
            <div className="panel-heading">
              <div><h2>Alertes de stock <span className="alert-count">{stockAlerts.length}</span></h2><p>Ingrédients à réapprovisionner</p></div>
              <button className="text-button text-button--small">Inventaire <Icon name="chevron" size={14} /></button>
            </div>
            <div className="stock-list">
              {stockAlerts.map((item) => (
                <div className="stock-row" key={item.ingredient}>
                  <span className={`stock-icon ${item.level === "Critique" ? "stock-icon--critical" : ""}`}><Icon name="alert" size={16} /></span>
                  <span className="stock-copy"><strong>{item.ingredient}</strong><small>{item.amount}</small></span>
                  <span className={`stock-level ${item.level === "Critique" ? "stock-level--critical" : ""}`}>{item.level}</span>
                </div>
              ))}
            </div>
          </article>
          <article className="panel top-dishes-panel">
            <div className="panel-heading">
              <div><h2>Plats populaires</h2><p>Meilleures ventes cette semaine</p></div>
              <button className="icon-button" aria-label="Plus d'options"><Icon name="more" /></button>
            </div>
            <div className="dish-list">
              {topDishes.slice(0, 4).map((dish, index) => (
                <div className="dish-row" key={dish.name}>
                  <span className={`dish-rank ${index === 0 ? "dish-rank--first" : ""}`}>{String(index + 1).padStart(2, "0")}</span>
                  <span className="dish-copy"><strong>{dish.name}</strong><small>{dish.category}</small></span>
                  <span className="dish-sold">{dish.sold}<small>vendus</small></span>
                </div>
              ))}
            </div>
          </article>
        </div>
      </section>
      <footer className="dashboard-footer"><span><span className="open-indicator" /> Tout est à jour</span><span>Dernière synchronisation : aujourd'hui à 14:32</span></footer>
    </div>
  );
}
