import type { ReactNode } from "react";
import { useAuth } from "../contexts/AuthContext";
import "./staff.css";

const SCREENS = [
  ["/serveur", "Serveur"],
  ["/cuisine", "Cuisine"],
  ["/caisse", "Caisse"],
  ["/gestion", "Gestion"],
] as const;

/** Barre du haut commune aux écrans serveur et caisse. */
export function StaffShell({ title, children }: { title: string; children: ReactNode }) {
  const { staff, signOut } = useAuth();

  return (
    <div className="staff">
      <header className="staff-bar">
        <h1>{title}</h1>
        {staff?.role === "admin" && (
          <nav aria-label="Écrans du personnel">
            {SCREENS.map(([href, label]) => (
              <a key={href} href={href} aria-current={label === title ? "page" : undefined}>
                {label}
              </a>
            ))}
          </nav>
        )}
        <div className="staff-user">
          <span>{staff?.full_name}</span>
          <button type="button" className="btn btn-quiet" onClick={() => void signOut()}>
            Se déconnecter
          </button>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
