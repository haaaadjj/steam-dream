import { Logo } from "./art";
export default function Loading() {
  return (
    <main role="status" className="shell" style={{ paddingTop: "10vh" }}>
      <Logo />
      <p>Loading Steam Dream…</p>
    </main>
  );
}
