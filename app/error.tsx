"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1>Connection Interrupted</h1>
      <p>We couldn’t load this page. Your changes may already be saved.</p>
      <button onClick={reset}>Try Again</button>
    </main>
  );
}
