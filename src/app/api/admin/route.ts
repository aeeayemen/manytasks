import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2";
import { ensureSchema, getPool, isMysqlConfigured } from "@/lib/db";

const SERVER_ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || "admin123";

export async function GET() {
  if (!isMysqlConfigured()) {
    return NextResponse.json({ configured: false });
  }

  try {
    await ensureSchema();
    const pool = getPool();

    const [settingsRows] = await pool.query<RowDataPacket[]>(
      "SELECT master_vault_address, withdrawals_paused, platform_closed FROM admin_settings WHERE id = 1"
    );
    const settings = settingsRows[0];

    const [userRows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM users ORDER BY updated_at DESC"
    );

    const [pkgCountRows] = await pool.query<RowDataPacket[]>(
      "SELECT wallet_address, COUNT(*) as cnt FROM subscribed_packages GROUP BY wallet_address"
    );
    const pkgCountMap = new Map<string, number>();
    for (const row of pkgCountRows) {
      pkgCountMap.set(row.wallet_address as string, Number(row.cnt));
    }

    const [wdRows] = await pool.query<RowDataPacket[]>(
      "SELECT id, wallet_address, sub_wallet_id, amount_usd, status, reason, tx_hash, created_at FROM withdrawal_requests ORDER BY created_at DESC"
    );

    return NextResponse.json({
      configured: true,
      adminSettings: {
        masterVaultAddress: settings?.master_vault_address as string,
        withdrawalsPaused: Boolean(settings?.withdrawals_paused),
        platformClosed: Boolean(settings?.platform_closed),
      },
      users: userRows.map((u) => ({
        walletAddress: u.wallet_address as string,
        isSuspended: Boolean(u.is_suspended),
        state: {
          subWalletId: u.sub_wallet_id as string,
          internalBalanceUsd: Number(u.internal_balance_usd),
          adRewardsUsd: Number(u.ad_rewards_usd),
          packagePromisesUsd: Number(u.package_promises_usd),
          referralBonusesUsd: Number(u.referral_bonuses_usd),
          demoInjectedUsd: Number(u.demo_injected_usd),
          watchedAdIds: [],
          subscribedPackages: Array.from({
            length: pkgCountMap.get(u.wallet_address as string) || 0,
          }),
          referralCount: Number(u.referral_count),
          logs: [],
        },
      })),
      withdrawalRequests: wdRows.map((r) => ({
        id: r.id as string,
        walletAddress: r.wallet_address as string,
        subWalletId: r.sub_wallet_id as string,
        amountUsd: Number(r.amount_usd),
        status: r.status as "pending" | "approved" | "rejected",
        reason: (r.reason as string) || undefined,
        txHash: (r.tx_hash as string) || undefined,
        createdAt: new Date(r.created_at as string).toISOString(),
      })),
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Admin fetch error" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as Record<string, unknown>;
  const action = body.action as string;

  if (action === "login") {
    const passcode = ((body.passcode as string) || "").trim();
    if (passcode === SERVER_ADMIN_PASSCODE) {
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ ok: false, error: "Invalid passcode" }, { status: 401 });
  }

  if (!isMysqlConfigured()) {
    return NextResponse.json({ configured: false }, { status: 400 });
  }

  try {
    await ensureSchema();
    const pool = getPool();

    if (action === "update_vault") {
      const addr = body.masterVaultAddress as string;
      await pool.query(
        "UPDATE admin_settings SET master_vault_address = ? WHERE id = 1",
        [addr]
      );
      return NextResponse.json({ ok: true });
    }

    if (action === "toggle_withdrawals_paused") {
      const paused = Boolean(body.withdrawalsPaused) ? 1 : 0;
      await pool.query(
        "UPDATE admin_settings SET withdrawals_paused = ? WHERE id = 1",
        [paused]
      );
      return NextResponse.json({ ok: true });
    }

    if (action === "toggle_platform_closed") {
      const closed = Boolean(body.platformClosed) ? 1 : 0;
      await pool.query(
        "UPDATE admin_settings SET platform_closed = ? WHERE id = 1",
        [closed]
      );
      return NextResponse.json({ ok: true });
    }

    if (action === "toggle_suspend") {
      const walletAddress = ((body.walletAddress as string) || "").toLowerCase();
      const clean = walletAddress.replace(/^0x/i, "").toUpperCase();
      const subId = `SUB-${clean.slice(0, 4)}-${clean.slice(-4)}`;

      await pool.query(
        "INSERT IGNORE INTO users (wallet_address, sub_wallet_id, is_suspended) VALUES (?, ?, 0)",
        [walletAddress, subId]
      );
      await pool.query(
        "UPDATE users SET is_suspended = NOT is_suspended WHERE wallet_address = ?",
        [walletAddress]
      );
      return NextResponse.json({ ok: true });
    }

    if (action === "update_withdrawal") {
      const id = body.id as string;
      const status = body.status as string;
      const reason = (body.reason as string) || null;
      const txHash = (body.txHash as string) || null;

      await pool.query(
        "UPDATE withdrawal_requests SET status = ?, reason = COALESCE(?, reason), tx_hash = COALESCE(?, tx_hash) WHERE id = ?",
        [status, reason, txHash, id]
      );
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown admin action" }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Admin action failed" },
      { status: 500 }
    );
  }
}
