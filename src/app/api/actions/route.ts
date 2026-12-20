import { NextRequest, NextResponse } from "next/server";
import { ResultSetHeader, RowDataPacket } from "mysql2";
import { ensureSchema, getPool, isMysqlConfigured } from "@/lib/db";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";
import {
  AD_REWARD_USD,
  PACKAGES,
  computeDynamicAdReward,
  formatRemainingTime,
} from "@/lib/constants";
import { getAddressOnchainBalance, getNetworkMeta } from "@/lib/blockchain";
import { NetworkMode } from "@/types/simulation";

export async function POST(req: NextRequest) {
  if (!isMysqlConfigured()) {
    return NextResponse.json({ configured: false }, { status: 400 });
  }

  try {
    await ensureSchema();
    const pool = getPool();
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const authUserId = verifySessionToken(token);

    if (!authUserId) {
      return NextResponse.json(
        { error: "يرجى تسجيل الدخول أولاً" },
        { status: 401 }
      );
    }

    const body = (await req.json()) as Record<string, unknown>;
    const action = body.action as string;

    const [userRows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM auth_users WHERE id = ?",
      [authUserId]
    );
    const user = userRows[0];
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (Boolean(user.is_suspended) && action !== "reset_wallet") {
      return NextResponse.json(
        { error: "تم تعليق هذا الحساب من قبل الإدارة" },
        { status: 403 }
      );
    }

    if (action === "check_deposit") {
      const [settingsRows] = await pool.query<RowDataPacket[]>(
        "SELECT network_mode FROM admin_settings WHERE id = 1"
      );
      const mode: NetworkMode =
        settingsRows[0]?.network_mode === "mainnet" ? "mainnet" : "testnet";
      const meta = getNetworkMeta(mode);
      const ethUsdRate = Number(body.ethRate || 2500);

      const depositAddress = user.wallet_address as string;
      const balInfo = await getAddressOnchainBalance(
        depositAddress,
        mode,
        ethUsdRate
      );
      const alreadyCredited = Number(user.credited_onchain_usd || 0);
      const deltaUsd = Number((balInfo.usdValue - alreadyCredited).toFixed(2));

      if (deltaUsd >= 0.1) {
        await pool.query(
          "UPDATE auth_users SET deposit_balance_usd = deposit_balance_usd + ?, credited_onchain_usd = ? WHERE id = ?",
          [deltaUsd, balInfo.usdValue, authUserId]
        );
        await pool.query(
          "INSERT INTO activity_logs (id, wallet_address, type, title, amount_usd, details) VALUES (?, ?, 'package', ?, ?, ?)",
          [
            `log-dep-${Date.now()}`,
            authUserId,
            `إيداع مؤكد على شبكة ${meta.chainName}`,
            deltaUsd,
            `تم رصد ${balInfo.nativeFormatted} ${meta.tokenSymbol} وإضافتها لرصيد المحفظة الاشتراك`,
          ]
        );
      }

      return NextResponse.json({
        ok: true,
        creditedDeltaUsd: deltaUsd > 0 ? deltaUsd : 0,
        onchainFormatted: balInfo.nativeFormatted,
        tokenSymbol: meta.tokenSymbol,
      });
    }

    if (action === "complete_ad") {
      const adId = body.adId as string;
      const title = body.title as string;

      const [activeSubs] = await pool.query<RowDataPacket[]>(
        "SELECT weekly_promise_usd FROM subscribed_packages WHERE wallet_address = ? AND expires_at > NOW() ORDER BY expires_at DESC LIMIT 1",
        [authUserId]
      );
      const activeWeeklyPromise = activeSubs[0]
        ? Number(activeSubs[0].weekly_promise_usd)
        : 0;

      const [todayAdsRows] = await pool.query<RowDataPacket[]>(
        "SELECT id, reward_usd FROM scheduled_ads WHERE scheduled_date = CURDATE() AND is_active = 1 ORDER BY id ASC"
      );
      const adIndex = todayAdsRows.findIndex((r) => r.id === adId);
      const totalToday = todayAdsRows.length > 0 ? todayAdsRows.length : 6;
      const baseAdReward =
        adIndex >= 0 ? Number(todayAdsRows[adIndex].reward_usd) : AD_REWARD_USD;

      const rewardUsd =
        activeWeeklyPromise > 0
          ? computeDynamicAdReward(
              adIndex >= 0 ? adIndex : 0,
              totalToday,
              activeWeeklyPromise
            )
          : baseAdReward;

      const [insertRes] = await pool.query<ResultSetHeader>(
        "INSERT IGNORE INTO watched_ads (wallet_address, ad_id, reward_usd, watch_date) VALUES (?, ?, ?, CURDATE())",
        [authUserId, adId, rewardUsd]
      );

      if (insertRes.affectedRows > 0) {
        await pool.query(
          "UPDATE auth_users SET internal_balance_usd = internal_balance_usd + ?, ad_rewards_usd = ad_rewards_usd + ? WHERE id = ?",
          [rewardUsd, rewardUsd, authUserId]
        );
        await pool.query(
          "INSERT INTO activity_logs (id, wallet_address, type, title, amount_usd, details) VALUES (?, ?, 'ad', ?, ?, ?)",
          [
            `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            authUserId,
            `مشاهدة إعلان: ${title}`,
            rewardUsd,
            "تمت إضافة المكافأة إلى رصيد المحفظة الاشتراك",
          ]
        );
      }
      return NextResponse.json({ ok: true, rewardUsd });
    }

    if (action === "subscribe_package") {
      // 1. Lock overlapping subscriptions
      const [activeSubs] = await pool.query<RowDataPacket[]>(
        "SELECT package_name, expires_at FROM subscribed_packages WHERE wallet_address = ? AND expires_at > NOW() ORDER BY expires_at DESC LIMIT 1",
        [authUserId]
      );
      if (activeSubs.length > 0) {
        const remaining = formatRemainingTime(
          new Date(activeSubs[0].expires_at as string).toISOString()
        );
        return NextResponse.json(
          {
            error: `لديك اشتراك فعّال حالياً في (${activeSubs[0].package_name as string}). لا يمكن الاشتراك في باقة أخرى قبل انتهاء المدة المتبقية: ${remaining}.`,
          },
          { status: 409 }
        );
      }

      const packageId = body.packageId as string;
      const pkg = PACKAGES.find((p) => p.id === packageId);
      if (!pkg) {
        return NextResponse.json(
          { error: "الباقة المختارة غير صالحة" },
          { status: 400 }
        );
      }

      // 2. Deduct from Sub-Wallet Deposit Balance (deposit_balance_usd)
      const currentDepositBalance = Number(user.deposit_balance_usd || 0);
      if (currentDepositBalance < pkg.priceUsd) {
        return NextResponse.json(
          {
            error: `رصيد المحفظة الاشتراك الحالي ($${currentDepositBalance.toFixed(2)}) غير كافٍ للاشتراك في ${pkg.name} ($${pkg.priceUsd.toFixed(2)}). يرجى الإيداع في عنوان محفظتك الاشتراك أولاً.`,
          },
          { status: 400 }
        );
      }

      const ledgerTxRef = `LEDGER-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

      await pool.query(
        "UPDATE auth_users SET deposit_balance_usd = deposit_balance_usd - ?, package_promises_usd = package_promises_usd + ? WHERE id = ?",
        [pkg.priceUsd, pkg.weeklyPromiseUsd, authUserId]
      );

      await pool.query(
        "INSERT INTO subscribed_packages (wallet_address, package_id, package_name, paid_usd, paid_eth, weekly_promise_usd, tx_hash, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 7 DAY))",
        [
          authUserId,
          pkg.id,
          pkg.name,
          pkg.priceUsd,
          `${pkg.priceUsd} USD`,
          pkg.weeklyPromiseUsd,
          ledgerTxRef,
        ]
      );

      await pool.query(
        "INSERT INTO activity_logs (id, wallet_address, type, title, amount_usd, details) VALUES (?, ?, 'package', ?, ?, ?)",
        [
          `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          authUserId,
          `تفعيل باقة: ${pkg.name}`,
          pkg.priceUsd,
          `تم خصم $${pkg.priceUsd.toFixed(2)} من رصيد المحفظة الاشتراك وتفعيل عائد أسبوعي $${pkg.weeklyPromiseUsd.toFixed(2)} لمدة 7 أيام`,
        ]
      );

      // Credit real referrer if this user registered via ?ref=
      const referredBy = user.referred_by as string | null;
      if (referredBy && referredBy !== authUserId) {
        const bonus = 100;
        await pool.query(
          "UPDATE auth_users SET internal_balance_usd = internal_balance_usd + ?, referral_bonuses_usd = referral_bonuses_usd + ?, referral_count = referral_count + 1 WHERE id = ?",
          [bonus, bonus, referredBy]
        );
        await pool.query(
          "INSERT INTO activity_logs (id, wallet_address, type, title, amount_usd, details) VALUES (?, ?, 'referral', ?, ?, ?)",
          [
            `log-ref-${Date.now()}`,
            referredBy,
            "مكافأة إحالة حقيقية عبر الرابط",
            bonus,
            `اشتراك حساب مدعو (${user.full_name as string})`,
          ]
        );
      }

      return NextResponse.json({ ok: true, ledgerRef: ledgerTxRef });
    }

    if (action === "request_withdrawal") {
      const currentBal = Number(user.internal_balance_usd || 0);
      if (currentBal < 1000) {
        return NextResponse.json(
          { error: "الحد الأدنى للسحب ($1,000) غير مكتمل" },
          { status: 400 }
        );
      }

      const reqId = `WD-${Math.floor(1000 + Math.random() * 9000)}`;
      const reason =
        (body.reason as string) || "بانتظار المراجعة الفنية من القسم المالي";
      const payoutAddr =
        ((body.walletAddress as string) || "").trim() ||
        (user.wallet_address as string) ||
        authUserId;

      await pool.query(
        "INSERT INTO withdrawal_requests (id, wallet_address, sub_wallet_id, amount_usd, status, reason) VALUES (?, ?, ?, ?, 'pending', ?)",
        [reqId, payoutAddr, user.sub_wallet_id as string, currentBal, reason]
      );
      await pool.query(
        "INSERT INTO activity_logs (id, wallet_address, type, title, amount_usd, details) VALUES (?, ?, 'withdraw_failed', ?, ?, ?)",
        [
          `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          authUserId,
          "طلب سحب أرباح إلى المحفظة",
          currentBal,
          `العنوان: ${payoutAddr} • الطلب قيد المراجعة الفنية`,
        ]
      );

      return NextResponse.json({ ok: true, id: reqId });
    }

    if (action === "reset_wallet") {
      await pool.query("DELETE FROM watched_ads WHERE wallet_address = ?", [
        authUserId,
      ]);
      await pool.query(
        "DELETE FROM subscribed_packages WHERE wallet_address = ?",
        [authUserId]
      );
      await pool.query("DELETE FROM activity_logs WHERE wallet_address = ?", [
        authUserId,
      ]);
      await pool.query(
        "DELETE FROM withdrawal_requests WHERE sub_wallet_id = ?",
        [user.sub_wallet_id as string]
      );
      await pool.query(
        "UPDATE auth_users SET deposit_balance_usd = 0, internal_balance_usd = 0, credited_onchain_usd = 0, ad_rewards_usd = 0, package_promises_usd = 0, referral_bonuses_usd = 0, demo_injected_usd = 0, referral_count = 0 WHERE id = ?",
        [authUserId]
      );
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database action failed" },
      { status: 500 }
    );
  }
}
