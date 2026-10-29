import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { existsSync } from "node:fs";
const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Usage: npm run admin -- your-account@example.com");
  process.exit(1);
}
const filename = path.resolve(process.env.DATA_DIR || "data", "app.sqlite");
if (!existsSync(filename)) {
  console.error("Start the app and create your own account first.");
  process.exit(1);
}
const db = new DatabaseSync(filename);
const result = db
  .prepare("UPDATE users SET role='admin' WHERE email=? AND role!='sample'")
  .run(email);
db.close();
if (!result.changes) {
  console.error("No eligible account found. Create your own account first.");
  process.exit(1);
}
console.log(
  "Administrator role granted. Sign in again to open the admin tools.",
);
