import mysql, { Pool, RowDataPacket } from "mysql2/promise";
import { DEFAULT_MASTER_VAULT_ADDRESS } from "@/lib/constants";
import { buildScheduledAdsRows } from "@/lib/adsSeeder";

declare global {
  var __mysqlPool: Pool | undefined;
  var __mysqlSchemaReady: Promise<void> | undefined;
}

export function isMysqlConfigured(): boolean {
  if (process.env.MYSQL_ADDON_URI || process.env.DATABASE_URL) {
    return true;
  }
  return Boolean(
    process.env.MYSQL_ADDON_HOST &&
      process.env.MYSQL_ADDON_DB &&
      process.env.MYSQL_ADDON_USER
  );
}

export function getPool(): Pool {
  if (!isMysqlConfigured()) {
    throw new Error(
      "Clever Cloud MySQL environment variables are not configured."
    );
  }

  if (!globalThis.__mysqlPool) {
    const uri = process.env.MYSQL_ADDON_URI || process.env.DATABASE_URL;
    if (uri) {
      globalThis.__mysqlPool = mysql.createPool({
        uri,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
      });
    } else {
      globalThis.__mysqlPool = mysql.createPool({
        host: process.env.MYSQL_ADDON_HOST,
        port: Number(process.env.MYSQL_ADDON_PORT || 3306),
        database: process.env.MYSQL_ADDON_DB,
        user: process.env.MYSQL_ADDON_USER,
        password: process.env.MYSQL_ADDON_PASSWORD || "",
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
      });
    }
  }

  return globalThis.__mysqlPool;
}

export async function ensureSchema(): Promise<void> {
  if (!isMysqlConfigured()) return;

  if (!globalThis.__mysqlSchemaReady) {
    globalThis.__mysqlSchemaReady = (async () => {
      const pool = getPool();

      await pool.query(`
        CREATE TABLE IF NOT EXISTS auth_users (
          id VARCHAR(36) PRIMARY KEY,
          full_name VARCHAR(128) NOT NULL,
          email VARCHAR(190) NOT NULL UNIQUE,
          phone VARCHAR(32) NULL,
          password_hash VARCHAR(255) NOT NULL,
          sub_wallet_id VARCHAR(32) NOT NULL UNIQUE,
          wallet_address VARCHAR(64) NULL,
          encrypted_private_key TEXT NULL,
          credited_onchain_usd DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
          deposit_balance_usd DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
          internal_balance_usd DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
          ad_rewards_usd DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
          package_promises_usd DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
          referral_bonuses_usd DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
          demo_injected_usd DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
          referral_count INT NOT NULL DEFAULT 0,
          referred_by VARCHAR(64) NULL,
          is_suspended TINYINT(1) NOT NULL DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      const [encCol] = await pool.query<RowDataPacket[]>(
        "SHOW COLUMNS FROM auth_users LIKE 'encrypted_private_key'"
      );
      if (encCol.length === 0) {
        await pool.query(
          "ALTER TABLE auth_users ADD COLUMN encrypted_private_key TEXT NULL AFTER wallet_address"
        );
        await pool.query(
          "ALTER TABLE auth_users ADD COLUMN credited_onchain_usd DECIMAL(12, 2) NOT NULL DEFAULT 0.00 AFTER encrypted_private_key"
        );
      }
      const [depBalCol] = await pool.query<RowDataPacket[]>(
        "SHOW COLUMNS FROM auth_users LIKE 'deposit_balance_usd'"
      );
      if (depBalCol.length === 0) {
        await pool.query(
          "ALTER TABLE auth_users ADD COLUMN deposit_balance_usd DECIMAL(12, 2) NOT NULL DEFAULT 0.00 AFTER credited_onchain_usd"
        );
      }

      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          wallet_address VARCHAR(64) PRIMARY KEY,
          sub_wallet_id VARCHAR(32) NOT NULL,
          internal_balance_usd DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
          ad_rewards_usd DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
          package_promises_usd DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
          referral_bonuses_usd DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
          demo_injected_usd DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
          referral_count INT NOT NULL DEFAULT 0,
          referred_by VARCHAR(64) NULL,
          is_suspended TINYINT(1) NOT NULL DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS watched_ads (
          id INT AUTO_INCREMENT PRIMARY KEY,
          wallet_address VARCHAR(64) NOT NULL,
          ad_id VARCHAR(64) NOT NULL,
          reward_usd DECIMAL(10, 2) NOT NULL,
          watch_date DATE NOT NULL DEFAULT (CURRENT_DATE),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE KEY uniq_wallet_ad_date (wallet_address, ad_id, watch_date)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      // Migrate older watched_ads table to support daily renewal via watch_date
      const [watchDateCol] = await pool.query<RowDataPacket[]>(
        "SHOW COLUMNS FROM watched_ads LIKE 'watch_date'"
      );
      if (watchDateCol.length === 0) {
        await pool.query(
          "ALTER TABLE watched_ads ADD COLUMN watch_date DATE NULL"
        );
        await pool.query(
          "UPDATE watched_ads SET watch_date = DATE(created_at) WHERE watch_date IS NULL"
        );
        await pool.query(
          "ALTER TABLE watched_ads MODIFY COLUMN watch_date DATE NOT NULL"
        );
        try {
          await pool.query("ALTER TABLE watched_ads DROP INDEX uniq_wallet_ad");
        } catch {
          // Index may not exist
        }
        try {
          await pool.query(
            "ALTER TABLE watched_ads ADD UNIQUE KEY uniq_wallet_ad_date (wallet_address, ad_id, watch_date)"
          );
        } catch {
          // Index may already exist
        }
      }

      await pool.query(`
        CREATE TABLE IF NOT EXISTS scheduled_ads (
          id VARCHAR(64) PRIMARY KEY,
          title VARCHAR(255) NOT NULL,
          description TEXT NULL,
          image_url VARCHAR(500) NULL,
          category VARCHAR(64) NOT NULL,
          advertiser VARCHAR(128) NOT NULL,
          duration_sec INT NOT NULL DEFAULT 5,
          reward_usd DECIMAL(10, 2) NOT NULL DEFAULT 0.10,
          icon_class VARCHAR(64) NOT NULL DEFAULT 'fa-solid fa-bullhorn',
          scheduled_date DATE NOT NULL,
          is_active TINYINT(1) NOT NULL DEFAULT 1,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_scheduled_date (scheduled_date)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      const [descCol] = await pool.query<RowDataPacket[]>(
        "SHOW COLUMNS FROM scheduled_ads LIKE 'description'"
      );
      if (descCol.length === 0) {
        await pool.query(
          "ALTER TABLE scheduled_ads ADD COLUMN description TEXT NULL AFTER title"
        );
        await pool.query(
          "ALTER TABLE scheduled_ads ADD COLUMN image_url VARCHAR(500) NULL AFTER description"
        );
      }

      // Auto-seed 365 days of scheduled ads (6 ads/day = 2,190 ads) if empty
      const [adCountRows] = await pool.query<RowDataPacket[]>(
        "SELECT COUNT(*) AS cnt FROM scheduled_ads"
      );
      if (Number(adCountRows[0]?.cnt || 0) === 0) {
        const rows = buildScheduledAdsRows(new Date(), 365, 6);
        const batchSize = 500;
        for (let i = 0; i < rows.length; i += batchSize) {
          const chunk = rows.slice(i, i + batchSize);
          await pool.query(
            "INSERT IGNORE INTO scheduled_ads (id, title, description, image_url, category, advertiser, duration_sec, reward_usd, icon_class, scheduled_date) VALUES ?",
            [chunk]
          );
        }
      }

      await pool.query(`
        CREATE TABLE IF NOT EXISTS subscribed_packages (
          id INT AUTO_INCREMENT PRIMARY KEY,
          wallet_address VARCHAR(64) NOT NULL,
          package_id VARCHAR(32) NOT NULL,
          package_name VARCHAR(128) NOT NULL,
          paid_usd DECIMAL(10, 2) NOT NULL,
          paid_eth VARCHAR(32) NOT NULL,
          weekly_promise_usd DECIMAL(10, 2) NOT NULL,
          tx_hash VARCHAR(128) NOT NULL UNIQUE,
          expires_at TIMESTAMP NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      const [expCol] = await pool.query<RowDataPacket[]>(
        "SHOW COLUMNS FROM subscribed_packages LIKE 'expires_at'"
      );
      if (expCol.length === 0) {
        await pool.query(
          "ALTER TABLE subscribed_packages ADD COLUMN expires_at TIMESTAMP NULL AFTER tx_hash"
        );
        await pool.query(
          "UPDATE subscribed_packages SET expires_at = DATE_ADD(created_at, INTERVAL 7 DAY) WHERE expires_at IS NULL"
        );
      }

      await pool.query(`
        CREATE TABLE IF NOT EXISTS withdrawal_requests (
          id VARCHAR(32) PRIMARY KEY,
          wallet_address VARCHAR(64) NOT NULL,
          sub_wallet_id VARCHAR(32) NOT NULL,
          amount_usd DECIMAL(12, 2) NOT NULL,
          status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
          reason TEXT NULL,
          tx_hash VARCHAR(128) NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS activity_logs (
          id VARCHAR(64) PRIMARY KEY,
          wallet_address VARCHAR(64) NOT NULL,
          type VARCHAR(32) NOT NULL,
          title VARCHAR(255) NOT NULL,
          amount_usd DECIMAL(12, 2) NOT NULL,
          tx_hash VARCHAR(128) NULL,
          details TEXT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS admin_settings (
          id INT PRIMARY KEY,
          master_vault_address VARCHAR(64) NOT NULL,
          network_mode VARCHAR(16) NOT NULL DEFAULT 'testnet',
          withdrawals_paused TINYINT(1) NOT NULL DEFAULT 1,
          platform_closed TINYINT(1) NOT NULL DEFAULT 0
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      const [netCol] = await pool.query<RowDataPacket[]>(
        "SHOW COLUMNS FROM admin_settings LIKE 'network_mode'"
      );
      if (netCol.length === 0) {
        await pool.query(
          "ALTER TABLE admin_settings ADD COLUMN network_mode VARCHAR(16) NOT NULL DEFAULT 'testnet' AFTER master_vault_address"
        );
      }

      const defaultNetMode =
        process.env.NETWORK_MODE === "mainnet" ? "mainnet" : "testnet";
      const defaultVault =
        process.env.MASTER_VAULT_ADDRESS || DEFAULT_MASTER_VAULT_ADDRESS;

      await pool.query(
        `
        INSERT IGNORE INTO admin_settings (id, master_vault_address, network_mode, withdrawals_paused, platform_closed)
        VALUES (1, ?, ?, 1, 0)
        `,
        [defaultVault, defaultNetMode]
      );
    })();
  }

  return globalThis.__mysqlSchemaReady;
}
