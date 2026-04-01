import * as crypto from 'crypto';

const ALGORITHM  = 'aes-256-gcm';
const IV_LENGTH  = 12; // 96 bits — recommandé pour GCM
const TAG_LENGTH = 16;

/**
 * Chiffre du texte — retourne une chaîne unique : iv:tag:encrypted (tout en base64)
 * Le IV est embarqué — decrypt n'a besoin que de cette chaîne
 */
export function encrypt(text: string): { encrypted: string; iv: string } {
  const key = getEncryptionKey();
  const iv  = crypto.randomBytes(IV_LENGTH);

  const cipher  = crypto.createCipheriv(ALGORITHM, key, iv);
  const enc1    = cipher.update(text, 'utf8');
  const enc2    = cipher.final();
  const tag     = cipher.getAuthTag();

  // Concatène iv + tag + données en base64 séparés par ':'
  const result = [
    iv.toString('base64'),
    tag.toString('base64'),
    Buffer.concat([enc1, enc2]).toString('base64'),
  ].join(':');

  return {
    encrypted: result,
    iv:        iv.toString('base64'),
  };
}

/**
 * Déchiffre — accepte le format "iv:tag:data" (base64)
 */
export function decrypt(encryptedData: string, _ivUnused?: string): string {
  const key    = getEncryptionKey();
  const parts  = encryptedData.split(':');

  if (parts.length !== 3) {
    throw new Error('Invalid encrypted format — expected iv:tag:data');
  }

  const iv        = Buffer.from(parts[0], 'base64');
  const tag       = Buffer.from(parts[1], 'base64');
  const encrypted = Buffer.from(parts[2], 'base64');

  const decipher  = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  const dec1 = decipher.update(encrypted);
  const dec2 = decipher.final();

  return Buffer.concat([dec1, dec2]).toString('utf8');
}

function getEncryptionKey(): Buffer {
  const key = process.env.ENCRYPTION_KEY;
  if (!key || key.length < 32) {
    throw new Error('ENCRYPTION_KEY must be at least 32 characters');
  }
  return Buffer.from(key.slice(0, 32), 'utf8');
}
