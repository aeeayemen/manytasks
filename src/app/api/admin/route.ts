import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2";
import {
  Contract,
  JsonRpcProvider,
  Wallet,
  formatEther,
  formatUnits,
  parseEther,
} from "ethers";
import { ensureSchema, getPool, isMysqlConfigured } from "@/lib/db";
import { buildScheduledAdsRows } from "@/lib/adsSeeder";
import { decryptPrivateKey, verifyPassword } from "@/lib/auth";
import {
  ERC20_MIN_ABI,
  getAddressOnchainBalance,
  getNetworkMeta,
} from "@/lib/blockchain";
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
    const settings = settingsRows[0];
    const networkMode: NetworkMode =
      settings?.network_mode === "mainnet" ? "mainnet" : "testnet";
    const networkMeta = getNetworkMeta(networkMode);

    const [userRows] = await pool.query<RowDataPacket[]>(
      "SELECT id, full_name, email, phone, sub_wallet_id, wallet_address, internal_balance_usd, ad_rewards_usd, package_promises_usd, referral_bonuses_usd, demo_injected_usd, referral_count, is_suspended FROM auth_users ORDER BY updated_at DESC"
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

    // Fetch live on-chain balance for each user sub-wallet on the active network
    const usersWithBalances = await Promise.all(
      userRows.map(async (u) => {
        const addr = (u.wallet_address as string) || null;
        let onchainBalanceNative = networkMode === "mainnet" ? "0.00" : "0.00000";
        let onchainBalanceUsd = 0;

        if (addr && addr.startsWith("0x")) {
          try {
            const bal = await getAddressOnchainBalance(
              addr,
              networkMode,
              ethUsdRate
            );
            onchainBalanceNative = bal.nativeFormatted;
            onchainBalanceUsd = bal.usdValue;
          } catch {
            // Keep 0 on RPC error
          }
        }

        return {
          walletAddress: addr || (u.id as string),
          isSuspended: Boolean(u.is_suspended),
          onchainBalanceNative,
          onchainBalanceUsd,
          authUser: {
            id: u.id as string,
            fullName: u.full_name as string,
            email: u.email as string,
            phone: (u.phone as string) || null,
            subWalletId: u.sub_wallet_id as string,
            walletAddress: addr,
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
        };
      })
    );

    const totalSubWalletsOnchainUsd = Number(
      usersWithBalances
        .reduce((sum, u) => sum + (u.onchainBalanceUsd || 0), 0)
        .toFixed(2)
    );

    return NextResponse.json({
      configured: true,
      adminSettings: {
        masterVaultAddress: settings?.master_vault_address as string,
        networkMode,
        networkMeta,
        withdrawalsPaused: Boolean(settings?.withdrawals_paused),
        platformClosed: Boolean(settings?.platform_closed),
      },
      totalSubWalletsOnchainUsd,
      users: usersWithBalances,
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
    const expectedHash = process.env.ADMIN_PASSCODE_HASH || "";
    if (expectedHash && verifyPassword(passcode, expectedHash)) {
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

    if (action === "toggle_network_mode") {
      const mode = body.networkMode === "mainnet" ? "mainnet" : "testnet";
      await pool.query(
        "UPDATE admin_settings SET network_mode = ? WHERE id = 1",
        [mode]
      );
      return NextResponse.json({ ok: true, networkMode: mode });
    }

    if (action === "sweep_all") {
      const [settingsRows] = await pool.query<RowDataPacket[]>(
        "SELECT master_vault_address, network_mode FROM admin_settings WHERE id = 1"
      );
      const masterVault = settingsRows[0]?.master_vault_address as string;
      const mode: NetworkMode =
        settingsRows[0]?.network_mode === "mainnet" ? "mainnet" : "testnet";
      const meta = getNetworkMeta(mode);
      const provider = new JsonRpcProvider(meta.rpcUrl);

      const [userRows] = await pool.query<RowDataPacket[]>(
        "SELECT id, sub_wallet_id, wallet_address, encrypted_private_key FROM auth_users WHERE wallet_address IS NOT NULL AND encrypted_private_key IS NOT NULL"
      );

      let sweptCount = 0;
      let totalSweptWei = BigInt(0);
      let decimals = 18;
      const txHashes: string[] = [];
      const errors: string[] = [];

      for (const u of userRows) {
        const subAddr = u.wallet_address as string;
        const encPk = u.encrypted_private_key as string;
        try {
          const pk = decryptPrivateKey(encPk);
          const subWallet = new Wallet(pk, provider);

          if (mode === "testnet") {
            const bal = await provider.getBalance(subAddr);
            const feeData = await provider.getFeeData();
            const gasPrice = feeData.gasPrice ?? parseEther("0.00000001");
            const gasCost = gasPrice * BigInt(21000);
            if (bal > gasCost) {
              const sendAmount = bal - gasCost;
              const tx = await subWallet.sendTransaction({
                to: masterVault,
                value: sendAmount,
                gasLimit: BigInt(21000),
                gasPrice,
              });
              await tx.wait();
              sweptCount++;
              totalSweptWei += sendAmount;
              txHashes.push(tx.hash);
            }
          } else {
            // Mainnet: BNB Smart Chain BEP20 USDT
            const usdt = new Contract(meta.usdtContract, ERC20_MIN_ABI, subWallet);
            const [usdtBal, dec] = await Promise.all([
              usdt.balanceOf(subAddr) as Promise<bigint>,
              usdt.decimals().catch(() => 18) as Promise<number>,
            ]);
            decimals = Number(dec);

            if (usdtBal > BigInt(0)) {
              // Smart gas fee handling: top up BNB from GAS_WALLET_PRIVATE_KEY if needed
              const bnbBal = await provider.getBalance(subAddr);
              const feeData = await provider.getFeeData();
              const gasPrice = feeData.gasPrice ?? parseEther("0.000000003");
              const requiredGas = gasPrice * BigInt(75000);

              if (bnbBal < requiredGas) {
                const gasSponsorPk = process.env.GAS_WALLET_PRIVATE_KEY;
                if (!gasSponsorPk) {
                  errors.push(
                    `${u.sub_wallet_id as string}: لا يوجد BNB كافٍ للغاز ولم يتم ضبط GAS_WALLET_PRIVATE_KEY`
                  );
                  continue;
                }
                const gasSponsor = new Wallet(gasSponsorPk, provider);
                const topUpTx = await gasSponsor.sendTransaction({
                  to: subAddr,
                  value: requiredGas - bnbBal + parseEther("0.00005"),
                });
                await topUpTx.wait();
              }

              const tx = (await usdt.transfer(masterVault, usdtBal)) as {
                hash: string;
                wait: () => Promise<unknown>;
              };
              await tx.wait();
              sweptCount++;
              totalSweptWei += usdtBal;
              txHashes.push(tx.hash);
            }
          }
        } catch (err: unknown) {
          errors.push(
            `${u.sub_wallet_id as string}: ${
              err instanceof Error ? err.message : "فشل السحب"
            }`
          );
        }
      }

      const totalSweptFormatted =
        mode === "mainnet"
          ? parseFloat(formatUnits(totalSweptWei, decimals)).toFixed(2)
          : parseFloat(formatEther(totalSweptWei)).toFixed(5);

      return NextResponse.json({
        ok: true,
        sweptCount,
        totalSweptFormatted,
        tokenSymbol: meta.tokenSymbol,
        txHashes,
        errors,
      });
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
          "INSERT IGNORE INTO scheduled_ads (id, title, description, image_url, category, advertiser, duration_sec, reward_usd, icon_class, scheduled_date) VALUES ?",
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
