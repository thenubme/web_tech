import {
    collection,
    doc,
    setDoc,
    getDocs,
    deleteDoc,
    query,
} from "firebase/firestore";
import { db } from "./firebase";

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

export interface StoredPasskey {
    credentialId: string;          // base64url
    publicKey: string;             // base64url COSE key
    name: string;                  // friendly name e.g. "Chrome on Windows"
    createdAt: string;
    counter: number;
}

export function isPasskeySupported(): boolean {
    return (
        typeof window !== "undefined" &&
        !!window.PublicKeyCredential &&
        typeof navigator.credentials?.create === "function" &&
        typeof navigator.credentials?.get === "function"
    );
}

const passkeyCol = (uid: string) =>
    collection(db, "users", uid, "passkeys");

export async function getStoredPasskeys(uid: string): Promise<StoredPasskey[]> {
    const snap = await getDocs(query(passkeyCol(uid)));
    return snap.docs.map((d) => d.data() as StoredPasskey);
}

export async function removeStoredPasskey(uid: string, credentialId: string): Promise<void> {
    await deleteDoc(doc(passkeyCol(uid), credentialId));
}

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

function derToRawEcdsa(der: ArrayBuffer): ArrayBuffer | null {
    const buf = new Uint8Array(der);
    if (buf[0] !== 0x30) return null;
    let offset = 2;

    if (buf[offset] !== 0x02) return null;
    offset++;
    const rLen = buf[offset++];
    let r = buf.slice(offset, offset + rLen);
    offset += rLen;
    if (r.length === 33 && r[0] === 0x00) r = r.slice(1);

    if (buf[offset] !== 0x02) return null;
    offset++;
    const sLen = buf[offset++];
    let s = buf.slice(offset, offset + sLen);
    if (s.length === 33 && s[0] === 0x00) s = s.slice(1);

    const raw = new Uint8Array(64);
    raw.set(r, 32 - r.length);
    raw.set(s, 64 - s.length);
    return raw.buffer;
}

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

    const clientData = JSON.parse(new TextDecoder().decode(response.clientDataJSON));
    if (clientData.challenge !== expectedChallenge) {
        throw new Error("Challenge mismatch — possible replay attack.");
    }

    if (clientData.origin !== window.location.origin) {
        throw new Error("Origin mismatch — possible phishing attack.");
    }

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
        } catch { /* fallback */ }

        if (!verified) {
            try {
                const pubKey = await crypto.subtle.importKey(
                    "spki", publicKeyBuf,
                    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]
                );
                verified = await crypto.subtle.verify(
                    "RSASSA-PKCS1-v1_5", pubKey, response.signature, signedData
                );
            } catch { /* unsupported */ }
        }

        if (!verified) {
            throw new Error("Passkey signature verification failed.");
        }
    }

    return credentialId;
}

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

    const response = credential.response as AuthenticatorAssertionResponse;
    const userHandle = response.userHandle
        ? new TextDecoder().decode(response.userHandle)
        : null;

    if (!userHandle) throw new Error("Could not determine user from passkey.");
    return userHandle;
}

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
