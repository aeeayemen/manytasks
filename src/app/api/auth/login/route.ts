import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2";
import { ensureSchema, getPool, isMysqlConfigured } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  if (!isMysqlConfigured()) {
    return NextResponse.json(
      { error: "قاعدة البيانات غير مهيأة" },
      { status: 500 }
    );
  }

  try {
    await ensureSchema();
    const pool = getPool();
    const body = (await req.json()) as {
      email?: string;
      password?: string;
    };

    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "يرجى إدخال البريد الإلكتروني وكلمة المرور." },
        { status: 400 }
      );
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT id, full_name, email, phone, password_hash, sub_wallet_id FROM auth_users WHERE email = ?",
      [email]
    );

    const user = rows[0];
    if (!user || !verifyPassword(password, user.password_hash as string)) {
      return NextResponse.json(
        { error: "البريد الإلكتروني أو كلمة المرور غير صحيحة." },
        { status: 401 }
      );
    }

    const token = signSessionToken(user.id as string);
    const res = NextResponse.json({
      ok: true,
      user: {
        id: user.id as string,
        fullName: user.full_name as string,
        email: user.email as string,
        phone: (user.phone as string) || null,
        subWalletId: user.sub_wallet_id as string,
      },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "فشل تسجيل الدخول" },
      { status: 500 }
    );
  }
}
