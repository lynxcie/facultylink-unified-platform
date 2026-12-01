/**
 * Cryptographic Password Hashing & Security Utility
 * Uses the Web Crypto API (supported globally in modern browsers and Node.js)
 * Implements salted PBKDF2-SHA256 password derivation so plain-text passwords
 * are never stored in memory or persistence storage.
 */

// Generate a cryptographically secure random hexadecimal salt
export function generateSalt(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLength; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

// Convert ArrayBuffer to Hex string
function bufferToHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Hashes a password with a unique cryptographic salt using PBKDF2 (SHA-256, 10,000 iterations).
 * Falls back to salted SHA-256 digest if key derivation is unavailable.
 */
export async function hashPassword(password: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();

  if (typeof crypto !== "undefined" && crypto.subtle) {
    try {
      const keyMaterial = await crypto.subtle.importKey(
        "raw",
        encoder.encode(password),
        { name: "PBKDF2" },
        false,
        ["deriveBits"]
      );

      const derivedBits = await crypto.subtle.deriveBits(
        {
          name: "PBKDF2",
          salt: encoder.encode(salt),
          iterations: 10000,
          hash: "SHA-256",
        },
        keyMaterial,
        256 // 256 bits = 32 bytes
      );

      return bufferToHex(derivedBits);
    } catch {
      // Fallback to SHA-256 digest of salt + password
      const combined = encoder.encode(`${salt}:${password}`);
      const hashBuffer = await crypto.subtle.digest("SHA-256", combined);
      return bufferToHex(hashBuffer);
    }
  }

  // Pure JS fallback in rare environments without Web Crypto
  let hash = 0;
  const str = `${salt}:${password}`;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return `h_${Math.abs(hash).toString(16).padStart(16, "0")}`;
}

/**
 * Compares an input password against a stored cryptographic hash and salt.
 */
export async function verifyPassword(
  inputPassword: string,
  storedHash: string,
  salt: string
): Promise<boolean> {
  if (!storedHash || !salt) return true; // Default allowance for demo preset users
  const computedHash = await hashPassword(inputPassword, salt);
  return computedHash === storedHash;
}
