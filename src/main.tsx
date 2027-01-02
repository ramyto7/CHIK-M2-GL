import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import type { Staff } from "./types/database";

// Chaque espace charge son propre code et son propre CSS.
//   /            client : menu, panier, commande, suivi (et /admin : plats et photos)
//   /serveur     confirmer, modifier ou annuler les nouvelles commandes
//   /cuisine     préparer les commandes confirmées
//   /caisse      servir et encaisser
//   /gestion     tableau de bord, carte, stock, équipe, QR code
//   /personnel   connexion, puis ouverture de l'écran correspondant au rôle
type StaffScreen = {
  roles: Staff["role"][];
  load: () => Promise<{ default: () => ReactNode }>;
};

const STAFF_SCREENS: Record<string, StaffScreen> = {
  serveur: { roles: ["waiter", "admin"], load: () => import("./staff/ServeurPage") },
  cuisine: { roles: ["kitchen", "admin"], load: () => import("./cuisine/Cuisine") },
  caisse: { roles: ["cashier", "admin"], load: () => import("./staff/CaissePage") },
  gestion: { roles: ["admin"], load: () => import("./GestionApp") },
  personnel: {
    roles: ["admin", "waiter", "kitchen", "cashier"],
    load: () => import("./staff/PersonnelPage"),
  },
};

async function loadScreen(): Promise<ReactNode> {
  const firstSegment = window.location.pathname.toLowerCase().split("/")[1] ?? "";
  const screen = STAFF_SCREENS[firstSegment];

  if (screen) {
    document.documentElement.lang = "fr";
    document.title = "Personnel · CHIK";
    const [{ default: Screen }, { AuthProvider }, { StaffGate }] = await Promise.all([
      screen.load(),
      import("./contexts/AuthContext"),
      import("./staff/StaffGate"),
    ]);
    return (
      <AuthProvider>
        <StaffGate roles={screen.roles}>
          <Screen />
        </StaffGate>
      </AuthProvider>
    );
  }

  await import("./styles.css");
  const { default: App } = await import("./App");
  return <App />;
}

const root = createRoot(document.getElementById("root")!);

loadScreen()
  .then((screen) => root.render(<StrictMode>{screen}</StrictMode>))
  .catch((error: unknown) => {
    root.render(<pre>{error instanceof Error ? error.message : "Erreur de chargement."}</pre>);
  });
