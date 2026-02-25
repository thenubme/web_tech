/**
 * Vaultly Client-Side Encryption Module
 * Uses WebCrypto API for AES-256-GCM encryption
 * Key derivation via PBKDF2 (browser-native, strong KDF)
 */

const PBKDF2_ITERATIONS = 100000;
const SALT_LENGTH = 16;
const IV_LENGTH = 12;
const KEY_LENGTH = 256;

/**
 * Derives an AES-256 encryption key from a master password using PBKDF2
 */
export async function deriveKey(
    masterPassword: string,
    salt: Uint8Array
): Promise<CryptoKey> {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
        "raw",
        encoder.encode(masterPassword),
        "PBKDF2",
        false,
        ["deriveKey"]
    );

    return crypto.subtle.deriveKey(
        {
            name: "PBKDF2",
            salt: salt as any,
            iterations: PBKDF2_ITERATIONS,
            hash: "SHA-256",
        },
        keyMaterial,
        { name: "AES-GCM", length: KEY_LENGTH },
        false,
        ["encrypt", "decrypt"]
    );
}

/**
 * Generates a random salt
 */
export function generateSalt(): Uint8Array {
    return crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
}

/**
 * Encrypts plaintext with AES-256-GCM
 * Returns base64 encoded string: salt(16) + iv(12) + ciphertext
 */
export async function encrypt(
    plaintext: string,
    masterPassword: string
): Promise<string> {
    const encoder = new TextEncoder();
    const salt = generateSalt();
    const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
    const key = await deriveKey(masterPassword, salt);

    const ciphertext = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        key,
        encoder.encode(plaintext)
    );

    // Combine salt + iv + ciphertext
    const combined = new Uint8Array(
        salt.length + iv.length + new Uint8Array(ciphertext).length
    );
    combined.set(salt, 0);
    combined.set(iv, salt.length);
    combined.set(new Uint8Array(ciphertext), salt.length + iv.length);

    return btoa(String.fromCharCode(...combined));
}

/**
 * Decrypts AES-256-GCM encrypted data
 */
export async function decrypt(
    encryptedBase64: string,
    masterPassword: string
): Promise<string> {
    const combined = new Uint8Array(
        atob(encryptedBase64)
            .split("")
            .map((c) => c.charCodeAt(0))
    );

    const salt = combined.slice(0, SALT_LENGTH);
    const iv = combined.slice(SALT_LENGTH, SALT_LENGTH + IV_LENGTH);
    const ciphertext = combined.slice(SALT_LENGTH + IV_LENGTH);

    const key = await deriveKey(masterPassword, salt);

    const decrypted = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv },
        key,
        ciphertext
    );

    return new TextDecoder().decode(decrypted);
}

/**
 * Password strength analysis
 */
export interface PasswordStrengthResult {
    score: number; // 0-4
    label: string;
    color: string;
    suggestions: string[];
}

export function analyzePasswordStrength(password: string): PasswordStrengthResult {
    let score = 0;
    const suggestions: string[] = [];

    if (password.length >= 8) score++;
    else suggestions.push("Use at least 8 characters");

    if (password.length >= 12) score++;
    else if (password.length >= 8) suggestions.push("Use 12+ characters for better security");

    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
    else suggestions.push("Mix uppercase and lowercase letters");

    if (/[0-9]/.test(password) && /[^A-Za-z0-9]/.test(password)) score++;
    else suggestions.push("Add numbers and special characters");

    const labels = ["Very Weak", "Weak", "Fair", "Strong", "Very Strong"];
    const colors = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#06b6d4"];

    return {
        score,
        label: labels[score],
        color: colors[score],
        suggestions,
    };
}

/**
 * Generates a random password with customizable rules
 */
export function generatePassword(options: {
    length: number;
    uppercase: boolean;
    lowercase: boolean;
    numbers: boolean;
    symbols: boolean;
    excludeAmbiguous: boolean;
}): string {
    let charset = "";
    const ambiguous = "0O1lI";

    if (options.uppercase) charset += "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    if (options.lowercase) charset += "abcdefghijklmnopqrstuvwxyz";
    if (options.numbers) charset += "0123456789";
    if (options.symbols) charset += "!@#$%^&*()_+-=[]{}|;:',.<>?/`~";

    if (options.excludeAmbiguous) {
        charset = charset
            .split("")
            .filter((c) => !ambiguous.includes(c))
            .join("");
    }

    if (!charset) charset = "abcdefghijklmnopqrstuvwxyz0123456789";

    const array = new Uint32Array(options.length);
    crypto.getRandomValues(array);

    return Array.from(array)
        .map((val) => charset[val % charset.length])
        .join("");
}
