import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const frontend = fileURLToPath(new URL("../", import.meta.url));
const server = await createServer({
  root: frontend, configFile: false, appType: "custom", clearScreen: false,
  server: { middlewareMode: true, watch: null, preTransformRequests: false },
  optimizeDeps: { noDiscovery: true, entries: [] },
  resolve: { alias: { "@": path.join(frontend, "src") } },
});
try {
  const { getBlogCommentCatalog } = await server.ssrLoadModule("/src/app/(site)/blog/blog-detail-data.ts");
  process.stdout.write(JSON.stringify(getBlogCommentCatalog(), null, 2) + "\n");
} finally {
  await server.close();
}
