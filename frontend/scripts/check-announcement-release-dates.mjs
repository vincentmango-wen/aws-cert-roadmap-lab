import path from "node:path";
import { fileURLToPath } from "node:url";

const frontend = fileURLToPath(new URL("../", import.meta.url));
let server;
try {
  const args = process.argv.slice(2);
  const flags = new Map();
  for (let i = 0; i < args.length; i += 2) {
    if (!["--live", "--candidate", "--date", "--repo"].includes(args[i]) || !args[i + 1] || flags.has(args[i])) {
      throw new Error("Expected unique --live, --candidate, --date, optional --repo values");
    }
    flags.set(args[i], args[i + 1]);
  }
  const live = flags.get("--live"), candidate = flags.get("--candidate"), releaseDate = flags.get("--date");
  if (!live || !candidate || !releaseDate) throw new Error("All of --live, --candidate and --date are required");
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const part = type => parts.find(entry => entry.type === type).value;
  if (releaseDate !== `${part("year")}-${part("month")}-${part("day")}`) throw new Error("Date must be today's Asia/Taipei calendar date");

  const { createServer } = await import("vite");
  server = await createServer({ root: frontend, configFile: false, appType: "custom", clearScreen: false,
    server: { middlewareMode: true, watch: null, preTransformRequests: false },
    optimizeDeps: { noDiscovery: true, entries: [] }, resolve: { alias: { "@": path.join(frontend, "src") } } });
  const { checkGitReleaseDates } = await server.ssrLoadModule("/src/contents/updates/publication-dates-git.ts");
  const result = checkGitReleaseDates(path.resolve(flags.get("--repo") ?? path.join(frontend, "..")), live, candidate, releaseDate);
  await server.close();
  server = undefined;
  console.log("Committed date coverage verified. Live-tree evidence and release approval remain manual prerequisites.");
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(`Announcement release date check FAILED: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  await server?.close();
}
