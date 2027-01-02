export interface Staff {
  user_id: string;
  full_name: string;
  role: "admin" | "waiter" | "kitchen" | "cashier";
}

export interface Category {
  id: string;
  name: string;
  position: number;
}

export interface Dish {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  is_available: boolean;
  categories?: Category | null;
}

export interface Ingredient {
  id: string;
  name: string;
  unit: string;
  stock_qty: number;
  alert_threshold: number;
  is_low: boolean;
}

export interface StockMovement {
  id: string;
  ingredient_id: string;
  type: "restock" | "waste" | "order";
  quantity: number;
  order_id: string | null;
  created_at: string;
  ingredients?: Pick<Ingredient, "name" | "unit"> | null;
}

export interface OrderItem {
  id: string;
  order_id: string;
  dish_id: string | null;
  dish_name: string;
  unit_price: number;
  quantity: number;
  note: string | null;
}

export interface Order {
  id: string;
  order_number: number;
  table_number: number;
  status: "pending" | "confirmed" | "preparing" | "ready" | "served" | "cancelled";
  note: string | null;
  total_amount: number;
  payment_method: "cash" | "card" | null;
  paid_at: string | null;
  created_at: string;
  order_items?: OrderItem[];
}
