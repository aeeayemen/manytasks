import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2";
import { ensureSchema, getPool, isMysqlConfigured } from "@/lib/db";
import { DEFAULT_MASTER_VAULT_ADDRESS } from "@/lib/constants";

function generateSubWalletId(address: string): string {
  const clean = address.replace(/^0x/i, "").toUpperCase();
  return `SUB-${clean.slice(0, 4)}-${clean.slice(-4)}`;
}

export async function GET(req: NextRequest) {
  if (!isMysqlConfigured()) {
    return NextResponse.json({ configured: false });
  }

  const address = req.nextUrl.searchParams.get("address")?.toLowerCase();
  const ref = req.nextUrl.searchParams.get("ref")?.toLowerCase() || null;

  try {
    await ensureSchema();
    const pool = getPool();

    const [settingsRows] = await pool.query<RowDataPacket[]>(
      "SELECT master_vault_address, withdrawals_paused, platform_closed FROM admin_settings WHERE id = 1"
    );
    const settings = settingsRows[0] || {
      master_vault_address: DEFAULT_MASTER_VAULT_ADDRESS,
      withdrawals_paused: 1,
      platform_closed: 0,
    };

    const [wdRows] = await pool.query<RowDataPacket[]>(
      "SELECT id, wallet_address, sub_wallet_id, amount_usd, status, reason, tx_hash, created_at FROM withdrawal_requests ORDER BY created_at DESC"
    );

    const withdrawalRequests = wdRows.map((r) => ({
      id: r.id as string,
      walletAddress: r.wallet_address as string,
      subWalletId: r.sub_wallet_id as string,
      amountUsd: Number(r.amount_usd),
      status: r.status as "pending" | "approved" | "rejected",
      reason: (r.reason as string) || undefined,
      txHash: (r.tx_hash as string) || undefined,
      createdAt: new Date(r.created_at as string).toISOString(),
    }));

    if (!address) {
      return NextResponse.json({
        configured: true,
        adminSettings: {
          masterVaultAddress: settings.master_vault_address as string,
          withdrawalsPaused: Boolean(settings.withdrawals_paused),
          platformClosed: Boolean(settings.platform_closed),
        },
        withdrawalRequests,
      });
    }

    const subWalletId = generateSubWalletId(address);
    const validRef = ref && ref !== address && ref.startsWith("0x") ? ref : null;

    await pool.query(
      `INSERT IGNORE INTO users (wallet_address, sub_wallet_id, referred_by) VALUES (?, ?, ?)`,
      [address, subWalletId, validRef]
    );

    const [userRows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM users WHERE wallet_address = ?",
      [address]
    );
    const user = userRows[0];

    const [adRows] = await pool.query<RowDataPacket[]>(
      "SELECT ad_id FROM watched_ads WHERE wallet_address = ?",
      [address]
    );

    const [pkgRows] = await pool.query<RowDataPacket[]>(
      "SELECT package_id, package_name, paid_usd, paid_eth, weekly_promise_usd, tx_hash, created_at FROM subscribed_packages WHERE wallet_address = ? ORDER BY created_at DESC",
      [address]
    );

    const [logRows] = await pool.query<RowDataPacket[]>(
      "SELECT id, type, title, amount_usd, tx_hash, details, created_at FROM activity_logs WHERE wallet_address = ? ORDER BY created_at DESC LIMIT 100",
      [address]
    );

    return NextResponse.json({
      configured: true,
      isSuspended: Boolean(user?.is_suspended),
      adminSettings: {
        masterVaultAddress: settings.master_vault_address as string,
        withdrawalsPaused: Boolean(settings.withdrawals_paused),
        platformClosed: Boolean(settings.platform_closed),
      },
      withdrawalRequests,
      userState: {
        subWalletId: (user?.sub_wallet_id as string) || subWalletId,
        internalBalanceUsd: Number(user?.internal_balance_usd || 0),
        adRewardsUsd: Number(user?.ad_rewards_usd || 0),
        packagePromisesUsd: Number(user?.package_promises_usd || 0),
        referralBonusesUsd: Number(user?.referral_bonuses_usd || 0),
        demoInjectedUsd: Number(user?.demo_injected_usd || 0),
        watchedAdIds: adRows.map((a) => a.ad_id as string),
        subscribedPackages: pkgRows.map((p) => ({
          packageId: p.package_id as string,
          packageName: p.package_name as string,
          paidUsd: Number(p.paid_usd),
          paidEth: p.paid_eth as string,
          weeklyPromiseUsd: Number(p.weekly_promise_usd),
          txHash: p.tx_hash as string,
          subscribedAt: new Date(p.created_at as string).toISOString(),
        })),
        referralCount: Number(user?.referral_count || 0),
        logs: logRows.map((l) => ({
          id: l.id as string,
          timestamp: new Date(l.created_at as string).toISOString(),
          type: l.type as string,
          title: l.title as string,
          amountUsd: Number(l.amount_usd),
          txHash: (l.tx_hash as string) || undefined,
          details: (l.details as string) || undefined,
        })),
      },
    });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        configured: true,
        error: err instanceof Error ? err.message : "Database error",
      },
      { status: 500 }
    );
  }
}
