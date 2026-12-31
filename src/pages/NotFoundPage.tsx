import { ArrowLeft, Compass } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { updateRouteSeo } from '../lib/seo';

export function NotFoundPage() {
  useEffect(() => {
    updateRouteSeo({
      title: 'Universe Not Found',
      description: 'The requested universe timeline could not be found on SagaLine.',
      path: '/not-found',
    });
  }, []);

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-surface-raised text-ink-secondary">
        <Compass className="h-6 w-6" />
      </span>
      <h1 className="mt-5 font-display text-3xl font-bold text-ink">
        We couldn&apos;t find that universe
      </h1>
      <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
        The page you opened isn&apos;t in our collection yet. Head back to the
        hub to pick a universe and start tracking.
      </p>
      <Link
        to="/"
        className="mt-7 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-obsidian transition-opacity hover:opacity-90"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to All Universes</span>
      </Link>
    </main>
  );
}
