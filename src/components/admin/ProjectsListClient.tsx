"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./projects.module.css";

export type ProjectListItem = {
  id: number;
  title: string;
  slug: string;
  thumbnail: string | null;
  category_name: string | null;
  status: "draft" | "published" | "archived";
  is_featured: number;
  gallery_count: number;
  updated_at: string;
};

export default function ProjectsListClient({
  initialProjects,
}: {
  initialProjects: ProjectListItem[];
}) {
  const router = useRouter();
  const [projects, setProjects] = useState(initialProjects);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const filtered = projects.filter((p) => {
    const matchSearch =
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.slug.toLowerCase().includes(search.toLowerCase()) ||
      (p.category_name ?? "").toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || p.status === statusFilter;
    return matchSearch && matchStatus;
  });

  async function handleDelete(id: number, title: string) {
    if (!window.confirm(`Hapus proyek "${title}"?`)) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/admin/projects/${id}`, { method: "DELETE" });
      if (res.ok) {
        setProjects((prev) => prev.filter((p) => p.id !== id));
        router.refresh();
      }
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div>
      <div className={styles.toolbar}>
        <div className={styles.filters}>
          <input
            className={styles.searchInput}
            placeholder="Cari judul, slug, atau kategori..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className={styles.selectInput}
            style={{ width: "auto", minWidth: 150 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">Semua Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <Link href="/admin/projects/new" className={styles.primaryBtn}>
          + Tambah Proyek
        </Link>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Thumbnail</th>
              <th>Judul</th>
              <th>Kategori</th>
              <th>Galeri</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: "center", padding: 32 }}>
                  Belum ada proyek yang sesuai.
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id}>
                  <td>
                    {item.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.thumbnail}
                        alt={item.title}
                        className={styles.thumb}
                      />
                    ) : (
                      <div className={styles.thumbPlaceholder}>No img</div>
                    )}
                  </td>
                  <td>
                    <strong>{item.title}</strong>
                    <div style={{ fontSize: 11, opacity: 0.7 }}>/{item.slug}</div>
                  </td>
                  <td>{item.category_name || "-"}</td>
                  <td>{item.gallery_count} gambar</td>
                  <td>
                    <span
                      className={`${styles.badge} ${
                        item.status === "published"
                          ? styles.badgePublished
                          : item.status === "draft"
                            ? styles.badgeDraft
                            : styles.badgeArchived
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td>
                    <div className={styles.actions}>
                      <Link
                        href={`/admin/projects/${item.id}/edit`}
                        className={styles.secondaryBtn}
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        className={styles.dangerBtn}
                        disabled={deletingId === item.id}
                        onClick={() => handleDelete(item.id, item.title)}
                      >
                        {deletingId === item.id ? "..." : "Hapus"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
