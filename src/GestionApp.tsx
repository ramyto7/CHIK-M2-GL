import { useEffect } from "react";
import { AdminLayout } from "./components/admin/AdminLayout";
import { AdminModulesPage } from "./pages/AdminModulesPage";
import { DashboardPage } from "./pages/DashboardPage";
import "./index.css";

/** Espace de gestion. L'accès est réservé aux admins par StaffGate (main.tsx). */
export default function GestionApp() {
  useEffect(() => {
    document.title = "Gestion · CHIK";
  }, []);

  return (
    <AdminLayout>
      {(searchQuery, activePage) =>
        activePage === "Vue d'ensemble" ? (
          <DashboardPage searchQuery={searchQuery} />
        ) : (
          <AdminModulesPage activePage={activePage} searchQuery={searchQuery} />
        )
      }
    </AdminLayout>
  );
}
