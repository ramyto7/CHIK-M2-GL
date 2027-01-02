import { useEffect, useState } from "react";
import { createQrDataUrl } from "../../lib/qrcode";

/** QR code unique du restaurant : il ouvre la carte, le client saisit sa table. */
export function QrCodeModule() {
  const [address, setAddress] = useState(window.location.origin);
  const [image, setImage] = useState("");

  const url = `${address.trim().replace(/\/+$/, "")}/menu`;
  const valid = /^https?:\/\/[^/\s]+\/menu$/i.test(url);
  const isLocal = /\/\/(localhost|127\.0\.0\.1)/i.test(url);

  useEffect(() => {
    let active = true;
    if (!valid) {
      setImage("");
      return;
    }
    createQrDataUrl(url)
      .then((data) => active && setImage(data))
      .catch(() => active && setImage(""));
    return () => {
      active = false;
    };
  }, [url, valid]);

  return (
    <div className="dashboard-content">
      <div className="page-heading module-heading">
        <div>
          <h1>QR code</h1>
          <p>Un seul QR code pour toutes les tables. Le client indique son numéro de table.</p>
        </div>
      </div>
      <section className="panel qr-panel">
        <label>
          Adresse du site
          <input value={address} onChange={(event) => setAddress(event.target.value)} />
        </label>
        {!valid && <p className="form-error">L’adresse doit commencer par http:// ou https://.</p>}
        {valid && isLocal && (
          <p className="form-error">
            « localhost » ne s’ouvre pas depuis un téléphone. Lancez{" "}
            <code>npm run dev -- --host</code> et copiez ici l’adresse « Network » affichée, ou
            l’adresse du site en ligne.
          </p>
        )}
        {image && (
          <>
            <div className="qr-sheet">
              <strong>CHIK 19</strong>
              <img src={image} alt={`QR code vers ${url}`} width={260} height={260} />
              <span>Scannez pour voir la carte et commander</span>
              <small>{url}</small>
            </div>
            <div className="qr-actions">
              <a className="button button--primary" href={image} download="chik-qr-code.png">
                Télécharger
              </a>
              <button type="button" className="button qr-print" onClick={() => window.print()}>
                Imprimer
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
