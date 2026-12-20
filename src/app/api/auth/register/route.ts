import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2";
import { Wallet } from "ethers";
import { ensureSchema, getPool, isMysqlConfigured } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  encryptPrivateKey,
  hashPassword,
  signSessionToken,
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
      fullName?: string;
      email?: string;
      phone?: string;
      password?: string;
      ref?: string;
    };

    const fullName = (body.fullName || "").trim();
    const email = (body.email || "").trim().toLowerCase();
    const phone = (body.phone || "").trim() || null;
    const password = body.password || "";
    const refInput = (body.ref || "").trim();

    if (fullName.length < 2) {
      return NextResponse.json(
        { error: "يرجى إدخال الاسم الكامل بشكل صحيح." },
        { status: 400 }
      );
    }
    if (!email.includes("@")) {
      return NextResponse.json(
        { error: "يرجى إدخال بريد إلكتروني صحيح." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "يجب أن تكون كلمة المرور 6 أحرف على الأقل." },
        { status: 400 }
      );
    }

    const [existing] = await pool.query<RowDataPacket[]>(
      "SELECT id FROM auth_users WHERE email = ?",
      [email]
    );
    if (existing.length > 0) {
      return NextResponse.json(
        { error: "البريد الإلكتروني مسجل مسبقاً. يرجى تسجيل الدخول." },
        { status: 409 }
      );
    }

    const userId = `USR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const subWalletId = `SUB-NP-${Math.floor(10000 + Math.random() * 90000)}`;
    const passwordHash = hashPassword(password);

    // Auto-generate unique EVM wallet in backend & encrypt private key with AES-256-GCM
    const generatedWallet = Wallet.createRandom();
    const depositAddress = generatedWallet.address.toLowerCase();
    const encryptedPk = encryptPrivateKey(generatedWallet.privateKey);

    let referredById: string | null = null;
    if (refInput) {
      const [refRows] = await pool.query<RowDataPacket[]>(
        "SELECT id FROM auth_users WHERE id = ? OR sub_wallet_id = ? OR LOWER(wallet_address) = ? LIMIT 1",
        [refInput, refInput, refInput.toLowerCase()]
      );
      if (refRows.length > 0) {
        referredById = refRows[0].id as string;
      }
    }

    await pool.query(
      `INSERT INTO auth_users (id, full_name, email, phone, password_hash, sub_wallet_id, wallet_address, encrypted_private_key, referred_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        fullName,
        email,
        phone,
        passwordHash,
        subWalletId,
        depositAddress,
        encryptedPk,
        referredById,
      ]
    );

    await pool.query(
      `INSERT INTO activity_logs (id, wallet_address, type, title, amount_usd, details)
       VALUES (?, ?, 'demo_fill', ?, 0, ?)`,
      [
        `log-reg-${Date.now()}`,
        userId,
        `إنشاء الحساب وتوليد المحفظة (${subWalletId})`,
        `عنوان الإيداع: ${depositAddress}`,
      ]
    );

    const token = signSessionToken(userId);
    const res = NextResponse.json({
      ok: true,
      user: {
        id: userId,
        fullName,
        email,
        phone,
        subWalletId,
        walletAddress: depositAddress,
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
      { error: err instanceof Error ? err.message : "فشل إنشاء الحساب" },
      { status: 500 }
    );
  }
}
