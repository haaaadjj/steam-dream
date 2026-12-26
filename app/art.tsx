import Image from "next/image";
import { Artwork } from "./artwork";
import Link from "next/link";
import { Row } from "../lib/db";
export function Logo() {
  return (
    <Link href="/" className="logo">
      <Image src="/emblem.svg" alt="" width={43} height={43} unoptimized />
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
export function Cover({ game, wide = false }: { game: Row; wide?: boolean }) {
  return (
    <Link
      className={wide ? "poster wide" : "poster"}
      href={"/game/" + game.app}
      aria-label={game.title}
      title={game.title}
    >
      <Artwork
        app={game.app}
        title={game.title}
        format={wide ? "header" : "cover"}
      />
    </Link>
  );
}
