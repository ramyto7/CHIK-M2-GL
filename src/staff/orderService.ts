import { supabase } from "../lib/supabaseStaff";
import type { Order } from "../types/database";

const ORDER_FIELDS =
  "id,order_number,table_number,status,note,total_amount,payment_method,paid_at,created_at,order_items(id,order_id,dish_id,dish_name,unit_price,quantity,note)";

/** Codes renvoyés par les fonctions SQL (migr_01.sql), en clair pour le personnel. */
const ERROR_TEXT: Record<string, string> = {
  FORBIDDEN: "Votre rôle ne permet pas cette action.",
  NOT_ALLOWED: "Cette commande a déjà changé de statut. La liste vient d’être mise à jour.",
  ORDER_NOT_FOUND: "Cette commande n’existe plus.",
  ORDER_NOT_EDITABLE: "Cette commande n’est plus modifiable : elle a déjà été traitée.",
  ORDER_NOT_PAYABLE: "Cette commande est déjà payée ou annulée.",
  INSUFFICIENT_STOCK:
    "Stock insuffisant pour cette commande. Modifiez les quantités ou annulez-la.",
  USER_NOT_FOUND:
    "Aucun compte avec cet email. Créez-le d’abord dans Supabase (Authentication > Users).",
  DISH_UNAVAILABLE: "Un des plats est épuisé. Retirez-le avant d’enregistrer.",
};

export function errorText(error: unknown): string {
  const message =
    typeof error === "object" && error !== null && "message" in error ? String(error.message) : "";
  if (ERROR_TEXT[message]) return ERROR_TEXT[message];
  const code =
    typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
  if (code === "23505") return "Cet élément existe déjà.";
  if (code === "23503") return "Suppression impossible : cet élément est encore utilisé.";
  if (code === "23514") return "Valeur refusée par la base (quantité ou stock insuffisant).";
  if (/fetch|network/i.test(message)) return "Connexion impossible. Vérifiez le réseau.";
  return message || "Opération impossible.";
}

/** Écran serveur : à confirmer, puis suivi jusqu'au service. */
export async function fetchWaiterOrders(): Promise<Order[]> {
  const { data, error } = await supabase
    .from("orders")
    .select(ORDER_FIELDS)
    .in("status", ["pending", "confirmed", "preparing", "ready"])
    .order("created_at");
  if (error) throw error;
  return data as Order[];
}

/** Écran cuisine : commandes confirmées, en préparation et prêtes. */
export async function fetchKitchenOrders(): Promise<Order[]> {
  const { data, error } = await supabase
    .from("orders")
    .select(ORDER_FIELDS)
    .in("status", ["confirmed", "preparing", "ready"])
    .order("created_at");
  if (error) throw error;
  return data as Order[];
}

/** Écran caisse : tout ce qui reste à servir ou à encaisser, et les paiements du jour. */
export async function fetchCashierOrders(): Promise<Order[]> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const { data, error } = await supabase
    .from("orders")
    .select(ORDER_FIELDS)
    .in("status", ["confirmed", "preparing", "ready", "served"])
    .or(`paid_at.is.null,status.neq.served,paid_at.gte."${today.toISOString()}"`)
    .order("created_at");
  if (error) throw error;
  return data as Order[];
}

export async function setOrderStatus(orderId: string, status: Order["status"]) {
  const { error } = await supabase.rpc("set_order_status", {
    p_order_id: orderId,
    p_status: status,
  });
  if (error) throw error;
}

export async function payOrder(orderId: string, method: "cash" | "card") {
  const { error } = await supabase.rpc("pay_order", { p_order_id: orderId, p_method: method });
  if (error) throw error;
}

export type EditedItem = { dish_id: string; quantity: number; note: string | null };

/** Remplace les plats (liste complète) et le numéro de table d'une commande à confirmer. */
export async function updateOrder(orderId: string, tableNumber: number, items: EditedItem[]) {
  const { error } = await supabase.rpc("update_order", {
    p_order_id: orderId,
    p_items: items,
    p_table_number: tableNumber,
  });
  if (error) throw error;
}
