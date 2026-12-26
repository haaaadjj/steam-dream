import Link from "next/link";
export default function Missing() {
  return (
    <main className="shell">
      <h1>Page Unavailable</h1>
      <Link href="/">Return Home</Link>
    </main>
  );
}
