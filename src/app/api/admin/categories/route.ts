import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { getAdminSession, SESSION_COOKIE } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    if (!token || !(await getAdminSession(token))) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const type = request.nextUrl.searchParams.get("type") || "project";
    const [rows] = await db.execute(
      "SELECT id, name, slug, type, status FROM categories WHERE type = ? AND status = 'active' ORDER BY name ASC",
      [type]
    );

    return NextResponse.json({ success: true, data: rows });
  } catch (error) {
    console.error("Categories fetch error:", error);
    return NextResponse.json(
      { success: false, message: "Gagal mengambil kategori." },
      { status: 500 }
    );
  }
}
