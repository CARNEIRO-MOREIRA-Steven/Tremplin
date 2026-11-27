
import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

const MIME_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

interface RouteContext {
  params: Promise<{ filename: string }>;
}

export async function GET(
  _request: Request,
  { params }: RouteContext
) {
  try {
    const { filename } = await params;

    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/i.test(filename)
    ) {
      return NextResponse.json(
        { error: "Image introuvable." },
        { status: 404 }
      );
    }

    const uploadDirectory = process.env.ARTICLE_UPLOAD_DIR;

    if (!uploadDirectory) {
      throw new Error("La variable ARTICLE_UPLOAD_DIR est manquante.");
    }

    const filePath = path.join(uploadDirectory, filename);
    const buffer = await readFile(filePath);
    const extension = path.extname(filename).slice(1).toLowerCase();

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": MIME_TYPES[extension],
        "Content-Length": buffer.length.toString(),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return NextResponse.json(
        { error: "Image introuvable." },
        { status: 404 }
      );
    }

    console.error("Erreur lecture image article :", error);

    return NextResponse.json(
      { error: "Impossible de charger cette image." },
      { status: 500 }
    );
  }
}
