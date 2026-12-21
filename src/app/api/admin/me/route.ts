
import { NextRequest, NextResponse } from "next/server";
import {
  getAdminSession,
  SESSION_COOKIE,
} from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get(SESSION_COOKIE)?.value;

    if (!token) {
      return NextResponse.json(
        { authenticated: false },
        { status: 401 }
      );
    }

    const user = await getAdminSession(token);

    if (!user) {
      return NextResponse.json(
        { authenticated: false },
        { status: 401 }
      );
    }

    return NextResponse.json({
      authenticated: true,
      user,
    });
  } catch (error) {
    console.error("Admin session error:", error);

    return NextResponse.json(
      { authenticated: false },
      { status: 500 }
    );
  }
}
