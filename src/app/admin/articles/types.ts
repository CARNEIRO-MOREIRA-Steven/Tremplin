export type AdminArticle = {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  category: string | null;
  status: "draft" | "published";
  created_at: string | Date;
  published_at: string | Date | null;
  updated_at: string | Date;
};