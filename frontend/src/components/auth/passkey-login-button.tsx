'use client';

import { useEffect, useState } from 'react';
import {
  browserSupportsWebAuthn,
  platformAuthenticatorIsAvailable,
  startAuthentication,
} from '@simplewebauthn/browser';
import type { AuthenticationResponseJSON, PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/browser';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useAuth } from '@/lib/auth-context';
import type { ApiResponse, AuthSession } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export function PasskeyLoginButton() {
  const { acceptSession } = useAuth();
  const [loading, setLoading] = useState(false);
  const [supported, setSupported] = useState(false);
  const [platformAvailable, setPlatformAvailable] = useState(false);

  useEffect(() => {
    const supportsWebAuthn = browserSupportsWebAuthn();
    setSupported(supportsWebAuthn);

    if (!supportsWebAuthn) {
      return;
    }

    void platformAuthenticatorIsAvailable()
      .then((available) => setPlatformAvailable(available))
      .catch(() => setPlatformAvailable(false));
  }, []);

  const handlePasskeyLogin = async () => {
    if (!supported) {
      toast.error('Passkeys are not supported on this browser or device.');
      return;
    }

    setLoading(true);

    try {
      const optionsResponse = await fetch(`${API_URL}/passkeys/authentication/options`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });

      const optionsPayload = (await optionsResponse.json()) as ApiResponse<PublicKeyCredentialRequestOptionsJSON>;

      if (!optionsResponse.ok) {
        throw new Error(optionsPayload.message || 'Could not start passkey sign-in.');
      }

      const assertion = (await startAuthentication({
        optionsJSON: optionsPayload.data,
      })) as AuthenticationResponseJSON;

      const verifyResponse = await fetch(`${API_URL}/passkeys/authentication/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          response: assertion,
        }),
      });

      const verifyPayload = (await verifyResponse.json()) as ApiResponse<AuthSession>;

      if (!verifyResponse.ok) {
        throw new Error(verifyPayload.message || 'Passkey sign-in failed.');
      }

      acceptSession(verifyPayload.data);
      toast.success('Signed in with your passkey.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Passkey sign-in failed.';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  if (!supported) {
    return null;
  }

  return (
    <div className="space-y-2">
      <Button className="w-full gap-3" type="button" variant="secondary" disabled={loading} onClick={handlePasskeyLogin}>
        {loading ? <Spinner className="h-4 w-4" /> : <FingerprintMark />}
        Sign in with passkey
      </Button>

      <p className="text-xs leading-6 text-slate-500">
        {platformAvailable
          ? 'Use Touch ID, Face ID, Windows Hello, or your device fingerprint sensor.'
          : 'Use any passkey available on this device or a nearby trusted device.'}
      </p>
    </div>
  );
}

function FingerprintMark() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 3a6 6 0 0 0-6 6" strokeLinecap="round" />
      <path d="M18 9a6 6 0 0 0-12 0" strokeLinecap="round" />
      <path d="M7 13a5 5 0 0 0 10 0" strokeLinecap="round" />
      <path d="M12 21c3.3 0 6-2.7 6-6v-1" strokeLinecap="round" />
      <path d="M6 14v1a6 6 0 0 0 6 6" strokeLinecap="round" />
      <path d="M12 7a2 2 0 0 0-2 2v1" strokeLinecap="round" />
    </svg>
  );
}
