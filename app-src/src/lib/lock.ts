/**
 * Verrouillage de l'espace photos : code à 4 chiffres + Face ID / Touch ID (WebAuthn)
 * quand l'appareil le permet. Tout reste sur l'appareil.
 */
const enc = new TextEncoder();
const b64 = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf as ArrayBuffer)));
const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export async function hashPin(pin: string, salt?: string) {
  const s = salt ?? b64(crypto.getRandomValues(new Uint8Array(16)));
  const key = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: unb64(s), iterations: 150_000, hash: 'SHA-256' }, key, 256);
  return { hash: b64(bits), salt: s };
}

export async function checkPin(pin: string, hash: string, salt: string) {
  return (await hashPin(pin, salt)).hash === hash;
}

export async function biometricAvailable(): Promise<boolean> {
  try {
    return !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch { return false; }
}

export async function registerBiometric(name: string): Promise<string | null> {
  const cred = await navigator.credentials.create({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: 'Fit Lab' },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: name || 'fitlab', displayName: name || 'Fit Lab' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60_000,
    },
  }) as PublicKeyCredential | null;
  return cred ? b64(cred.rawId) : null;
}

export async function verifyBiometric(credentialId: string): Promise<boolean> {
  try {
    const res = await navigator.credentials.get({
      publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        allowCredentials: [{ type: 'public-key', id: unb64(credentialId) }],
        userVerification: 'required',
        timeout: 60_000,
      },
    });
    return !!res;
  } catch { return false; }
}
