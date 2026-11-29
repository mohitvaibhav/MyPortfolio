import fs from "node:fs";
import path from "node:path";
import { randomBytes, scryptSync } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { openLocal } from "./local-storage.mjs";
const dir = path.resolve(process.env.DATA_DIR || ".local");
if (!process.stdin.isTTY)
  throw Error("Run owner setup from an interactive terminal.");
const rl = createInterface({ input: process.stdin, output: process.stdout });
const email = (await rl.question("Owner email: ")).trim().toLowerCase();
rl.close();
if (!/^\S+@\S+\.\S+$/.test(email)) throw Error("Enter a valid email.");
process.stdout.write("Password (12+ characters, hidden): ");
const muted = new Writable({
    write(chunk, encoding, done) {
      done();
    },
  }),
  secret = createInterface({
    input: process.stdin,
    output: muted,
    terminal: true,
  });
const password = await secret.question("");
secret.close();
process.stdout.write("\n");
if (password.length < 12) throw Error("Choose at least 12 characters.");
const salt = randomBytes(16).toString("hex"),
  hash = scryptSync(password, salt, 64).toString("hex");
fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
const dest = path.join(dir, "owner.json");
fs.writeFileSync(dest + ".tmp", JSON.stringify({ email, salt, hash }), {
  mode: 0o600,
});
fs.renameSync(dest + ".tmp", dest);
const { conn } = openLocal(dir);
conn.exec("DELETE FROM local_sessions; DELETE FROM owner_identity;");
conn.close();
console.log("Local owner configured. Visit /admin to sign in.");
