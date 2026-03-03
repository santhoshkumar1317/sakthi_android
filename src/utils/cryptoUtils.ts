import CryptoJS from 'crypto-js';
import { CRYPTO_CONFIG } from '../config/config';

/**
 * Encrypts a string using AES-256-CBC
 * @param text The plain text to encrypt
 * @returns String containing hex-encoded IV and encrypted data: "iv:encrypted"
 */
export function encrypt(text: string): string {
    const key = CryptoJS.enc.Utf8.parse(CRYPTO_CONFIG.SECRET_KEY);
    const iv = CryptoJS.lib.WordArray.random(16);
    
    const encrypted = CryptoJS.AES.encrypt(text, key, {
        iv: iv,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7
    });
    
    return iv.toString(CryptoJS.enc.Hex) + ':' + encrypted.ciphertext.toString(CryptoJS.enc.Hex);
}

/**
 * Decrypts a string using AES-256-CBC
 * @param text The encrypted string in "iv:encrypted" format (hex)
 * @returns Plain text
 */
export function decrypt(text: string): string {
    const key = CryptoJS.enc.Utf8.parse(CRYPTO_CONFIG.SECRET_KEY);
    const parts = text.split(':');
    const iv = CryptoJS.enc.Hex.parse(parts[0]);
    const encryptedText = CryptoJS.enc.Hex.parse(parts[1]);
    
    const decrypted = CryptoJS.AES.decrypt(
        { ciphertext: encryptedText } as any,
        key,
        {
            iv: iv,
            mode: CryptoJS.mode.CBC,
            padding: CryptoJS.pad.Pkcs7
        }
    );
    
    return decrypted.toString(CryptoJS.enc.Utf8);
}

/**
 * Recursively encrypts all values in an object/array, skipping ID fields
 */
export function encryptAllValues(data: any): any {
    if (data === null || data === undefined) return data;
    if (typeof data === 'string') return encrypt(data);
    if (typeof data === 'number' || typeof data === 'boolean') return encrypt(String(data));
    
    if (Array.isArray(data)) {
        return data.map(item => encryptAllValues(item));
    }
    
    if (typeof data === 'object') {
        const result: any = {};
        for (const key in data) {
            // Skip ID and internal fields that the backend needs for routing/indexing
            if (['id', 'userId', 'firebaseId', 'createdAt', 'updatedAt', 'date'].includes(key)) {
                result[key] = data[key];
            } else {
                result[key] = encryptAllValues(data[key]);
            }
        }
        return result;
    }
    
    return data;
}

/**
 * Recursively decrypts all values in an object/array
 */
export function decryptAllValues(data: any): any {
    if (data === null || data === undefined) return data;
    
    if (typeof data === 'string' && data.includes(':')) {
        try {
            const decrypted = decrypt(data);
            // Try to parse as JSON if it looks like an object/array
            if (decrypted.startsWith('{') || decrypted.startsWith('[')) {
                return JSON.parse(decrypted);
            }
            // Keep as string but try to convert back to number/boolean if it was originally
            if (decrypted === 'true') return true;
            if (decrypted === 'false') return false;
            if (!isNaN(Number(decrypted)) && decrypted.trim() !== '') return Number(decrypted);
            
            return decrypted;
        } catch (e) {
            // Not an encrypted string or decryption failed, return as is
            return data;
        }
    }
    
    if (Array.isArray(data)) {
        return data.map(item => decryptAllValues(item));
    }
    
    if (typeof data === 'object') {
        const result: any = {};
        for (const key in data) {
            result[key] = decryptAllValues(data[key]);
        }
        return result;
    }
    
    return data;
}
