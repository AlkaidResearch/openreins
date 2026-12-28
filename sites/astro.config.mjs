import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { cpSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const anonymous = process.env.PUBLIC_ANONYMOUS_REVIEW === 'true';
const publicDir = anonymous ? './.astro/anonymous-public' : './public';
if (anonymous) {
  const excluded = new Set([
    resolve('public/paper'),
    resolve('public/video'),
    resolve('public/og'),
    resolve('public/svg/og-default.svg'),
  ]);
  rmSync(publicDir, { recursive: true, force: true });
  cpSync('public', publicDir, {
    recursive: true,
    filter: path => !excluded.has(resolve(path)),
  });
}

export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  base: process.env.BASE_PATH || '/',
  ...(process.env.SITE_URL?.trim() ? { site: process.env.SITE_URL.trim() } : {}),
  build: { format: 'directory' },
  publicDir,
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
});
