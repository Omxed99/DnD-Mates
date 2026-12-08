/* Klucz z hasła liczony w przeglądarce (serwer nigdy nie dostaje hasła).
   PBKDF2-SHA256, 600 000 iteracji, sól z adresu e-mail. Wynik: 64 znaki hex. */
export const KDF_ITER = 600000;
export async function pbkdfKey(email, password, iter = KDF_ITER) {
  const enc = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', enc.encode(String(password)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('goblinvtt|' + String(email).trim().toLowerCase()), iterations: iter }, base, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
