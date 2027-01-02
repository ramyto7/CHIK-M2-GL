import { AdminLayout } from "./components/admin/AdminLayout";
import { DashboardPage } from "./pages/DashboardPage";
import { LoginPage } from "./pages/LoginPage";
import { AdminModulesPage } from "./pages/AdminModulesPage";
import { useAuth } from "./contexts/AuthContext";

export default function App() {
  const { session, staff, loading, signOut } = useAuth();

  if (loading) {
    return <main className="login-page"><div className="loading-state">Chargement...</div></main>;
  }

  if (!session) return <LoginPage />;

  if (!staff) {
    return (
      <main className="login-page">
        <section className="login-card">
          <h1>Accès non autorisé</h1>
          <p>Votre compte n’est associé à aucun membre du personnel.</p>
          <button className="button button--primary" onClick={() => void signOut()}>Se déconnecter</button>
        </section>
      </main>
    );
  }

  if (staff.role !== "admin") {
    return (
      <main className="login-page">
        <section className="login-card">
          <h1>Espace réservé aux administrateurs</h1>
          <p>Votre rôle actuel est « {staff.role} ». Cette interface exige le rôle administrateur.</p>
          <button className="button button--primary" onClick={() => void signOut()}>Se déconnecter</button>
        </section>
      </main>
    );
  }

  return (
    <AdminLayout>
      {(searchQuery, activePage) =>
        activePage === "Vue d'ensemble"
          ? <DashboardPage searchQuery={searchQuery} />
          : <AdminModulesPage activePage={activePage} searchQuery={searchQuery} />
      }
    </AdminLayout>
  );
}
