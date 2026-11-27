
import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { getAdminSession } from "@/lib/admin-session";

export const runtime = "nodejs";

interface ArticleContentBlock {
  type: "paragraph" | "heading2" | "heading3" | "heading4" | "list";
  text?: string;
  items?: string[];
}

interface ArticlePayload {
  title?: string;
  slug?: string;
  subtitle?: string;
  excerpt?: string;
  category?: string;
  image?: string;
  imageMobile?: string;
  metaTitle?: string;
  metaDescription?: string;
  readingTime?: string;
  content?: ArticleContentBlock[];
  status?: "draft" | "published";
}

interface ArticleRow extends RowDataPacket {
  id: number;
  title: string;
  slug: string;
  subtitle: string | null;
  excerpt: string | null;
  category: string | null;
  cover_image: string | null;
  cover_image_mobile: string | null;
  content: string | ArticleContentBlock[] | null;
  meta_title: string | null;
  meta_description: string | null;
  reading_time: string | null;
  status: "draft" | "published";
}

async function getArticleId(params: Promise<{ filename: string }>) {
  const { filename } = await params;
  const id = Number(filename);

  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const session = await getAdminSession();

    if (!session) {
      return NextResponse.json({ error: "Accès non autorisé." }, { status: 401 });
    }

    const articleId = await getArticleId(params);

    if (!articleId) {
      return NextResponse.json({ error: "Identifiant d'article invalide." }, { status: 400 });
    }

    const [rows] = await pool.execute<ArticleRow[]>(
      `SELECT id, title, slug, subtitle, excerpt, category,
        cover_image, cover_image_mobile, content, meta_title,
        meta_description, reading_time, status
       FROM articles WHERE id = ? LIMIT 1`,
      [articleId]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: "Article introuvable." }, { status: 404 });
    }

    const article = rows[0];
    let content: ArticleContentBlock[] = [];

    if (Array.isArray(article.content)) {
      content = article.content;
    } else if (typeof article.content === "string" && article.content.trim()) {
      try {
        const parsed: unknown = JSON.parse(article.content);

        if (Array.isArray(parsed)) {
          content = parsed as ArticleContentBlock[];
        }
      } catch {
        return NextResponse.json(
          { error: "Le contenu de cet article est illisible." },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      article: {
        id: article.id,
        title: article.title,
        slug: article.slug,
        subtitle: article.subtitle || "",
        excerpt: article.excerpt || "",
        category: article.category || "",
        image: article.cover_image || "",
        imageMobile: article.cover_image_mobile || "",
        metaTitle: article.meta_title || "",
        metaDescription: article.meta_description || "",
        readingTime: article.reading_time || "",
        content,
        status: article.status,
      },
    });
  } catch (error) {
    console.error("Erreur récupération article :", error);
    return NextResponse.json(
      { error: "Impossible de récupérer cet article." },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const session = await getAdminSession();

    if (!session) {
      return NextResponse.json({ error: "Accès non autorisé." }, { status: 401 });
    }

    const articleId = await getArticleId(params);

    if (!articleId) {
      return NextResponse.json({ error: "Identifiant d'article invalide." }, { status: 400 });
    }

    const body = (await request.json()) as ArticlePayload;

    const title = body.title?.trim() || "";
    const slug = body.slug?.trim() || "";
    const subtitle = body.subtitle?.trim() || "";
    const excerpt = body.excerpt?.trim() || "";
    const category = body.category?.trim() || "";
    const image = body.image?.trim() || "";
    const imageMobile = body.imageMobile?.trim() || "";
    const metaTitle = body.metaTitle?.trim() || "";
    const metaDescription = body.metaDescription?.trim() || "";
    const readingTime = body.readingTime?.trim() || "";
    const content = body.content;
    const status = body.status;

    if (!title || !slug) {
      return NextResponse.json(
        { error: "Le titre et le slug sont obligatoires." },
        { status: 400 }
      );
    }

    if (title.length > 255 || slug.length > 255) {
      return NextResponse.json(
        { error: "Le titre ou le slug est trop long." },
        { status: 400 }
      );
    }

    if (subtitle.length > 255 || category.length > 100) {
      return NextResponse.json(
        { error: "Le sous-titre ou la catégorie est trop long." },
        { status: 400 }
      );
    }

    if (
      image.length > 500 ||
      imageMobile.length > 500 ||
      metaTitle.length > 255 ||
      metaDescription.length > 320 ||
      readingTime.length > 30
    ) {
      return NextResponse.json(
        { error: "Un des champs dépasse la longueur autorisée." },
        { status: 400 }
      );
    }

    if (!image) {
      return NextResponse.json(
        { error: "L'image principale est obligatoire." },
        { status: 400 }
      );
    }

    if (!Array.isArray(content)) {
      return NextResponse.json(
        { error: "Le contenu de l'article est invalide." },
        { status: 400 }
      );
    }

    if (status !== "draft" && status !== "published") {
      return NextResponse.json(
        { error: "Le statut de l'article est invalide." },
        { status: 400 }
      );
    }

    const [existingArticle] = await pool.execute<RowDataPacket[]>(
      "SELECT id FROM articles WHERE id = ? LIMIT 1",
      [articleId]
    );

    if (existingArticle.length === 0) {
      return NextResponse.json({ error: "Article introuvable." }, { status: 404 });
    }

    const [duplicateSlug] = await pool.execute<RowDataPacket[]>(
      "SELECT id FROM articles WHERE slug = ? AND id != ? LIMIT 1",
      [slug, articleId]
    );

    if (duplicateSlug.length > 0) {
      return NextResponse.json(
        { error: "Ce slug est déjà utilisé par un autre article." },
        { status: 409 }
      );
    }

    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE articles SET
        title = ?,
        subtitle = ?,
        slug = ?,
        excerpt = ?,
        cover_image = ?,
        cover_image_mobile = ?,
        content = ?,
        category = ?,
        status = ?,
        meta_title = ?,
        meta_description = ?,
        reading_time = ?,
        published_at = CASE
          WHEN ? = 'published' THEN COALESCE(published_at, NOW())
          ELSE NULL
        END,
        updated_at = NOW()
       WHERE id = ?`,
      [
        title,
        subtitle,
        slug,
        excerpt,
        image,
        imageMobile || null,
        JSON.stringify(content),
        category,
        status,
        metaTitle,
        metaDescription,
        readingTime,
        status,
        articleId,
      ]
    );

    return NextResponse.json({
      success: true,
      message: "Article modifié avec succès.",
      articleId,
      status,
      affectedRows: result.affectedRows,
    });
  } catch (error) {
    console.error("Erreur modification article :", error);
    return NextResponse.json(
      { error: "Impossible de modifier cet article." },
      { status: 500 }
    );
  }
}


export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const session = await getAdminSession();

    if (!session) {
      return NextResponse.json(
        { error: "Accès non autorisé." },
        { status: 401 }
      );
    }

    const articleId = await getArticleId(params);

    if (!articleId) {
      return NextResponse.json(
        { error: "Identifiant d'article invalide." },
        { status: 400 }
      );
    }

    const [result] = await pool.execute<ResultSetHeader>(
      "DELETE FROM articles WHERE id = ?",
      [articleId]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: "Article introuvable." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Article supprimé avec succès.",
    });
  } catch (error) {
    console.error("Erreur suppression article :", error);

    return NextResponse.json(
      { error: "Impossible de supprimer cet article." },
      { status: 500 }
    );
  }
}
