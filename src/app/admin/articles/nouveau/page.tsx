
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-session";
import "./articles.css";
import CreateArticle from "./CreateArticle";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function ArticlesPage() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/admin/connexion");
  }

  return (
    <main>
      <CreateArticle />
    </main>
  );
}
