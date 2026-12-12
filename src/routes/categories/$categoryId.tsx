import { createFileRoute } from "@tanstack/react-router";
import { ProductsPageContent } from "@/components/products-page";
import { getProductCategoryLabel } from "@/data/catalog";

export const Route = createFileRoute("/categories/$categoryId")({
  component: CategoryPage,
  head: ({ params }) => {
    const categoryLabel =
      params.categoryId === "deals" ? "Deals" : getProductCategoryLabel(params.categoryId);
    const title = `${categoryLabel} | Reinvent Energies`;
    const description = `Browse ${categoryLabel} products available from Reinvent Energies in Pakistan.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    };
  },
});

function CategoryPage() {
  const { categoryId } = Route.useParams();
  return <ProductsPageContent categoryId={categoryId} />;
}
