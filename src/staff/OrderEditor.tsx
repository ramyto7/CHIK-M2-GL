import { useEffect, useState } from "react";
import { getDishes } from "../services/adminService";
import type { Dish, Order } from "../types/database";
import { formatDa } from "./labels";
import { errorText, updateOrder } from "./orderService";

type Line = {
  key: string;
  dishId: string | null;
  name: string;
  quantity: number;
  note: string;
};

/** Modification d'une commande pas encore confirmée : plats, quantités, table. */
export function OrderEditor({
  order,
  onClose,
  onSaved,
}: {
  order: Order;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [dishes, setDishes] = useState<Dish[] | null>(null);
  const [table, setTable] = useState(String(order.table_number));
  const [lines, setLines] = useState<Line[]>(() =>
    (order.order_items ?? []).map((item) => ({
      key: item.id,
      dishId: item.dish_id,
      name: item.dish_name,
      quantity: item.quantity,
      note: item.note ?? "",
    })),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getDishes()
      .then(setDishes)
      .catch((caught: unknown) => setError(errorText(caught)));
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const dishOf = (line: Line) => dishes?.find((dish) => dish.id === line.dishId);
  const isSoldOut = (line: Line) => dishes !== null && !dishOf(line)?.is_available;

  const change = (key: string, patch: Partial<Line>) =>
    setLines((list) => list.map((line) => (line.key === key ? { ...line, ...patch } : line)));

  const addDish = (dishId: string) => {
    const dish = dishes?.find((item) => item.id === dishId);
    if (!dish) return;
    setLines((list) => [
      ...list,
      { key: `${dishId}-${Date.now()}`, dishId, name: dish.name, quantity: 1, note: "" },
    ]);
  };

  const tableNumber = Number(table);
  const tableOk = Number.isInteger(tableNumber) && tableNumber >= 1 && tableNumber <= 100;
  const hasSoldOut = lines.some(isSoldOut);
  const total = lines.reduce(
    (sum, line) => sum + Number(dishOf(line)?.price ?? 0) * line.quantity,
    0,
  );
  const canSave = dishes !== null && lines.length > 0 && tableOk && !hasSoldOut && !saving;

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      await updateOrder(
        order.id,
        tableNumber,
        lines.flatMap((line) =>
          line.dishId
            ? [{ dish_id: line.dishId, quantity: line.quantity, note: line.note.trim() || null }]
            : [],
        ),
      );
      onSaved();
    } catch (caught) {
      setError(errorText(caught));
      setSaving(false);
    }
  };

  const available = (dishes ?? []).filter((dish) => dish.is_available);
  const groups = [...new Set(available.map((dish) => dish.categories?.name ?? "Autres"))].sort();

  return (
    <div className="overlay" onMouseDown={onClose}>
      <section
        className="editor"
        role="dialog"
        aria-modal="true"
        aria-label={`Modifier la commande ${order.order_number}`}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <h2>Modifier la commande n° {order.order_number}</h2>

        <label className="field field-table">
          Table
          <input
            type="number"
            min={1}
            max={100}
            inputMode="numeric"
            value={table}
            onChange={(event) => setTable(event.target.value)}
          />
        </label>
        {!tableOk && <p className="hint-error">Le numéro de table va de 1 à 100.</p>}

        <ul className="edit-lines">
          {lines.map((line) => (
            <li key={line.key} className={isSoldOut(line) ? "sold-out" : undefined}>
              <div className="edit-head">
                <strong>{line.name}</strong>
                <button
                  type="button"
                  className="btn btn-quiet btn-small"
                  onClick={() => setLines((list) => list.filter((item) => item.key !== line.key))}
                  aria-label={`Retirer ${line.name}`}
                >
                  Retirer
                </button>
              </div>
              {isSoldOut(line) ? (
                <p className="hint-error">Ce plat est épuisé : retirez-le pour enregistrer.</p>
              ) : (
                <div className="edit-row">
                  <div className="stepper">
                    <button
                      type="button"
                      aria-label={`Moins de ${line.name}`}
                      disabled={line.quantity <= 1}
                      onClick={() => change(line.key, { quantity: line.quantity - 1 })}
                    >
                      −
                    </button>
                    <output>{line.quantity}</output>
                    <button
                      type="button"
                      aria-label={`Plus de ${line.name}`}
                      disabled={line.quantity >= 50}
                      onClick={() => change(line.key, { quantity: line.quantity + 1 })}
                    >
                      +
                    </button>
                  </div>
                  <input
                    aria-label={`Remarque pour ${line.name}`}
                    placeholder="Remarque"
                    maxLength={200}
                    value={line.note}
                    onChange={(event) => change(line.key, { note: event.target.value })}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
        {lines.length === 0 && (
          <p className="hint-error">Ajoutez au moins un plat, ou annulez la commande.</p>
        )}

        <label className="field">
          Ajouter un plat
          <select
            value=""
            disabled={dishes === null}
            onChange={(event) => addDish(event.target.value)}
          >
            <option value="">{dishes === null ? "Chargement…" : "Choisir un plat"}</option>
            {groups.map((group) => (
              <optgroup key={group} label={group}>
                {available
                  .filter((dish) => (dish.categories?.name ?? "Autres") === group)
                  .map((dish) => (
                    <option key={dish.id} value={dish.id}>
                      {dish.name} ({formatDa(Number(dish.price))})
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>

        <p className="order-total">
          <span>Nouveau total</span>
          <strong>{formatDa(total)}</strong>
        </p>
        {error && (
          <p className="alert" role="alert">
            {error}
          </p>
        )}
        <div className="actions">
          <button type="button" className="btn btn-quiet" onClick={onClose}>
            Fermer
          </button>
          <button
            type="button"
            className="btn btn-main"
            disabled={!canSave}
            onClick={() => void save()}
          >
            {saving ? "Enregistrement…" : "Enregistrer"}
          </button>
        </div>
      </section>
    </div>
  );
}
