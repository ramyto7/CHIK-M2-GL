import { supabase } from "../lib/supabase";
import type { Category, DailySale, Dish, Ingredient, Order, OrderStatus, PaymentMethod, StaffRole, StockMovement } from "../types/database";

export async function getCategories() {
  const { data, error } = await supabase.from("categories").select("id,name,position").order("position");
  if (error) throw error;
  return data as Category[];
}

export async function saveCategory(category: { id?: string; name: string; position: number }) {
  const query = category.id
    ? supabase.from("categories").update({ name: category.name, position: category.position }).eq("id", category.id)
    : supabase.from("categories").insert({ name: category.name, position: category.position });
  const { error } = await query;
  if (error) throw error;
}

export async function deleteCategory(id: string) {
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) throw error;
}

export async function getDishes() {
  const { data, error } = await supabase
    .from("dishes")
    .select("id,category_id,name,description,price,image_url,is_available,categories(id,name,position)")
    .order("name");
  if (error) throw error;
  return data as unknown as Dish[];
}

export async function saveDish(dish: Omit<Dish, "categories"> & { id?: string }) {
  const payload = { category_id: dish.category_id, name: dish.name, description: dish.description, price: dish.price, image_url: dish.image_url, is_available: dish.is_available };
  const query = dish.id
    ? supabase.from("dishes").update(payload).eq("id", dish.id)
    : supabase.from("dishes").insert(payload);
  const { error } = await query;
  if (error) throw error;
}

export async function deleteDish(id: string) {
  const { error } = await supabase.from("dishes").delete().eq("id", id);
  if (error) throw error;
}

export async function getIngredients() {
  const { data, error } = await supabase.from("ingredients").select("id,name,unit,stock_qty,alert_threshold,is_low").order("name");
  if (error) throw error;
  return data as Ingredient[];
}

export async function saveStockMovement(ingredientId: string, type: "restock" | "waste", quantity: number) {
  const { error } = await supabase.from("stock_movements").insert({ ingredient_id: ingredientId, type, quantity });
  if (error) throw error;
}

export async function getStockMovements() {
  const { data, error } = await supabase
    .from("stock_movements")
    .select("id,ingredient_id,type,quantity,order_id,created_at,ingredients(name,unit)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return data as unknown as StockMovement[];
}

export async function getOrders() {
  const { data, error } = await supabase
    .from("orders")
    .select("id,order_number,table_number,status,note,total_amount,payment_method,paid_at,created_at,order_items(id,order_id,dish_id,dish_name,unit_price,quantity,note)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return data as Order[];
}

export async function getDailySales() {
  const { data, error } = await supabase
    .from("daily_sales")
    .select("day,paid_orders,revenue")
    .order("day", { ascending: false });
  if (error) throw error;
  return data as DailySale[];
}

export async function setOrderStatus(orderId: string, status: OrderStatus) {
  const { error } = await supabase.rpc("set_order_status", {
    p_order_id: orderId,
    p_status: status,
  });
  if (error) throw error;
}

export async function payOrder(orderId: string, method: PaymentMethod) {
  const { error } = await supabase.rpc("pay_order", {
    p_order_id: orderId,
    p_method: method,
  });
  if (error) throw error;
}

export async function getStaff() {
  const { data, error } = await supabase.from("staff").select("user_id,full_name,role").order("full_name");
  if (error) throw error;
  return data;
}

export async function addStaff(email: string, fullName: string, role: StaffRole) {
  const { error } = await supabase.rpc("add_staff", { p_email: email, p_full_name: fullName, p_role: role });
  if (error) throw error;
}

export async function removeStaff(userId: string) {
  const { error } = await supabase.from("staff").delete().eq("user_id", userId);
  if (error) throw error;
}
