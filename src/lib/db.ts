import mysql, { Pool } from "mysql2/promise";
import { DEFAULT_MASTER_VAULT_ADDRESS } from "@/lib/constants";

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
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE KEY uniq_wallet_ad (wallet_address, ad_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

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
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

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
          withdrawals_paused TINYINT(1) NOT NULL DEFAULT 1,
          platform_closed TINYINT(1) NOT NULL DEFAULT 0
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      await pool.query(
        `
        INSERT IGNORE INTO admin_settings (id, master_vault_address, withdrawals_paused, platform_closed)
        VALUES (1, ?, 1, 0)
        `,
        [DEFAULT_MASTER_VAULT_ADDRESS]
      );
    })();
  }

  return globalThis.__mysqlSchemaReady;
}
