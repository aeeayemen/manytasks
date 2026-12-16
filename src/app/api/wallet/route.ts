import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2";
import { ensureSchema, getPool, isMysqlConfigured } from "@/lib/db";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";
import { DEFAULT_MASTER_VAULT_ADDRESS, MOCK_ADS } from "@/lib/constants";

export async function GET(req: NextRequest) {
  if (!isMysqlConfigured()) {
    return NextResponse.json({ configured: false });
  }

  const metaMaskAddress =
    req.nextUrl.searchParams.get("address")?.toLowerCase() || null;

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

    const adminSettings = {
      masterVaultAddress: settings.master_vault_address as string,
      withdrawalsPaused: Boolean(settings.withdrawals_paused),
      platformClosed: Boolean(settings.platform_closed),
    };

    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const authUserId = verifySessionToken(token);

    if (!authUserId) {
      return NextResponse.json({
        configured: true,
        authenticated: false,
        adminSettings,
      });
    }

    const [userRows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM auth_users WHERE id = ?",
      [authUserId]
    );
    const user = userRows[0];

    if (!user) {
      return NextResponse.json({
        configured: true,
        authenticated: false,
        adminSettings,
      });
    }

    // Link MetaMask wallet_address to this account when connected
    if (
      metaMaskAddress &&
      metaMaskAddress.startsWith("0x") &&
      user.wallet_address !== metaMaskAddress
    ) {
      await pool.query(
        "UPDATE auth_users SET wallet_address = ? WHERE id = ?",
        [metaMaskAddress, authUserId]
      );
      user.wallet_address = metaMaskAddress;
    }

    const [adRows] = await pool.query<RowDataPacket[]>(
      "SELECT ad_id FROM watched_ads WHERE wallet_address = ? AND watch_date = CURDATE()",
      [authUserId]
    );

    const [todayScheduledRows] = await pool.query<RowDataPacket[]>(
      "SELECT id, title, category, advertiser, duration_sec, reward_usd, icon_class FROM scheduled_ads WHERE scheduled_date = CURDATE() AND is_active = 1 ORDER BY id ASC"
    );

    const dailyAds =
      todayScheduledRows.length > 0
        ? todayScheduledRows.map((a) => ({
            id: a.id as string,
            title: a.title as string,
            category: a.category as string,
            advertiser: a.advertiser as string,
            durationSec: Number(a.duration_sec),
            rewardUsd: Number(a.reward_usd),
            iconClass: a.icon_class as string,
          }))
        : MOCK_ADS;

    const [pkgRows] = await pool.query<RowDataPacket[]>(
      "SELECT package_id, package_name, paid_usd, paid_eth, weekly_promise_usd, tx_hash, created_at FROM subscribed_packages WHERE wallet_address = ? ORDER BY created_at DESC",
      [authUserId]
    );

    const [logRows] = await pool.query<RowDataPacket[]>(
      "SELECT id, type, title, amount_usd, tx_hash, details, created_at FROM activity_logs WHERE wallet_address = ? ORDER BY created_at DESC LIMIT 100",
      [authUserId]
    );

    const [wdRows] = await pool.query<RowDataPacket[]>(
      "SELECT id, wallet_address, sub_wallet_id, amount_usd, status, reason, tx_hash, created_at FROM withdrawal_requests WHERE sub_wallet_id = ? ORDER BY created_at DESC",
      [user.sub_wallet_id as string]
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

    return NextResponse.json({
      configured: true,
      authenticated: true,
      isSuspended: Boolean(user.is_suspended),
      adminSettings,
      withdrawalRequests,
      authUser: {
        id: user.id as string,
        fullName: user.full_name as string,
        email: user.email as string,
        phone: (user.phone as string) || null,
        subWalletId: user.sub_wallet_id as string,
        walletAddress: (user.wallet_address as string) || null,
      },
      dailyAds,
      userState: {
        subWalletId: user.sub_wallet_id as string,
        internalBalanceUsd: Number(user.internal_balance_usd || 0),
        adRewardsUsd: Number(user.ad_rewards_usd || 0),
        packagePromisesUsd: Number(user.package_promises_usd || 0),
        referralBonusesUsd: Number(user.referral_bonuses_usd || 0),
        demoInjectedUsd: Number(user.demo_injected_usd || 0),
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
        referralCount: Number(user.referral_count || 0),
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
