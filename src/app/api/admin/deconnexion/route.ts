
import { NextResponse } from "next/server";
import { deleteAdminSession } from "@/lib/admin-session";

export const runtime = "nodejs";

export async function POST() {
  try {
    await deleteAdminSession();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erreur de déconnexion administrateur :", error);

    return NextResponse.json(
      { error: "Impossible de terminer la session." },
      { status: 500 }
    );
  }
}
