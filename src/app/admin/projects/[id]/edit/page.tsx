import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { RowDataPacket } from "mysql2";
import db from "@/lib/db";
import { getAdminSession, SESSION_COOKIE } from "@/lib/auth";
import AdminNavigation from "@/components/admin/AdminNavigation";
import ProjectForm, { ProjectInitialData } from "@/components/admin/ProjectForm";
import styles from "../../../admin.module.css";

export const dynamic = "force-dynamic";

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) redirect("/admin/login");

  const user = await getAdminSession(token);
  if (!user) redirect("/admin/login");

  const { id } = await params;
  const projectId = Number(id);
  if (!Number.isFinite(projectId)) notFound();

  const [rows] = await db.execute<RowDataPacket[]>(
    "SELECT * FROM projects WHERE id = ? LIMIT 1",
    [projectId]
  );
  if (rows.length === 0) notFound();

  const [images] = await db.execute<RowDataPacket[]>(
    "SELECT id, image, caption FROM project_images WHERE project_id = ? ORDER BY sort_order ASC, id ASC",
    [projectId]
  );

  const row = rows[0];
  const initialData: ProjectInitialData = {
    id: Number(row.id),
    category_id: row.category_id ? Number(row.category_id) : null,
    title: String(row.title),
    slug: String(row.slug),
    client: row.client ? String(row.client) : null,
    description: row.description ? String(row.description) : null,
    content: row.content ? String(row.content) : null,
    thumbnail: row.thumbnail ? String(row.thumbnail) : null,
    project_url: row.project_url ? String(row.project_url) : null,
    github_url: row.github_url ? String(row.github_url) : null,
    technologies: row.technologies ? String(row.technologies) : null,
    project_date: row.project_date ? String(row.project_date) : null,
    is_featured: Boolean(row.is_featured),
    sort_order: Number(row.sort_order ?? 0),
    status: row.status as "draft" | "published" | "archived",
    gallery: images.map((img) => ({
      id: Number(img.id),
      image: String(img.image),
      caption: img.caption ? String(img.caption) : "",
    })),
  };

  return (
    <div className={styles.adminLayout}>
      <AdminNavigation user={user} />

      <main className={styles.main}>
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>PORTFOLIO</p>
            <h1>Edit Proyek</h1>
            <p className={styles.subtitle}>Perbarui informasi, galeri, atau status proyek.</p>
          </div>
        </header>

        <ProjectForm mode="edit" initialData={initialData} />
      </main>
    </div>
  );
}
