import type { DashboardStat, RecentOrder, StockAlert } from "../types/dashboard";

export const dashboardStats: DashboardStat[] = [
  {
    label: "CA du jour",
    value: "2 845,50 €",
    change: "+12,8 %",
    direction: "up",
    note: "vs. hier",
    icon: "revenue",
  },
  {
    label: "CA du mois",
    value: "38 420 €",
    change: "+9,4 %",
    direction: "up",
    note: "vs. mois précédent",
    icon: "revenue",
  },
  {
    label: "Commandes payées",
    value: "84",
    change: "+8,2 %",
    direction: "up",
    note: "vs. période précédente",
    icon: "orders",
  },
  {
    label: "En cours",
    value: "12",
    change: "4 nouvelles",
    direction: "neutral",
    note: "depuis 30 minutes",
    icon: "preparing",
  },
  {
    label: "Plats disponibles",
    value: "28",
    change: "sur 32",
    direction: "neutral",
    note: "4 plats indisponibles",
    icon: "menu",
  },
  {
    label: "Alertes de stock",
    value: "3",
    change: "À surveiller",
    direction: "neutral",
    note: "ingrédients sous le seuil",
    icon: "preparing",
  },
];

export const weeklyRevenue = [
  { day: "Lun", amount: 1250, orders: 32 },
  { day: "Mar", amount: 1680, orders: 45 },
  { day: "Mer", amount: 1420, orders: 38 },
  { day: "Jeu", amount: 2180, orders: 58 },
  { day: "Ven", amount: 1950, orders: 51 },
  { day: "Sam", amount: 2845, orders: 74 },
  { day: "Dim", amount: 2310, orders: 63 },
];

export const todayRevenue = [
  { day: "09 h", amount: 220, orders: 6 },
  { day: "10 h", amount: 310, orders: 9 },
  { day: "11 h", amount: 410, orders: 13 },
  { day: "12 h", amount: 520, orders: 16 },
  { day: "13 h", amount: 570, orders: 19 },
  { day: "14 h", amount: 430, orders: 12 },
  { day: "15 h", amount: 385, orders: 9 },
];

export const monthlyRevenue = [
  { day: "1–4", amount: 4800, orders: 120 },
  { day: "5–8", amount: 5200, orders: 135 },
  { day: "9–12", amount: 5800, orders: 148 },
  { day: "13–16", amount: 6200, orders: 160 },
  { day: "17–20", amount: 8000, orders: 198 },
  { day: "21–24", amount: 4200, orders: 109 },
  { day: "25–31", amount: 4220, orders: 112 },
];

export const paymentMix = [
  { label: "Carte bancaire", amount: "68 %", color: "var(--accent)" },
  { label: "Espèces", amount: "24 %", color: "#b9c9b6" },
  { label: "Titres restaurant", amount: "8 %", color: "#efc17d" },
];

export const topDishes = [
  { name: "Poulet braisé signature", category: "Plats", sold: 128, share: 92 },
  { name: "Attiéké poisson", category: "Plats", sold: 96, share: 70 },
  { name: "Aloco maison", category: "Accompagnements", sold: 74, share: 54 },
  { name: "Jus de bissap frais", category: "Boissons", sold: 62, share: 45 },
  { name: "Banane plantain", category: "Accompagnements", sold: 48, share: 35 },
];

export const recentOrders: RecentOrder[] = [
  { id: "#CH-0842", customer: "Aminata K.", table: "Table 06", items: "Poulet braisé, aloco × 2", total: 32.5, status: "En préparation", time: "14:32" },
  { id: "#CH-0841", customer: "Yann M.", table: "À emporter", items: "Attiéké poisson × 1", total: 18, status: "Prête", time: "14:28" },
  { id: "#CH-0840", customer: "Sofia D.", table: "Table 03", items: "Poulet braisé, bissap", total: 22.5, status: "Servie", time: "14:21" },
  { id: "#CH-0839", customer: "Karim B.", table: "Table 09", items: "Aloco, jus de gingembre", total: 14, status: "En préparation", time: "14:16" },
];

export const stockAlerts: StockAlert[] = [
  { ingredient: "Huile de palme", amount: "1,2 L restants", level: "Critique" },
  { ingredient: "Poisson capitaine", amount: "2,5 kg restants", level: "Faible" },
  { ingredient: "Bananes plantain", amount: "8 pièces restantes", level: "Faible" },
];
