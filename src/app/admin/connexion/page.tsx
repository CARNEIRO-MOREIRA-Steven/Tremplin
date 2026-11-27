
"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import "./form.css";

export default function ConnexionPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (loading) return;

    setLoading(true);

    try {
      const response = await fetch("/api/admin/connexion", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Impossible de se connecter.");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Impossible de contacter le serveur. Réessaie.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="page-form">
      <div className="header-form">
        <h1>Administration</h1>
        <p>Connectez-vous à votre espace.</p>
      </div>

      <form className="form" onSubmit={handleSubmit}>
        <div className="form-content">
          <label htmlFor="email">Adresse e-mail</label>
          <br />
          <input
            id="email"
            name="email"
            type="email"
            placeholder="E-mail"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <br />

          <label htmlFor="password">Mot de passe</label>
          <br />
          <input
            id="password"
            name="password"
            type="password"
            placeholder="Mot de passe"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>

        <div>
          <a href="/admin/mot-de-passe-oublie">
            Mot de passe oublié ?
          </a>
        </div>

        {error && (
          <p role="alert" aria-live="polite">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="little-btn-blue"
          disabled={loading}
        >
          {loading ? "Connexion en cours..." : "Se connecter"}
        </button>
      </form>

      <p>Accès réservé aux administrateurs</p>
    </section>
  );
}
