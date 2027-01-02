import { useState } from "react";

/** Annulation en deux temps, pour éviter un clic malheureux. */
export function CancelButton({ disabled, onCancel }: { disabled: boolean; onCancel: () => void }) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <button
        type="button"
        className="btn btn-quiet"
        disabled={disabled}
        onClick={() => setAsking(true)}
      >
        Annuler
      </button>
    );
  }

  return (
    <div className="ask" role="group" aria-label="Confirmer l’annulation">
      <span>Annuler cette commande ?</span>
      <button type="button" className="btn btn-danger" disabled={disabled} onClick={onCancel}>
        Oui, annuler
      </button>
      <button type="button" className="btn btn-quiet" onClick={() => setAsking(false)}>
        Non
      </button>
    </div>
  );
}
