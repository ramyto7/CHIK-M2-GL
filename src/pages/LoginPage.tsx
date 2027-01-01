import { useState, type FormEvent } from "react";
import { useAuth } from "../contexts/AuthContext";

export function LoginPage() {
  const { signIn, resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      await signIn(email.trim(), password);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Connexion impossible.");
    } finally {
      setLoading(false);
    }
  };

  const recover = async () => {
    if (!email.trim()) {
      setError("Saisissez votre adresse email pour recevoir le lien de récupération.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await resetPassword(email.trim());
      setMessage("Un lien de récupération a été envoyé par email.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Envoi impossible.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-card" aria-label="Connexion administrateur">
        <div className="brand brand--login">
          <div className="brand-mark">C<span>19</span></div>
          <div className="brand-copy"><strong>CHIK <span>19</span></strong><small>GESTION RESTAURANT</small></div>
        </div>
        <h1>Connexion administrateur</h1>
        <p>Accédez à l’espace de gestion de votre restaurant.</p>
        <form onSubmit={submit}>
          <label>Email
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" />
          </label>
          <label>Mot de passe
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" />
          </label>
          {error && <div className="form-error" role="alert">{error}</div>}
          {message && <div className="form-success" role="status">{message}</div>}
          <button className="button button--primary login-submit" type="submit" disabled={loading}>
            {loading ? "Connexion..." : "Se connecter"}
          </button>
          <button className="text-button login-recover" type="button" onClick={recover} disabled={loading}>
            Mot de passe oublié ?
          </button>
        </form>
      </section>
    </main>
  );
}
