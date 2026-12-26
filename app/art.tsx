import Link from "next/link";
import { Row } from "../lib/db";
export function Logo() {
  return (
    <Link href="/" className="logo">
      <svg
        width="42"
        height="40"
        viewBox="0 0 42 40"
        fill="currentColor"
        aria-hidden
      >
        <path d="M23 3a14 14 0 1 0 14 19A15 15 0 0 1 23 3" />
        <path d="M32 2l1.6 5.4L39 9l-5.4 1.6L32 16l-1.6-5.4L25 9l5.4-1.6Z" />
        <path
          stroke="var(--bg)"
          strokeWidth="2"
          d="M8 36a7 7 0 1 1 1-14 10 10 0 0 1 19-1 8 8 0 1 1 3 15Z"
        />
      </svg>
      Steam Dream
    </Link>
  );
}
export function Avatar({ n = 0 }: { n?: number }) {
  const color = [
    "#8294b9",
    "#fba66d",
    "#a490e6",
    "#87c9ad",
    "#e78f9d",
    "#eac275",
    "#7fc4dc",
    "#9fbbce",
  ][Math.abs(n) % 8];
  return (
    <svg
      className="avatar"
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      aria-hidden
      style={{ background: color + "44" }}
    >
      <path
        fill={color}
        d={
          n % 3 === 1
            ? "M3 5h2v2h3v2h8V7h3V5h2v13h-2v2H5v-2H3Z"
            : n % 3 === 2
              ? "M3 21V10h2V7h2V5h10v2h2v3h2v11h-3v-2h-3v2H9v-2H6v2Z"
              : "M2 11h2V7h2V5h5v4h2V5h5v2h2v4h2v7h-3v2H5v-2H2Z"
        }
      />
      <path
        fill={n % 3 === 2 ? "#272637" : "#ffedcd"}
        d="M5 13h2v-2h10v2h2v5h-3v2H8v-2H5Z"
      />
      <path
        fill={n % 3 === 2 ? "#fff" : "#26222d"}
        d="M7 13h2v3H7zm8 0h2v3h-2zm-4 3h2v1h-2z"
      />
      <path fill="#ec8392" d="M5 16h3v1H5zm11 0h3v1h-3z" />
    </svg>
  );
}
export function Cover({ game }: { game: Row }) {
  if (game.poster == null)
    return (
      <Link className="poster alt" href={"/game/" + game.app}>
        {game.title}
      </Link>
    );
  return (
    <Link
      className="poster"
      href={"/game/" + game.app}
      title={game.title}
      aria-label={game.title}
      style={{
        backgroundPosition:
          ((game.poster % 4) * 100) / 3 +
          "% " +
          Math.floor(game.poster / 4) * 50 +
          "%",
      }}
    />
  );
}
