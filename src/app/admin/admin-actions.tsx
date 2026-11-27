
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export function DashboardClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const update = () => setNow(new Date());

    update();
    const interval = window.setInterval(update, 1000);

    return () => window.clearInterval(interval);
  }, []);

  if (!now) {
    return (
      <div className="dashboard-clock">
        <span>Chargement de l'heure...</span>
      </div>
    );
  }

  return (
    <div className="dashboard-clock">
      <span className="clock-label">DATE ET HEURE</span>
      <strong>
        {now.toLocaleTimeString("fr-FR", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })}
      </strong>
      <span className="clock-date">
        {now.toLocaleDateString("fr-FR", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })}
      </span>
    </div>
  );
}

export function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    if (loading) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/deconnexion", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("La déconnexion a échoué.");
      }

      router.replace("/admin/connexion");
      router.refresh();
    } catch {
      setError("Impossible de se déconnecter. Réessaie.");
      setLoading(false);
    }
  }

  return (
    <div className="logout-container">
      <button
        type="button"
        className="logout-button"
        onClick={handleLogout}
        disabled={loading}
      >
        <span aria-hidden="true">↪</span>
        {loading ? "Déconnexion..." : "Se déconnecter"}
      </button>

      {error && <p role="alert" className="admin-error">{error}</p>}
    </div>
  );
}
