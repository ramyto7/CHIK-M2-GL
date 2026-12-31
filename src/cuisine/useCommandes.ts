import { useState } from "react";

export type Statut = "confirmed" | "preparing" | "ready";

export type Plat = { nom: string; quantite: number; remarque?: string };

export type Commande = {
  id: number;
  table: number;
  statut: Statut;
  creeeA: number;
  plats: Plat[];
};

const ilYA = (minutes: number) => Date.now() - minutes * 60_000;

// Fausses commandes, à remplacer plus tard par Supabase
const depart: Commande[] = [
  { id: 1, table: 7, statut: "preparing", creeeA: ilYA(17),
    plats: [{ nom: "Chorba", quantite: 3 }, { nom: "Bourek", quantite: 6 }] },
  { id: 2, table: 4, statut: "preparing", creeeA: ilYA(9),
    plats: [{ nom: "Pizza thon", quantite: 2, remarque: "Sans olives" }] },
  { id: 3, table: 9, statut: "confirmed", creeeA: ilYA(2),
    plats: [{ nom: "Tacos poulet", quantite: 1, remarque: "Bien cuit" }] },
];

const exemples: Plat[][] = [
  [{ nom: "Pizza thon", quantite: 1 }, { nom: "Chorba", quantite: 2 }],
  [{ nom: "Tacos poulet", quantite: 2, remarque: "Sans harissa" }],
  [{ nom: "Bourek", quantite: 4 }],
];

export function useCommandes() {
  const [commandes, setCommandes] = useState<Commande[]>(depart);

  function avancer(id: number) {
    setCommandes((liste) =>
      liste.map((c) => {
        if (c.id !== id) return c;
        return { ...c, statut: c.statut === "confirmed" ? "preparing" : "ready" };
      })
    );
  }

  function simuler() {
    setCommandes((liste) => {
      const id = Math.max(0, ...liste.map((c) => c.id)) + 1;
      return [...liste, {
        id,
        table: 1 + (id % 12),
        statut: "confirmed",
        creeeA: Date.now(),
        plats: exemples[id % exemples.length] ?? [],
      }];
    });
  }

  return { commandes, avancer, simuler };
}