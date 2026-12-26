export default {
  devIndicators: false,
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
  outputFileTracingIncludes: {
    "/*": [
      "./supabase/migrations/*.sql",
      "./lib/*.sql",
      "./node_modules/@electric-sql/pglite/dist/*.{wasm,data}",
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};
