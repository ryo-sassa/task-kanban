import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // 開発サーバーに localhost 以外（同じ Wi-Fi のスマホなど）からつなぐときのアドレス。
  // ここにないアドレスから開くと、画面は出てもボタンが反応しない
  allowedDevOrigins: ["192.168.11.9"],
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
