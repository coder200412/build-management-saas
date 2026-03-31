'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { GoogleAuthButton } from '@/components/auth/google-auth-button';
import { PasskeyLoginButton } from '@/components/auth/passkey-login-button';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useAuth } from '@/lib/auth-context';
import { extractApiError } from '@/lib/api';
import type { AuthChallenge } from '@/types';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .regex(/[A-Z]/, 'Include at least one uppercase letter.')
  .regex(/[a-z]/, 'Include at least one lowercase letter.')
  .regex(/[0-9]/, 'Include at least one number.')
  .regex(/[^A-Za-z0-9]/, 'Include at least one symbol.');

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
});

const registerSchema = z.object({
  firstName: z.string().min(2, 'First name is required.'),
  lastName: z.string().min(2, 'Last name is required.'),
  email: z.string().email('Enter a valid email address.'),
  password: passwordSchema,
});

const verifySchema = z.object({
  code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code from your email.'),
});

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;
type VerifyValues = z.infer<typeof verifySchema>;
type AuthValues = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
};

interface AuthFormProps {
  mode: 'login' | 'register';
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const { loading, user, login, register, resendCode, verifyCode } = useAuth();
  const schema = mode === 'login' ? loginSchema : registerSchema;
  const [challenge, setChallenge] = useState<AuthChallenge | null>(null);
  const [clock, setClock] = useState(() => Date.now());

  const {
    register: registerField,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AuthValues>({
    resolver: zodResolver(schema),
    defaultValues:
      mode === 'login'
        ? { firstName: '', lastName: '', email: '', password: '' }
        : { firstName: '', lastName: '', email: '', password: '' },
  });

  const {
    register: registerVerificationField,
    handleSubmit: handleVerificationSubmit,
    reset: resetVerificationForm,
    formState: { errors: verificationErrors, isSubmitting: isVerifying },
  } = useForm<VerifyValues>({
    resolver: zodResolver(verifySchema),
    defaultValues: {
      code: '',
    },
  });

  useEffect(() => {
    if (!loading && user) {
      router.replace('/dashboard');
    }
  }, [loading, router, user]);

  useEffect(() => {
    if (!challenge) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      setClock(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [challenge]);

  const onSubmit = async (values: LoginValues | RegisterValues) => {
    try {
      if (mode === 'login') {
        const loginValues = values as LoginValues;
        const nextChallenge = await login(loginValues.email, loginValues.password);
        setChallenge(nextChallenge);
        resetVerificationForm({ code: '' });
        toast.success(
          nextChallenge.purpose === 'LOGIN'
            ? `We sent a sign-in code to ${nextChallenge.maskedEmail}.`
            : `Your email needs verification first. We sent a code to ${nextChallenge.maskedEmail}.`
        );
        return;
      }

      const nextChallenge = await register(values as RegisterValues);
      setChallenge(nextChallenge);
      resetVerificationForm({ code: '' });
      toast.success(`We sent a verification code to ${nextChallenge.maskedEmail}. Your account will be created after you confirm it.`);
    } catch (error) {
      toast.error(extractApiError(error));
    }
  };

  const onVerifySubmit = async (values: VerifyValues) => {
    if (!challenge) {
      return;
    }

    try {
      const result = await verifyCode(challenge.challengeId, values.code);

      if (result.purpose === 'LOGIN') {
        toast.success('Sign-in confirmed.');
        return;
      }

      toast.success('Email verified. Your account has been created. Please sign in.');
      setChallenge(null);
      resetVerificationForm({ code: '' });
      router.push('/login');
    } catch (error) {
      toast.error(extractApiError(error));
    }
  };

  const handleResendCode = async () => {
    if (!challenge) {
      return;
    }

    try {
      const nextChallenge = await resendCode(challenge.challengeId);
      setChallenge(nextChallenge);
      resetVerificationForm({ code: '' });
      toast.success(`A fresh verification code was sent to ${nextChallenge.maskedEmail}.`);
    } catch (error) {
      toast.error(extractApiError(error));
    }
  };

  const handleBackToCredentials = () => {
    setChallenge(null);
    resetVerificationForm({ code: '' });
  };

  const resendCountdown = challenge
    ? Math.max(0, Math.ceil((new Date(challenge.resendAvailableAt).getTime() - clock) / 1000))
    : 0;
  const canResend = resendCountdown === 0;
  const isVerificationStep = Boolean(challenge);

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl items-center justify-center px-6 py-10">
      <div className="grid w-full overflow-hidden rounded-[36px] border border-white/60 bg-white/85 shadow-glow backdrop-blur-xl lg:grid-cols-[1.1fr_0.9fr]">
        <div className="surface-grid relative overflow-hidden px-8 py-10 sm:px-12 lg:px-14">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(228,135,63,0.18),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(24,136,119,0.18),transparent_26%)]" />
          <div className="relative max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.32em] text-canvas-700">TaskForge SaaS</p>
            <h1 className="mt-6 font-display text-4xl font-semibold leading-tight text-balance text-slate-950 sm:text-5xl">
              {mode === 'login' ? 'Step back into your operating cockpit.' : 'Spin up a polished workspace in minutes.'}
            </h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-slate-600">
              Kanban planning, reminders, role-based admin controls, and an API-first backend built for
              real teams instead of toy demos.
            </p>
            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              <div className="rounded-3xl border border-white/70 bg-white/90 p-5">
                <p className="text-sm font-semibold text-slate-900">JWT + refresh rotation</p>
                <p className="mt-2 text-sm text-slate-500">Short-lived access tokens backed by secure httpOnly session cookies.</p>
              </div>
              <div className="rounded-3xl border border-white/70 bg-white/90 p-5">
                <p className="text-sm font-semibold text-slate-900">Passkeys + biometrics</p>
                <p className="mt-2 text-sm text-slate-500">Keep passwords, then add fingerprint or face-ID sign-in on supported devices.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="px-8 py-10 sm:px-12 lg:px-14">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-teal-700">
            {isVerificationStep ? 'Verify email' : mode === 'login' ? 'Sign in' : 'Create account'}
          </p>
          <h2 className="mt-4 font-display text-3xl font-semibold text-slate-950">
            {isVerificationStep
              ? challenge?.purpose === 'LOGIN'
                ? 'Approve this sign-in'
                : 'Confirm your inbox'
              : mode === 'login'
                ? 'Welcome back'
                : 'Let’s launch your workspace'}
          </h2>
          <p className="mt-3 text-sm text-slate-500">
            {isVerificationStep
              ? `Enter the 6-digit code we just sent to ${challenge?.maskedEmail}.`
              : mode === 'login'
                ? 'Continue with Google or use your email and password. We’ll confirm email sign-ins with a code right away.'
                : 'Register with Google or use email and password. Email signups are created after you confirm the code we send.'}
          </p>

          {isVerificationStep ? (
            <div className="mt-8 space-y-5">
              <div className="rounded-3xl border border-canvas-100 bg-canvas-50 px-5 py-4 text-sm leading-6 text-canvas-900">
                <p className="font-semibold text-slate-900">
                  {challenge?.purpose === 'LOGIN'
                    ? 'One more step before we sign you in.'
                    : 'Your account will be created only after this email code is confirmed.'}
                </p>
                <p className="mt-1 text-slate-600">
                  Codes expire at {challenge ? new Date(challenge.expiresAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : ''}.
                </p>
              </div>

              <form className="space-y-5" onSubmit={handleVerificationSubmit(onVerifySubmit)}>
                <label className="block text-sm font-medium text-slate-700">
                  Verification code
                  <input
                    className="field mt-2 text-center text-lg tracking-[0.4em]"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="123456"
                    {...registerVerificationField('code')}
                  />
                  <span className="mt-2 block text-xs text-rose-600">{verificationErrors.code?.message}</span>
                </label>

                <Button className="w-full" type="submit" disabled={isVerifying}>
                  {isVerifying ? (
                    <span className="inline-flex items-center gap-2">
                      <Spinner className="h-4 w-4" />
                      Verifying code
                    </span>
                  ) : (
                    challenge?.purpose === 'LOGIN' ? 'Verify and continue' : 'Verify and create account'
                  )}
                </Button>
              </form>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button className="flex-1" type="button" variant="secondary" onClick={handleBackToCredentials}>
                  Back to details
                </Button>
                <Button
                  className="flex-1"
                  type="button"
                  variant="secondary"
                  onClick={handleResendCode}
                  disabled={!canResend}
                >
                  {canResend ? 'Resend code' : `Resend in ${resendCountdown}s`}
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-8 space-y-5">
              {mode === 'login' ? <PasskeyLoginButton /> : null}
              <GoogleAuthButton mode={mode} />

              <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
                <span className="h-px flex-1 bg-slate-200" />
                <span>{mode === 'login' ? 'Or continue with email and password' : 'Or continue with email'}</span>
                <span className="h-px flex-1 bg-slate-200" />
              </div>

              <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
                {mode === 'register' ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm font-medium text-slate-700">
                      First name
                      <input className="field mt-2" placeholder="Ava" {...registerField('firstName')} />
                      <span className="mt-2 block text-xs text-rose-600">{errors.firstName?.message}</span>
                    </label>
                    <label className="block text-sm font-medium text-slate-700">
                      Last name
                      <input className="field mt-2" placeholder="Miller" {...registerField('lastName')} />
                      <span className="mt-2 block text-xs text-rose-600">{errors.lastName?.message}</span>
                    </label>
                  </div>
                ) : null}

                <label className="block text-sm font-medium text-slate-700">
                  Email
                  <input className="field mt-2" type="email" placeholder="name@company.com" {...registerField('email')} />
                  <span className="mt-2 block text-xs text-rose-600">{errors.email?.message}</span>
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  Password
                  <input className="field mt-2" type="password" placeholder="••••••••" {...registerField('password')} />
                  <span className="mt-2 block text-xs text-rose-600">{errors.password?.message}</span>
                </label>

                {mode === 'register' ? (
                  <p className="rounded-2xl border border-canvas-100 bg-canvas-50 px-4 py-3 text-xs leading-6 text-canvas-800">
                    Use at least 8 characters with uppercase, lowercase, a number, and a symbol.
                  </p>
                ) : null}

                <Button className="w-full" type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <span className="inline-flex items-center gap-2">
                      <Spinner className="h-4 w-4" />
                      {mode === 'login' ? 'Sending sign-in code' : 'Sending verification email'}
                    </span>
                  ) : mode === 'login' ? (
                    'Continue with email and password'
                  ) : (
                    'Send verification email'
                  )}
                </Button>
              </form>
            </div>
          )}

          <p className="mt-6 text-sm text-slate-500">
            {mode === 'login' ? 'Need an account?' : 'Already have an account?'}{' '}
            <Link className="font-semibold text-teal-700 hover:text-teal-800" href={mode === 'login' ? '/register' : '/login'}>
              {mode === 'login' ? 'Register' : 'Sign in'}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
