import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'watchdog-hq.vercel.app',
          },
        ],
        destination: 'https://watchdog.pl3.kr/:path*',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
