import { redirect } from "next/navigation";
import pool from "@/lib/db";
import { getAdminSession } from "@/lib/admin-session";
import ArticlesList from "./articles-list";
import type { AdminArticle } from "./types";
import "./articles.css";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function ArticlesPage() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/admin/connexion");
  }

  const [rows] = await pool.execute(`
    SELECT
      id,
      title,
      slug,
      excerpt,
      category,
      status,
      created_at,
      published_at,
      updated_at
    FROM articles
    ORDER BY
      CASE WHEN status = 'published' THEN 0 ELSE 1 END,
      COALESCE(published_at, created_at) DESC,
      id DESC
  `);

  const articles: AdminArticle[] = (
    rows as AdminArticle[]
  ).map((article) => ({
    ...article,
    id: Number(article.id),
  }));

  return <ArticlesList articles={articles} />;
}