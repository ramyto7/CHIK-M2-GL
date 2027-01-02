import { supabase, supabaseConfigError } from "@/lib/supabase";
import {
  createUuid,
  slugify,
  type CartItem,
  type Category,
  type DailySpecial,
  type Order,
  type Product,
  type RestaurantTable,
} from "@/lib/ordering";

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      supabaseConfigError ??
        "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local.",
    );
  }
  return supabase;
}

const DEFAULT_CATEGORY_ICONS: Record<string, string> = {
  burgers: "Beef",
  pizzas: "Pizza",
  pizza: "Pizza",
  sandwiches: "Sandwich",
  tacos: "Flame",
  salads: "Salad",
  salades: "Salad",
  pasta: "UtensilsCrossed",
  pates: "UtensilsCrossed",
  "main dishes": "Utensils",
  plats: "Utensils",
  appetizers: "Soup",
  desserts: "CakeSlice",
  "hot drinks": "Coffee",
  "cold drinks": "CupSoda",
  "fresh juices": "Citrus",
  drinks: "CupSoda",
  boissons: "CupSoda",
};

function inferCategoryIcon(name: string): string {
  const key = name.trim().toLowerCase();
  return DEFAULT_CATEGORY_ICONS[key] ?? "Utensils";
}

function isMissingRelationError(message?: string): boolean {
  if (!message) return false;
  const lower = message.toLowerCase();
  return lower.includes("could not find the table") || lower.includes("does not exist");
}

/**
 * La base actuelle (migr_01.sql) n'a ni table "daily_specials" ni table "tables" :
 * plat du jour désactivé, et un seul QR code pour tout le restaurant.
 * Passer à true si ces tables sont ajoutées un jour.
 */
export const SPECIALS_AND_TABLES_ENABLED = false;

export type PublicMenuData = {
  categories: Category[];
  products: Product[];
  dailySpecial: DailySpecial | null;
  tableRecord: RestaurantTable | null;
};

export async function fetchPublicMenu(tableNumber?: number | null): Promise<PublicMenuData> {
  const client = requireSupabase();

  const [catRes, dishRes, specialRes, tableRes] = await Promise.all([
    client
      .from("categories")
      .select("id, name, position")
      .order("position", { ascending: true })
      .order("name", { ascending: true }),
    client
      .from("dishes")
      .select("id, category_id, name, description, price, image_url, is_available")
      .order("name", { ascending: true }),
    SPECIALS_AND_TABLES_ENABLED
      ? client
          .from("daily_specials")
          .select("id, product_id, title, description, special_price, is_active")
          .eq("is_active", true)
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    SPECIALS_AND_TABLES_ENABLED && tableNumber
      ? client
          .from("tables")
          .select("id, table_number, label, qr_code_path, is_active")
          .eq("table_number", tableNumber)
          .eq("is_active", true)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (catRes.error) throw new Error(catRes.error.message);
  if (dishRes.error) throw new Error(dishRes.error.message);

  const categories: Category[] = (catRes.data ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    slug: slugify(c.name),
    icon: inferCategoryIcon(c.name),
    image_url: null,
    position: c.position ?? 0,
    is_active: true,
  }));

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const products: Product[] = (dishRes.data ?? []).map((d) => ({
    id: d.id,
    category_id: d.category_id,
    category_name: categoryMap.get(d.category_id) ?? "Other",
    name: d.name,
    description: d.description ?? "",
    price: Number(d.price),
    image_url: d.image_url ?? null,
    is_available: Boolean(d.is_available),
    ingredients: [],
    prep_time_minutes: null,
    tag: null,
  }));

  let dailySpecial: DailySpecial | null = null;
  const specData = !specialRes.error ? specialRes.data : null;
  if (specData) {
    const matched = products.find((p) => p.id === specData.product_id);
    if (matched) {
      dailySpecial = {
        id: specData.id,
        product_id: specData.product_id,
        title: specData.title,
        description: specData.description,
        special_price: specData.special_price !== null ? Number(specData.special_price) : null,
        is_active: specData.is_active,
        product: matched,
      };
    }
  } else if (specialRes.error && !isMissingRelationError(specialRes.error.message)) {
    throw new Error(specialRes.error.message);
  }

  let tableRecord: RestaurantTable | null = null;
  if (!tableRes.error && tableRes.data) {
    tableRecord = tableRes.data as RestaurantTable;
  } else if (tableRes.error && !isMissingRelationError(tableRes.error.message)) {
    throw new Error(tableRes.error.message);
  }

  return {
    categories,
    products,
    dailySpecial,
    tableRecord,
  };
}

const ORDER_ERRORS: Record<string, string> = {
  DISH_UNAVAILABLE: "A dish in your cart just sold out. Please refresh the menu.",
  INSUFFICIENT_STOCK:
    "Sorry, we can’t make this many right now. Try a smaller quantity or another dish.",
};

/**
 * orderId est créé une fois par panier : si l'envoi est répété (double-clic,
 * coupure réseau), la base garde une seule commande.
 */
export async function submitOrder(
  tableNumber: number,
  items: CartItem[],
  note?: string,
  orderId: string = createUuid(),
): Promise<Order> {
  const client = requireSupabase();
  const rpcItems = items.map((item) => ({
    dish_id: item.productId,
    quantity: item.quantity,
    note: item.remark || null,
  }));

  const { error } = await client.rpc("create_order", {
    p_order_id: orderId,
    p_table_number: tableNumber,
    p_items: rpcItems,
    p_note: note ?? null,
  });
  if (error) throw new Error(ORDER_ERRORS[error.message] ?? error.message);

  // create_order ne renvoie rien : on relit la commande (total calculé par la base).
  const order = await fetchOrderStatus(orderId);
  if (!order) throw new Error("Could not load your order.");
  return order;
}

type OrderRow = {
  order_number: number;
  table_number: number;
  status: string;
  total_amount: number;
  items: { dish_name: string; quantity: number; unit_price: number; note: string | null }[] | null;
};

export async function fetchOrderStatus(orderId: string): Promise<Order | null> {
  const client = requireSupabase();
  const { data, error } = await client.rpc("get_order", { p_order_id: orderId });
  if (error) throw new Error(error.message);
  if (!data) return null;

  const row = data as OrderRow;
  const now = new Date().toISOString();
  return {
    id: orderId,
    order_number: row.order_number,
    table: row.table_number,
    items: (row.items ?? []).map((item, index) => ({
      productId: `${index}-${item.dish_name}`,
      name: item.dish_name,
      price: Number(item.unit_price),
      quantity: item.quantity,
      remark: item.note ?? "",
      image_url: null,
    })),
    total: Number(row.total_amount),
    // La page de suivi appelle "ACCEPTED" ce que la base appelle "confirmed".
    status: row.status === "confirmed" ? "ACCEPTED" : row.status.toUpperCase(),
    created_at: now,
    updated_at: now,
  };
}

// ============================================================
// ADMIN AUTHENTICATION & CATALOG MANAGEMENT
// ============================================================

export async function signInAdmin(email: string, password: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);

  const { data: role, error: roleError } = await client.rpc("my_role");
  if (roleError || role !== "admin") {
    await client.auth.signOut();
    throw new Error("This account does not have restaurant administrator permissions.");
  }
}

export async function signOutAdmin(): Promise<void> {
  const client = requireSupabase();
  await client.auth.signOut();
}

export async function checkIsAdmin(): Promise<{ authenticated: boolean; email: string | null }> {
  if (!supabase) return { authenticated: false, email: null };
  const { data } = await supabase.auth.getSession();
  if (!data.session) return { authenticated: false, email: null };

  const { data: role } = await supabase.rpc("my_role");
  if (role !== "admin") return { authenticated: false, email: null };
  return { authenticated: true, email: data.session.user.email ?? null };
}

export async function fetchAdminCatalog(): Promise<{
  categories: Category[];
  products: Product[];
  specials: DailySpecial[];
  tables: RestaurantTable[];
}> {
  const client = requireSupabase();
  const [catRes, dishRes, specRes, tabRes] = await Promise.all([
    client
      .from("categories")
      .select("id, name, position")
      .order("position", { ascending: true })
      .order("name", { ascending: true }),
    client
      .from("dishes")
      .select("id, category_id, name, description, price, image_url, is_available")
      .order("name", { ascending: true }),
    SPECIALS_AND_TABLES_ENABLED
      ? client
          .from("daily_specials")
          .select("id, product_id, title, description, special_price, is_active")
      : Promise.resolve({ data: [], error: null }),
    SPECIALS_AND_TABLES_ENABLED
      ? client
          .from("tables")
          .select("id, table_number, label, qr_code_path, is_active")
          .order("table_number", { ascending: true })
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (catRes.error) throw new Error(catRes.error.message);
  if (dishRes.error) throw new Error(dishRes.error.message);

  const categories: Category[] = (catRes.data ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    slug: slugify(c.name),
    icon: inferCategoryIcon(c.name),
    image_url: null,
    position: c.position ?? 0,
    is_active: true,
  }));
  const catMap = new Map(categories.map((c) => [c.id, c.name]));

  const products: Product[] = (dishRes.data ?? []).map((d) => ({
    id: d.id,
    category_id: d.category_id,
    category_name: catMap.get(d.category_id) ?? "Unassigned",
    name: d.name,
    description: d.description ?? "",
    price: Number(d.price),
    image_url: d.image_url ?? null,
    is_available: Boolean(d.is_available),
    ingredients: [],
    prep_time_minutes: null,
    tag: null,
  }));

  const specials: DailySpecial[] = !specRes.error
    ? (specRes.data ?? []).map((s) => ({
        ...s,
        special_price: s.special_price !== null ? Number(s.special_price) : null,
      }))
    : [];

  const tables: RestaurantTable[] = !tabRes.error ? ((tabRes.data ?? []) as RestaurantTable[]) : [];

  return { categories, products, specials, tables };
}

export async function saveCategory(
  input: Omit<Category, "id" | "slug"> & { id?: string; slug?: string },
): Promise<Category> {
  const client = requireSupabase();
  const payload = {
    name: input.name.trim(),
    position: input.position,
  };

  if (input.id) {
    const { data, error } = await client
      .from("categories")
      .update(payload)
      .eq("id", input.id)
      .select("id, name, position")
      .single();
    if (error) throw new Error(error.message);
    return {
      id: data.id,
      name: data.name,
      slug: slugify(data.name),
      icon: inferCategoryIcon(data.name),
      image_url: null,
      position: data.position ?? 0,
      is_active: true,
    };
  }

  const { data, error } = await client
    .from("categories")
    .insert(payload)
    .select("id, name, position")
    .single();
  if (error) throw new Error(error.message);
  return {
    id: data.id,
    name: data.name,
    slug: slugify(data.name),
    icon: inferCategoryIcon(data.name),
    image_url: null,
    position: data.position ?? 0,
    is_active: true,
  };
}

export async function deleteCategory(id: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from("categories").delete().eq("id", id);
  if (error) {
    if (error.message.toLowerCase().includes("foreign key") || error.code === "23503") {
      throw new Error("Cannot delete this category because it still contains dishes.");
    }
    throw new Error(error.message);
  }
}

export async function uploadProductImage(file: File): Promise<string> {
  const client = requireSupabase();
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `dishes/${createUuid()}.${ext}`;

  const { error } = await client.storage.from("product-images").upload(path, file, {
    cacheControl: "3600",
    upsert: false,
  });
  if (error) throw new Error(error.message);

  const { data } = client.storage.from("product-images").getPublicUrl(path);
  return data.publicUrl;
}

export async function saveProduct(
  input: Omit<Product, "id" | "category_name"> & { id?: string },
): Promise<Product> {
  const client = requireSupabase();
  const payload = {
    category_id: input.category_id,
    name: input.name.trim(),
    description: input.description.trim(),
    price: input.price,
    image_url: input.image_url || null,
    is_available: input.is_available,
  };

  if (input.id) {
    const { data, error } = await client
      .from("dishes")
      .update(payload)
      .eq("id", input.id)
      .select("id, category_id, name, description, price, image_url, is_available")
      .single();
    if (error) throw new Error(error.message);
    return {
      ...data,
      description: data.description ?? "",
      price: Number(data.price),
      ingredients: [],
      prep_time_minutes: null,
      tag: null,
    };
  }

  const { data, error } = await client
    .from("dishes")
    .insert(payload)
    .select("id, category_id, name, description, price, image_url, is_available")
    .single();
  if (error) throw new Error(error.message);
  return {
    ...data,
    description: data.description ?? "",
    price: Number(data.price),
    ingredients: [],
    prep_time_minutes: null,
    tag: null,
  };
}

export async function deleteProduct(id: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from("dishes").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function saveDailySpecial(input: {
  id?: string;
  product_id: string;
  title: string;
  description: string;
  special_price: number | null;
  is_active: boolean;
}): Promise<void> {
  const client = requireSupabase();

  if (input.is_active) {
    await client
      .from("daily_specials")
      .update({ is_active: false })
      .neq("id", input.id ?? "");
  }

  const payload = {
    product_id: input.product_id,
    title: input.title.trim() || null,
    description: input.description.trim() || null,
    special_price: input.special_price,
    is_active: input.is_active,
  };

  if (input.id) {
    const { error } = await client.from("daily_specials").update(payload).eq("id", input.id);
    if (error) throw new Error(error.message);
    return;
  }

  const { error } = await client.from("daily_specials").insert(payload);
  if (error) throw new Error(error.message);
}

export async function saveTable(input: {
  id?: string;
  table_number: number;
  label?: string;
  is_active: boolean;
}): Promise<RestaurantTable> {
  const client = requireSupabase();
  const payload = {
    table_number: input.table_number,
    label: input.label?.trim() || `Table ${input.table_number}`,
    qr_code_path: `/menu?table=${input.table_number}`,
    is_active: input.is_active,
  };

  if (input.id) {
    const { data, error } = await client
      .from("tables")
      .update(payload)
      .eq("id", input.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as RestaurantTable;
  }

  const { data, error } = await client.from("tables").insert(payload).select().single();
  if (error) throw new Error(error.message);
  return data as RestaurantTable;
}

export async function deleteTable(id: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from("tables").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
