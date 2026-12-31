import { useState, type ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

interface AdminLayoutProps {
  children: (searchQuery: string) => ReactNode;
}

const navigation: { label: string; icon: IconName; section: string }[] = [
  { label: "Vue d'ensemble", icon: "grid", section: "GESTION" },
  { label: "Commandes", icon: "receipt", section: "GESTION" },
  { label: "Carte & menus", icon: "utensils", section: "GESTION" },
  { label: "Inventaire", icon: "boxes", section: "GESTION" },
  { label: "Équipe", icon: "users", section: "RESTAURANT" },
  { label: "Tables & QR", icon: "table", section: "RESTAURANT" },
  { label: "Rapports", icon: "chart", section: "RESTAURANT" },
  { label: "Paramètres", icon: "settings", section: "COMPTE" },
];

export function AdminLayout({ children }: AdminLayoutProps) {
  const [activePage, setActivePage] = useState("Vue d'ensemble");
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const pageTitle = activePage === "Vue d'ensemble" ? "Bonjour, Fatou 👋" : activePage;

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
          <div className="brand-mark">C<span>19</span></div>
          <div className="brand-copy">
            <strong>CHIK <span>19</span></strong>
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

        <div className="restaurant-switcher">
          <div className="restaurant-avatar">C</div>
          <div className="restaurant-copy">
            <span>MON RESTAURANT</span>
            <strong>Chez Fatou</strong>
          </div>
          <Icon name="chevronDown" size={16} />
        </div>

        <nav className="side-nav" aria-label="Navigation principale">
          {["GESTION", "RESTAURANT", "COMPTE"].map((section) => (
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
                    {item.label === "Commandes" && <span className="nav-count">12</span>}
                  </button>
                ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="plan-card">
            <div className="plan-card-top">
              <span className="plan-dot" />
              <span>OFFRE ESSENTIELLE</span>
            </div>
            <p>Votre période d’essai se termine dans <strong>12 jours</strong>.</p>
            <button onClick={() => setActivePage("Paramètres")}>Découvrir les offres <Icon name="chevron" size={15} /></button>
          </div>
          <div className="sidebar-user">
            <div className="user-avatar">FK</div>
            <div className="sidebar-user-copy">
              <strong>Fatou Koné</strong>
              <span>Administratrice</span>
            </div>
            <button aria-label="Ouvrir les options du profil" className="icon-button user-more" onClick={() => setProfileOpen(!profileOpen)}>
              <Icon name="more" size={18} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button aria-label="Ouvrir le menu" className="icon-button mobile-menu-button" onClick={() => setMobileMenuOpen(true)}>
            <Icon name="menu" />
          </button>
          <div className="breadcrumb"><span>Chez Fatou</span><Icon name="chevron" size={14} /><strong>{activePage}</strong></div>
          <div className="topbar-actions">
            <label className="global-search">
              <Icon name="search" size={18} />
              <input
                aria-label="Rechercher dans les commandes"
                placeholder="Rechercher une commande..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
              <kbd>⌘ K</kbd>
            </label>
            <div className="topbar-popover-wrap">
              <button
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
                className={`icon-button notification-button ${notificationsOpen ? "icon-button--selected" : ""}`}
                onClick={() => setNotificationsOpen(!notificationsOpen)}
              >
                <Icon name="bell" size={19} /><span className="notification-dot" />
              </button>
              {notificationsOpen && (
                <div className="popover notification-popover">
                  <div className="popover-heading"><strong>Notifications</strong><span>2 nouvelles</span></div>
                  <p><span className="notification-icon"><Icon name="boxes" size={16} /></span><span><strong>Stock à surveiller</strong><small>Huile de palme bientôt épuisée</small></span></p>
                  <p><span className="notification-icon notification-icon--blue"><Icon name="receipt" size={16} /></span><span><strong>Nouvelle commande</strong><small>Commande #CH-0842 · il y a 2 min</small></span></p>
                </div>
              )}
            </div>
            <div className="topbar-profile">
              <div className="user-avatar user-avatar--small">FK</div>
              <div className="topbar-profile-copy"><strong>Fatou Koné</strong><span>Admin</span></div>
              <button aria-label="Options du compte" className="icon-button" onClick={() => setProfileOpen(!profileOpen)}>
                <Icon name="chevronDown" size={16} />
              </button>
              {profileOpen && (
                <div className="popover profile-popover">
                  <strong>Fatou Koné</strong>
                  <span>fatou@chezfatou.fr</span>
                  <button onClick={() => { setActivePage("Paramètres"); setProfileOpen(false); }}>Paramètres du compte</button>
                </div>
              )}
            </div>
          </div>
        </header>

        {activePage === "Vue d'ensemble" ? (
          children(searchQuery)
        ) : (
          <section className="module-placeholder">
            <span className="eyebrow">ESPACE ADMINISTRATEUR</span>
            <h1>{pageTitle}</h1>
            <p>Ce module sera développé dans une prochaine étape. Les données resteront protégées par les règles d’accès du backend.</p>
            <button className="button button--primary" onClick={() => setActivePage("Vue d'ensemble")}>Retour au tableau de bord</button>
          </section>
        )}
      </main>
    </div>
  );
}
