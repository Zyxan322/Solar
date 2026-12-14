import { createFileRoute } from "@tanstack/react-router";
import { getSession } from "@/lib/admin-auth";
import { getDealPricing } from "@/data/deals";
import {
  normalizeAndPersistStore,
  ProductValidationError,
  readStore,
  saveProduct,
  writeStore,
} from "@/lib/admin-store";

export const Route = createFileRoute("/api/admin/products")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!(await getSession(request)))
          return Response.json({ error: "Unauthorized" }, { status: 401 });
        return Response.json((await readStore()).products);
      },
      POST: async ({ request }) => {
        if (!(await getSession(request)))
          return Response.json({ error: "Unauthorized" }, { status: 401 });
        const body = await request.json();
        if (
          typeof body === "object" &&
          body !== null &&
          "action" in body &&
          body.action === "sync"
        ) {
          const store = await normalizeAndPersistStore();
          return Response.json({
            products: store.products,
            updated: store.products.length,
            publishedWithStock: store.products.filter(
              (product) => product.status === "published" && product.stock > 0,
            ).length,
          });
        }
        try {
          return Response.json(await saveProduct(body as Parameters<typeof saveProduct>[0]));
        } catch (error) {
          if (error instanceof ProductValidationError)
            return Response.json({ error: error.message }, { status: 400 });
          throw error;
        }
      },
      PATCH: async ({ request }) => {
        if (!(await getSession(request)))
          return Response.json({ error: "Unauthorized" }, { status: 401 });
        const body = (await request.json()) as {
          ids?: string[];
          changes?: Record<string, unknown>;
        };
        if (!body.ids?.length)
          return Response.json({ error: "No products selected." }, { status: 400 });
        const store = await readStore();
        const updatedProducts = store.products.map((product) =>
          body.ids?.includes(product.id) ? { ...product, ...body.changes } : product,
        );
        if (
          updatedProducts.some(
            (product) =>
              body.ids?.includes(product.id) && product.isDeal && !getDealPricing(product),
          )
        ) {
          return Response.json(
            { error: "A deal needs a valid deal price lower than the regular price." },
            { status: 400 },
          );
        }
        store.products = updatedProducts;
        await writeStore(store);
        return Response.json({ updated: body.ids.length });
      },
    },
  },
});
