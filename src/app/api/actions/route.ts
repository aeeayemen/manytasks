import { NextRequest, NextResponse } from "next/server";
import { ResultSetHeader, RowDataPacket } from "mysql2";
import { ensureSchema, getPool, isMysqlConfigured } from "@/lib/db";

export async function POST(req: NextRequest) {
  if (!isMysqlConfigured()) {
    return NextResponse.json({ configured: false }, { status: 400 });
  }

  try {
    await ensureSchema();
    const pool = getPool();
    const body = (await req.json()) as Record<string, unknown>;
    const action = body.action as string;
    const address = ((body.address as string) || "").toLowerCase();

    if (!address) {
      return NextResponse.json(
        { error: "Wallet address is required" },
        { status: 400 }
      );
    }

    const [userRows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM users WHERE wallet_address = ?",
      [address]
    );
    const user = userRows[0];
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (Boolean(user.is_suspended) && action !== "reset_wallet") {
      return NextResponse.json(
        { error: "Account is suspended by administrator" },
        { status: 403 }
      );
    }

    if (action === "complete_ad") {
      const adId = body.adId as string;
      const title = body.title as string;
      const rewardUsd = Number(body.rewardUsd || 0.1);

      const [insertRes] = await pool.query<ResultSetHeader>(
        "INSERT IGNORE INTO watched_ads (wallet_address, ad_id, reward_usd) VALUES (?, ?, ?)",
        [address, adId, rewardUsd]
      );

      if (insertRes.affectedRows > 0) {
        await pool.query(
          "UPDATE users SET internal_balance_usd = internal_balance_usd + ?, ad_rewards_usd = ad_rewards_usd + ? WHERE wallet_address = ?",
          [rewardUsd, rewardUsd, address]
        );
        await pool.query(
          "INSERT INTO activity_logs (id, wallet_address, type, title, amount_usd, details) VALUES (?, ?, 'ad', ?, ?, ?)",
          [
            `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            address,
            `مشاهدة إعلان: ${title}`,
            rewardUsd,
            "تمت إضافة المكافأة إلى رصيد المحفظة الفرعية",
          ]
        );
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "subscribe_package") {
      const packageId = body.packageId as string;
      const packageName = body.packageName as string;
      const paidUsd = Number(body.paidUsd);
      const paidEth = body.paidEth as string;
      const weeklyPromiseUsd = Number(body.weeklyPromiseUsd);
      const txHash = body.txHash as string;

      await pool.query(
        "INSERT INTO subscribed_packages (wallet_address, package_id, package_name, paid_usd, paid_eth, weekly_promise_usd, tx_hash) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [
          address,
          packageId,
          packageName,
          paidUsd,
          paidEth,
          weeklyPromiseUsd,
          txHash,
        ]
      );
      await pool.query(
        "UPDATE users SET package_promises_usd = package_promises_usd + ? WHERE wallet_address = ?",
        [weeklyPromiseUsd, address]
      );
      await pool.query(
        "INSERT INTO activity_logs (id, wallet_address, type, title, amount_usd, tx_hash, details) VALUES (?, ?, 'package', ?, ?, ?, ?)",
        [
          `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          address,
          `اشتراك فعلي: ${packageName}`,
          weeklyPromiseUsd,
          txHash,
          `تم تحويل ${paidEth} ETH (${paidUsd} USD) وتفعيل العائد الأسبوعي`,
        ]
      );

      // Credit real referrer if this user registered via a ?ref= link
      const referredBy = user.referred_by as string | null;
      if (referredBy && referredBy !== address) {
        const bonus = 100;
        await pool.query(
          "UPDATE users SET internal_balance_usd = internal_balance_usd + ?, referral_bonuses_usd = referral_bonuses_usd + ?, referral_count = referral_count + 1 WHERE wallet_address = ?",
          [bonus, bonus, referredBy]
        );
        await pool.query(
          "INSERT INTO activity_logs (id, wallet_address, type, title, amount_usd, details) VALUES (?, ?, 'referral', ?, ?, ?)",
          [
            `log-ref-${Date.now()}`,
            referredBy,
            "مكافأة إحالة حقيقية عبر الرابط",
            bonus,
            `اشتراك محفظة مدعوة (${address.slice(0, 6)}...${address.slice(-4)})`,
          ]
        );
      }

      return NextResponse.json({ ok: true });
    }

    if (action === "referral_bonus") {
      const bonus = Number(body.bonusUsd || 100);
      await pool.query(
        "UPDATE users SET internal_balance_usd = internal_balance_usd + ?, referral_bonuses_usd = referral_bonuses_usd + ?, referral_count = referral_count + 1 WHERE wallet_address = ?",
        [bonus, bonus, address]
      );
      await pool.query(
        "INSERT INTO activity_logs (id, wallet_address, type, title, amount_usd, details) VALUES (?, ?, 'referral', ?, ?, ?)",
        [
          `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          address,
          "مكافأة إحالة عبر الرابط",
          bonus,
          "تمت إضافة عمولة الإحالة إلى المحفظة الفرعية",
        ]
      );
      return NextResponse.json({ ok: true });
    }

    if (action === "welcome_bonus") {
      const currentBal = Number(user.internal_balance_usd || 0);
      const target = Number(body.targetUsd || 1000);
      const needed = Math.max(0, Number((target - currentBal).toFixed(2)));
      if (needed > 0) {
        await pool.query(
          "UPDATE users SET internal_balance_usd = ?, demo_injected_usd = demo_injected_usd + ? WHERE wallet_address = ?",
          [target, needed, address]
        );
        await pool.query(
          "INSERT INTO activity_logs (id, wallet_address, type, title, amount_usd, details) VALUES (?, ?, 'demo_fill', ?, ?, ?)",
          [
            `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            address,
            "تفعيل مكافأة الترحيب للوصول للحد الأدنى للسحب",
            needed,
            "تعبئة سريعة للوصول إلى الحد الأدنى للسحب $1,000.00",
          ]
        );
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "request_withdrawal") {
      const currentBal = Number(user.internal_balance_usd || 0);
      if (currentBal < 1000) {
        return NextResponse.json(
          { error: "Minimum withdrawal threshold ($1,000) not met" },
          { status: 400 }
        );
      }

      const reqId = `WD-${Math.floor(1000 + Math.random() * 9000)}`;
      const reason =
        (body.reason as string) || "بانتظار المراجعة الفنية من القسم المالي";

      await pool.query(
        "INSERT INTO withdrawal_requests (id, wallet_address, sub_wallet_id, amount_usd, status, reason) VALUES (?, ?, ?, ?, 'pending', ?)",
        [reqId, address, user.sub_wallet_id as string, currentBal, reason]
      );
      await pool.query(
        "INSERT INTO activity_logs (id, wallet_address, type, title, amount_usd, details) VALUES (?, ?, 'withdraw_failed', ?, ?, ?)",
        [
          `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          address,
          "طلب سحب أرباح إلى المحفظة",
          currentBal,
          "الطلب قيد المراجعة الفنية من قبل بوابة الدفع",
        ]
      );

      return NextResponse.json({ ok: true, id: reqId });
    }

    if (action === "reset_wallet") {
      await pool.query("DELETE FROM watched_ads WHERE wallet_address = ?", [
        address,
      ]);
      await pool.query(
        "DELETE FROM subscribed_packages WHERE wallet_address = ?",
        [address]
      );
      await pool.query("DELETE FROM activity_logs WHERE wallet_address = ?", [
        address,
      ]);
      await pool.query(
        "DELETE FROM withdrawal_requests WHERE wallet_address = ?",
        [address]
      );
      await pool.query(
        "UPDATE users SET internal_balance_usd = 0, ad_rewards_usd = 0, package_promises_usd = 0, referral_bonuses_usd = 0, demo_injected_usd = 0, referral_count = 0 WHERE wallet_address = ?",
        [address]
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
