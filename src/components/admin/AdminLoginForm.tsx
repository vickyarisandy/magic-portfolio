"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./admin-login.module.css";

export default function AdminLoginForm() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setError(result.message || "Email atau password salah.");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.loginPage}>
      <div className={styles.loginCard}>
        <div className={styles.brand}>
          <div className={styles.logo}>JV</div>
          <div>
            <h1>Jumpa Virtual</h1>
            <p>Administration Panel</p>
          </div>
        </div>

        <div className={styles.heading}>
          <h2>Selamat datang kembali</h2>
          <p>Masuk untuk mengelola website Jumpa Virtual.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              placeholder="admin@jumpavirtual.my.id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="Masukkan password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          {error && (
            <div className={styles.error}>
              {error}
            </div>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Memproses..." : "Masuk ke Dashboard"}
          </button>
        </form>

        <div className={styles.footer}>
          © {new Date().getFullYear()} Jumpa Virtual
        </div>
      </div>
    </main>
  );
}