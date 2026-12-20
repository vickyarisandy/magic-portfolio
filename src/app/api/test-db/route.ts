import { NextResponse } from "next/server";
import db from "@/lib/db";

export async function GET() {
    try {
        const [rows] = await db.query(
            "SELECT NOW() AS server_time, DATABASE() AS database_name"
        );

        return NextResponse.json({
            success: true,
            message: "MySQL connected successfully",
            data: rows,
        });
    } catch (error) {
        console.error(error);

        return NextResponse.json({
            success: false,
            message: "Database connection failed",
        }, { status: 500 });
    }
}