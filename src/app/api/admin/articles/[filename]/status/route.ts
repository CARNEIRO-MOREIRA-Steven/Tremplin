
import { NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2";
import pool from "@/lib/db";
import { getAdminSession } from "@/lib/admin-session";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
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

    // Récupération de l'identifiant depuis le segment dynamique
    const { filename } = await params;
    const articleId = Number(filename);

    if (!Number.isSafeInteger(articleId) || articleId <= 0) {
      return NextResponse.json(
        { error: "Identifiant d'article invalide." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const status = body.status;

    if (status !== "draft" && status !== "published") {
      return NextResponse.json(
        { error: "Statut invalide." },
        { status: 400 }
      );
    }

    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE articles
       SET
         status = ?,
         published_at = CASE
           WHEN ? = 'published'
             THEN COALESCE(published_at, NOW())
           ELSE NULL
         END,
         updated_at = NOW()
       WHERE id = ?`,
      [status, status, articleId]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: "Article introuvable." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message:
        status === "published"
          ? "Article publié avec succès."
          : "Article remis en brouillon.",
      status,
    });
  } catch (error) {
    console.error("Erreur modification statut article :", error);

    return NextResponse.json(
      { error: "Impossible de modifier le statut de cet article." },
      { status: 500 }
    );
  }
}
