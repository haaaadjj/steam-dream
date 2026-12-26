"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
} from "lucide-react";
import { asset, type Format } from "../lib/assets";
export function Artwork({
  app,
  title,
  format = "cover",
  priority = false,
}: {
  app: number;
  title: string;
  format?: Format;
  priority?: boolean;
}) {
  const [attempt, retry] = useState(0);
  const failed = attempt > (format === "cover" ? 1 : 0);
  const primary = asset(app, format);
  return (
    <span className={"art " + format}>
      {failed ? (
        <span className="missing">
          <Gamepad2 />
          {title}
        </span>
      ) : (
        <Image
          fill
          unoptimized
          src={attempt ? primary.replace("_2x.jpg", ".jpg") : primary}
          alt={title}
          onError={() => retry(attempt + 1)}
          referrerPolicy="no-referrer"
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
        />
      )}
    </span>
  );
}
type Entry = { app: number; title: string };
export function Spotlight({
  games,
  children,
}: {
  games: Entry[];
  children: React.ReactNode;
}) {
  const [i, select] = useState(0);
  const game = games[i] || games[0];
  return (
    <section className="hero">
      {game && <Artwork key={game.app} {...game} format="heroArt" priority />}
      <div className="pitch">{children}</div>
      {game && (
        <div className="slides">
          <Link aria-live="polite" href={"/game/" + game.app}>
            {game.title}
            <ArrowUpRight size={16} />
          </Link>
          <button
            aria-label="Previous game"
            onClick={() => select((i + games.length - 1) % games.length)}
          >
            <ChevronLeft size={17} />
          </button>
          <button
            aria-label="Next game"
            onClick={() => select((i + 1) % games.length)}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      )}
    </section>
  );
}
