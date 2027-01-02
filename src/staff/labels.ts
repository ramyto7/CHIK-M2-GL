import type { Order, Staff } from "../types/database";

export const STATUS_LABEL: Record<Order["status"], string> = {
  pending: "À confirmer",
  confirmed: "En attente en cuisine",
  preparing: "En préparation",
  ready: "Prête",
  served: "Servie",
  cancelled: "Annulée",
};

export const ROLE_LABEL: Record<Staff["role"], string> = {
  admin: "Administrateur",
  waiter: "Serveur",
  kitchen: "Cuisine",
  cashier: "Caisse",
};

/** Écran ouvert après la connexion, selon le rôle. */
export const ROLE_HOME: Record<Staff["role"], string> = {
  admin: "/gestion",
  waiter: "/serveur",
  kitchen: "/cuisine",
  cashier: "/caisse",
};

export const PAYMENT_LABEL = { cash: "Espèces", card: "Carte" } as const;

export const formatDa = (value: number) =>
  `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(value)} DA`;

export function minutesSince(date: string, now: number): string {
  const minutes = Math.max(0, Math.floor((now - new Date(date).getTime()) / 60_000));
  if (minutes < 1) return "à l’instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  return `il y a ${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
}
