
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import db from "@/lib/db";
import {
  getAdminSession,
  SESSION_COOKIE,
} from "@/lib/auth";
import AdminNavigation from "@/components/admin/AdminNavigation";
import styles from "./admin.module.css";

export const dynamic = "force-dynamic";

async function getDashboardData() {
  const [
    [projectRows],
    [publishedProjectRows],
    [postRows],
    [publishedPostRows],
    [profileRows],
    [recentRows],
  ] = await Promise.all([
    db.execute("SELECT COUNT(*) AS total FROM projects"),
    db.execute(
      "SELECT COUNT(*) AS total FROM projects WHERE status = 'published'"
    ),
    db.execute("SELECT COUNT(*) AS total FROM posts"),
    db.execute(
      "SELECT COUNT(*) AS total FROM posts WHERE status = 'published'"
    ),
    db.execute(
      "SELECT name, title, email, location FROM profile WHERE id = 1 LIMIT 1"
    ),
    db.execute(`
      SELECT * FROM (
        SELECT
          'project' AS content_type,
          title,
          status,
          created_at AS activity_date,
          slug
        FROM projects

        UNION ALL

        SELECT
          'post' AS content_type,
          title,
          status,
          created_at AS activity_date,
          slug
        FROM posts
      ) AS activities
      ORDER BY activity_date DESC
      LIMIT 6
    `),
  ]);

  const count = (rows: any[]) => Number(rows[0]?.total ?? 0);

  return {
    projects: count(projectRows as any[]),
    publishedProjects: count(publishedProjectRows as any[]),
    posts: count(postRows as any[]),
    publishedPosts: count(publishedPostRows as any[]),
    profile: (profileRows as any[])[0] ?? null,
    activities: recentRows as any[],
  };
}

function formatDate(value: string | Date) {
  if (!value) return "-";

  return new Date(value).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default async function AdminDashboard() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (!token) redirect("/admin/login");

  const user = await getAdminSession(token);

  if (!user) redirect("/admin/login");

  const data = await getDashboardData();

  const stats = [
    {
      label: "Total Proyek",
      value: data.projects,
      published: data.publishedProjects,
      icon: "▤",
      href: "/admin/projects",
    },
    {
      label: "Total Artikel",
      value: data.posts,
      published: data.publishedPosts,
      icon: "✎",
      href: "/admin/posts",
    },
  ];

  return (
    <div className={styles.adminLayout}>
      <AdminNavigation user={user} />

      <main className={styles.main}>
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>ADMINISTRATION</p>
            <h1>Dashboard</h1>
            <p className={styles.subtitle}>
              Selamat datang kembali, {user.name}.
              Berikut ringkasan website Jumpa Virtual.
            </p>
          </div>

          <Link href="/" target="_blank" className={styles.viewSite}>
            Lihat Website ↗
          </Link>
        </header>

        <section className={styles.statsGrid}>
          {stats.map((stat) => (
            <Link
              href={stat.href}
              className={styles.statCard}
              key={stat.label}
            >
              <div className={styles.statTop}>
                <span>{stat.label}</span>
                <span className={styles.statIcon}>{stat.icon}</span>
              </div>

              <div className={styles.statValue}>{stat.value}</div>

              <div className={styles.statDescription}>
                {stat.published} sudah dipublikasikan
              </div>
            </Link>
          ))}
        </section>

        <section className={styles.contentGrid}>
          <div className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h2>Aktivitas Konten</h2>
                <p>Konten yang terakhir dibuat</p>
              </div>
            </div>

            {data.activities.length > 0 ? (
              <div className={styles.activityList}>
                {data.activities.map((item, index) => (
                  <div
                    className={styles.activityItem}
                    key={`${item.content_type}-${item.slug}-${index}`}
                  >
                    <div className={styles.activityIcon}>
                      {item.content_type === "project" ? "▤" : "✎"}
                    </div>

                    <div className={styles.activityInfo}>
                      <strong>{item.title}</strong>
                      <span>
                        {item.content_type === "project"
                          ? "Proyek"
                          : "Artikel"}{" "}
                        · {formatDate(item.activity_date)}
                      </span>
                    </div>

                    <span
                      className={`${styles.status} ${
                        item.status === "published"
                          ? styles.published
                          : styles.draft
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className={styles.emptyState}>
                Belum ada aktivitas konten.
              </div>
            )}
          </div>

          <div className={styles.sideColumn}>
            <div className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Profil Website</h2>
                  <p>Informasi utama website</p>
                </div>
              </div>

              {data.profile ? (
                <div className={styles.profileInfo}>
                  <strong>{data.profile.name}</strong>
                  <span>{data.profile.title || "Belum ada jabatan"}</span>
                  <span>{data.profile.email || "Email belum diatur"}</span>
                  <span>{data.profile.location || "Lokasi belum diatur"}</span>
                </div>
              ) : (
                <div className={styles.emptyState}>
                  Profil belum tersedia.
                </div>
              )}

              <Link href="/admin/profile" className={styles.secondaryButton}>
                Edit Profil →
              </Link>
            </div>

            <div className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Akses Cepat</h2>
                  <p>Kelola konten website</p>
                </div>
              </div>

              <div className={styles.quickLinks}>
                <Link href="/admin/projects">+ Tambah Proyek</Link>
                <Link href="/admin/posts">+ Buat Artikel</Link>
                <Link href="/admin/profile">Pengaturan Profil</Link>
              </div>
            </div>
          </div>
        </section>

        <footer className={styles.footer}>
          Jumpa Virtual Admin Panel · {new Date().getFullYear()}
        </footer>
      </main>
    </div>
  );
}
