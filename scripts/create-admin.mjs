
import dotenv from "dotenv";
import mysql from "mysql2/promise";
import { randomBytes, scryptSync } from "node:crypto";

dotenv.config({ path: ".env.local" });

const name = process.env.ADMIN_NAME;
const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;

if (!name || !email || !password) {
  throw new Error(
    "ADMIN_NAME, ADMIN_EMAIL, dan ADMIN_PASSWORD wajib diisi."
  );
}

if (password.length < 12) {
  throw new Error("Password minimal 12 karakter.");
}

const salt = randomBytes(16).toString("hex");
const hash = scryptSync(password, salt, 64).toString("hex");
const passwordHash = `scrypt$${salt}$${hash}`;

const db = await mysql.createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

try {
  await db.execute(
    `INSERT INTO users (name, email, password, role, status)
     VALUES (?, ?, ?, 'admin', 'active')`,
    [name, email.toLowerCase(), passwordHash]
  );

  console.log("Akun admin berhasil dibuat.");
  console.log(`Email: ${email.toLowerCase()}`);
} catch (error) {
  if (error.code === "ER_DUP_ENTRY") {
    console.error("Email sudah terdaftar. Gunakan email lain.");
  } else {
    console.error("Gagal membuat admin:", error.message);
  }
  process.exitCode = 1;
} finally {
  await db.end();
}
