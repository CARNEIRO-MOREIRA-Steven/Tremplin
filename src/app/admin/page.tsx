
import { redirect } from "next/navigation";
import pool from "@/lib/db";
import { getAdminSession } from "@/lib/admin-session";
import { DashboardClock, LogoutButton } from "./admin-actions";
import "./admin.css";

import Logo from '../../../public/logo-color.png'

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ArticleStats = {
  total: number;
  published: number;
  drafts: number;
  lastPublishedAt: Date | string | null;
};

function formatDate(value: Date | string | null) {
  if (!value) return "Aucune publication";

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) return "Date indisponible";

  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export default async function AdminPage() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/admin/connexion");
  }

  let stats: ArticleStats | null = null;
  let databaseError = false;

  try {
    const [rows] = await pool.execute(`
      SELECT
        COUNT(*) AS total,
        COALESCE(SUM(status = 'published'), 0) AS published,
        COALESCE(SUM(status = 'draft'), 0) AS drafts,
        MAX(
          CASE
            WHEN status = 'published'
            THEN COALESCE(published_at, created_at)
            ELSE NULL
          END
        ) AS lastPublishedAt
      FROM articles
    `);

    const row = (rows as Array<{
      total: number | string;
      published: number | string;
      drafts: number | string;
      lastPublishedAt: Date | string | null;
    }>)[0];

    stats = {
      total: Number(row.total),
      published: Number(row.published),
      drafts: Number(row.drafts),
      lastPublishedAt: row.lastPublishedAt,
    };
  } catch (error) {
    console.error("Erreur de chargement du tableau de bord :", error);
    databaseError = true;
  }

  return (
    <main className="admin-page">
      <header className="admin-header">
            <img src={Logo.src} alt="" className="logo-admin"/>
        <h2>Espace d'administration</h2>

        <LogoutButton />
      </header>

      <div className="admin-content">
        <div className="admin-welcome">
          <div>
            <span className="admin-eyebrow">TABLEAU DE BORD</span>
            <h1>Bonjour 👋</h1>
            <p>
              Bienvenue dans votre espace d'administration.
              Voici un aperçu de votre activité.
            </p>
          </div>

          <DashboardClock />
        </div>

        <section className="admin-section">
          <div className="section-heading">
            <div>
              <h2>Vue d'ensemble</h2>
              <p>Les chiffres de votre blog en un coup d'œil.</p>
            </div>
          </div>

          {databaseError && (
            <p className="admin-error" role="alert">
              Impossible de récupérer les statistiques. Vérifiez
              la connexion à la base de données.
            </p>
          )}

          <div className="admin-stats-grid">
            <article className="admin-stat-card">
              <div className="stat-icon stat-icon-blue">▤</div>
              <span className="stat-label">Articles au total</span>
              <strong className="stat-value">
                {stats?.total ?? "—"}
              </strong>
              <span className="stat-description">
                Tous les articles du blog
              </span>
            </article>

            <article className="admin-stat-card">
              <div className="stat-icon stat-icon-green">✓</div>
              <span className="stat-label">Articles publiés</span>
              <strong className="stat-value">
                {stats?.published ?? "—"}
              </strong>
              <span className="stat-description">
                Visibles sur le blog
              </span>
            </article>

            <article className="admin-stat-card">
              <div className="stat-icon stat-icon-orange">✎</div>
              <span className="stat-label">Brouillons</span>
              <strong className="stat-value">
                {stats?.drafts ?? "—"}
              </strong>
              <span className="stat-description">
                Articles en préparation
              </span>
            </article>

            <article className="admin-stat-card">
              <div className="stat-icon stat-icon-purple">◷</div>
              <span className="stat-label">Dernière publication</span>
              <strong className="stat-date">
                {stats
                  ? formatDate(stats.lastPublishedAt)
                  : "Indisponible"}
              </strong>
              <span className="stat-description">
                Date de publication la plus récente
              </span>
            </article>
          </div>
        </section>

        <section className="admin-section">
          <div className="section-heading">
            <div>
              <h2>Gestion du blog</h2>
              <p>Accédez rapidement à vos outils de publication.</p>
            </div>
          </div>

          <div className="admin-tools-grid">
            <a href="/admin/articles" className="admin-tool-card">
              <div className="tool-icon">▤</div>
              <div className="tool-content">
                <h3>Mes articles</h3>
                <p>
                  Consultez et gérez les articles publiés et les brouillons.
                </p>
                <span className="tool-link">Gérer les articles →</span>
              </div>
            </a>

            <a
              href="/admin/articles/nouveau"
              className="admin-tool-card"
            >
              <div className="tool-icon">＋</div>
              <div className="tool-content">
                <h3>Nouvel article</h3>
                <p>
                  Préparez un nouvel article pour le blog Tremplin.
                </p>
                <span className="tool-link">Créer un article →</span>
              </div>
            </a>

            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="admin-tool-card"
            >
              <div className="tool-icon">↗</div>
              <div className="tool-content">
                <h3>Voir le site</h3>
                <p>Consultez le site public tel que vos visiteurs le voient.</p>
                <span className="tool-link">Ouvrir le site →</span>
              </div>
            </a>
          </div>
        </section>

        <footer className="admin-footer">
          <span>Tremplin · Administration</span>
          <span>Espace réservé aux administrateurs</span>
        </footer>
      </div>
    </main>
  );
}
