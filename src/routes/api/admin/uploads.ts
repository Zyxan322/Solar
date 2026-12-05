import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { put } from "@vercel/blob";
import { createFileRoute } from "@tanstack/react-router";
import { getSession } from "@/lib/admin-auth";

const IMAGE_TYPES = {
  "image/avif": "avif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;
const MAX_IMAGE_SIZE = 4 * 1024 * 1024;

export const Route = createFileRoute("/api/admin/uploads")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!(await getSession(request)))
          return Response.json({ error: "Unauthorized" }, { status: 401 });

        const formData = await request.formData();
        const file = formData.get("file");
        if (!(file instanceof File)) {
          return Response.json({ error: "Choose an image to upload." }, { status: 400 });
        }
        if (!Object.hasOwn(IMAGE_TYPES, file.type)) {
          return Response.json({ error: "Use a JPG, PNG, WebP or AVIF image." }, { status: 415 });
        }
        if (file.size === 0 || file.size > MAX_IMAGE_SIZE) {
          return Response.json(
            { error: "Image must be non-empty and no larger than 4 MB." },
            { status: 413 },
          );
        }

        const extension = IMAGE_TYPES[file.type as keyof typeof IMAGE_TYPES];
        const filename = `${randomUUID()}.${extension}`;
        const pathname = `product-images/${filename}`;
        const token = process.env["BLOB_READ_WRITE_TOKEN"];

        if (token) {
          const blob = await put(pathname, file, {
            access: "public",
            contentType: file.type,
            token,
          });
          return Response.json({ url: blob.url });
        }

        if (process.env["NODE_ENV"] === "production") {
          return Response.json(
            { error: "Image storage is not configured. Contact the site administrator." },
            { status: 503 },
          );
        }

        const uploadDirectory = join(process.cwd(), "public", "uploads");
        await mkdir(uploadDirectory, { recursive: true });
        await writeFile(join(uploadDirectory, filename), Buffer.from(await file.arrayBuffer()));
        return Response.json({ url: `/uploads/${filename}` });
      },
    },
  },
});
