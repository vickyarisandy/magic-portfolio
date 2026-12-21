import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { RowDataPacket } from "mysql2";
import db from "@/lib/db";
import { getAdminSession, SESSION_COOKIE } from "@/lib/auth";
import AdminNavigation from "@/components/admin/AdminNavigation";
import ProjectsListClient, { ProjectListItem } from "@/components/admin/ProjectsListClient";
import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) redirect("/admin/login");

  const user = await getAdminSession(token);
  if (!user) redirect("/admin/login");

  const [rows] = await db.execute<RowDataPacket[]>(
    `SELECT p.id, p.title, p.slug, p.thumbnail, p.status, p.is_featured, p.updated_at,
      c.name AS category_name,
      (SELECT COUNT(*) FROM project_images pi WHERE pi.project_id = p.id) AS gallery_count
     FROM projects p
     LEFT JOIN categories c ON c.id = p.category_id
     ORDER BY p.sort_order ASC, p.created_at DESC`
  );

  const projects = rows.map((r) => ({
    id: Number(r.id),
    title: String(r.title),
    slug: String(r.slug),
    thumbnail: r.thumbnail ? String(r.thumbnail) : null,
    category_name: r.category_name ? String(r.category_name) : null,
    status: r.status as "draft" | "published" | "archived",
    is_featured: Number(r.is_featured ?? 0),
    gallery_count: Number(r.gallery_count ?? 0),
    updated_at: String(r.updated_at),
  })) satisfies ProjectListItem[];

  return (
    <div className={styles.adminLayout}>
      <AdminNavigation user={user} />

      <main className={styles.main}>
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>PORTFOLIO</p>
            <h1>Proyek</h1>
            <p className={styles.subtitle}>
              Kelola daftar proyek, thumbnail, galeri gambar, dan status publikasi.
            </p>
          </div>
        </header>

        <ProjectsListClient initialProjects={projects} />
      </main>
    </div>
  );
}
