import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Download,
  Edit3,
  Flame,
  LogOut,
  Plus,
  Printer,
  QrCode,
  Shield,
  Trash2,
  Upload,
  ExternalLink,
  Check,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { CategoryIcon } from "@/components/customer/category-icon";
import { FoodImage } from "@/components/customer/food-image";
import {
  checkIsAdmin,
  deleteCategory,
  deleteProduct,
  deleteTable,
  fetchAdminCatalog,
  saveCategory,
  saveDailySpecial,
  saveProduct,
  saveTable,
  signInAdmin,
  signOutAdmin,
  uploadProductImage,
} from "@/lib/catalog";
import {
  money,
  type Category,
  type DailySpecial,
  type Product,
  type RestaurantTable,
} from "@/lib/ordering";
import { downloadTableQrPng, generateTableQrDataUrl, getTableMenuUrl } from "@/lib/qrcode";
import { isSupabaseConfigured } from "@/lib/supabase";

type AdminTab = "products" | "categories" | "special" | "tables";

const CATEGORY_ICONS = [
  "Beef",
  "Pizza",
  "Sandwich",
  "Flame",
  "Salad",
  "UtensilsCrossed",
  "Utensils",
  "Soup",
  "CakeSlice",
  "Coffee",
  "CupSoda",
  "Citrus",
];

function QrPreviewCard({
  table,
  onToggleActive,
  onDelete,
  onOpenMenu,
}: {
  table: RestaurantTable;
  onToggleActive: (table: RestaurantTable) => void;
  onDelete: (table: RestaurantTable) => void;
  onOpenMenu: (tableNumber: number) => void;
}) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const menuUrl = getTableMenuUrl(table.table_number);

  useEffect(() => {
    let cancelled = false;
    generateTableQrDataUrl(table.table_number)
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [table.table_number]);

  const handlePrint = () => {
    if (!qrDataUrl) return;
    const win = window.open("", "_blank", "width=460,height=600");
    if (!win) {
      toast.error("Please allow pop-ups to print the QR code.");
      return;
    }
    win.document.write(`<!doctype html>
<html>
<head>
  <title>CHIK. Table ${table.table_number} QR Code</title>
  <style>
    body { font-family: system-ui, sans-serif; display: grid; place-items: center; min-height: 100vh; margin: 0; color: #2b211c; }
    .card { border: 2px solid #e6dfd5; border-radius: 20px; padding: 32px; text-align: center; max-width: 320px; }
    .brand { font-size: 28px; font-weight: 800; letter-spacing: -1px; margin-bottom: 6px; }
    .dot { color: #b7472a; }
    h2 { margin: 8px 0 4px; font-size: 22px; }
    p { margin: 0 0 18px; font-size: 13px; color: #6e6259; }
    img { width: 220px; height: 220px; display: block; margin: 0 auto 14px; }
    small { font-size: 11px; color: #6e6259; word-break: break-all; }
  </style>
</head>
<body>
  <div class="card">
    <div class="brand">CHIK<span class="dot">.</span></div>
    <h2>${table.label || `Table ${table.table_number}`}</h2>
    <p>Scan to browse our menu &amp; order</p>
    <img src="${qrDataUrl}" alt="QR Code for Table ${table.table_number}" />
    <small>${menuUrl}</small>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`);
    win.document.close();
  };

  return (
    <article className="admin-card qr-card">
      <div className="qr-card-top">
        <div>
          <h3>{table.label || `Table ${table.table_number}`}</h3>
          <span className="admin-muted">/menu?table={table.table_number}</span>
        </div>
        <button
          type="button"
          className={`admin-pill ${table.is_active ? "active" : "inactive"}`}
          onClick={() => onToggleActive(table)}
        >
          {table.is_active ? "Active" : "Inactive"}
        </button>
      </div>
      <div className="qr-preview">
        {qrDataUrl ? (
          <img src={qrDataUrl} alt={`QR Code for Table ${table.table_number}`} />
        ) : (
          <QrCode size={80} aria-hidden="true" />
        )}
      </div>
      <div className="admin-actions">
        <button
          type="button"
          className="btn-secondary"
          onClick={() => downloadTableQrPng(table.table_number)}
        >
          <Download size={14} aria-hidden="true" />
          PNG
        </button>
        <button type="button" className="btn-secondary" onClick={handlePrint}>
          <Printer size={14} aria-hidden="true" />
          Print
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => onOpenMenu(table.table_number)}
          title="Open customer menu for this table"
        >
          <ExternalLink size={14} aria-hidden="true" />
          Test
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label={`Delete Table ${table.table_number}`}
          onClick={() => onDelete(table)}
        >
          <Trash2 size={15} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

export function AdminPage({
  onCatalogChanged,
  onOpenTableMenu,
}: {
  onCatalogChanged: () => void;
  onOpenTableMenu: (tableNumber: number) => void;
}) {
  const [authLoading, setAuthLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signingIn, setSigningIn] = useState(false);

  const [tab, setTab] = useState<AdminTab>("products");
  const [loadingData, setLoadingData] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [specials, setSpecials] = useState<DailySpecial[]>([]);
  const [tables, setTables] = useState<RestaurantTable[]>([]);

  // Category form state
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState("");
  const [catIcon, setCatIcon] = useState("Utensils");
  const [catPosition, setCatPosition] = useState("1");
  const [catActive, setCatActive] = useState(true);

  // Product form state
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [prodName, setProdName] = useState("");
  const [prodCategoryId, setProdCategoryId] = useState("");
  const [prodDesc, setProdDesc] = useState("");
  const [prodPrice, setProdPrice] = useState("");
  const [prodImageUrl, setProdImageUrl] = useState("");
  const [prodIngredients, setProdIngredients] = useState("");
  const [prodPrepTime, setProdPrepTime] = useState("");
  const [prodTag, setProdTag] = useState("");
  const [prodAvailable, setProdAvailable] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Daily special form state
  const [specialId, setSpecialId] = useState<string | undefined>(undefined);
  const [specialProductId, setSpecialProductId] = useState("");
  const [specialTitle, setSpecialTitle] = useState("");
  const [specialDesc, setSpecialDesc] = useState("");
  const [specialPrice, setSpecialPrice] = useState("");
  const [specialActive, setSpecialActive] = useState(true);

  // Table form state
  const [newTableNumber, setNewTableNumber] = useState("");
  const [newTableLabel, setNewTableLabel] = useState("");

  const loadCatalog = useCallback(async () => {
    setLoadingData(true);
    try {
      const data = await fetchAdminCatalog();
      setCategories(data.categories);
      setProducts(data.products);
      setSpecials(data.specials);
      setTables(data.tables);

      if (!prodCategoryId && data.categories[0]) {
        setProdCategoryId(data.categories[0].id);
      }

      const activeSpec = data.specials.find((s) => s.is_active) ?? data.specials[0];
      if (activeSpec) {
        setSpecialId(activeSpec.id);
        setSpecialProductId(activeSpec.product_id);
        setSpecialTitle(activeSpec.title ?? "");
        setSpecialDesc(activeSpec.description ?? "");
        setSpecialPrice(activeSpec.special_price !== null ? String(activeSpec.special_price) : "");
        setSpecialActive(activeSpec.is_active);
      } else if (data.products[0]) {
        setSpecialProductId(data.products[0].id);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load catalog.");
    } finally {
      setLoadingData(false);
    }
  }, [prodCategoryId]);

  useEffect(() => {
    let active = true;
    checkIsAdmin()
      .then((res) => {
        if (!active) return;
        setIsAdmin(res.authenticated);
        setAdminEmail(res.email);
        if (res.authenticated) {
          void loadCatalog();
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadCatalog]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setSigningIn(true);
    try {
      await signInAdmin(email.trim(), password);
      setIsAdmin(true);
      setAdminEmail(email.trim());
      setPassword("");
      toast.success("Signed in as administrator");
      await loadCatalog();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign-in failed");
    } finally {
      setSigningIn(false);
    }
  };

  const handleLogout = async () => {
    await signOutAdmin();
    setIsAdmin(false);
    setAdminEmail(null);
    toast.info("Signed out");
  };

  const resetCategoryForm = () => {
    setEditingCatId(null);
    setCatName("");
    setCatIcon("Utensils");
    setCatPosition(String(categories.length + 1));
    setCatActive(true);
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    try {
      await saveCategory({
        ...(editingCatId ? { id: editingCatId } : {}),
        name: catName,
        icon: catIcon,
        image_url: null,
        position: Number(catPosition) || 0,
        is_active: catActive,
      });
      toast.success(editingCatId ? "Category updated" : "Category created");
      resetCategoryForm();
      await loadCatalog();
      onCatalogChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save category");
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    try {
      await deleteCategory(cat.id);
      toast.success(`Deleted category "${cat.name}"`);
      await loadCatalog();
      onCatalogChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete category");
    }
  };

  const resetProductForm = () => {
    setEditingProdId(null);
    setProdName("");
    setProdCategoryId(categories[0]?.id ?? "");
    setProdDesc("");
    setProdPrice("");
    setProdImageUrl("");
    setProdIngredients("");
    setProdPrepTime("");
    setProdTag("");
    setProdAvailable(true);
  };

  const handleImageUpload = async (file?: File | null) => {
    if (!file) return;
    setUploadingImage(true);
    try {
      const publicUrl = await uploadProductImage(file);
      setProdImageUrl(publicUrl);
      toast.success("Image uploaded to Supabase Storage");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!prodName.trim() || !prodCategoryId) return;
    const price = Number(prodPrice);
    if (!Number.isFinite(price) || price < 0) {
      toast.error("Please enter a valid price in DZD.");
      return;
    }

    try {
      await saveProduct({
        ...(editingProdId ? { id: editingProdId } : {}),
        category_id: prodCategoryId,
        name: prodName,
        description: prodDesc,
        price,
        image_url: prodImageUrl.trim() || null,
        is_available: prodAvailable,
        ingredients: prodIngredients
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        prep_time_minutes: prodPrepTime ? Number(prodPrepTime) : null,
        tag: prodTag.trim() || null,
      });
      toast.success(editingProdId ? "Dish updated" : "Dish added");
      resetProductForm();
      await loadCatalog();
      onCatalogChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save dish");
    }
  };

  const handleToggleProductAvailability = async (product: Product) => {
    try {
      await saveProduct({
        id: product.id,
        category_id: product.category_id,
        name: product.name,
        description: product.description,
        price: product.price,
        image_url: product.image_url,
        is_available: !product.is_available,
        ingredients: product.ingredients,
        prep_time_minutes: product.prep_time_minutes,
        tag: product.tag,
      });
      toast.success(
        `${product.name} marked ${!product.is_available ? "available" : "unavailable"}`,
      );
      await loadCatalog();
      onCatalogChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    try {
      await deleteProduct(product.id);
      toast.success(`Deleted "${product.name}"`);
      await loadCatalog();
      onCatalogChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete dish");
    }
  };

  const handleSaveSpecial = async (e: FormEvent) => {
    e.preventDefault();
    if (!specialProductId) return;
    try {
      await saveDailySpecial({
        ...(specialId ? { id: specialId } : {}),
        product_id: specialProductId,
        title: specialTitle,
        description: specialDesc,
        special_price: specialPrice ? Number(specialPrice) : null,
        is_active: specialActive,
      });
      toast.success("Plat du jour saved");
      await loadCatalog();
      onCatalogChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save Plat du jour");
    }
  };

  const handleAddTable = async (e: FormEvent) => {
    e.preventDefault();
    const num = Number(newTableNumber);
    if (!Number.isInteger(num) || num < 1 || num > 200) {
      toast.error("Table number must be between 1 and 200.");
      return;
    }
    try {
      await saveTable({
        table_number: num,
        label: newTableLabel.trim() || `Table ${num}`,
        is_active: true,
      });
      setNewTableNumber("");
      setNewTableLabel("");
      toast.success(`Table ${num} created`);
      await loadCatalog();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add table");
    }
  };

  const handleToggleTable = async (table: RestaurantTable) => {
    try {
      await saveTable({
        id: table.id,
        table_number: table.table_number,
        ...(table.label ? { label: table.label } : {}),
        is_active: !table.is_active,
      });
      await loadCatalog();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update table");
    }
  };

  const handleDeleteTable = async (table: RestaurantTable) => {
    try {
      await deleteTable(table.id);
      toast.success(`Deleted Table ${table.table_number}`);
      await loadCatalog();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete table");
    }
  };

  if (!isSupabaseConfigured) {
    return (
      <main className="inner-page">
        <div className="eyebrow">ADMINISTRATION</div>
        <h1>
          Connect Supabase<span className="heading-dot">.</span>
        </h1>
        <div className="warning" role="alert" style={{ marginTop: 20 }}>
          Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> in{" "}
          <code>.env.local</code> and run <code>supabase/migrations/001_qr_menu_catalog.sql</code> +{" "}
          <code>supabase/seed.sql</code> in your Supabase SQL Editor.
        </div>
      </main>
    );
  }

  if (authLoading) {
    return (
      <main className="inner-page">
        <p>Checking administrator session…</p>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="inner-page" style={{ maxWidth: 460 }}>
        <div className="eyebrow">
          <Shield size={13} aria-hidden="true" />
          RESTAURANT ADMIN
        </div>
        <h1>
          Manager sign in<span className="heading-dot">.</span>
        </h1>
        <p className="page-subtitle">
          Sign in with an administrator account registered in <code>public.staff</code>.
        </p>
        <form className="admin-card admin-form" onSubmit={handleLogin}>
          <label className="admin-field">
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@chik19.dz"
            />
          </label>
          <label className="admin-field">
            Password
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </label>
          <button type="submit" className="btn-primary" disabled={signingIn}>
            {signingIn ? "Signing in…" : "Sign in to dashboard"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="inner-page">
      <div className="admin-header">
        <div>
          <div className="eyebrow">CHIK19 · CATALOG &amp; QR MANAGEMENT</div>
          <h1>
            Admin dashboard<span className="heading-dot">.</span>
          </h1>
          <p className="page-subtitle" style={{ marginBottom: 0 }}>
            Signed in as {adminEmail}
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={handleLogout}>
          <LogOut size={15} aria-hidden="true" />
          Sign out
        </button>
      </div>

      <div className="admin-tabs" role="tablist" aria-label="Admin sections">
        {(
          [
            ["products", `Dishes (${products.length})`],
            ["categories", `Categories (${categories.length})`],
            ["special", "Plat du jour"],
            ["tables", `Table QR Codes (${tables.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            type="button"
            key={key}
            role="tab"
            aria-selected={tab === key}
            className={tab === key ? "selected" : ""}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {loadingData && <p className="admin-muted">Refreshing catalog…</p>}

      {tab === "products" && (
        <div className="admin-split">
          <form className="admin-card admin-form" onSubmit={handleSaveProduct}>
            <h2>{editingProdId ? "Edit dish" : "Add new dish"}</h2>
            <label className="admin-field">
              Dish name
              <input
                required
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                placeholder="Signature CHIK Smash Burger"
              />
            </label>
            <label className="admin-field">
              Category
              <select
                required
                value={prodCategoryId}
                onChange={(e) => setProdCategoryId(e.target.value)}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              Description
              <textarea
                rows={3}
                value={prodDesc}
                onChange={(e) => setProdDesc(e.target.value)}
                placeholder="Describe ingredients, preparation, and flavor..."
              />
            </label>
            <div className="admin-row-2">
              <label className="admin-field">
                Price (DZD)
                <input
                  type="number"
                  min={0}
                  step="10"
                  required
                  value={prodPrice}
                  onChange={(e) => setProdPrice(e.target.value)}
                  placeholder="1250"
                />
              </label>
              <label className="admin-field">
                Prep time (min)
                <input
                  type="number"
                  min={1}
                  value={prodPrepTime}
                  onChange={(e) => setProdPrepTime(e.target.value)}
                  placeholder="15"
                />
              </label>
            </div>
            <label className="admin-field">
              Ingredients (comma-separated)
              <input
                value={prodIngredients}
                onChange={(e) => setProdIngredients(e.target.value)}
                placeholder="Beef patty, Aged cheddar, Brioche bun"
              />
            </label>
            <label className="admin-field">
              Tag (optional)
              <input
                value={prodTag}
                onChange={(e) => setProdTag(e.target.value)}
                placeholder="BESTSELLER, VEGETARIAN, SPICY..."
              />
            </label>
            <label className="admin-field">
              Image URL
              <input
                value={prodImageUrl}
                onChange={(e) => setProdImageUrl(e.target.value)}
                placeholder="https://... or upload below"
              />
            </label>
            <label className="admin-upload">
              <Upload size={15} aria-hidden="true" />
              {uploadingImage ? "Uploading image…" : "Upload photo to Supabase Storage"}
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => handleImageUpload(e.target.files?.[0])}
              />
            </label>
            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={prodAvailable}
                onChange={(e) => setProdAvailable(e.target.checked)}
              />
              Available for ordering
            </label>
            <div className="admin-actions">
              <button type="submit" className="btn-primary">
                <Check size={15} aria-hidden="true" />
                {editingProdId ? "Save changes" : "Add dish"}
              </button>
              {editingProdId && (
                <button type="button" className="btn-secondary" onClick={resetProductForm}>
                  <X size={15} aria-hidden="true" />
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="admin-list">
            {products.map((p) => (
              <article className="admin-card admin-item-row" key={p.id}>
                <FoodImage src={p.image_url} name={p.name} className="admin-thumb" />
                <div className="admin-item-info">
                  <div className="admin-item-head">
                    <h3>{p.name}</h3>
                    <strong>{money(p.price)}</strong>
                  </div>
                  <span className="admin-muted">
                    {p.category_name}
                    {p.prep_time_minutes ? ` · ${p.prep_time_minutes} min` : ""}
                  </span>
                  <div className="admin-actions" style={{ marginTop: 10 }}>
                    <button
                      type="button"
                      className={`admin-pill ${p.is_available ? "active" : "inactive"}`}
                      onClick={() => handleToggleProductAvailability(p)}
                    >
                      {p.is_available ? "Available" : "Unavailable"}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        setEditingProdId(p.id);
                        setProdName(p.name);
                        setProdCategoryId(p.category_id);
                        setProdDesc(p.description);
                        setProdPrice(String(p.price));
                        setProdImageUrl(p.image_url ?? "");
                        setProdIngredients(p.ingredients.join(", "));
                        setProdPrepTime(p.prep_time_minutes ? String(p.prep_time_minutes) : "");
                        setProdTag(p.tag ?? "");
                        setProdAvailable(p.is_available);
                      }}
                    >
                      <Edit3 size={14} aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Delete ${p.name}`}
                      onClick={() => handleDeleteProduct(p)}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === "categories" && (
        <div className="admin-split">
          <form className="admin-card admin-form" onSubmit={handleSaveCategory}>
            <h2>{editingCatId ? "Edit category" : "Add category"}</h2>
            <label className="admin-field">
              Category name
              <input
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="e.g. Tacos"
              />
            </label>
            <div className="admin-row-2">
              <label className="admin-field">
                Icon
                <select value={catIcon} onChange={(e) => setCatIcon(e.target.value)}>
                  {CATEGORY_ICONS.map((icon) => (
                    <option key={icon} value={icon}>
                      {icon}
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-field">
                Display order
                <input
                  type="number"
                  min={0}
                  value={catPosition}
                  onChange={(e) => setCatPosition(e.target.value)}
                />
              </label>
            </div>
            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={catActive}
                onChange={(e) => setCatActive(e.target.checked)}
              />
              Visible on public menu
            </label>
            <div className="admin-actions">
              <button type="submit" className="btn-primary">
                <Check size={15} aria-hidden="true" />
                {editingCatId ? "Save category" : "Create category"}
              </button>
              {editingCatId && (
                <button type="button" className="btn-secondary" onClick={resetCategoryForm}>
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="admin-list">
            {categories.map((cat) => {
              const dishCount = products.filter((p) => p.category_id === cat.id).length;
              return (
                <article className="admin-card admin-item-row" key={cat.id}>
                  <span className="kitchen-icon" aria-hidden="true">
                    <CategoryIcon name={cat.icon} size={20} />
                  </span>
                  <div className="admin-item-info">
                    <div className="admin-item-head">
                      <h3>{cat.name}</h3>
                      <span className={`admin-pill ${cat.is_active ? "active" : "inactive"}`}>
                        {cat.is_active ? "Active" : "Hidden"}
                      </span>
                    </div>
                    <span className="admin-muted">
                      {dishCount} {dishCount === 1 ? "dish" : "dishes"} · Position {cat.position}
                    </span>
                    <div className="admin-actions" style={{ marginTop: 10 }}>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setCatName(cat.name);
                          setCatIcon(cat.icon);
                          setCatPosition(String(cat.position));
                          setCatActive(cat.is_active);
                        }}
                      >
                        <Edit3 size={14} aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        disabled={dishCount > 0}
                        title={
                          dishCount > 0
                            ? "Remove or reassign dishes before deleting this category"
                            : "Delete category"
                        }
                        aria-label={`Delete ${cat.name}`}
                        onClick={() => handleDeleteCategory(cat)}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {tab === "special" && (
        <form
          className="admin-card admin-form"
          style={{ maxWidth: 560 }}
          onSubmit={handleSaveSpecial}
        >
          <h2>
            <Flame
              size={18}
              aria-hidden="true"
              style={{ verticalAlign: "middle", marginRight: 6 }}
            />
            Plat du jour
          </h2>
          <p className="admin-muted">
            Select a dish to highlight as today’s special on the customer menu.
          </p>
          <label className="admin-field">
            Featured dish
            <select
              required
              value={specialProductId}
              onChange={(e) => setSpecialProductId(e.target.value)}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({money(p.price)})
                </option>
              ))}
            </select>
          </label>
          <label className="admin-field">
            Custom title (optional)
            <input
              value={specialTitle}
              onChange={(e) => setSpecialTitle(e.target.value)}
              placeholder="Plat du jour — Chef's Crispy Herb Chicken"
            />
          </label>
          <label className="admin-field">
            Custom description (optional)
            <textarea
              rows={3}
              value={specialDesc}
              onChange={(e) => setSpecialDesc(e.target.value)}
              placeholder="Today only: served with..."
            />
          </label>
          <label className="admin-field">
            Special price in DZD (optional, overrides dish price)
            <input
              type="number"
              min={0}
              step="10"
              value={specialPrice}
              onChange={(e) => setSpecialPrice(e.target.value)}
              placeholder="Leave blank to use regular dish price"
            />
          </label>
          <label className="admin-checkbox">
            <input
              type="checkbox"
              checked={specialActive}
              onChange={(e) => setSpecialActive(e.target.checked)}
            />
            Show Plat du jour on public menu
          </label>
          <button type="submit" className="btn-primary">
            <Check size={15} aria-hidden="true" />
            Save Plat du jour
          </button>
          {specials.length > 0 && (
            <p className="admin-muted" style={{ marginTop: 8 }}>
              Currently {specialActive ? "active" : "hidden"} on the customer menu.
            </p>
          )}
        </form>
      )}

      {tab === "tables" && (
        <div>
          <form className="admin-card admin-inline-form" onSubmit={handleAddTable}>
            <label className="admin-field">
              Table number
              <input
                type="number"
                min={1}
                max={200}
                required
                value={newTableNumber}
                onChange={(e) => setNewTableNumber(e.target.value)}
                placeholder="13"
              />
            </label>
            <label className="admin-field">
              Label (optional)
              <input
                value={newTableLabel}
                onChange={(e) => setNewTableLabel(e.target.value)}
                placeholder="Terrace 13"
              />
            </label>
            <button type="submit" className="btn-primary" style={{ width: "auto" }}>
              <Plus size={15} aria-hidden="true" />
              Add table &amp; QR
            </button>
          </form>

          <div className="qr-grid">
            {tables.map((t) => (
              <QrPreviewCard
                key={t.id}
                table={t}
                onToggleActive={handleToggleTable}
                onDelete={handleDeleteTable}
                onOpenMenu={onOpenTableMenu}
              />
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
