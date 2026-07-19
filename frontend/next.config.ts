import path from "path";
import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

const nextConfig: NextConfig = {
  // Config tailored for Vercel Serverless environment
  images: {
    unoptimized: true
  }
};

export default withNextIntl(nextConfig);
