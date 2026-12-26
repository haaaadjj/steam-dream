import { ImageResponse } from "next/og";
import { readFileSync } from "node:fs";
import { join } from "node:path";
export const alt = "Steam Dream · Gift a Game. Make Their Day.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function Social() {
  const src =
    "data:image/svg+xml;base64," +
    readFileSync(join(process.cwd(), "public/emblem.svg")).toString("base64");
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        width: "100%",
        height: "100%",
        background: "#101214",
        color: "#f6f8f7",
      }}
    >
      <img src={src} width={180} height={180} alt="" />
      <div style={{ fontSize: 104, fontWeight: 700, letterSpacing: "-5px" }}>
        Steam Dream
      </div>
      <div style={{ fontSize: 40, color: "#a0e5c3" }}>
        Gift a Game. Make Their Day.
      </div>
    </div>,
    size,
  );
}
