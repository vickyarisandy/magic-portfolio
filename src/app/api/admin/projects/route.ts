import { NextRequest, NextResponse } from "next/server";
import { ResultSetHeader, RowDataPacket } from "mysql2";
import db from "@/lib/db";
import { getAdminSession, SESSION_COOKIE } from "@/lib/auth";

export const runtime = "nodejs";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    if (!token || !(await getAdminSession(token))) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const [rows] = await db.execute<RowDataPacket[]>(
      `SELECT p.*, c.name AS category_name,
        (SELECT COUNT(*) FROM project_images pi WHERE pi.project_id = p.id) AS gallery_count
       FROM projects p
       LEFT JOIN categories c ON c.id = p.category_id
       ORDER BY p.sort_order ASC, p.created_at DESC`
    );

    return NextResponse.json({ success: true, data: rows });
  } catch (error) {
    console.error("GET /api/admin/projects error:", error);
    return NextResponse.json(
      { success: false, message: "Gagal mengambil data proyek." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    if (!token || !(await getAdminSession(token))) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const title = String(body.title ?? "").trim();
    if (!title) {
      return NextResponse.json(
        { success: false, message: "Judul proyek wajib diisi." },
        { status: 400 }
      );
    }

    const slug = slugify(String(body.slug || title));
    const categoryId = body.category_id ? Number(body.category_id) : null;
    const client = body.client ? String(body.client).trim() : null;
    const description = body.description ? String(body.description).trim() : null;
    const content = body.content ? String(body.content) : null;
    const thumbnail = body.thumbnail ? String(body.thumbnail).trim() : null;
    const projectUrl = body.project_url ? String(body.project_url).trim() : null;
    const githubUrl = body.github_url ? String(body.github_url).trim() : null;
    const technologies = Array.isArray(body.technologies)
      ? JSON.stringify(body.technologies)
      : body.technologies
        ? String(body.technologies)
        : null;
    const projectDate = body.project_date ? String(body.project_date).trim() : null;
    const isFeatured = body.is_featured ? 1 : 0;
    const sortOrder = Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0;
    const status = ["draft", "published", "archived"].includes(body.status)
      ? body.status
      : "draft";
    const publishedAt = status === "published" ? new Date() : null;

    const [result] = await db.execute<ResultSetHeader>(
      `INSERT INTO projects
        (category_id, title, slug, client, description, content, thumbnail, project_url, github_url, technologies, project_date, is_featured, sort_order, status, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        categoryId,
        title,
        slug,
        client,
        description,
        content,
        thumbnail,
        projectUrl,
        githubUrl,
        technologies,
        projectDate,
        isFeatured,
        sortOrder,
        status,
        publishedAt,
      ]
    );

    const projectId = result.insertId;

    if (Array.isArray(body.gallery) && body.gallery.length > 0) {
      for (let i = 0; i < body.gallery.length; i++) {
        const item = body.gallery[i];
        if (!item?.image) continue;
        await db.execute(
          `INSERT INTO project_images (project_id, image, caption, sort_order) VALUES (?, ?, ?, ?)`,
          [projectId, String(item.image), item.caption ? String(item.caption) : null, i]
        );
      }
    }

    return NextResponse.json({
      success: true,
      id: projectId,
      message: "Proyek berhasil dibuat.",
    });
  } catch (error: unknown) {
    console.error("POST /api/admin/projects error:", error);
    const message =
      error instanceof Error && error.message.includes("Duplicate")
        ? "Slug proyek sudah digunakan, silakan gunakan slug lain."
        : "Gagal menyimpan proyek.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
