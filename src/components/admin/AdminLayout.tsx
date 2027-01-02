import { useState, type ReactNode } from "react";
import { Icon, type IconName } from "./Icon";
import { useAuth } from "../../contexts/AuthContext";

interface AdminLayoutProps {
  children: (searchQuery: string, activePage: string) => ReactNode;
}

const navigation: { label: string; icon: IconName; section: string }[] = [
  { label: "Vue d'ensemble", icon: "grid", section: "GESTION" },
  { label: "Commandes", icon: "receipt", section: "GESTION" },
  { label: "Carte & menus", icon: "utensils", section: "GESTION" },
  { label: "Inventaire", icon: "boxes", section: "GESTION" },
  { label: "Équipe", icon: "users", section: "RESTAURANT" },
  { label: "QR code", icon: "table", section: "RESTAURANT" },
  { label: "Rapports", icon: "chart", section: "RESTAURANT" },
];

const staffScreens: { label: string; href: string; icon: IconName }[] = [
  { label: "Serveur", href: "/serveur", icon: "receipt" },
  { label: "Cuisine", href: "/cuisine", icon: "utensils" },
  { label: "Caisse", href: "/caisse", icon: "wallet" },
];

export function AdminLayout({ children }: AdminLayoutProps) {
  const { staff, user, signOut } = useAuth();
  const [activePage, setActivePage] = useState("Vue d'ensemble");
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const initials = (staff?.full_name ?? user?.email ?? "Admin")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="app-shell">
      {mobileMenuOpen && (
        <button
          aria-label="Fermer le menu"
          className="sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      <aside className={`sidebar ${mobileMenuOpen ? "sidebar--open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            C<span>19</span>
          </div>
          <div className="brand-copy">
            <strong>
              CHIK <span>19</span>
            </strong>
            <small>GESTION RESTAURANT</small>
          </div>
          <button
            aria-label="Fermer le menu"
            className="icon-button sidebar-close"
            onClick={() => setMobileMenuOpen(false)}
          >
            <Icon name="close" />
          </button>
        </div>

        <nav className="side-nav" aria-label="Navigation principale">
          {["GESTION", "RESTAURANT"].map((section) => (
            <div className="nav-section" key={section}>
              <p className="nav-section-label">{section}</p>
              {navigation
                .filter((item) => item.section === section)
                .map((item) => (
                  <button
                    className={`nav-item ${activePage === item.label ? "nav-item--active" : ""}`}
                    key={item.label}
                    onClick={() => {
                      setActivePage(item.label);
                      setMobileMenuOpen(false);
                    }}
                  >
                    <Icon name={item.icon} size={19} />
                    <span>{item.label}</span>
                  </button>
                ))}
            </div>
          ))}
          <div className="nav-section">
            <p className="nav-section-label">ÉCRANS DU PERSONNEL</p>
            {staffScreens.map((screen) => (
              <a className="nav-item" key={screen.href} href={screen.href}>
                <Icon name={screen.icon} size={19} />
                <span>{screen.label}</span>
              </a>
            ))}
          </div>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="user-avatar">{initials}</div>
            <div className="sidebar-user-copy">
              <strong>{staff?.full_name ?? "Administrateur"}</strong>
              <span>Administrateur</span>
            </div>
            <button
              aria-label="Ouvrir les options du profil"
              className="icon-button user-more"
              onClick={() => setProfileOpen(!profileOpen)}
            >
              <Icon name="more" size={18} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button
            aria-label="Ouvrir le menu"
            className="icon-button mobile-menu-button"
            onClick={() => setMobileMenuOpen(true)}
          >
            <Icon name="menu" />
          </button>
          <div className="breadcrumb">
            <span>Restaurant CHIK19</span>
            <Icon name="chevron" size={14} />
            <strong>{activePage}</strong>
          </div>
          <div className="topbar-actions">
            <label className="global-search">
              <Icon name="search" size={18} />
              <input
                aria-label="Rechercher dans les commandes"
                placeholder="Rechercher une commande..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </label>
            <div className="topbar-profile">
              <div className="user-avatar user-avatar--small">{initials}</div>
              <div className="topbar-profile-copy">
                <strong>{staff?.full_name ?? "Administrateur"}</strong>
                <span>Admin</span>
              </div>
              <button
                aria-label="Options du compte"
                className="icon-button"
                onClick={() => setProfileOpen(!profileOpen)}
              >
                <Icon name="chevronDown" size={16} />
              </button>
              {profileOpen && (
                <div className="popover profile-popover">
                  <strong>{staff?.full_name ?? "Administrateur"}</strong>
                  <span>{user?.email}</span>
                  <button onClick={() => void signOut()}>Se déconnecter</button>
                </div>
              )}
            </div>
          </div>
        </header>

        {children(searchQuery, activePage)}
      </main>
    </div>
  );
}
