import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
<<<<<<< HEAD
import { AuthProvider } from "./contexts/AuthContext";
import "./index.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Élément racine #root introuvable.");
}

createRoot(rootElement).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
=======
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
>>>>>>> origin/main
  </StrictMode>,
);
