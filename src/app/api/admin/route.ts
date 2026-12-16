import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2";
import { ensureSchema, getPool, isMysqlConfigured } from "@/lib/db";
import { buildScheduledAdsRows } from "@/lib/adsSeeder";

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
      "SELECT * FROM auth_users ORDER BY updated_at DESC"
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

    const [adsStatsRows] = await pool.query<RowDataPacket[]>(
      "SELECT COUNT(*) AS total, MAX(scheduled_date) AS max_date FROM scheduled_ads WHERE is_active = 1"
    );
    const [todayAdsRows] = await pool.query<RowDataPacket[]>(
      "SELECT id, title, category, advertiser, duration_sec, reward_usd, scheduled_date FROM scheduled_ads WHERE scheduled_date = CURDATE() AND is_active = 1 ORDER BY id ASC"
    );

    return NextResponse.json({
      configured: true,
      adminSettings: {
        masterVaultAddress: settings?.master_vault_address as string,
        withdrawalsPaused: Boolean(settings?.withdrawals_paused),
        platformClosed: Boolean(settings?.platform_closed),
      },
      users: userRows.map((u) => ({
        walletAddress: (u.wallet_address as string) || (u.id as string),
        isSuspended: Boolean(u.is_suspended),
        authUser: {
          id: u.id as string,
          fullName: u.full_name as string,
          email: u.email as string,
          phone: (u.phone as string) || null,
          subWalletId: u.sub_wallet_id as string,
          walletAddress: (u.wallet_address as string) || null,
        },
        state: {
          subWalletId: u.sub_wallet_id as string,
          internalBalanceUsd: Number(u.internal_balance_usd),
          adRewardsUsd: Number(u.ad_rewards_usd),
          packagePromisesUsd: Number(u.package_promises_usd),
          referralBonusesUsd: Number(u.referral_bonuses_usd),
          demoInjectedUsd: Number(u.demo_injected_usd),
          watchedAdIds: [],
          subscribedPackages: Array.from({
            length: pkgCountMap.get(u.id as string) || 0,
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
      scheduledAdsStats: {
        totalScheduledAds: Number(adsStatsRows[0]?.total || 0),
        lastScheduledDate: adsStatsRows[0]?.max_date
          ? new Date(adsStatsRows[0].max_date as string)
              .toISOString()
              .slice(0, 10)
          : null,
        todayAds: todayAdsRows.map((a) => ({
          id: a.id as string,
          title: a.title as string,
          category: a.category as string,
          advertiser: a.advertiser as string,
          durationSec: Number(a.duration_sec),
          rewardUsd: Number(a.reward_usd),
        })),
      },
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
    return NextResponse.json(
      { ok: false, error: "Invalid passcode" },
      { status: 401 }
    );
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
      const identifier = ((body.walletAddress as string) || "").trim();
      await pool.query(
        "UPDATE auth_users SET is_suspended = NOT is_suspended WHERE id = ? OR LOWER(wallet_address) = ?",
        [identifier, identifier.toLowerCase()]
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

    if (action === "create_scheduled_ad") {
      const title = ((body.title as string) || "").trim();
      const category = ((body.category as string) || "إعلانات مميزة").trim();
      const advertiser = ((body.advertiser as string) || "شريك معلن").trim();
      const durationSec = Math.max(3, Number(body.durationSec || 5));
      const rewardUsd = Math.max(0.05, Number(body.rewardUsd || 0.1));
      const scheduledDate = ((body.scheduledDate as string) || "").trim();

      if (!title || !scheduledDate) {
        return NextResponse.json(
          { error: "يرجى إدخال عنوان الإعلان وتاريخ الجدولة" },
          { status: 400 }
        );
      }

      const id = `ad-custom-${Date.now()}`;
      await pool.query(
        "INSERT INTO scheduled_ads (id, title, category, advertiser, duration_sec, reward_usd, icon_class, scheduled_date) VALUES (?, ?, ?, ?, ?, ?, 'fa-solid fa-bullhorn', ?)",
        [id, title, category, advertiser, durationSec, rewardUsd, scheduledDate]
      );
      return NextResponse.json({ ok: true, id });
    }

    if (action === "delete_scheduled_ad") {
      const id = body.id as string;
      await pool.query("DELETE FROM scheduled_ads WHERE id = ?", [id]);
      return NextResponse.json({ ok: true });
    }

    if (action === "extend_year_ads") {
      const [maxRows] = await pool.query<RowDataPacket[]>(
        "SELECT MAX(scheduled_date) AS max_date FROM scheduled_ads"
      );
      const base = maxRows[0]?.max_date
        ? new Date(maxRows[0].max_date as string)
        : new Date();
      const nextStart = new Date(
        Date.UTC(
          base.getUTCFullYear(),
          base.getUTCMonth(),
          base.getUTCDate() + 1
        )
      );
      const rows = buildScheduledAdsRows(nextStart, 365, 6);
      const batchSize = 500;
      for (let i = 0; i < rows.length; i += batchSize) {
        const chunk = rows.slice(i, i + batchSize);
        await pool.query(
          "INSERT IGNORE INTO scheduled_ads (id, title, category, advertiser, duration_sec, reward_usd, icon_class, scheduled_date) VALUES ?",
          [chunk]
        );
      }
      return NextResponse.json({ ok: true, added: rows.length });
    }

    return NextResponse.json({ error: "Unknown admin action" }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Admin action failed" },
      { status: 500 }
    );
  }
}
