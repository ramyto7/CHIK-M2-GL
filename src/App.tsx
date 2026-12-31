import { AdminLayout } from "./components/admin/AdminLayout";
import { DashboardPage } from "./pages/DashboardPage";

export default function App() {
  return (
    <AdminLayout>
      {(searchQuery) => <DashboardPage searchQuery={searchQuery} />}
    </AdminLayout>
  );
}
