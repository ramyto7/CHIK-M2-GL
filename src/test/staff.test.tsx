import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { Order, Staff } from "@/types/database";

const { rpc, db, auth } = vi.hoisted(() => ({
  rpc: vi.fn(),
  db: { orders: [] as unknown[], dishes: [] as unknown[] },
  auth: { staff: null as unknown, session: {} as unknown },
}));

// Faux client Supabase : chaque requête renvoie la table demandée.
vi.mock("@/lib/supabaseStaff", () => {
  const query = (table: "orders" | "dishes") => {
    const builder: Record<string, unknown> = {
      then: (resolve: (value: unknown) => void) => resolve({ data: db[table], error: null }),
    };
    for (const method of ["select", "in", "or", "order", "limit"]) builder[method] = () => builder;
    return builder;
  };
  const channel = { on: () => channel, subscribe: () => channel };
  return {
    supabase: { from: query, rpc, channel: () => channel, removeChannel: vi.fn() },
  };
});
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ ...auth, loading: false, staffError: false, signOut: vi.fn() }),
}));

import Cuisine from "@/cuisine/Cuisine";
import CaissePage from "@/staff/CaissePage";
import ServeurPage from "@/staff/ServeurPage";
import { StaffGate } from "@/staff/StaffGate";

const makeOrder = (patch: Partial<Order>): Order => ({
  id: "order-1",
  order_number: 7,
  table_number: 4,
  status: "pending",
  note: "Allergie aux arachides",
  total_amount: 850,
  payment_method: null,
  paid_at: null,
  created_at: new Date().toISOString(),
  order_items: [
    {
      id: "item-1",
      order_id: "order-1",
      dish_id: "dish-1",
      dish_name: "Burger poulet",
      unit_price: 650,
      quantity: 1,
      note: "sans oignon",
    },
  ],
  ...patch,
});

const signInAs = (role: Staff["role"]) => {
  auth.staff = { user_id: "u1", full_name: "Test", role };
};

describe("écrans du personnel", () => {
  beforeEach(() => {
    rpc.mockReset();
    rpc.mockResolvedValue({ error: null });
    db.dishes = [
      { id: "dish-1", name: "Burger poulet", price: 650, is_available: true },
      { id: "dish-2", name: "Frites", price: 200, is_available: true },
    ];
  });

  it("serveur : confirme une commande", async () => {
    signInAs("waiter");
    db.orders = [makeOrder({})];
    render(<ServeurPage />);
    expect(await screen.findByText("Table 4")).toBeInTheDocument();
    expect(screen.getByText("sans oignon")).toBeInTheDocument();
    expect(screen.getByText(/Allergie aux arachides/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Confirmer et envoyer/ }));
    await waitFor(() =>
      expect(rpc).toHaveBeenCalledWith("set_order_status", {
        p_order_id: "order-1",
        p_status: "confirmed",
      }),
    );
  });

  it("serveur : explique un stock insuffisant", async () => {
    signInAs("waiter");
    db.orders = [makeOrder({})];
    rpc.mockResolvedValue({ error: { message: "INSUFFICIENT_STOCK" } });
    render(<ServeurPage />);
    fireEvent.click(await screen.findByRole("button", { name: /Confirmer et envoyer/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/Stock insuffisant/);
  });

  it("serveur : modifie les plats et la table", async () => {
    signInAs("waiter");
    db.orders = [makeOrder({})];
    render(<ServeurPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Modifier" }));

    const editor = within(screen.getByRole("dialog"));
    await editor.findByText(/Frites/);
    fireEvent.click(editor.getByLabelText("Plus de Burger poulet"));
    fireEvent.change(editor.getByLabelText("Table"), { target: { value: "9" } });
    fireEvent.change(editor.getByLabelText("Ajouter un plat"), { target: { value: "dish-2" } });
    fireEvent.click(editor.getByRole("button", { name: "Enregistrer" }));

    await waitFor(() =>
      expect(rpc).toHaveBeenCalledWith("update_order", {
        p_order_id: "order-1",
        p_table_number: 9,
        p_items: [
          { dish_id: "dish-1", quantity: 2, note: "sans oignon" },
          { dish_id: "dish-2", quantity: 1, note: null },
        ],
      }),
    );
  });

  it("cuisine : commence une commande confirmée", async () => {
    signInAs("kitchen");
    db.orders = [makeOrder({ status: "confirmed" })];
    render(<Cuisine />);
    fireEvent.click(await screen.findByRole("button", { name: "Commencer" }));
    await waitFor(() =>
      expect(rpc).toHaveBeenCalledWith("set_order_status", {
        p_order_id: "order-1",
        p_status: "preparing",
      }),
    );
  });

  it("caisse : encaisse en espèces, en deux temps", async () => {
    signInAs("cashier");
    db.orders = [makeOrder({ status: "ready" })];
    render(<CaissePage />);
    fireEvent.click(await screen.findByRole("button", { name: "Encaisser" }));
    expect(rpc).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Espèces" }));
    await waitFor(() =>
      expect(rpc).toHaveBeenCalledWith("pay_order", { p_order_id: "order-1", p_method: "cash" }),
    );
  });

  it("bloque un écran réservé à un autre rôle", () => {
    signInAs("kitchen");
    render(
      <StaffGate roles={["cashier", "admin"]}>
        <p>Contenu de la caisse</p>
      </StaffGate>,
    );
    expect(screen.queryByText("Contenu de la caisse")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ouvrir mon écran" })).toHaveAttribute(
      "href",
      "/cuisine",
    );
  });
});
