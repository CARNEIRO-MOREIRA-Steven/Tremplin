
import { NextResponse } from "next/server";
import argon2 from "argon2";
import pool from "@/lib/db";
import { createAdminSession } from "@/lib/admin-session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const password =
      typeof body.password === "string" ? body.password : "";

    if (!email || !password || email.length > 255 || password.length > 1024) {
      return NextResponse.json(
        { error: "Adresse e-mail ou mot de passe invalide." },
        { status: 400 }
      );
    }

    const [rows] = await pool.execute(
      "SELECT id, password_hash FROM admins WHERE email = ? LIMIT 1",
      [email]
    );

    const admins = rows as Array<{
      id: number;
      password_hash: string;
    }>;

    if (
      admins.length === 0 ||
      !(await argon2.verify(admins[0].password_hash, password))
    ) {
      return NextResponse.json(
        { error: "Adresse e-mail ou mot de passe incorrect." },
        { status: 401 }
      );
    }

    await createAdminSession(admins[0].id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erreur de connexion administrateur :", error);

    return NextResponse.json(
      { error: "Une erreur est survenue. Réessaie plus tard." },
      { status: 500 }
    );
  }
}
