import crypto from 'crypto';

const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIGITS = '0123456789';

/**
 * Generate a cryptographically secure 6-digit numeric ID.
 * @param {number} length 
 * @returns {string}
 */
export const generateNumericId = (length = 6) => {
  const bytes = crypto.randomBytes(length);
  let id = '';
  for (let i = 0; i < length; i++) {
    id += DIGITS[bytes[i] % DIGITS.length];
  }
  return id;
};

/**
 * Generate a cryptographically secure random alphanumeric ID of specified length.
 * Defaults to 6 characters.
 * @param {number} length 
 * @returns {string}
 */
export const generateId = (length = 6) => {
  const bytes = crypto.randomBytes(length);
  let id = '';
  for (let i = 0; i < length; i++) {
    id += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return id;
};

export default generateId;
