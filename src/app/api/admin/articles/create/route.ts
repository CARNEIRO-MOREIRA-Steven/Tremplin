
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
  cover_image?: string;
  cover_image_mobile?: string;
  metaTitle?: string;
  metaDescription?: string;
  readingTime?: string;
  content?: ArticleContentBlock[];
  blocks?: ArticleContentBlock[];
  status?: "draft" | "published";
}

interface ExistingArticle extends RowDataPacket {
  id: number;
}

export async function POST(request: Request) {
  try {
    // 1. Vérification de la session administrateur
    const session = await getAdminSession();

    if (!session) {
      return NextResponse.json(
        { error: "Accès non autorisé." },
        { status: 401 }
      );
    }

    // 2. Récupération des données
    const body = (await request.json()) as ArticlePayload;

    const title = body.title?.trim();
    const slug = body.slug?.trim();

    const subtitle = body.subtitle?.trim() || "";
    const excerpt = body.excerpt?.trim() || "";
    const category = body.category?.trim() || "";

    const coverImage =
      body.image?.trim() || body.cover_image?.trim() || "";

    const coverImageMobile =
      body.imageMobile?.trim() ||
      body.cover_image_mobile?.trim() ||
      "";

    const metaTitle = body.metaTitle?.trim() || "";
    const metaDescription = body.metaDescription?.trim() || "";
    const readingTime = body.readingTime?.trim() || "";

    const content = body.content ?? body.blocks;
    const status = body.status;

    // 3. Validation des données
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
      coverImage.length > 500 ||
      coverImageMobile.length > 500 ||
      metaTitle.length > 255 ||
      metaDescription.length > 320 ||
      readingTime.length > 30
    ) {
      return NextResponse.json(
        { error: "Un des champs dépasse la longueur autorisée." },
        { status: 400 }
      );
    }

    if (!coverImage) {
      return NextResponse.json(
        { error: "L'image principale est obligatoire." },
        { status: 400 }
      );
    }

    if (status !== "draft" && status !== "published") {
      return NextResponse.json(
        { error: "Le statut de l'article est invalide." },
        { status: 400 }
      );
    }

    if (!Array.isArray(content)) {
      return NextResponse.json(
        { error: "Le contenu de l'article est invalide." },
        { status: 400 }
      );
    }

    // 4. Vérification du slug
    const [existingArticles] = await pool.execute<ExistingArticle[]>(
      "SELECT id FROM articles WHERE slug = ? LIMIT 1",
      [slug]
    );

    if (existingArticles.length > 0) {
      return NextResponse.json(
        { error: "Ce slug est déjà utilisé par un autre article." },
        { status: 409 }
      );
    }

    // 5. Préparation de la date de publication
    const publishedAt =
      status === "published" ? new Date() : null;

    // 6. Enregistrement dans MySQL
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO articles (
        title,
        subtitle,
        slug,
        excerpt,
        cover_image,
        cover_image_mobile,
        content,
        category,
        status,
        meta_title,
        meta_description,
        reading_time,
        published_at,
        created_at,
        updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        title,
        subtitle,
        slug,
        excerpt,
        coverImage,
        coverImageMobile || null,
        JSON.stringify(content),
        category,
        status,
        metaTitle,
        metaDescription,
        readingTime,
        publishedAt,
      ]
    );

    // 7. Confirmation
    return NextResponse.json(
      {
        success: true,
        message:
          status === "published"
            ? "Article publié avec succès."
            : "Article enregistré en brouillon.",
        articleId: result.insertId,
        status,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erreur création article :", error);

    return NextResponse.json(
      { error: "Une erreur est survenue lors de l'enregistrement de l'article." },
      { status: 500 }
    );
  }
}
