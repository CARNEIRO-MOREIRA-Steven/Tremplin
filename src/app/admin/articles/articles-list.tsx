
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AdminArticle } from "./types";
import HeaderAdmin from "../HeaderAdmin";

type Filter = "all" | "published" | "draft";

function formatDate(value: string | Date | null) {
  if (!value) return "Non publiée";

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) return "Date indisponible";

  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export default function ArticlesList({
  articles,
}: {
  articles: AdminArticle[];
}) {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [loadingArticleId, setLoadingArticleId] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  const counts = useMemo(
    () => ({
      all: articles.length,
      published: articles.filter((a) => a.status === "published").length,
      draft: articles.filter((a) => a.status === "draft").length,
    }),
    [articles]
  );

  const filteredArticles = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("fr");

    return articles.filter((article) => {
      const matchesFilter =
        filter === "all" || article.status === filter;

      const matchesSearch =
        !term ||
        [
          article.title,
          article.slug,
          article.excerpt ?? "",
          article.category ?? "",
        ].some((value) => value.toLocaleLowerCase("fr").includes(term));

      return matchesFilter && matchesSearch;
    });
  }, [articles, filter, search]);

  async function handleStatusChange(article: AdminArticle) {
    const nextStatus =
      article.status === "published" ? "draft" : "published";

    if (
      nextStatus === "draft" &&
      !window.confirm(
        `Voulez-vous vraiment dépublier l'article « ${article.title} » ?`
      )
    ) {
      return;
    }

    setLoadingArticleId(article.id);
    setErrorMessage("");

    try {
      const response = await fetch(
        `/api/admin/articles/${article.id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Impossible de modifier le statut de l'article."
        );
      }

      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Une erreur est survenue."
      );
    } finally {
      setLoadingArticleId(null);
    }
  }

  async function handleDelete(article: AdminArticle) {
    const confirmed = window.confirm(
      `Voulez-vous vraiment supprimer définitivement l'article « ${article.title} » ? Cette action est irréversible.`
    );

    if (!confirmed) return;

    setLoadingArticleId(article.id);
    setErrorMessage("");

    try {
      const response = await fetch(
        `/api/admin/articles/${article.id}/data`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Impossible de supprimer cet article."
        );
      }

      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Une erreur est survenue."
      );
    } finally {
      setLoadingArticleId(null);
    }
  }

  return (
    <main className="articles-page">
      <HeaderAdmin />

      <section className="articles-main">
        <div className="articles-heading">
          <div>
            <span className="articles-eyebrow">
              ESPACE D'ADMINISTRATION
            </span>
            <h1>Mes articles</h1>
            <p>
              Retrouvez et recherchez tous les contenus du blog Tremplin.
            </p>
          </div>

          <div className="articles-total">
            <span>Total des articles</span>
            <strong>{articles.length}</strong>
          </div>
        </div>

        <div className="articles-summary">
          <button
            type="button"
            className={`article-summary-card ${filter === "all" ? "is-active" : ""}`}
            onClick={() => setFilter("all")}
          >
            <span className="summary-card-icon summary-blue">▤</span>
            <span className="summary-card-label">Tous les articles</span>
            <strong>{counts.all}</strong>
          </button>

          <button
            type="button"
            className={`article-summary-card ${filter === "published" ? "is-active" : ""}`}
            onClick={() => setFilter("published")}
          >
            <span className="summary-card-icon summary-green">✓</span>
            <span className="summary-card-label">Publiés</span>
            <strong>{counts.published}</strong>
          </button>

          <button
            type="button"
            className={`article-summary-card ${filter === "draft" ? "is-active" : ""}`}
            onClick={() => setFilter("draft")}
          >
            <span className="summary-card-icon summary-orange">✎</span>
            <span className="summary-card-label">Brouillons</span>
            <strong>{counts.draft}</strong>
          </button>
        </div>

        <section className="articles-panel">
          <div className="articles-panel-heading">
            <div>
              <h2>Liste des contenus</h2>
              <p>
                {filteredArticles.length} résultat
                {filteredArticles.length !== 1 ? "s" : ""}
              </p>
            </div>

            <label className="articles-search">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Rechercher un article..."
                aria-label="Rechercher un article"
              />
            </label>
          </div>

          <div className="articles-filter-tabs">
            {(
              [
                ["all", "Tous"],
                ["published", "Publiés"],
                ["draft", "Brouillons"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={filter === value ? "is-active" : ""}
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>

          {errorMessage && (
            <p role="alert" className="articles-error">
              {errorMessage}
            </p>
          )}

          {filteredArticles.length === 0 ? (
            <div className="articles-empty">
              <span className="articles-empty-icon">▤</span>
              <h3>
                {articles.length === 0
                  ? "Aucun article pour le moment"
                  : "Aucun résultat"}
              </h3>
              <p>
                {articles.length === 0
                  ? "Les articles enregistrés apparaîtront ici."
                  : "Essaie un autre terme de recherche ou un autre filtre."}
              </p>

              {articles.length === 0 && (
                <Link
                  href="/admin/articles/nouveau"
                  className="articles-create-button"
                >
                  Créer un article
                </Link>
              )}
            </div>
          ) : (
            <div className="articles-table-wrap">
              <table className="articles-table">
                <thead>
                  <tr>
                    <th>Article</th>
                    <th>Catégorie</th>
                    <th>Statut</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredArticles.map((article) => {
                    const isLoading = loadingArticleId === article.id;

                    return (
                      <tr key={article.id}>
                        <td>
                          <div className="article-title-cell">
                            <strong>{article.title}</strong>
                            <span>
                              {article.excerpt || `/${article.slug}`}
                            </span>
                          </div>
                        </td>

                        <td>
                          <span className="article-category">
                            {article.category || "Sans catégorie"}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`article-status ${
                              article.status === "published"
                                ? "status-published"
                                : "status-draft"
                            }`}
                          >
                            <span className="status-dot" />
                            {article.status === "published"
                              ? "Publié"
                              : "Brouillon"}
                          </span>
                        </td>

                        <td>
                          <div className="article-date-cell">
                            <strong>
                              {formatDate(
                                article.status === "published"
                                  ? article.published_at ?? article.created_at
                                  : article.updated_at
                              )}
                            </strong>
                            <span>
                              {article.status === "published"
                                ? "Publication"
                                : "Dernière modification"}
                            </span>
                          </div>
                        </td>

                        <td>
                          <div className="article-actions">
                            <Link
                              href={`/admin/articles/${article.id}/modifier`}
                              className="article-action-button article-action-edit"
                              aria-label={`Modifier ${article.title}`}
                              title="Modifier"
                            >
                              ✎
                              <span>Modifier</span>
                            </Link>

                            <button
                              type="button"
                              className={`article-action-button ${
                                article.status === "published"
                                  ? "article-action-unpublish"
                                  : "article-action-publish"
                              }`}
                              disabled={isLoading}
                              onClick={() => handleStatusChange(article)}
                            >
                              {isLoading
                                ? "..."
                                : article.status === "published"
                                  ? "Dépublier"
                                  : "Publier"}
                            </button>

                            <button
                              type="button"
                              className="article-action-button article-action-delete"
                              disabled={isLoading}
                              onClick={() => handleDelete(article)}
                              aria-label={`Supprimer ${article.title}`}
                              title="Supprimer"
                            >
                              <span aria-hidden="true">×</span>
                              <span>Supprimer</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="articles-footer">
          <span>Tremplin · Gestion du blog</span>
          <Link href="/admin">Retour à l'administration →</Link>
        </footer>
      </section>
    </main>
  );
}
