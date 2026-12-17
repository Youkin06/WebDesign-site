import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 公開先（SFC CNS か Vercel）が決まるまで、どこにでも置ける静的な HTML として書き出す
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  // next dev が AGENTS.md を書き換えないようにする（AGENTS.md は共有ファイル）
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
