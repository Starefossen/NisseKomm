import type { NextConfig } from "next";

const NAVN = /kristian|håkon|hanna|landås/i;

const nextConfig: NextConfig = {
  // AGENTS.md is maintained by hand; stop next dev from appending its own block
  agentRules: false,
  reactCompiler: true,
  output: "standalone",
  poweredByHeader: false,
  // next dev refuses its own scripts to other origins: let the review run over Tailscale (dev only).
  allowedDevOrigins: ["100.*.*.*", "*.ts.net", "mac"],
  // Browser bundles name nobody: see scripts/navn-loader.cjs.
  turbopack: {
    rules: Object.fromEntries(
      ["ts", "tsx", "json"].map((ext) => [
        `*.${ext}`,
        {
          condition: {
            all: ["browser", { content: NAVN }],
          },
          loaders: [require.resolve("./scripts/navn-loader.cjs")],
          as: `*.${ext}`,
        },
      ]),
    ),
  },
  // 2026: the season starts on day 2; old links to day 1 (the opener) land there.
  // Temporary, so next season's day 1 is not hidden by a cached redirect.
  async redirects() {
    return [
      {
        source: "/nissemor-guide/dag/1",
        destination: "/nissemor-guide/dag/2",
        permanent: false,
      },
    ];
  },
  async headers() {
    const felles = [
      // Symbol scanner needs getUserMedia; default policy would deny camera
      { key: "Permissions-Policy", value: "camera=(self)" },
      {
        key: "Strict-Transport-Security",
        value: "max-age=15552000; includeSubDomains",
      },
      { key: "X-Content-Type-Options", value: "nosniff" },
    ];
    return [
      {
        // Everything but the kiosk page, which the skjerm dashboard frames.
        source: "/((?!tv/landsby$).*)",
        headers: [
          ...felles,
          // 'self': the guide frames its own printout pages (thumbnails, 1:1 dialog)
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          // The full CSP (with a per-request script nonce) is set in src/proxy.ts
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      {
        // No X-Frame-Options: CSP frame-ancestors (src/proxy.ts) names the dashboard.
        source: "/tv/landsby",
        headers: [...felles, { key: "Referrer-Policy", value: "no-referrer" }],
      },
    ];
  },
};

export default nextConfig;
