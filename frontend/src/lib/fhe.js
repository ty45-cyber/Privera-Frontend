/**
 * FHE client-side encryption utilities.
 * Wraps fhevmjs for encrypting uint32 values before sending to Fhenix contracts.
 */
import { createInstance } from "fhevmjs";

let _instance = null;

export async function getFhevmInstance() {
  if (_instance) return _instance;

  _instance = await createInstance({
    chainId: 8008135, // Fhenix Helium
    networkUrl: "https://api.helium.fhenix.zone",
  });

  return _instance;
}

/**
 * Encrypt a uint32 value for on-chain FHE submission.
 * @param {number} value - Plaintext value (0–4294967295)
 * @returns {object} inEuint32 ciphertext object for contract call
 */
export async function encryptUint32(value) {
  const instance = await getFhevmInstance();
  return instance.encrypt32(value);
}

/**
 * Compute a uint32 fingerprint of an IPFS CID string.
 * Used as the encrypted profile hash submitted on-chain.
 * @param {string} cid - IPFS CID string
 * @returns {number} uint32 fingerprint
 */
export function cidToUint32(cid) {
  let hash = 0;
  for (let i = 0; i < cid.length; i++) {
    hash = ((hash << 5) - hash + cid.charCodeAt(i)) >>> 0; // unsigned 32-bit
  }
  return hash;
}

/**
 * Serialize ciphertext to hex string for API storage.
 * @param {object} encryptedValue - fhevmjs ciphertext
 * @returns {string} hex string
 */
export function ciphertextToHex(encryptedValue) {
  if (!encryptedValue?.data) return "";
  return Buffer.from(encryptedValue.data).toString("hex");
}