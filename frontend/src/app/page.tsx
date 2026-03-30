import Link from 'next/link';
import { ArrowRight, ShieldCheck, Sparkles, Workflow } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const highlights = [
  {
    icon: Workflow,
    title: 'A serious Kanban workspace',
    description: 'Move work across lanes, preserve order, and filter the board by search, category, and urgency.',
  },
  {
    icon: ShieldCheck,
    title: 'Security built into the flow',
    description: 'JWT access tokens, refresh rotation, rate limiting, secure cookies, and role-aware admin controls.',
  },
  {
    icon: Sparkles,
    title: 'Ready for production',
    description: 'Dockerized services, Prisma schema + seed data, GitHub Actions CI, and clean deployment docs.',
  },
];

export default function HomePage() {
  return (
    <main className="px-6 py-8 sm:px-8 lg:px-10">
      <section className="panel panel-muted mx-auto max-w-7xl overflow-hidden">
        <div className="grid gap-10 px-8 py-10 sm:px-12 lg:grid-cols-[1.15fr_0.85fr] lg:px-16 lg:py-16">
          <div>
            <Badge className="bg-teal-soft text-teal-800">Full-stack SaaS starter</Badge>
            <h1 className="mt-6 max-w-3xl font-display text-5xl font-semibold leading-tight text-balance text-slate-950 sm:text-6xl">
              The task platform your team can actually ship, host, and extend.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
              TaskForge pairs a polished Next.js App Router frontend with an Express API, Prisma ORM, and
              PostgreSQL data model designed for secure auth, drag-and-drop workflows, reminders, and admin visibility.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register">
                <Button className="gap-2 px-5 py-3">
                  Create workspace
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button className="px-5 py-3" variant="secondary">
                  Sign in
                </Button>
              </Link>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              <div className="rounded-3xl border border-white/70 bg-white/85 p-5">
                <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Frontend</p>
                <p className="mt-3 font-display text-xl font-semibold">Next.js + Tailwind</p>
              </div>
              <div className="rounded-3xl border border-white/70 bg-white/85 p-5">
                <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Backend</p>
                <p className="mt-3 font-display text-xl font-semibold">Express + JWT</p>
              </div>
              <div className="rounded-3xl border border-white/70 bg-white/85 p-5">
                <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Data</p>
                <p className="mt-3 font-display text-xl font-semibold">PostgreSQL + Prisma</p>
              </div>
            </div>
          </div>

          <div className="rounded-[32px] border border-white/70 bg-[linear-gradient(180deg,rgba(20,32,45,0.96),rgba(17,24,39,0.92))] p-7 text-white shadow-[0_30px_90px_rgba(17,24,39,0.28)]">
            <p className="text-xs uppercase tracking-[0.32em] text-white/55">Built-in capabilities</p>
            <div className="mt-6 space-y-4">
              {[
                'JWT auth with refresh cookies',
                'Task CRUD, categories, due dates, reminders',
                'Drag-and-drop Kanban board',
                'Admin user management',
                'Pagination, filtering, and search',
                'Docker and GitHub Actions CI',
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-4"
                >
                  <span className="text-sm text-white/85">{item}</span>
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-8 grid max-w-7xl gap-5 lg:grid-cols-3">
        {highlights.map((highlight) => {
          const Icon = highlight.icon;

          return (
            <article key={highlight.title} className="panel p-6">
              <div className="inline-flex rounded-2xl bg-canvas-100 p-3 text-canvas-700">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-5 font-display text-2xl font-semibold text-slate-950">{highlight.title}</h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">{highlight.description}</p>
            </article>
          );
        })}
      </section>
    </main>
  );
}
