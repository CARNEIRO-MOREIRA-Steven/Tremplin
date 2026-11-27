
import { notFound, redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-session";
import EditArticle from "../../nouveau/EditArticle";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function EditArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getAdminSession();

  if (!session) {
    redirect("/admin/connexion");
  }

  const { id } = await params;
  const articleId = Number(id);

  if (!Number.isSafeInteger(articleId) || articleId <= 0) {
    notFound();
  }

  return <EditArticle articleId={articleId} />;
}
