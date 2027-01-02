import { useCallback, useMemo } from "react";
import { fetchKitchenOrders, setOrderStatus } from "../staff/orderService";
import { useOrders } from "../staff/useOrders";

export type Statut = "confirmed" | "preparing" | "ready";

export type Plat = {
  id: string;
  nom: string;
  quantite: number;
  remarque?: string;
};

export type Commande = {
  id: string;
  numero: number;
  table: number;
  statut: Statut;
  creeeA: number;
  /** Remarque générale du client (allergies, par exemple). */
  remarque?: string;
  plats: Plat[];
};

/** Vraies commandes, lues dans Supabase et mises à jour en direct. */
export function useCommandes() {
  const { orders, loading, error, busyId, run } = useOrders(fetchKitchenOrders);

  const commandes = useMemo<Commande[]>(
    () =>
      orders.map((order) => ({
        id: order.id,
        numero: order.order_number,
        table: order.table_number,
        statut: order.status as Statut,
        creeeA: new Date(order.created_at).getTime(),
        ...(order.note ? { remarque: order.note } : {}),
        plats: (order.order_items ?? []).map((item) => ({
          id: item.id,
          nom: item.dish_name,
          quantite: item.quantity,
          ...(item.note ? { remarque: item.note } : {}),
        })),
      })),
    [orders],
  );

  const avancer = useCallback(
    (commande: Commande) =>
      void run(commande.id, () =>
        setOrderStatus(commande.id, commande.statut === "confirmed" ? "preparing" : "ready"),
      ),
    [run],
  );

  return { commandes, loading, busyId, error, avancer };
}
