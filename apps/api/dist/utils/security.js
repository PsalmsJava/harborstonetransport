"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.hashPassword = hashPassword;
exports.verifyPassword = verifyPassword;
exports.generateOpaqueToken = generateOpaqueToken;
exports.hashToken = hashToken;
exports.constantTimeEqual = constantTimeEqual;
exports.generateTotpSecret = generateTotpSecret;
exports.verifyTotpCode = verifyTotpCode;
exports.buildOtpAuthUri = buildOtpAuthUri;
exports.detectImageMagicBytes = detectImageMagicBytes;
exports.inferCoordinates = inferCoordinates;
const node_crypto_1 = __importDefault(require("node:crypto"));
const SCRYPT_N = 32768;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;
function scryptPromise(password, salt, keylen, options) {
    return new Promise((resolve, reject) => {
        node_crypto_1.default.scrypt(password, salt, keylen, options, (err, derivedKey) => {
            if (err)
                reject(err);
            else
                resolve(derivedKey);
        });
    });
}
async function hashPassword(password) {
    const salt = node_crypto_1.default.randomBytes(16);
    const derived = await scryptPromise(password, salt, KEY_LEN, {
        N: SCRYPT_N,
        r: SCRYPT_R,
        p: SCRYPT_P,
        maxmem: 64 * 1024 * 1024
    });
    return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString('hex')}$${derived.toString('hex')}`;
}
async function verifyPassword(password, storedHash) {
    const parts = storedHash.split('$');
    if (parts.length !== 6 || parts[0] !== 'scrypt') {
        return false;
    }
    const n = Number(parts[1]);
    const r = Number(parts[2]);
    const p = Number(parts[3]);
    const salt = Buffer.from(parts[4], 'hex');
    const expected = Buffer.from(parts[5], 'hex');
    if (!Number.isFinite(n) || !Number.isFinite(r) || !Number.isFinite(p) || expected.length === 0) {
        return false;
    }
    const derived = await scryptPromise(password, salt, expected.length, {
        N: n,
        r,
        p,
        maxmem: 64 * 1024 * 1024
    });
    if (derived.length !== expected.length) {
        return false;
    }
    return node_crypto_1.default.timingSafeEqual(derived, expected);
}
function generateOpaqueToken(bytes = 32) {
    return node_crypto_1.default.randomBytes(bytes).toString('hex');
}
function hashToken(token) {
    return node_crypto_1.default.createHash('sha256').update(token).digest('hex');
}
function constantTimeEqual(a, b) {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) {
        return false;
    }
    return node_crypto_1.default.timingSafeEqual(bufA, bufB);
}
// RFC 4648 Base32 & RFC 6238 TOTP (zero native deps, Authenticator compatible)
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function generateTotpSecret(byteLength = 20) {
    const bytes = node_crypto_1.default.randomBytes(byteLength);
    let bits = 0;
    let value = 0;
    let output = '';
    for (const byte of bytes) {
        value = (value << 8) | byte;
        bits += 8;
        while (bits >= 5) {
            output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
            bits -= 5;
        }
    }
    if (bits > 0) {
        output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
    }
    return output;
}
function decodeBase32(input) {
    const clean = input.toUpperCase().replace(/=+$/, '').replace(/\s+/g, '');
    let bits = 0;
    let value = 0;
    const out = [];
    for (const ch of clean) {
        const idx = BASE32_ALPHABET.indexOf(ch);
        if (idx === -1)
            continue;
        value = (value << 5) | idx;
        bits += 5;
        if (bits >= 8) {
            out.push((value >>> (bits - 8)) & 255);
            bits -= 8;
        }
    }
    return Buffer.from(out);
}
function hotp(secretBase32, counter) {
    const key = decodeBase32(secretBase32);
    const counterBuf = Buffer.alloc(8);
    counterBuf.writeBigUInt64BE(BigInt(counter));
    const hmac = node_crypto_1.default.createHmac('sha1', key).update(counterBuf).digest();
    const offset = hmac[hmac.length - 1] & 0x0f;
    const codeInt = ((hmac[offset] & 0x7f) << 24) |
        ((hmac[offset + 1] & 0xff) << 16) |
        ((hmac[offset + 2] & 0xff) << 8) |
        (hmac[offset + 3] & 0xff);
    return String(codeInt % 1_000_000).padStart(6, '0');
}
function verifyTotpCode(secretBase32, code, window = 1) {
    if (!/^\d{6}$/.test(code))
        return false;
    const currentStep = Math.floor(Date.now() / 1000 / 30);
    for (let delta = -window; delta <= window; delta += 1) {
        const expected = hotp(secretBase32, currentStep + delta);
        if (constantTimeEqual(expected, code)) {
            return true;
        }
    }
    return false;
}
function buildOtpAuthUri(email, secret, issuer = 'HarborStone Transport') {
    const encodedIssuer = encodeURIComponent(issuer);
    const encodedLabel = encodeURIComponent(`${issuer}:${email}`);
    return `otpauth://totp/${encodedLabel}?secret=${secret}&issuer=${encodedIssuer}&algorithm=SHA1&digits=6&period=30`;
}
function detectImageMagicBytes(buffer) {
    if (buffer.length < 12)
        return null;
    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return 'jpg';
    }
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a) {
        return 'png';
    }
    // WEBP: RIFF....WEBP
    if (buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP') {
        return 'webp';
    }
    return null;
}
const KNOWN_CITY_COORDS = [
    ['new york', 40.7128, -74.006],
    ['newark', 40.7357, -74.1724],
    ['boston', 42.3601, -71.0589],
    ['savannah', 32.0809, -81.0912],
    ['miami', 25.7617, -80.1918],
    ['houston', 29.7604, -95.3698],
    ['chicago', 41.8781, -87.6298],
    ['memphis', 35.1495, -90.049],
    ['dallas', 32.7767, -96.797],
    ['denver', 39.7392, -104.9903],
    ['seattle', 47.6062, -122.3321],
    ['los angeles', 34.0522, -118.2437],
    ['long beach', 33.7701, -118.1937],
    ['oakland', 37.8044, -122.2712],
    ['london', 51.5072, -0.1276],
    ['rotterdam', 51.9244, 4.4777],
    ['hamburg', 53.5511, 9.9937],
    ['lagos', 6.5244, 3.3792],
    ['dubai', 25.2048, 55.2708],
    ['singapore', 1.3521, 103.8198],
    ['tokyo', 35.6762, 139.6503],
    ['toronto', 43.6532, -79.3832],
    ['atlanta', 33.749, -84.388],
    ['charleston', 32.7765, -79.9311]
];
function inferCoordinates(cityName, providedLat, providedLng) {
    if (typeof providedLat === 'number' && typeof providedLng === 'number') {
        return { lat: providedLat, lng: providedLng };
    }
    const normalized = cityName.toLowerCase();
    for (const [needle, lat, lng] of KNOWN_CITY_COORDS) {
        if (normalized.includes(needle)) {
            return { lat, lng };
        }
    }
    // Deterministic fallback hash within North America / Atlantic corridor
    const hash = node_crypto_1.default.createHash('sha256').update(normalized).digest();
    const lat = 26 + (hash[0] / 255) * 20;
    const lng = -120 + (hash[1] / 255) * 48;
    return { lat: Number(lat.toFixed(4)), lng: Number(lng.toFixed(4)) };
}
