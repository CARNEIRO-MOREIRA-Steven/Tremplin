
"use client";

import { useEffect, useState } from "react";
import HeaderAdmin from "../../HeaderAdmin";
import CreateArticleForm from "./CreateArticleForm";

interface ArticleData {
  id: number;
  title: string;
  slug: string;
  subtitle: string;
  excerpt: string;
  category: string;
  image: string;
  imageMobile: string;
  metaTitle: string;
  metaDescription: string;
  readingTime: string;
  content: {
    type: "paragraph" | "heading2" | "heading3" | "heading4" | "list";
    text?: string;
    items?: string[];
  }[];
  status: "draft" | "published";
}

export default function EditArticle({ articleId }: { articleId: number }) {
  const [article, setArticle] = useState<ArticleData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadArticle() {
      try {
        const response = await fetch(
          `/api/admin/articles/${articleId}/data`
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result?.error || "Impossible de charger l'article.");
        }

        setArticle(result.article);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Une erreur est survenue."
        );
      }
    }

    loadArticle();
  }, [articleId]);

  return (
    <section className="admin-article">
      <HeaderAdmin />

      {!article && !error && <p>Chargement de l'article...</p>}

      {error && <p role="alert">{error}</p>}

      {article && (
        <CreateArticleForm
          initialArticle={article}
          articleId={article.id}
        />
      )}
    </section>
  );
}
