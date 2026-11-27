
import "server-only";
import type { RowDataPacket } from "mysql2";
import pool from "./db";

export type ContentBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading2"; text: string }
  | { type: "heading3"; text: string }
  | { type: "heading4"; text: string }
  | { type: "list"; items: string[] };

export interface Article {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  metaTitle: string;
  metaDescription: string;
  category: string;
  image: string;
  imageMobile: string;
  excerpt: string;
  date: string;
  readingTime: string;
  content: ContentBlock[];
}

interface ArticleRow extends RowDataPacket {
  id: number;
  slug: string;
  title: string;
  subtitle: string | null;
  meta_title: string | null;
  meta_description: string | null;
  category: string | null;
  cover_image: string | null;
  cover_image_mobile: string | null;
  excerpt: string | null;
  published_at: Date | string | null;
  reading_time: string | null;
  content?: string | ContentBlock[] | null;
}

function toArticle(row: ArticleRow): Article {
  let content: ContentBlock[] = [];

  if (Array.isArray(row.content)) {
    content = row.content;
  } else if (typeof row.content === "string") {
    try {
      content = JSON.parse(row.content) as ContentBlock[];
    } catch {
      content = [];
    }
  }

  const date = row.published_at
    ? row.published_at instanceof Date
      ? row.published_at.toISOString().slice(0, 10)
      : String(row.published_at).slice(0, 10)
    : "";

  return {
    id: String(row.id),
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle ?? "",
    metaTitle: row.meta_title ?? "",
    metaDescription: row.meta_description ?? "",
    category: row.category ?? "",
    image: row.cover_image ?? "",
    imageMobile: row.cover_image_mobile ?? "",
    excerpt: row.excerpt ?? "",
    date,
    readingTime: row.reading_time ?? "",
    content,
  };
}

export async function getPublishedArticles(): Promise<Article[]> {
  const [rows] = await pool.execute<ArticleRow[]>(
    `SELECT
      id,
      slug,
      title,
      subtitle,
      meta_title,
      meta_description,
      category,
      cover_image,
      cover_image_mobile,
      excerpt,
      published_at,
      reading_time
    FROM articles
    WHERE status = 'published'
    ORDER BY published_at DESC, created_at DESC`
  );

  return rows.map(toArticle);
}

export async function getPublishedArticleBySlug(
  slug: string
): Promise<Article | null> {
  const [rows] = await pool.execute<ArticleRow[]>(
    `SELECT
      id,
      slug,
      title,
      subtitle,
      meta_title,
      meta_description,
      category,
      cover_image,
      cover_image_mobile,
      excerpt,
      published_at,
      reading_time,
      content
    FROM articles
    WHERE slug = ? AND status = 'published'
    LIMIT 1`,
    [slug]
  );

  return rows.length ? toArticle(rows[0]) : null;
}
