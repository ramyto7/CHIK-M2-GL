import { useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { ROLE_HOME } from "./labels";

/** /personnel : envoie chacun sur son écran après la connexion. */
export default function PersonnelPage() {
  const { staff } = useAuth();

  useEffect(() => {
    if (staff) window.location.replace(ROLE_HOME[staff.role]);
  }, [staff]);

  return (
    <main className="login-page" aria-busy="true">
      <p>Ouverture de votre écran…</p>
    </main>
  );
}
