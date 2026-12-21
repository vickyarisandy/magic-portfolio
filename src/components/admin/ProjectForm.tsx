"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import styles from "./projects.module.css";

export type GalleryItem = {
  id?: number;
  image: string;
  caption?: string | null;
};

export type ProjectInitialData = {
  id?: number;
  category_id?: number | null;
  title?: string;
  slug?: string;
  client?: string | null;
  description?: string | null;
  content?: string | null;
  thumbnail?: string | null;
  project_url?: string | null;
  github_url?: string | null;
  technologies?: string | null;
  project_date?: string | null;
  is_featured?: number | boolean;
  sort_order?: number;
  status?: "draft" | "published" | "archived";
  gallery?: GalleryItem[];
};

type Category = {
  id: number;
  name: string;
  slug: string;
};

function parseTechnologies(raw?: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.map(String);
  } catch {
    // fallback comma-separated
  }
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function toSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export default function ProjectForm({
  initialData,
  mode,
}: {
  initialData?: ProjectInitialData;
  mode: "create" | "edit";
}) {
  const router = useRouter();
  const contentRef = useRef<HTMLTextAreaElement>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState(initialData?.title ?? "");
  const [slug, setSlug] = useState(initialData?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [categoryId, setCategoryId] = useState<string>(
    initialData?.category_id ? String(initialData.category_id) : ""
  );
  const [client, setClient] = useState(initialData?.client ?? "");
  const [projectDate, setProjectDate] = useState(
    initialData?.project_date ? String(initialData.project_date).slice(0, 10) : ""
  );
  const [projectUrl, setProjectUrl] = useState(initialData?.project_url ?? "");
  const [githubUrl, setGithubUrl] = useState(initialData?.github_url ?? "");
  const [description, setDescription] = useState(initialData?.description ?? "");
  const [content, setContent] = useState(initialData?.content ?? "");
  const [thumbnail, setThumbnail] = useState(initialData?.thumbnail ?? "");
  const [technologies, setTechnologies] = useState<string[]>(
    parseTechnologies(initialData?.technologies)
  );
  const [techInput, setTechInput] = useState("");
  const [gallery, setGallery] = useState<GalleryItem[]>(initialData?.gallery ?? []);
  const [status, setStatus] = useState<"draft" | "published" | "archived">(
    initialData?.status ?? "draft"
  );
  const [isFeatured, setIsFeatured] = useState(Boolean(initialData?.is_featured));
  const [sortOrder, setSortOrder] = useState(String(initialData?.sort_order ?? 0));

  const [previewMode, setPreviewMode] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/categories?type=project")
      .then((res) => res.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setCategories(res.data);
        }
      })
      .catch(() => {});
  }, []);

  function handleTitleChange(val: string) {
    setTitle(val);
    if (!slugTouched) {
      setSlug(toSlug(val));
    }
  }

  function addTech() {
    const clean = techInput.trim();
    if (!clean) return;
    if (!technologies.includes(clean)) {
      setTechnologies([...technologies, clean]);
    }
    setTechInput("");
  }

  async function uploadFile(file: File): Promise<string | null> {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("/api/admin/upload", {
      method: "POST",
      body: formData,
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setError(data.message || "Gagal mengunggah gambar.");
      return null;
    }
    return data.url as string;
  }

  async function handleThumbnailUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingThumb(true);
    setError("");
    const url = await uploadFile(file);
    if (url) setThumbnail(url);
    setUploadingThumb(false);
    e.target.value = "";
  }

  async function handleGalleryUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setUploadingGallery(true);
    setError("");
    const uploaded: GalleryItem[] = [];
    for (const file of files) {
      const url = await uploadFile(file);
      if (url) uploaded.push({ image: url, caption: "" });
    }
    if (uploaded.length > 0) {
      setGallery((prev) => [...prev, ...uploaded]);
    }
    setUploadingGallery(false);
    e.target.value = "";
  }

  function insertMarkdown(prefix: string, suffix = "") {
    const el = contentRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || "teks";
    const next =
      content.slice(0, start) + prefix + selected + suffix + content.slice(end);
    setContent(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    }, 0);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const payload = {
      title,
      slug,
      category_id: categoryId ? Number(categoryId) : null,
      client,
      project_date: projectDate || null,
      project_url: projectUrl,
      github_url: githubUrl,
      description,
      content,
      thumbnail,
      technologies,
      gallery,
      status,
      is_featured: isFeatured,
      sort_order: Number(sortOrder) || 0,
    };

    try {
      const endpoint =
        mode === "create"
          ? "/api/admin/projects"
          : `/api/admin/projects/${initialData?.id}`;
      const method = mode === "create" ? "POST" : "PUT";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json();

      if (!res.ok || !result.success) {
        setError(result.message || "Gagal menyimpan proyek.");
        return;
      }

      router.push("/admin/projects");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan saat menyimpan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {error && <div className={styles.errorBox}>{error}</div>}

      <div className={styles.formGrid}>
        <div>
          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Informasi Proyek</h2>

            <div className={styles.field}>
              <label className={styles.label}>Judul Proyek *</label>
              <input
                className={styles.input}
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Contoh: Redesign Dashboard Analytics"
                required
              />
            </div>

            <div className={styles.row2}>
              <div className={styles.field}>
                <label className={styles.label}>Slug URL</label>
                <input
                  className={styles.input}
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value);
                  }}
                  placeholder="redesign-dashboard-analytics"
                />
              </div>

              <div className={styles.field}>
                <label className={styles.label}>Kategori</label>
                <select
                  className={styles.selectInput}
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  <option value="">-- Pilih Kategori --</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className={styles.row2}>
              <div className={styles.field}>
                <label className={styles.label}>Klien</label>
                <input
                  className={styles.input}
                  value={client}
                  onChange={(e) => setClient(e.target.value)}
                  placeholder="Nama klien / perusahaan"
                />
              </div>

              <div className={styles.field}>
                <label className={styles.label}>Tanggal Proyek</label>
                <input
                  type="date"
                  className={styles.input}
                  value={projectDate}
                  onChange={(e) => setProjectDate(e.target.value)}
                />
              </div>
            </div>

            <div className={styles.field}>
              <label className={styles.label}>Deskripsi Singkat</label>
              <textarea
                className={styles.textarea}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ringkasan singkat proyek..."
              />
            </div>
          </div>

          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Editor Konten (Markdown)</h2>
            <div className={styles.editorToolbar}>
              <div className={styles.editorBtns}>
                <button
                  type="button"
                  className={styles.editorBtn}
                  onClick={() => insertMarkdown("## ")}
                >
                  H2
                </button>
                <button
                  type="button"
                  className={styles.editorBtn}
                  onClick={() => insertMarkdown("**", "**")}
                >
                  Bold
                </button>
                <button
                  type="button"
                  className={styles.editorBtn}
                  onClick={() => insertMarkdown("*", "*")}
                >
                  Italic
                </button>
                <button
                  type="button"
                  className={styles.editorBtn}
                  onClick={() => insertMarkdown("- ")}
                >
                  List
                </button>
                <button
                  type="button"
                  className={styles.editorBtn}
                  onClick={() => insertMarkdown("`", "`")}
                >
                  Code
                </button>
                <button
                  type="button"
                  className={styles.editorBtn}
                  onClick={() => insertMarkdown("[", "](https://)")}
                >
                  Link
                </button>
              </div>
              <button
                type="button"
                className={styles.editorBtn}
                onClick={() => setPreviewMode((p) => !p)}
              >
                {previewMode ? "Mode Edit" : "Preview"}
              </button>
            </div>

            {previewMode ? (
              <div className={styles.editorPreview}>
                {content || "Belum ada konten."}
              </div>
            ) : (
              <textarea
                ref={contentRef}
                className={styles.editorTextarea}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Tulis detail studi kasus atau konten proyek dengan format Markdown..."
              />
            )}
          </div>

          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Galeri Gambar</h2>
            <div className={styles.uploadBox}>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleGalleryUpload}
                disabled={uploadingGallery}
              />
              {uploadingGallery && <p>Mengunggah gambar galeri...</p>}
            </div>

            {gallery.length > 0 && (
              <div className={styles.galleryGrid}>
                {gallery.map((item, idx) => (
                  <div key={`${item.image}-${idx}`} className={styles.galleryItem}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.image} alt={item.caption || `Gallery ${idx + 1}`} />
                    <input
                      className={styles.input}
                      style={{ marginBottom: 8, padding: "6px 8px", fontSize: 12 }}
                      placeholder="Caption (opsional)"
                      value={item.caption ?? ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setGallery((prev) =>
                          prev.map((g, i) => (i === idx ? { ...g, caption: val } : g))
                        );
                      }}
                    />
                    <button
                      type="button"
                      className={styles.dangerBtn}
                      style={{ width: "100%" }}
                      onClick={() =>
                        setGallery((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      Hapus
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div>
          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Publikasi</h2>

            <div className={styles.field}>
              <label className={styles.label}>Status</label>
              <select
                className={styles.selectInput}
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "draft" | "published" | "archived")
                }
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div className={styles.field}>
              <label className={styles.label}>Urutan Tampil</label>
              <input
                type="number"
                className={styles.input}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.checkboxRow}>
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                Tampilkan sebagai Featured Project
              </label>
            </div>

            <div className={styles.actions} style={{ marginTop: 18 }}>
              <button
                type="submit"
                className={styles.primaryBtn}
                disabled={saving}
                style={{ flex: 1, justifyContent: "center" }}
              >
                {saving
                  ? "Menyimpan..."
                  : mode === "create"
                    ? "Simpan Proyek"
                    : "Update Proyek"}
              </button>
              <Link href="/admin/projects" className={styles.secondaryBtn}>
                Batal
              </Link>
            </div>
          </div>

          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Thumbnail</h2>
            {thumbnail ? (
              <div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={thumbnail} alt="Thumbnail preview" className={styles.previewImg} />
                <button
                  type="button"
                  className={styles.dangerBtn}
                  onClick={() => setThumbnail("")}
                >
                  Hapus Thumbnail
                </button>
              </div>
            ) : (
              <div className={styles.uploadBox}>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleThumbnailUpload}
                  disabled={uploadingThumb}
                />
                {uploadingThumb && <p>Mengunggah thumbnail...</p>}
              </div>
            )}
          </div>

          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Teknologi</h2>
            <div className={styles.actions}>
              <input
                className={styles.input}
                value={techInput}
                onChange={(e) => setTechInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTech();
                  }
                }}
                placeholder="Contoh: Next.js, MySQL"
              />
              <button type="button" className={styles.secondaryBtn} onClick={addTech}>
                Tambah
              </button>
            </div>
            {technologies.length > 0 && (
              <div className={styles.tagList}>
                {technologies.map((tech) => (
                  <span key={tech} className={styles.tag}>
                    {tech}
                    <button
                      type="button"
                      onClick={() =>
                        setTechnologies((prev) => prev.filter((t) => t !== tech))
                      }
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Tautan</h2>
            <div className={styles.field}>
              <label className={styles.label}>Live URL</label>
              <input
                type="url"
                className={styles.input}
                value={projectUrl}
                onChange={(e) => setProjectUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>GitHub URL</label>
              <input
                type="url"
                className={styles.input}
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/..."
              />
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
