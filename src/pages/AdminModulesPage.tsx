import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  addStaff,
  deleteCategory,
  deleteDish,
  getCategories,
  getDishes,
  getIngredients,
  getOrders,
  getStaff,
  getStockMovements,
  removeStaff,
  saveCategory,
  saveDish,
  saveStockMovement,
} from "../services/adminService";
import { QrCodeModule } from "../components/admin/QrCodeModule";
import { formatDa as formatMoney, PAYMENT_LABEL, ROLE_LABEL, STATUS_LABEL } from "../staff/labels";
import { errorText as errorMessage } from "../staff/orderService";
import { useLiveOrders } from "../staff/useOrders";
import type { Category, Dish, Ingredient, Order, Staff, StockMovement } from "../types/database";

interface Props {
  activePage: string;
  searchQuery: string;
}

export function AdminModulesPage({ activePage, searchQuery }: Props) {
  if (activePage === "Carte & menus") return <MenusModule />;
  if (activePage === "Inventaire") return <InventoryModule />;
  if (activePage === "Équipe") return <TeamModule />;
  if (activePage === "Commandes") return <OrdersModule searchQuery={searchQuery} />;
  if (activePage === "Rapports") return <ReportsModule />;
  if (activePage === "QR code") return <QrCodeModule />;
  return null;
}

function PageHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="page-heading module-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </div>
  );
}

function MenusModule() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [editingDish, setEditingDish] = useState<Dish | null>(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [nextCategories, nextDishes] = await Promise.all([getCategories(), getDishes()]);
      setCategories(nextCategories);
      setDishes(nextDishes);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void load();
  }, []);

  const addCategory = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await saveCategory({ name: categoryName.trim(), position: categories.length });
      setCategoryName("");
      await load();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  const toggleDish = async (dish: Dish) => {
    try {
      await saveDish({ ...dish, is_available: !dish.is_available });
      await load();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  const saveDishForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingDish) return;
    try {
      await saveDish(editingDish);
      setEditingDish(null);
      await load();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  return (
    <div className="dashboard-content">
      <PageHeader
        title="Carte & menus"
        description="Gérez les catégories, les plats et leur disponibilité."
      />
      {error && <div className="form-error">{error}</div>}
      {loading ? (
        <div className="loading-state">Chargement...</div>
      ) : (
        <div className="module-grid">
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>Catégories</h2>
                <p>{categories.length} catégories</p>
              </div>
            </div>
            <form className="inline-form" onSubmit={addCategory}>
              <input
                value={categoryName}
                onChange={(event) => setCategoryName(event.target.value)}
                placeholder="Nom de la catégorie"
                required
              />
              <button className="button button--primary" type="submit">
                Ajouter
              </button>
            </form>
            <div className="simple-list">
              {categories.map((category) => (
                <div className="simple-row" key={category.id}>
                  <strong>{category.name}</strong>
                  <button
                    className="text-button text-button--danger"
                    onClick={() =>
                      void deleteCategory(category.id)
                        .then(load)
                        .catch((caught) => setError(errorMessage(caught)))
                    }
                  >
                    Supprimer
                  </button>
                </div>
              ))}
            </div>
          </section>
          <section className="panel module-wide">
            <div className="panel-heading">
              <div>
                <h2>Plats</h2>
                <p>{dishes.length} plats enregistrés</p>
              </div>
              <button
                className="button button--primary"
                disabled={!categories[0]}
                onClick={() =>
                  setEditingDish({
                    id: "",
                    category_id: categories[0]?.id ?? "",
                    name: "",
                    description: null,
                    price: 0,
                    image_url: null,
                    is_available: true,
                  })
                }
              >
                Nouveau plat
              </button>
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>PLAT</th>
                    <th>CATÉGORIE</th>
                    <th>PRIX</th>
                    <th>DISPONIBILITÉ</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {dishes.map((dish) => (
                    <tr key={dish.id}>
                      <td>
                        <strong>{dish.name}</strong>
                        <small className="table-name">{dish.description}</small>
                      </td>
                      <td>{dish.categories?.name ?? "—"}</td>
                      <td>{formatMoney(Number(dish.price))}</td>
                      <td>
                        <span
                          className={`status ${dish.is_available ? "status--served" : "status--cancelled"}`}
                        >
                          {dish.is_available ? "Disponible" : "Indisponible"}
                        </span>
                      </td>
                      <td>
                        <button className="text-button" onClick={() => setEditingDish(dish)}>
                          Modifier
                        </button>
                        <button className="text-button" onClick={() => void toggleDish(dish)}>
                          {dish.is_available ? "Désactiver" : "Activer"}
                        </button>
                        <button
                          className="text-button text-button--danger"
                          onClick={() =>
                            void deleteDish(dish.id)
                              .then(load)
                              .catch((caught) => setError(errorMessage(caught)))
                          }
                        >
                          Supprimer
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
      {editingDish && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={() => setEditingDish(null)}
        >
          <form
            className="modal-card"
            onSubmit={saveDishForm}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <h2>{editingDish.id ? "Modifier le plat" : "Nouveau plat"}</h2>
            <label>
              Nom
              <input
                value={editingDish.name}
                onChange={(event) => setEditingDish({ ...editingDish, name: event.target.value })}
                required
              />
            </label>
            <label>
              Description
              <textarea
                value={editingDish.description ?? ""}
                onChange={(event) =>
                  setEditingDish({ ...editingDish, description: event.target.value })
                }
              />
            </label>
            <label>
              Prix (DA)
              <input
                type="number"
                min="0"
                step="0.01"
                value={editingDish.price}
                onChange={(event) =>
                  setEditingDish({ ...editingDish, price: Number(event.target.value) })
                }
                required
              />
            </label>
            <label>
              Catégorie
              <select
                value={editingDish.category_id}
                onChange={(event) =>
                  setEditingDish({ ...editingDish, category_id: event.target.value })
                }
              >
                {categories.map((category) => (
                  <option value={category.id} key={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Adresse de la photo (facultatif)
              <input
                type="url"
                placeholder="https://…"
                value={editingDish.image_url ?? ""}
                onChange={(event) =>
                  setEditingDish({ ...editingDish, image_url: event.target.value || null })
                }
              />
            </label>
            <div className="modal-actions">
              <button type="button" className="button" onClick={() => setEditingDish(null)}>
                Annuler
              </button>
              <button className="button button--primary" type="submit">
                Enregistrer
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function InventoryModule() {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [nextIngredients, nextMovements] = await Promise.all([
        getIngredients(),
        getStockMovements(),
      ]);
      setIngredients(nextIngredients);
      setMovements(nextMovements);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void load();
  }, []);

  const movement = async (ingredient: Ingredient, type: "restock" | "waste") => {
    const raw = window.prompt(
      type === "restock" ? "Quantité à ajouter" : "Quantité perdue (valeur positive)",
    );
    if (!raw) return;
    const quantity = Number(raw);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setError("La quantité doit être supérieure à zéro.");
      return;
    }
    try {
      await saveStockMovement(ingredient.id, type, type === "waste" ? -quantity : quantity);
      await load();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  return (
    <div className="dashboard-content">
      <PageHeader
        title="Inventaire"
        description="Stock réel, seuils d’alerte et mouvements enregistrés."
      />
      {error && <div className="form-error">{error}</div>}
      {loading ? (
        <div className="loading-state">Chargement...</div>
      ) : (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Ingrédients</h2>
              <p>Le stock baisse quand le serveur confirme une commande</p>
            </div>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>INGRÉDIENT</th>
                  <th>STOCK</th>
                  <th>SEUIL</th>
                  <th>ÉTAT</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {ingredients.map((ingredient) => (
                  <tr key={ingredient.id}>
                    <td>
                      <strong>{ingredient.name}</strong>
                    </td>
                    <td>
                      {ingredient.stock_qty} {ingredient.unit}
                    </td>
                    <td>
                      {ingredient.alert_threshold} {ingredient.unit}
                    </td>
                    <td>
                      <span
                        className={`status ${ingredient.is_low ? "status--cancelled" : "status--served"}`}
                      >
                        {ingredient.is_low ? "Faible" : "OK"}
                      </span>
                    </td>
                    <td>
                      <button
                        className="text-button"
                        onClick={() => void movement(ingredient, "restock")}
                      >
                        Ajouter
                      </button>
                      <button
                        className="text-button text-button--danger"
                        onClick={() => void movement(ingredient, "waste")}
                      >
                        Perte
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="movement-list">
            <h3>Historique récent</h3>
            {movements.map((item) => (
              <div className="simple-row" key={item.id}>
                <span>{item.ingredients?.name ?? "Ingrédient"}</span>
                <strong>
                  {item.quantity} {item.ingredients?.unit ?? ""}
                </strong>
                <small>
                  {new Date(item.created_at).toLocaleString("fr-FR")} ·{" "}
                  {{ restock: "Entrée", waste: "Perte", order: "Commande" }[item.type]}
                </small>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function TeamModule() {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("waiter");

  const load = async () => {
    setLoading(true);
    try {
      setStaff(await getStaff());
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void load();
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await addStaff(email.trim(), fullName.trim(), role);
      setEmail("");
      setFullName("");
      await load();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  return (
    <div className="dashboard-content">
      <PageHeader
        title="Équipe"
        description="Le compte doit déjà exister dans Supabase (Authentication > Users)."
      />
      {error && <div className="form-error">{error}</div>}
      <div className="module-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Ajouter un membre</h2>
              <p>Un compte appartient à un seul rôle</p>
            </div>
          </div>
          <form className="stack-form" onSubmit={submit}>
            <label>
              Nom complet
              <input
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                required
              />
            </label>
            <label>
              Email du compte existant
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <label>
              Rôle
              <select value={role} onChange={(event) => setRole(event.target.value)}>
                <option value="admin">Administrateur</option>
                <option value="waiter">Serveur</option>
                <option value="kitchen">Cuisinier</option>
                <option value="cashier">Caissier</option>
              </select>
            </label>
            <button className="button button--primary" type="submit">
              Ajouter
            </button>
          </form>
        </section>
        <section className="panel module-wide">
          <div className="panel-heading">
            <div>
              <h2>Membres</h2>
              <p>Utilisateurs associés à ce restaurant dans la base</p>
            </div>
          </div>
          {loading ? (
            <div className="loading-state">Chargement...</div>
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>NOM</th>
                    <th>RÔLE</th>
                    <th>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {staff.map((member) => (
                    <tr key={member.user_id}>
                      <td>
                        <strong>{member.full_name}</strong>
                      </td>
                      <td>{ROLE_LABEL[member.role]}</td>
                      <td>
                        <button
                          className="text-button text-button--danger"
                          onClick={() =>
                            void removeStaff(member.user_id)
                              .then(load)
                              .catch((caught) => setError(errorMessage(caught)))
                          }
                        >
                          Retirer
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function OrdersModule({ searchQuery }: { searchQuery: string }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState<Order | null>(null);

  const load = useCallback(async () => {
    try {
      setOrders(await getOrders());
      setError("");
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, []);
  useLiveOrders(load);

  const filtered = orders.filter((order) => {
    const query = searchQuery.trim().toLowerCase();
    const matchesStatus = status === "all" || order.status === status;
    const matchesQuery =
      !query ||
      String(order.order_number).includes(query) ||
      String(order.table_number).includes(query) ||
      order.order_items?.some((item) => item.dish_name.toLowerCase().includes(query));
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="dashboard-content">
      <PageHeader
        title="Commandes"
        description="Consultation en temps réel des commandes et de leurs lignes."
      />
      {error && <div className="form-error">{error}</div>}
      <div className="toolbar">
        <label>
          Statut
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">Tous</option>
            <option value="pending">À confirmer</option>
            <option value="confirmed">En attente en cuisine</option>
            <option value="preparing">En préparation</option>
            <option value="ready">Prête</option>
            <option value="served">Servie</option>
            <option value="cancelled">Annulée</option>
          </select>
        </label>
      </div>
      {loading ? (
        <div className="loading-state">Chargement...</div>
      ) : (
        <section className="panel">
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>NUMÉRO</th>
                  <th>TABLE</th>
                  <th>DATE</th>
                  <th>TOTAL</th>
                  <th>PAIEMENT</th>
                  <th>STATUT</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong>#{order.order_number}</strong>
                    </td>
                    <td>{order.table_number}</td>
                    <td>{new Date(order.created_at).toLocaleString("fr-FR")}</td>
                    <td>{formatMoney(Number(order.total_amount))}</td>
                    <td>
                      {order.payment_method ? PAYMENT_LABEL[order.payment_method] : "Non payée"}
                    </td>
                    <td>
                      <span className={`status status--${order.status}`}>
                        {STATUS_LABEL[order.status]}
                      </span>
                    </td>
                    <td>
                      <button className="text-button" onClick={() => setSelected(order)}>
                        Détails
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {selected && (
        <div className="modal-backdrop" onMouseDown={() => setSelected(null)}>
          <section className="modal-card" onMouseDown={(event) => event.stopPropagation()}>
            <h2>Commande #{selected.order_number}</h2>
            <p>
              Table {selected.table_number} ·{" "}
              {new Date(selected.created_at).toLocaleString("fr-FR")}
            </p>
            <div className="detail-list">
              {selected.order_items?.map((item) => (
                <div className="simple-row" key={item.id}>
                  <strong>{item.dish_name}</strong>
                  <span>× {item.quantity}</span>
                  <span>{formatMoney(Number(item.unit_price) * item.quantity)}</span>
                </div>
              ))}
            </div>
            {selected.note && (
              <p>
                <strong>Note :</strong> {selected.note}
              </p>
            )}
            <div className="modal-actions">
              <button className="button" onClick={() => setSelected(null)}>
                Fermer
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function ReportsModule() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    void getOrders()
      .then(setOrders)
      .catch((caught) => setError(errorMessage(caught)))
      .finally(() => setLoading(false));
  }, []);

  const paid = orders.filter((order) => order.paid_at);
  const revenue = paid.reduce((sum, order) => sum + Number(order.total_amount), 0);
  const cancelled = orders.filter((order) => order.status === "cancelled").length;

  const exportCsv = () => {
    const rows = [
      ["Commande", "Date", "Table", "Statut", "Paiement", "Montant"],
      ...orders.map((order) => [
        order.order_number,
        order.created_at,
        order.table_number,
        STATUS_LABEL[order.status],
        order.paid_at ? "Payée" : "Non payée",
        Number(order.total_amount).toFixed(2),
      ]),
    ];
    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(";"))
      .join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "rapport-chik19.csv";
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="dashboard-content">
      <PageHeader
        title="Rapports"
        description="Historique des ventes basé uniquement sur les commandes payées."
      />
      {error && <div className="form-error">{error}</div>}
      {loading ? (
        <div className="loading-state">Chargement...</div>
      ) : (
        <>
          <section className="stats-grid">
            <article className="stat-card">
              <p className="stat-label">Chiffre d’affaires payé</p>
              <div className="stat-value-row">
                <strong>{formatMoney(revenue)}</strong>
              </div>
            </article>
            <article className="stat-card">
              <p className="stat-label">Commandes payées</p>
              <div className="stat-value-row">
                <strong>{paid.length}</strong>
              </div>
            </article>
            <article className="stat-card">
              <p className="stat-label">Commandes annulées</p>
              <div className="stat-value-row">
                <strong>{cancelled}</strong>
              </div>
            </article>
          </section>
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>Historique des ventes</h2>
                <p>{orders.length} commandes chargées</p>
              </div>
              <button className="button button--primary" onClick={exportCsv}>
                Exporter CSV
              </button>
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>NUMÉRO</th>
                    <th>DATE</th>
                    <th>STATUT</th>
                    <th>Paiement</th>
                    <th>TOTAL</th>
                  </tr>
                </thead>
                <tbody>
                  {paid.map((order) => (
                    <tr key={order.id}>
                      <td>#{order.order_number}</td>
                      <td>{new Date(order.created_at).toLocaleString("fr-FR")}</td>
                      <td>{STATUS_LABEL[order.status]}</td>
                      <td>{order.payment_method && PAYMENT_LABEL[order.payment_method]}</td>
                      <td>{formatMoney(Number(order.total_amount))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
