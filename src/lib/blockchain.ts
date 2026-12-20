import { Contract, JsonRpcProvider, formatEther, formatUnits } from "ethers";
import { NetworkMode } from "@/types/simulation";

export const ERC20_MIN_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function transfer(address to, uint256 value) returns (bool)",
];

export interface NetworkMeta {
  mode: NetworkMode;
  chainName: string;
  depositBadge: string;
  tokenSymbol: string;
  explorerUrl: string;
  rpcUrl: string;
  usdtContract: string;
}

export function getNetworkMeta(mode: NetworkMode): NetworkMeta {
  if (mode === "mainnet") {
    return {
      mode: "mainnet",
      chainName: "BNB Smart Chain (BEP20)",
      depositBadge: "الإيداع عبر شبكة BNB Smart Chain (BEP20) فقط",
      tokenSymbol: "USDT",
      explorerUrl: "https://bscscan.com",
      rpcUrl: process.env.BSC_RPC_URL || "https://bsc-dataseed.binance.org",
      usdtContract:
        process.env.BSC_USDT_CONTRACT ||
        "0x55d398326f99059fF775485246999027B3197955",
    };
  }

  return {
    mode: "testnet",
    chainName: "Sepolia Testnet",
    depositBadge: "الإيداع عبر شبكة Sepolia Testnet فقط",
    tokenSymbol: "ETH",
    explorerUrl: "https://sepolia.etherscan.io",
    rpcUrl:
      process.env.SEPOLIA_RPC_URL ||
      process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL ||
      "https://ethereum-sepolia-rpc.publicnode.com",
    usdtContract: "",
  };
}

export async function getAddressOnchainBalance(
  address: string,
  mode: NetworkMode,
  ethUsdRate: number = 2500
): Promise<{
  rawAmount: bigint;
  decimals: number;
  nativeFormatted: string;
  usdValue: number;
}> {
  const meta = getNetworkMeta(mode);
  const provider = new JsonRpcProvider(meta.rpcUrl);

  if (mode === "mainnet") {
    const contract = new Contract(meta.usdtContract, ERC20_MIN_ABI, provider);
    const [rawBal, dec] = await Promise.all([
      contract.balanceOf(address) as Promise<bigint>,
      contract.decimals().catch(() => 18) as Promise<number>,
    ]);
    const formatted = parseFloat(formatUnits(rawBal, Number(dec)));
    return {
      rawAmount: rawBal,
      decimals: Number(dec),
      nativeFormatted: formatted.toFixed(2),
      usdValue: Number(formatted.toFixed(2)), // 1 USDT = 1 USD
    };
  }

  const rawBal = await provider.getBalance(address);
  const ethVal = parseFloat(formatEther(rawBal));
  return {
    rawAmount: rawBal,
    decimals: 18,
    nativeFormatted: ethVal.toFixed(5),
    usdValue: Number((ethVal * ethUsdRate).toFixed(2)),
  };
}
