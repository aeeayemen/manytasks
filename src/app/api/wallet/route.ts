import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2";
import { Wallet } from "ethers";
import { ensureSchema, getPool, isMysqlConfigured } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  encryptPrivateKey,
  verifySessionToken,
} from "@/lib/auth";
import {
  DEFAULT_MASTER_VAULT_ADDRESS,
  MOCK_ADS,
  computeDynamicAdReward,
} from "@/lib/constants";
import { AD_TEMPLATES } from "@/lib/adsSeeder";
import { getAddressOnchainBalance, getNetworkMeta } from "@/lib/blockchain";
import { NetworkMode } from "@/types/simulation";

export async function GET(req: NextRequest) {
  if (!isMysqlConfigured()) {
    return NextResponse.json({ configured: false });
  }

  const ethRateParam = Number(req.nextUrl.searchParams.get("ethRate") || 2500);
  const ethUsdRate = ethRateParam > 0 ? ethRateParam : 2500;

  try {
    await ensureSchema();
    const pool = getPool();

    const [settingsRows] = await pool.query<RowDataPacket[]>(
      "SELECT master_vault_address, network_mode, withdrawals_paused, platform_closed FROM admin_settings WHERE id = 1"
    );
    const settings = settingsRows[0] || {
      master_vault_address: DEFAULT_MASTER_VAULT_ADDRESS,
      network_mode: process.env.NETWORK_MODE === "mainnet" ? "mainnet" : "testnet",
      withdrawals_paused: 1,
      platform_closed: 0,
    };

    const networkMode: NetworkMode =
      settings.network_mode === "mainnet" ? "mainnet" : "testnet";
    const networkMeta = getNetworkMeta(networkMode);

    const adminSettings = {
      masterVaultAddress: settings.master_vault_address as string,
      networkMode,
      networkMeta,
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

    // Ensure legacy users without an auto-generated wallet get one automatically
    if (!user.wallet_address || !user.encrypted_private_key) {
      const gen = Wallet.createRandom();
      const addr = gen.address.toLowerCase();
      const enc = encryptPrivateKey(gen.privateKey);
      await pool.query(
        "UPDATE auth_users SET wallet_address = ?, encrypted_private_key = ? WHERE id = ?",
        [addr, enc, authUserId]
      );
      user.wallet_address = addr;
      user.encrypted_private_key = enc;
    }

    // Auto-monitor on-chain deposit on the active network (Sepolia or BSC BEP20)
    const depositAddress = user.wallet_address as string;
    try {
      const balInfo = await getAddressOnchainBalance(
        depositAddress,
        networkMode,
        ethUsdRate
      );
      const alreadyCredited = Number(user.credited_onchain_usd || 0);
      const deltaUsd = Number((balInfo.usdValue - alreadyCredited).toFixed(2));
      if (deltaUsd >= 0.1) {
        await pool.query(
          "UPDATE auth_users SET deposit_balance_usd = deposit_balance_usd + ?, credited_onchain_usd = ? WHERE id = ?",
          [deltaUsd, balInfo.usdValue, authUserId]
        );
        user.deposit_balance_usd =
          Number(user.deposit_balance_usd || 0) + deltaUsd;
        await pool.query(
          "INSERT INTO activity_logs (id, wallet_address, type, title, amount_usd, details) VALUES (?, ?, 'package', ?, ?, ?)",
          [
            `log-dep-${Date.now()}`,
            authUserId,
            `إيداع مؤكد على شبكة ${networkMeta.chainName}`,
            deltaUsd,
            `تم رصد ${balInfo.nativeFormatted} ${networkMeta.tokenSymbol} وإضافتها لرصيد المحفظة الاشتراك`,
          ]
        );
      }
    } catch {
      // Ignore transient RPC timeouts during polling
    }

    const [adRows] = await pool.query<RowDataPacket[]>(
      "SELECT ad_id FROM watched_ads WHERE wallet_address = ? AND watch_date = CURDATE()",
      [authUserId]
    );

    const [pkgRows] = await pool.query<RowDataPacket[]>(
      "SELECT package_id, package_name, paid_usd, paid_eth, weekly_promise_usd, tx_hash, expires_at, created_at FROM subscribed_packages WHERE wallet_address = ? ORDER BY created_at DESC",
      [authUserId]
    );

    const nowMs = Date.now();
    const subscribedPackages = pkgRows.map((p) => {
      const createdAt = new Date(p.created_at as string);
      const expiresAt = p.expires_at
        ? new Date(p.expires_at as string)
        : new Date(createdAt.getTime() + 7 * 24 * 60 * 60 * 1000);
      return {
        packageId: p.package_id as string,
        packageName: p.package_name as string,
        paidUsd: Number(p.paid_usd),
        paidEth: p.paid_eth as string,
        weeklyPromiseUsd: Number(p.weekly_promise_usd),
        txHash: p.tx_hash as string,
        subscribedAt: createdAt.toISOString(),
        expiresAt: expiresAt.toISOString(),
      };
    });

    const activePkg = subscribedPackages.find(
      (p) => new Date(p.expiresAt).getTime() > nowMs
    );
    const activeWeeklyPromise = activePkg ? activePkg.weeklyPromiseUsd : 0;

    const [todayScheduledRows] = await pool.query<RowDataPacket[]>(
      "SELECT id, title, description, image_url, category, advertiser, duration_sec, reward_usd, icon_class FROM scheduled_ads WHERE scheduled_date = CURDATE() AND is_active = 1 ORDER BY id ASC"
    );

    const rawAds =
      todayScheduledRows.length > 0
        ? todayScheduledRows.map((a, idx) => {
            const tpl = AD_TEMPLATES[idx % AD_TEMPLATES.length];
            return {
              id: a.id as string,
              title: (a.title as string) || tpl.title,
              description: (a.description as string) || tpl.description,
              highlights: tpl.highlights,
              imageUrl: (a.image_url as string) || tpl.imageUrl,
              category: a.category as string,
              advertiser: a.advertiser as string,
              durationSec: Number(a.duration_sec),
              rewardUsd: Number(a.reward_usd),
              iconClass: a.icon_class as string,
            };
          })
        : MOCK_ADS;

    const dailyAds = rawAds.map((ad, idx) => ({
      ...ad,
      rewardUsd:
        activeWeeklyPromise > 0
          ? computeDynamicAdReward(idx, rawAds.length, activeWeeklyPromise)
          : ad.rewardUsd,
    }));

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

    // Never send encrypted_private_key to frontend!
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
        walletAddress: depositAddress,
      },
      dailyAds,
      userState: {
        subWalletId: user.sub_wallet_id as string,
        depositBalanceUsd: Number(user.deposit_balance_usd || 0),
        internalBalanceUsd: Number(user.internal_balance_usd || 0),
        adRewardsUsd: Number(user.ad_rewards_usd || 0),
        packagePromisesUsd: Number(user.package_promises_usd || 0),
        referralBonusesUsd: Number(user.referral_bonuses_usd || 0),
        demoInjectedUsd: Number(user.demo_injected_usd || 0),
        watchedAdIds: adRows.map((a) => a.ad_id as string),
        subscribedPackages,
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
