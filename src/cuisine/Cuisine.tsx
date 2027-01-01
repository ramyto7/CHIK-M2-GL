import { useEffect, useState } from "react";
import { useCommandes, type Commande, type Statut } from "./useCommandes";
import "./cuisine.css";

const colonnes: { statut: Statut; titre: string; action?: string; vide: string }[] = [
  { statut: "confirmed", titre: "À préparer", action: "Commencer", vide: "Aucune nouvelle commande" },
  { statut: "preparing", titre: "En préparation", action: "Marquer prête", vide: "Rien sur le feu" },
  { statut: "ready", titre: "Prêtes", vide: "Aucune commande prête" },
];

export default function Cuisine() {
<<<<<<< HEAD
  const { commandes, loading, busyId, error, avancer, simuler } = useCommandes();
=======
  const { commandes, avancer, simuler } = useCommandes();
>>>>>>> origin/main
  const [maintenant, setMaintenant] = useState(() => Date.now());

  // Met à jour les minutes d'attente
  useEffect(() => {
    const minuterie = setInterval(() => setMaintenant(Date.now()), 15_000);
    return () => clearInterval(minuterie);
  }, []);

  // Total des plats qui restent à cuisiner
  const totaux = new Map<string, number>();
  commandes
    .filter((c) => c.statut !== "ready")
    .forEach((c) =>
      c.plats.forEach((p) => totaux.set(p.nom, (totaux.get(p.nom) ?? 0) + p.quantite))
    );

  function ticket(c: Commande, action?: string) {
    const minutes = Math.max(0, Math.floor((maintenant - c.creeeA) / 60_000));
    const urgence =
      c.statut === "ready" ? "ok" : minutes >= 15 ? "retard" : minutes >= 8 ? "attention" : "ok";
<<<<<<< HEAD
    const estOccupe = busyId === c.id;
=======
>>>>>>> origin/main

    return (
      <article key={c.id} className={`ticket ${urgence}`}>
        <header>
          <h3>Table {c.table}</h3>
          <span className="duree">
            {minutes} min{urgence === "retard" && ", en retard"}
          </span>
        </header>
        <ul>
          {c.plats.map((p) => (
<<<<<<< HEAD
            <li key={p.id}>
=======
            <li key={p.nom}>
>>>>>>> origin/main
              <strong>{p.quantite}×</strong>
              <div>
                {p.nom}
                {p.remarque && <em>{p.remarque}</em>}
              </div>
            </li>
          ))}
        </ul>
<<<<<<< HEAD
        {action && (
          <button disabled={estOccupe} onClick={() => avancer(c.id)}>
            {estOccupe ? "Mise à jour..." : action}
          </button>
        )}
=======
        {action && <button onClick={() => avancer(c.id)}>{action}</button>}
>>>>>>> origin/main
      </article>
    );
  }

  return (
    <main className="cuisine">
      <header className="barre">
        <h1>Cuisine</h1>
<<<<<<< HEAD
        <button className="simuler" onClick={simuler}>
          Simuler une commande
        </button>
      </header>

      {error && <p className="erreur" role="alert">{error}</p>}
      {loading && <p className="vide">Chargement des commandes...</p>}

=======
        <button className="simuler" onClick={simuler}>Simuler une commande</button>
      </header>

>>>>>>> origin/main
      {totaux.size > 0 && (
        <section className="totaux" aria-label="Plats restant à cuisiner">
          {[...totaux].map(([nom, total]) => (
            <span key={nom}><strong>{total}</strong> {nom}</span>
          ))}
        </section>
      )}

      <div className="colonnes">
        {colonnes.map((col) => {
          const liste = commandes
            .filter((c) => c.statut === col.statut)
            .sort((a, b) => a.creeeA - b.creeeA);
          return (
            <section key={col.statut} className={`colonne ${col.statut}`}>
              <h2>{col.titre} <span>{liste.length}</span></h2>
              {liste.length === 0 && <p className="vide">{col.vide}</p>}
              {liste.map((c) => ticket(c, col.action))}
            </section>
          );
        })}
      </div>
    </main>
  );
}