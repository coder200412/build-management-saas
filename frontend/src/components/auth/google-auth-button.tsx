'use client';

import Script from 'next/script';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useAuth } from '@/lib/auth-context';
import { extractApiError } from '@/lib/api';

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';

type GoogleCodeClient = {
  requestCode: () => void;
};

interface GoogleAuthButtonProps {
  mode: 'login' | 'register';
}

export function GoogleAuthButton({ mode }: GoogleAuthButtonProps) {
  const router = useRouter();
  const { loginWithGoogle, registerWithGoogle } = useAuth();
  const [scriptReady, setScriptReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const codeClientRef = useRef<GoogleCodeClient | null>(null);

  useEffect(() => {
    const googleObject = (window as Window & { google?: any }).google;

    if (!scriptReady || !GOOGLE_CLIENT_ID || !googleObject?.accounts?.oauth2) {
      return;
    }

    codeClientRef.current = googleObject.accounts.oauth2.initCodeClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: 'openid email profile',
      ux_mode: 'popup',
      callback: async (response: { code?: string; error?: string }) => {
        if (!response.code) {
          setLoading(false);
          toast.error(response.error || 'Google sign-in could not be completed.');
          return;
        }

        try {
          if (mode === 'register') {
            const result = await registerWithGoogle(response.code, window.location.origin);
            toast.success(`Google account created. We sent a confirmation email to ${result.maskedEmail}.`);
            router.push('/login');
            return;
          }

          await loginWithGoogle(response.code, window.location.origin);
          toast.success('Signed in with Google.');
        } catch (error) {
          toast.error(extractApiError(error));
        } finally {
          setLoading(false);
        }
      },
      error_callback: (response: { message?: string }) => {
        setLoading(false);
        toast.error(response.message || 'Google sign-in was cancelled.');
      },
    });
  }, [loginWithGoogle, mode, registerWithGoogle, router, scriptReady]);

  const handleGoogleSignIn = () => {
    if (!GOOGLE_CLIENT_ID) {
      toast.error('Google sign-in is not configured yet. Add NEXT_PUBLIC_GOOGLE_CLIENT_ID first.');
      return;
    }

    if (!codeClientRef.current) {
      toast.error('Google sign-in is still loading. Please try again in a moment.');
      return;
    }

    setLoading(true);
    codeClientRef.current.requestCode();
  };

  return (
    <div className="space-y-3">
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={() => setScriptReady(true)}
        onError={() => toast.error('The Google sign-in library could not be loaded.')}
      />

      <Button
        className="w-full gap-3"
        type="button"
        variant="secondary"
        disabled={!GOOGLE_CLIENT_ID || !scriptReady || loading}
        onClick={handleGoogleSignIn}
      >
        {loading ? <Spinner className="h-4 w-4" /> : <GoogleMark />}
        Continue with Google
      </Button>

      {!GOOGLE_CLIENT_ID ? (
        <p className="text-xs leading-6 text-slate-500">
          Set <code>NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> to enable Google sign-in.
        </p>
      ) : null}
    </div>
  );
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24">
      <path
        d="M21.81 12.23c0-.76-.07-1.49-.2-2.2H12v4.16h5.5a4.7 4.7 0 0 1-2.04 3.08v2.56h3.3c1.93-1.78 3.05-4.4 3.05-7.6Z"
        fill="#4285F4"
      />
      <path
        d="M12 22c2.75 0 5.05-.91 6.73-2.47l-3.3-2.56c-.92.62-2.1.99-3.43.99-2.64 0-4.88-1.78-5.68-4.18H2.9v2.64A10 10 0 0 0 12 22Z"
        fill="#34A853"
      />
      <path
        d="M6.32 13.78a5.98 5.98 0 0 1 0-3.56V7.58H2.9a10 10 0 0 0 0 8.84l3.42-2.64Z"
        fill="#FBBC05"
      />
      <path
        d="M12 6.04c1.49 0 2.82.51 3.88 1.51l2.9-2.9C17.04 2.97 14.74 2 12 2A10 10 0 0 0 2.9 7.58l3.42 2.64c.8-2.4 3.04-4.18 5.68-4.18Z"
        fill="#EA4335"
      />
    </svg>
  );
}
