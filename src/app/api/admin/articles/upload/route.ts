
import { NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { getAdminSession } from "@/lib/admin-session";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = {
  "image/jpeg": {
    extension: "jpg",
    signature: (buffer: Buffer) =>
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff,
  },
  "image/png": {
    extension: "png",
    signature: (buffer: Buffer) =>
      buffer.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
      ),
  },
  "image/webp": {
    extension: "webp",
    signature: (buffer: Buffer) =>
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP",
  },
};

export async function POST(request: Request) {
  try {
    const session = await getAdminSession();

    if (!session) {
      return NextResponse.json(
        { error: "Accès non autorisé." },
        { status: 401 }
      );
    }

    const contentType = request.headers.get("content-type") || "";

    if (!contentType.includes("multipart/form-data")) {
      return NextResponse.json(
        { error: "Format de requête invalide." },
        { status: 400 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Aucun fichier reçu." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "L'image doit peser au maximum 5 Mo." },
        { status: 400 }
      );
    }

    const fileType =
      ALLOWED_TYPES[file.type as keyof typeof ALLOWED_TYPES];

    if (!fileType) {
      return NextResponse.json(
        { error: "Format refusé. Utilisez JPG, PNG ou WebP." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    if (!fileType.signature(buffer)) {
      return NextResponse.json(
        { error: "Le contenu du fichier est invalide." },
        { status: 400 }
      );
    }

    const uploadDirectory = process.env.ARTICLE_UPLOAD_DIR;

    if (!uploadDirectory) {
      throw new Error("La variable ARTICLE_UPLOAD_DIR est manquante.");
    }

    await mkdir(uploadDirectory, { recursive: true });

    const filename = `${randomUUID()}.${fileType.extension}`;
    const destination = path.join(uploadDirectory, filename);

    await writeFile(destination, buffer, { flag: "wx" });

    const url = `/api/articles/images/${filename}`;

    return NextResponse.json({
      success: true,
      filename,
      url,
    });
  } catch (error) {
    console.error("Erreur upload article :", error);

    return NextResponse.json(
      { error: "Impossible de transférer cette image." },
      { status: 500 }
    );
  }
}
