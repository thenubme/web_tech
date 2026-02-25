/**
 * Vaultly Passkey (WebAuthn) Module
 *
 * Uses the browser WebAuthn API (navigator.credentials) to register and
 * authenticate passkeys.  Credential public-key metadata is stored in
 * Firestore under users/{uid}/passkeys/{credentialId} so it survives across
 * sessions.  No secret material is ever stored — only the public key and
 * challenge verification are done client-side.
 *
 * Flow:
 *   Registration  → challenge → authenticator creates key pair → store pubkey in Firestore
 *   Authentication → challenge → authenticator signs → verify signature locally
 */

import {
    collection,
    doc,
    setDoc,
    getDocs,
    deleteDoc,
    query,
} from "firebase/firestore";
import { db } from "./firebase";

// ─── helpers ─────────────────────────────────────────────────────────────────

function base64UrlEncode(buf: ArrayBuffer): string {
    return btoa(String.fromCharCode(...new Uint8Array(buf)))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
}

function base64UrlToBuffer(b64: string): ArrayBuffer {
    const padded = b64.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes.buffer;
}

function randomChallenge(): ArrayBuffer {
    return crypto.getRandomValues(new Uint8Array(32)).buffer;
}

// ─── types ───────────────────────────────────────────────────────────────────

export interface StoredPasskey {
    credentialId: string;          // base64url
    publicKey: string;             // base64url COSE key
    name: string;                  // friendly name e.g. "Chrome on Windows"
    createdAt: string;
    counter: number;
}

// ─── feature detection ───────────────────────────────────────────────────────

export function isPasskeySupported(): boolean {
    return (
        typeof window !== "undefined" &&
        !!window.PublicKeyCredential &&
        typeof navigator.credentials?.create === "function" &&
        typeof navigator.credentials?.get === "function"
    );
}

// ─── Firestore helpers ────────────────────────────────────────────────────────

const passkeyCol = (uid: string) =>
    collection(db, "users", uid, "passkeys");

export async function getStoredPasskeys(uid: string): Promise<StoredPasskey[]> {
    const snap = await getDocs(query(passkeyCol(uid)));
    return snap.docs.map((d) => d.data() as StoredPasskey);
}

export async function removeStoredPasskey(uid: string, credentialId: string): Promise<void> {
    await deleteDoc(doc(passkeyCol(uid), credentialId));
}

// ─── Registration ─────────────────────────────────────────────────────────────

/**
 * Registers a new passkey for the currently signed-in user.
 * Returns the stored passkey record on success.
 */
export async function registerPasskey(
    uid: string,
    userEmail: string,
    displayName: string,
    keyName: string = detectDeviceName()
): Promise<StoredPasskey> {
    if (!isPasskeySupported()) throw new Error("Passkeys are not supported in this browser.");

    const challenge = randomChallenge();

    const credential = await navigator.credentials.create({
        publicKey: {
            challenge,
            rp: {
                name: "Vaultly",
                id: window.location.hostname,
            },
            user: {
                id: new TextEncoder().encode(uid),
                name: userEmail,
                displayName: displayName || userEmail,
            },
            pubKeyCredParams: [
                { alg: -7,  type: "public-key" }, // ES256
                { alg: -257, type: "public-key" }, // RS256
            ],
            authenticatorSelection: {
                residentKey: "preferred",
                userVerification: "preferred",
            },
            timeout: 60000,
            attestation: "none",
        },
    }) as PublicKeyCredential | null;

    if (!credential) throw new Error("Passkey registration was cancelled.");

    const response = credential.response as AuthenticatorAttestationResponse;
    const credentialId = base64UrlEncode(credential.rawId);

    // Extract the public key from the attestation object
    const publicKey = base64UrlEncode(response.getPublicKey() ?? new ArrayBuffer(0));

    const passkey: StoredPasskey = {
        credentialId,
        publicKey,
        name: keyName,
        createdAt: new Date().toISOString(),
        counter: 0,
    };

    await setDoc(doc(passkeyCol(uid), credentialId), passkey);

    return passkey;
}

// ─── Authentication ───────────────────────────────────────────────────────────

/**
 * Converts a DER-encoded ECDSA signature to the raw r||s format that
 * WebCrypto expects. Returns null if parsing fails.
 */
function derToRawEcdsa(der: ArrayBuffer): ArrayBuffer | null {
    const buf = new Uint8Array(der);
    if (buf[0] !== 0x30) return null;
    let offset = 2; // skip SEQUENCE tag + length

    // parse r
    if (buf[offset] !== 0x02) return null;
    offset++;
    const rLen = buf[offset++];
    let r = buf.slice(offset, offset + rLen);
    offset += rLen;
    // strip leading zero padding
    if (r.length === 33 && r[0] === 0x00) r = r.slice(1);

    // parse s
    if (buf[offset] !== 0x02) return null;
    offset++;
    const sLen = buf[offset++];
    let s = buf.slice(offset, offset + sLen);
    if (s.length === 33 && s[0] === 0x00) s = s.slice(1);

    // pad to 32 bytes each
    const raw = new Uint8Array(64);
    raw.set(r, 32 - r.length);
    raw.set(s, 64 - s.length);
    return raw.buffer;
}

/**
 * Asserts a passkey for a given list of allowed credential IDs.
 * Returns the credentialId that was used on success, throws on failure.
 *
 * Performs client-side verification:
 *   1. Challenge must match the one we generated
 *   2. Origin must match current window origin
 *   3. Cryptographic signature is verified against stored public key
 *
 * NOTE: For production, assertion should be verified server-side via a
 * Cloud Function so the challenge is never exposed to the client.
 */
export async function authenticatePasskey(
    allowedCredentials: StoredPasskey[]
): Promise<string> {
    if (!isPasskeySupported()) throw new Error("Passkeys are not supported in this browser.");
    if (allowedCredentials.length === 0) throw new Error("No passkeys registered for this account.");

    const challenge = randomChallenge();
    const expectedChallenge = base64UrlEncode(challenge);

    const credential = await navigator.credentials.get({
        publicKey: {
            challenge,
            rpId: window.location.hostname,
            allowCredentials: allowedCredentials.map((pk) => ({
                type: "public-key" as const,
                id: base64UrlToBuffer(pk.credentialId),
            })),
            userVerification: "preferred",
            timeout: 60000,
        },
    }) as PublicKeyCredential | null;

    if (!credential) throw new Error("Passkey authentication was cancelled.");

    const credentialId = base64UrlEncode(credential.rawId);
    const response = credential.response as AuthenticatorAssertionResponse;

    // ── 1. Verify challenge ──────────────────────────────────────────
    const clientData = JSON.parse(new TextDecoder().decode(response.clientDataJSON));
    if (clientData.challenge !== expectedChallenge) {
        throw new Error("Challenge mismatch — possible replay attack.");
    }

    // ── 2. Verify origin ─────────────────────────────────────────────
    if (clientData.origin !== window.location.origin) {
        throw new Error("Origin mismatch — possible phishing attack.");
    }

    // ── 3. Verify cryptographic signature against stored public key ──
    const matchedPk = allowedCredentials.find((pk) => pk.credentialId === credentialId);
    if (!matchedPk) throw new Error("Credential not recognized.");

    if (matchedPk.publicKey) {
        const publicKeyBuf = base64UrlToBuffer(matchedPk.publicKey);
        const clientDataHash = await crypto.subtle.digest("SHA-256", response.clientDataJSON);
        const signedData = new Uint8Array(
            response.authenticatorData.byteLength + clientDataHash.byteLength
        );
        signedData.set(new Uint8Array(response.authenticatorData), 0);
        signedData.set(new Uint8Array(clientDataHash), response.authenticatorData.byteLength);

        let verified = false;

        // Try ES256 (ECDSA P-256) first — most common
        try {
            const pubKey = await crypto.subtle.importKey(
                "spki", publicKeyBuf,
                { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]
            );
            // WebAuthn ECDSA sigs are DER-encoded; WebCrypto needs raw r||s
            const rawSig = derToRawEcdsa(response.signature);
            if (rawSig) {
                verified = await crypto.subtle.verify(
                    { name: "ECDSA", hash: "SHA-256" }, pubKey, rawSig, signedData
                );
            }
        } catch { /* not ES256 — try RS256 */ }

        // Fallback: RS256 (RSASSA-PKCS1-v1_5)
        if (!verified) {
            try {
                const pubKey = await crypto.subtle.importKey(
                    "spki", publicKeyBuf,
                    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]
                );
                verified = await crypto.subtle.verify(
                    "RSASSA-PKCS1-v1_5", pubKey, response.signature, signedData
                );
            } catch { /* unsupported algorithm */ }
        }

        if (!verified) {
            throw new Error("Passkey signature verification failed.");
        }
    }

    return credentialId;
}

// ─── Resident key (discoverable) auth ────────────────────────────────────────

/**
 * Conditional / discoverable-credential auth — no email required.
 * The authenticator selects the credential from its own storage.
 */
export async function authenticatePasskeyDiscoverable(): Promise<string> {
    if (!isPasskeySupported()) throw new Error("Passkeys are not supported in this browser.");

    const challenge = randomChallenge();

    const credential = await navigator.credentials.get({
        publicKey: {
            challenge,
            rpId: window.location.hostname,
            allowCredentials: [], // empty = discoverable
            userVerification: "preferred",
            timeout: 60000,
        },
    }) as PublicKeyCredential | null;

    if (!credential) throw new Error("Passkey authentication was cancelled.");

    // For discoverable credentials, the userHandle carries the uid we encoded
    const response = credential.response as AuthenticatorAssertionResponse;
    const userHandle = response.userHandle
        ? new TextDecoder().decode(response.userHandle)
        : null;

    if (!userHandle) throw new Error("Could not determine user from passkey.");
    return userHandle; // this is the Firebase uid
}

// ─── utils ────────────────────────────────────────────────────────────────────

function detectDeviceName(): string {
    const ua = navigator.userAgent;
    if (/iPhone/.test(ua)) return "iPhone";
    if (/iPad/.test(ua)) return "iPad";
    if (/Android/.test(ua)) return "Android Device";
    if (/Mac/.test(ua)) return "Mac";
    if (/Windows/.test(ua)) return "Windows PC";
    if (/Linux/.test(ua)) return "Linux Device";
    return "Unknown Device";
}
