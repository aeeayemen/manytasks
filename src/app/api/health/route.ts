import { NextResponse } from "next/server";
import { ensureSchema, getPool, isMysqlConfigured } from "@/lib/db";

export async function GET() {
  if (!isMysqlConfigured()) {
    return NextResponse.json({
      mysqlConfigured: false,
      connected: false,
      message: "Clever Cloud MySQL credentials are not set in .env.local",
    });
  }

  try {
    await ensureSchema();
    const pool = getPool();
    await pool.query("SELECT 1");
    return NextResponse.json({
      mysqlConfigured: true,
      connected: true,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        mysqlConfigured: true,
        connected: false,
        error: err instanceof Error ? err.message : "Database connection failed",
      },
      { status: 500 }
    );
  }
}
