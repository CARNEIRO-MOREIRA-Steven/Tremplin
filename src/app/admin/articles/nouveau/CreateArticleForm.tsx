
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ContentBlock } from "@/lib/articles";
import ArticleEditor from "./ArticleEditor";
import ArticlePreview from "./ArticlePreview";
import ArticleImageUpload from "./ArticleImageUpload";

export interface ArticleFormData {
  title: string;
  slug: string;
  subtitle: string;
  excerpt: string;
  category: string;
  image: string;
  metaTitle: string;
  metaDescription: string;
  readingTime: string;
  imageMobile: string;
}

interface InitialArticle extends ArticleFormData {
  id: number;
  content: ContentBlock[];
  status: "draft" | "published";
}

interface CreateArticleFormProps {
  initialArticle?: InitialArticle;
  articleId?: number;
}

const initialData: ArticleFormData = {
  title: "",
  slug: "",
  subtitle: "",
  excerpt: "",
  category: "",
  image: "",
  metaTitle: "",
  metaDescription: "",
  readingTime: "",
  imageMobile: "",
};

export default function CreateArticleForm({
  initialArticle,
  articleId,
}: CreateArticleFormProps) {
  const router = useRouter();
  const isEditing = Boolean(articleId);

  const [form, setForm] = useState<ArticleFormData>(() => ({
    ...initialData,
    ...(initialArticle ?? {}),
  }));

  const [blocks, setBlocks] = useState<ContentBlock[]>(
    initialArticle?.content ?? [{ type: "paragraph", text: "" }]
  );

  const [showPreview, setShowPreview] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  function updateField<K extends keyof ArticleFormData>(
    field: K,
    value: ArticleFormData[K]
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function resetForm() {
    if (!window.confirm("Réinitialiser entièrement cet article ?")) return;

    setForm({
      ...initialData,
      ...(initialArticle ?? {}),
    });

    setBlocks(
      initialArticle?.content ?? [{ type: "paragraph", text: "" }]
    );

    setSaveMessage("");
    setSaveError("");
  }

  async function saveArticle(status: "draft" | "published") {
    setSaveMessage("");
    setSaveError("");

    if (!form.title.trim()) {
      setSaveError("Veuillez renseigner le titre de l'article.");
      return;
    }

    if (!form.slug.trim()) {
      setSaveError("Veuillez renseigner le slug de l'article.");
      return;
    }

    if (!form.image.trim()) {
      setSaveError("Veuillez ajouter une image de couverture ordinateur.");
      return;
    }

    setIsSaving(true);

    try {
      const response = await fetch(
        isEditing
          ? `/api/admin/articles/${articleId}/data`
          : "/api/admin/articles/create",
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...form,
            content: blocks,
            status,
          }),
        }
      );

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          result?.error ||
            "Une erreur est survenue lors de l'enregistrement."
        );
      }

      setSaveMessage(
        isEditing
          ? "Article modifié avec succès."
          : status === "published"
            ? "Article publié avec succès."
            : "Article enregistré en brouillon."
      );

      if (isEditing) {
        router.refresh();
      }
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : "Impossible d'enregistrer l'article."
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="article-builder">
      <header className="article-builder__header">
        <div>
          <span className="article-builder__eyebrow">
            ADMINISTRATION / BLOG
          </span>

          <h1>{isEditing ? "Modifier un article" : "Créer un article"}</h1>

          <p>
            {isEditing
              ? "Modifiez et mettez à jour votre article."
              : "Rédigez, structurez et optimisez votre prochain article."}
          </p>
        </div>

        <div className="article-builder__header-actions">
          <button
            type="button"
            className="article-btn article-btn--secondary"
            onClick={resetForm}
            disabled={isSaving}
          >
            Réinitialiser
          </button>

          <span className="article-status">
            <span />
            {isEditing
              ? initialArticle?.status === "published"
                ? "Article publié"
                : "Brouillon"
              : "Brouillon local"}
          </span>
        </div>
      </header>

      <div className="article-builder__toolbar">
        <div>
          <span className="article-builder__toolbar-label">
            ÉDITEUR D'ARTICLE
          </span>
        </div>

        <button
          type="button"
          className="article-btn article-btn--secondary"
          onClick={() => setShowPreview((value) => !value)}
        >
          {showPreview ? "Masquer l'aperçu" : "Afficher l'aperçu"}
        </button>
      </div>

      <div
        className={`article-builder__layout ${
          showPreview ? "" : "article-builder__layout--single"
        }`}
      >
        <div className="article-builder__main">
          <section className="article-panel">
            <div className="article-panel__heading">
              <div>
                <span className="article-section-number">01</span>
                <h2>Informations générales</h2>
              </div>
            </div>

            <div className="article-form-grid">
              <div className="article-field article-field--full">
                <label htmlFor="article-title">
                  Titre de l'article *
                </label>

                <input
                  id="article-title"
                  type="text"
                  placeholder="Ex : Comment développer sa visibilité..."
                  value={form.title}
                  onChange={(e) => updateField("title", e.target.value)}
                />
              </div>

              <div className="article-field article-field--full">
                <label htmlFor="article-slug">Slug URL *</label>

                <div className="article-slug-input">
                  <span>/blog/</span>

                  <input
                    id="article-slug"
                    type="text"
                    placeholder="mon-article"
                    value={form.slug}
                    onChange={(e) => updateField("slug", e.target.value)}
                  />
                </div>

                <small>
                  Saisie entièrement manuelle. Le titre ne modifie jamais
                  ce champ.
                </small>
              </div>

              <div className="article-field article-field--full">
                <label htmlFor="article-subtitle">Sous-titre</label>

                <input
                  id="article-subtitle"
                  type="text"
                  placeholder="Une phrase pour présenter votre sujet..."
                  value={form.subtitle}
                  onChange={(e) => updateField("subtitle", e.target.value)}
                />
              </div>

              <div className="article-field article-field--full">
                <label htmlFor="article-excerpt">Extrait</label>

                <textarea
                  id="article-excerpt"
                  rows={3}
                  placeholder="Une courte présentation de votre article..."
                  value={form.excerpt}
                  onChange={(e) => updateField("excerpt", e.target.value)}
                />
              </div>

              <div className="article-field">
                <label htmlFor="article-category">Catégorie</label>

                <input
                  id="article-category"
                  type="text"
                  placeholder="Ex : Stratégie"
                  value={form.category}
                  onChange={(e) => updateField("category", e.target.value)}
                />
              </div>

              <div className="article-field">
                <label htmlFor="article-reading">Temps de lecture</label>

                <input
                  id="article-reading"
                  type="text"
                  placeholder="Ex : 5 min"
                  value={form.readingTime}
                  onChange={(e) => updateField("readingTime", e.target.value)}
                />
              </div>

              <div className="article-field article-field--full">
                <h3>Images de couverture</h3>

                <p>
                  Sélectionnez une image adaptée aux écrans ordinateur
                  et une autre adaptée aux mobiles.
                </p>

                <div className="article-image-upload-grid">
                  <ArticleImageUpload
                    label="Image ordinateur"
                    value={form.image}
                    onChange={(url) => updateField("image", url)}
                  />

                  <ArticleImageUpload
                    label="Image mobile"
                    value={form.imageMobile}
                    onChange={(url) => updateField("imageMobile", url)}
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="article-panel">
            <div className="article-panel__heading">
              <div>
                <span className="article-section-number">02</span>
                <h2>Contenu de l'article</h2>
              </div>

              <span className="article-block-count">
                {blocks.length} bloc(s)
              </span>
            </div>

            <ArticleEditor blocks={blocks} onChange={setBlocks} />
          </section>

          <section className="article-panel">
            <div className="article-panel__heading">
              <div>
                <span className="article-section-number">03</span>
                <h2>Référencement SEO</h2>
              </div>
            </div>

            <div className="article-form-grid">
              <div className="article-field article-field--full">
                <label htmlFor="article-meta-title">Meta title</label>

                <input
                  id="article-meta-title"
                  type="text"
                  maxLength={255}
                  placeholder="Titre affiché dans Google..."
                  value={form.metaTitle}
                  onChange={(e) => updateField("metaTitle", e.target.value)}
                />

                <small>{form.metaTitle.length}/255 caractères</small>
              </div>

              <div className="article-field article-field--full">
                <label htmlFor="article-meta-description">
                  Meta description
                </label>

                <textarea
                  id="article-meta-description"
                  rows={3}
                  maxLength={320}
                  placeholder="Description destinée aux moteurs de recherche..."
                  value={form.metaDescription}
                  onChange={(e) =>
                    updateField("metaDescription", e.target.value)
                  }
                />

                <small>
                  {form.metaDescription.length}/320 caractères
                </small>
              </div>
            </div>
          </section>
        </div>

        {showPreview && (
          <aside className="article-builder__preview">
            <ArticlePreview form={form} blocks={blocks} />
          </aside>
        )}
      </div>

      <footer className="article-builder__footer">
        <div
          className="article-builder__save-feedback"
          role="status"
          aria-live="polite"
        >
          {saveMessage && <p>{saveMessage}</p>}
          {saveError && <p>{saveError}</p>}

          {!saveMessage && !saveError && (
            <span>
              {isEditing
                ? "Enregistrez les modifications de votre article."
                : "Enregistrez votre article en brouillon ou publiez-le directement."}
            </span>
          )}
        </div>

        <div className="article-builder__save-actions">
          <button
            type="button"
            className="article-btn article-btn--secondary"
            onClick={() => saveArticle("draft")}
            disabled={isSaving}
          >
            {isSaving
              ? "Enregistrement..."
              : isEditing
                ? "Enregistrer les modifications"
                : "Enregistrer en brouillon"}
          </button>

          <button
            type="button"
            className="article-btn article-btn--primary"
            onClick={() => saveArticle("published")}
            disabled={isSaving}
          >
            {isSaving
              ? "Enregistrement..."
              : isEditing
                ? "Enregistrer et publier"
                : "Publier l'article"}
          </button>
        </div>
      </footer>
    </div>
  );
}
