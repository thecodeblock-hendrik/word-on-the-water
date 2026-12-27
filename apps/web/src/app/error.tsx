"use client";

/**
 * The button is written out here on purpose: importing the shared one put a second copy of its
 * styles into the landing page's JavaScript and broke the budget.
 */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="mx-auto max-w-5xl px-4 py-16">
      <h1 className="font-display text-4xl font-bold uppercase">Something went wrong</h1>
      <p className="mt-4 max-w-[62ch] text-muted">Please try again.</p>
      <div className="mt-6">
        <button
          type="button"
          onClick={reset}
          className="min-h-11 rounded-sm bg-accent-ink px-5 font-ui text-[15px] font-semibold text-bg hover:brightness-110"
        >
          Try again
        </button>
      </div>
    </section>
  );
}
