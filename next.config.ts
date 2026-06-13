import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // 親ディレクトリの無関係な lockfile を誤検出しないようルートを固定
  turbopack: {
    root: path.join(__dirname),
  },
};

export default nextConfig;
