const formats = {
  cover: "library_600x900_2x.jpg",
  header: "header.jpg",
  heroArt: "library_hero.jpg",
};
export type Format = keyof typeof formats;
export function asset(app: number, format: Format) {
  if (!Number.isSafeInteger(app) || app < 1)
    throw new Error("Invalid Steam AppID");
  return (
    "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/" +
    app +
    "/" +
    formats[format]
  );
}
