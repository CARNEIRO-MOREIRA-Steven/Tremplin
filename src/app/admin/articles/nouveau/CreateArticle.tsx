import CreateArticleForm from "./CreateArticleForm";
import HeaderAdmin from "../../HeaderAdmin";

export default function CreateArticle() {
  return (
    <section className="admin-article">
        <HeaderAdmin />
      <CreateArticleForm />
    </section>
  );
}