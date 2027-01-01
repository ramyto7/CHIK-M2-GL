export type DashboardPeriod = "Aujourd'hui" | "Cette semaine" | "Ce mois";

export interface DashboardStat {
  label: string;
  value: string;
  change: string;
  direction: "up" | "down" | "neutral";
  note: string;
  icon: "revenue" | "orders" | "preparing" | "menu";
}

export interface RecentOrder {
  id: string;
  customer: string;
  table: string;
  items: string;
  total: number;
  status: "En préparation" | "Prête" | "Servie";
  time: string;
}

export interface StockAlert {
  ingredient: string;
  amount: string;
  level: "Critique" | "Faible";
}
