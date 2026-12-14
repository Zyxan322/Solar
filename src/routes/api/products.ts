import { createFileRoute } from "@tanstack/react-router";
import { readStore } from "@/lib/admin-store";

export const Route = createFileRoute("/api/products")({
  server: {
    handlers: {
      GET: async () =>
        Response.json(
          (await readStore()).products.filter(
            (product) => String(product.status).trim().toLowerCase() === "published",
          ),
          { headers: { "cache-control": "no-store, max-age=0, must-revalidate" } },
        ),
    },
  },
});
