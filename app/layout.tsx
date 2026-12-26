import "@fontsource-variable/inter";
import "./style.css";
export const metadata = {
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
