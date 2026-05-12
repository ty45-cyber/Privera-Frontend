import { BrowserProvider } from "ethers";
import { api } from "./api";
import { useAuthStore } from "@/store/auth";

export async function connectAndLogin() {
  if (!window.ethereum) throw new Error("No wallet detected. Install MetaMask.");

  const provider = new BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  const signer  = await provider.getSigner();
  const address = await signer.getAddress();

  // Request nonce challenge
  const { message, nonce } = await api.post("/auth/nonce", {
    wallet_address: address,
  });

  // Sign with wallet
  const signature = await signer.signMessage(message);

  // Exchange for JWT
  const { access_token } = await api.post("/auth/login", {
    wallet_address: address,
    signature,
    nonce,
  });

  useAuthStore.getState().setAuth(access_token, address);
  return address;
}

export async function getProvider() {
  if (!window.ethereum) throw new Error("No wallet detected.");
  return new BrowserProvider(window.ethereum);
}

export async function getSigner() {
  const provider = await getProvider();
  return provider.getSigner();
}

export function shortAddress(addr) {
  if (!addr) return "";
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}