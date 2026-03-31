'use client';

import { useEffect, useState } from 'react';
import {
  browserSupportsWebAuthn,
  platformAuthenticatorIsAvailable,
  startRegistration,
} from '@simplewebauthn/browser';
import type { PublicKeyCredentialCreationOptionsJSON, RegistrationResponseJSON } from '@simplewebauthn/browser';
import { Fingerprint, ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import api, { getAccessToken } from '@/lib/api';
import type { ApiResponse, PasskeySummary } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const maskCredentialId = (value: string) => `${value.slice(0, 8)}...${value.slice(-6)}`;

export function PasskeyPanel() {
  const [passkeys, setPasskeys] = useState<PasskeySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [supported, setSupported] = useState(false);
  const [platformAvailable, setPlatformAvailable] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  useEffect(() => {
    const supportsWebAuthn = browserSupportsWebAuthn();
    setSupported(supportsWebAuthn);

    if (supportsWebAuthn) {
      void platformAuthenticatorIsAvailable()
        .then((available) => setPlatformAvailable(available))
        .catch(() => setPlatformAvailable(false));
    }

    void loadPasskeys();
  }, []);

  const loadPasskeys = async () => {
    try {
      setLoading(true);
      const { data } = await api.get<ApiResponse<PasskeySummary[]>>('/passkeys');
      setPasskeys(data.data);
    } catch (error) {
      toast.error('Could not load passkeys for this account.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterPasskey = async () => {
    if (!supported) {
      toast.error('Passkeys are not supported on this browser or device.');
      return;
    }

    const accessToken = getAccessToken();

    if (!accessToken) {
      toast.error('Your session expired. Please sign in again.');
      return;
    }

    setRegistering(true);

    try {
      const optionsResponse = await fetch(`${API_URL}/passkeys/registration/options`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        credentials: 'include',
      });

      const optionsPayload = (await optionsResponse.json()) as ApiResponse<PublicKeyCredentialCreationOptionsJSON>;

      if (!optionsResponse.ok) {
        throw new Error(optionsPayload.message || 'Could not start passkey registration.');
      }

      const registrationResponse = (await startRegistration({
        optionsJSON: optionsPayload.data,
      })) as RegistrationResponseJSON;

      const verifyResponse = await fetch(`${API_URL}/passkeys/registration/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        credentials: 'include',
        body: JSON.stringify({
          response: registrationResponse,
        }),
      });

      const verifyPayload = (await verifyResponse.json()) as ApiResponse<PasskeySummary>;

      if (!verifyResponse.ok) {
        throw new Error(verifyPayload.message || 'Passkey registration failed.');
      }

      setPasskeys((previous) => [verifyPayload.data, ...previous.filter((item) => item.id !== verifyPayload.data.id)]);
      toast.success('Passkey registered for this device.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Passkey registration failed.';
      toast.error(message);
    } finally {
      setRegistering(false);
    }
  };

  const handleDeletePasskey = async (passkey: PasskeySummary) => {
    if (!window.confirm('Remove this passkey from your account?')) {
      return;
    }

    try {
      setRemovingId(passkey.id);
      await api.delete(`/passkeys/${passkey.id}`);
      setPasskeys((previous) => previous.filter((item) => item.id !== passkey.id));
      toast.success('Passkey removed.');
    } catch (error) {
      toast.error('Could not remove that passkey.');
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <section className="panel p-5">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-canvas-700" />
        <h2 className="font-display text-2xl font-semibold text-slate-950">Passkey security</h2>
      </div>

      <p className="mt-3 text-sm leading-6 text-slate-500">
        Keep your password, then add a biometric passkey so you can use fingerprint, face unlock, or device PIN on future sign-ins.
      </p>

      <Button className="mt-5 w-full gap-2" type="button" variant="secondary" disabled={!supported || registering} onClick={handleRegisterPasskey}>
        {registering ? <Spinner className="h-4 w-4" /> : <Fingerprint className="h-4 w-4" />}
        Register passkey on this device
      </Button>

      <p className="mt-3 text-xs leading-6 text-slate-500">
        {!supported
          ? 'This browser does not support passkeys.'
          : platformAvailable
            ? 'This device can use built-in biometrics like fingerprint or face unlock.'
            : 'This browser can still use external passkeys or a nearby trusted device.'}
      </p>

      <div className="mt-5 space-y-3">
        {loading ? (
          <Spinner className="h-5 w-5 text-canvas-600" />
        ) : passkeys.length ? (
          passkeys.map((passkey) => (
            <article key={passkey.id} className="rounded-3xl border border-slate-200/70 bg-white/85 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-slate-900">{passkey.deviceType === 'multiDevice' ? 'Synced passkey' : 'Device passkey'}</p>
                    <Badge className={passkey.backedUp ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}>
                      {passkey.backedUp ? 'Backed up' : 'Local only'}
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">{maskCredentialId(passkey.credentialId)}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    Added {new Date(passkey.createdAt).toLocaleDateString()}
                    {passkey.lastUsedAt ? ` • Last used ${new Date(passkey.lastUsedAt).toLocaleDateString()}` : ''}
                  </p>
                </div>

                <Button
                  className="px-3 py-2 text-xs"
                  type="button"
                  variant="ghost"
                  disabled={removingId === passkey.id}
                  onClick={() => void handleDeletePasskey(passkey)}
                >
                  {removingId === passkey.id ? <Spinner className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
                </Button>
              </div>
            </article>
          ))
        ) : (
          <p className="rounded-3xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-400">
            No passkeys registered yet.
          </p>
        )}
      </div>
    </section>
  );
}
