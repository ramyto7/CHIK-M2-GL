import { useState, type FormEvent } from "react";
import { useAuth } from "../contexts/AuthContext";
import "./login.css";

function loginError(caught: unknown) {
  const message = caught instanceof Error ? caught.message : "";
  if (/invalid login credentials/i.test(message)) return "Email ou mot de passe incorrect.";
  if (/email not confirmed/i.test(message)) return "Ce compte n’a pas encore été confirmé.";
  if (/fetch|network/i.test(message)) return "Connexion impossible. Vérifiez le réseau.";
  return message || "Connexion impossible.";
}

export function LoginPage() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signIn(email.trim(), password);
    } catch (caught) {
      setError(loginError(caught));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-card" aria-label="Connexion du personnel">
        <div className="login-brand">
          <span className="login-mark">
            C<small>19</small>
          </span>
          <strong>CHIK 19</strong>
        </div>
        <h1>Connexion du personnel</h1>
        <p>Votre écran s’ouvre selon votre rôle : serveur, cuisine, caisse ou gestion.</p>
        <form onSubmit={submit}>
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
            />
          </label>
          <label>
            Mot de passe
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              autoComplete="current-password"
            />
          </label>
          {error && (
            <div className="login-error" role="alert">
              {error}
            </div>
          )}
          <button className="login-submit" type="submit" disabled={loading}>
            {loading ? "Connexion…" : "Se connecter"}
          </button>
        </form>
      </section>
    </main>
  );
}
