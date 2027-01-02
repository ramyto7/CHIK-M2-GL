import type { ReactNode } from "react";
import { useAuth } from "../contexts/AuthContext";
import { LoginPage } from "../pages/LoginPage";
import type { Staff } from "../types/database";
import { ROLE_HOME, ROLE_LABEL } from "./labels";

function Message({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="login-page">
      <section className="login-card">
        <h1>{title}</h1>
        {children}
      </section>
    </main>
  );
}

/**
 * Protège un écran : connexion, puis vérification du rôle.
 * La vraie sécurité est dans la base (RLS et fonctions SQL) ; ceci guide l'utilisateur.
 */
export function StaffGate({ roles, children }: { roles: Staff["role"][]; children: ReactNode }) {
  const { session, staff, loading, staffError, signOut } = useAuth();

  const signOutButton = (
    <button type="button" className="login-secondary" onClick={() => void signOut()}>
      Se déconnecter
    </button>
  );

  if (loading) {
    return (
      <main className="login-page" aria-busy="true">
        <p>Chargement…</p>
      </main>
    );
  }

  if (!session) return <LoginPage />;

  if (staffError) {
    return (
      <Message title="Connexion interrompue">
        <p>Impossible de charger votre rôle. Vérifiez le réseau puis réessayez.</p>
        <button type="button" className="login-submit" onClick={() => window.location.reload()}>
          Réessayer
        </button>
        {signOutButton}
      </Message>
    );
  }

  if (!staff) {
    return (
      <Message title="Compte sans rôle">
        <p>
          Votre compte existe, mais il n’est pas encore dans l’équipe. Demandez à l’administrateur
          de vous ajouter depuis Gestion &gt; Équipe.
        </p>
        {signOutButton}
      </Message>
    );
  }

  if (!roles.includes(staff.role)) {
    return (
      <Message title="Cet écran n’est pas le vôtre">
        <p>Vous êtes connecté avec le rôle « {ROLE_LABEL[staff.role]} ».</p>
        <a className="login-submit" href={ROLE_HOME[staff.role]}>
          Ouvrir mon écran
        </a>
        {signOutButton}
      </Message>
    );
  }

  return <>{children}</>;
}
