import { useCallback, useEffect, useRef, useState } from "react";
import { createUuid } from "../lib/ordering";
import { supabase } from "../lib/supabaseStaff";
import type { Order } from "../types/database";
import { errorText } from "./orderService";

const POLL_MS = 5000;

/**
 * Relance `load` à chaque changement dans la table orders (Supabase Realtime).
 * Un rafraîchissement toutes les 5 secondes prend le relais si Realtime est coupé.
 */
export function useLiveOrders(load: () => Promise<void>) {
  const latest = useRef(load);
  useEffect(() => {
    latest.current = load;
  }, [load]);

  useEffect(() => {
    let timer: number | undefined;
    const refresh = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void latest.current(), 150);
    };
    const onVisible = () => {
      if (!document.hidden) refresh();
    };

    void latest.current();
    // Nom unique : en mode strict, React monte l'écran deux fois.
    const channel = supabase
      .channel(`orders-${createUuid()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, refresh)
      .subscribe((status) => {
        if (status === "SUBSCRIBED") refresh();
      });
    const poll = window.setInterval(onVisible, POLL_MS);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.clearTimeout(timer);
      window.clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
      void supabase.removeChannel(channel);
    };
  }, []);
}

/** Commandes en direct + exécution des actions (une seule à la fois). */
export function useOrders(fetchOrders: () => Promise<Order[]>) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const request = useRef(0);
  const busy = useRef(false);

  const load = useCallback(async () => {
    const current = ++request.current;
    try {
      const data = await fetchOrders();
      if (current !== request.current) return; // une réponse plus récente arrive
      setOrders(data);
      setLoadError("");
    } catch (caught) {
      if (current === request.current) setLoadError(errorText(caught));
    } finally {
      if (current === request.current) setLoading(false);
    }
  }, [fetchOrders]);

  useLiveOrders(load);

  const run = useCallback(
    async (orderId: string, action: () => Promise<void>) => {
      if (busy.current) return;
      busy.current = true;
      setBusyId(orderId);
      setActionError("");
      try {
        await action();
      } catch (caught) {
        setActionError(errorText(caught));
      } finally {
        await load();
        busy.current = false;
        setBusyId(null);
      }
    },
    [load],
  );

  return { orders, loading, error: actionError || loadError, busyId, run, reload: load };
}

/** Heure courante, rafraîchie régulièrement pour les durées d'attente. */
export function useNow(intervalMs = 15_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}
