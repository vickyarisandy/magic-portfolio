import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAdminSession, SESSION_COOKIE } from "@/lib/auth";
import AdminNavigation from "@/components/admin/AdminNavigation";
import ProjectForm from "@/components/admin/ProjectForm";
import styles from "../../admin.module.css";

export const dynamic = "force-dynamic";

export default async function NewProjectPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) redirect("/admin/login");

  const user = await getAdminSession(token);
  if (!user) redirect("/admin/login");

  return (
    <div className={styles.adminLayout}>
      <AdminNavigation user={user} />

      <main className={styles.main}>
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>PORTFOLIO</p>
            <h1>Tambah Proyek Baru</h1>
            <p className={styles.subtitle}>
              Lengkapi detail proyek, thumbnail, galeri gambar, dan konten.
            </p>
          </div>
        </header>

        <ProjectForm mode="create" />
      </main>
    </div>
  );
}
