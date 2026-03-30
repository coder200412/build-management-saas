'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useAuth } from '@/lib/auth-context';
import { extractApiError } from '@/lib/api';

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

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;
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
  const { loading, user, login, register } = useAuth();
  const schema = mode === 'login' ? loginSchema : registerSchema;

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

  useEffect(() => {
    if (!loading && user) {
      router.replace('/dashboard');
    }
  }, [loading, router, user]);

  const onSubmit = async (values: LoginValues | RegisterValues) => {
    try {
      if (mode === 'login') {
        const loginValues = values as LoginValues;
        await login(loginValues.email, loginValues.password);
        toast.success('Welcome back.');
        return;
      }

      await register(values as RegisterValues);
      toast.success('Your workspace is ready.');
    } catch (error) {
      toast.error(extractApiError(error));
    }
  };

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
                <p className="text-sm font-semibold text-slate-900">Kanban with reminders</p>
                <p className="mt-2 text-sm text-slate-500">Drag work across stages and keep upcoming due dates visible.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="px-8 py-10 sm:px-12 lg:px-14">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-teal-700">
            {mode === 'login' ? 'Sign in' : 'Create account'}
          </p>
          <h2 className="mt-4 font-display text-3xl font-semibold text-slate-950">
            {mode === 'login' ? 'Welcome back' : 'Let’s launch your workspace'}
          </h2>
          <p className="mt-3 text-sm text-slate-500">
            {mode === 'login'
              ? 'Use your team credentials to continue.'
              : 'We’ll create your account with a secure default session setup.'}
          </p>

          <form className="mt-8 space-y-5" onSubmit={handleSubmit(onSubmit)}>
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
                  {mode === 'login' ? 'Signing in' : 'Creating account'}
                </span>
              ) : mode === 'login' ? (
                'Continue to dashboard'
              ) : (
                'Create account'
              )}
            </Button>
          </form>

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
