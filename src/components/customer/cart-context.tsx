import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { z } from "zod";
import { cartItemSchema, type CartItem } from "@/lib/ordering";

const CART_STORAGE_KEY = "chik_customer_cart_v2";

type CartContextValue = {
  items: CartItem[];
  add: (productId: string) => void;
  update: (productId: string, patch: Partial<CartItem>) => void;
  remove: (productId: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function loadStoredCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = z.array(cartItemSchema).safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

function clampQuantity(qty: number): number {
  if (!Number.isFinite(qty)) return 1;
  return Math.max(1, Math.min(Math.trunc(qty), 99));
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadStoredCart);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota or private-browsing errors
    }
  }, [items]);

  const add = useCallback((productId: string) => {
    if (!productId) return;
    setItems((prev) =>
      prev.some((i) => i.productId === productId)
        ? prev.map((i) =>
            i.productId === productId ? { ...i, quantity: clampQuantity(i.quantity + 1) } : i,
          )
        : [...prev, { productId, quantity: 1, remark: "" }],
    );
  }, []);

  const update = useCallback((productId: string, patch: Partial<CartItem>) => {
    setItems((prev) =>
      prev.map((i) => {
        if (i.productId !== productId) return i;
        return {
          ...i,
          ...patch,
          quantity: clampQuantity(patch.quantity ?? i.quantity),
          remark: (patch.remark ?? i.remark).slice(0, 200),
        };
      }),
    );
  }, []);

  const remove = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clear = useCallback(() => {
    setItems([]);
  }, []);

  const value = useMemo(
    () => ({ items, add, update, remove, clear }),
    [items, add, update, remove, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("Cart provider missing");
  return value;
}
