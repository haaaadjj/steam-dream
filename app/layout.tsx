import "@fontsource-variable/inter";
import "./style.css";
export const metadata = {
  metadataBase: new URL(
    process.env.SITE_URL || "https://steam-dream-eta.vercel.app",
  ),
  twitter: { card: "summary_large_image", images: ["/opengraph-image"] },
  title: "Steam Dream • Community Wishlists",
  description: "Discover game wishlists and pay it forward.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
