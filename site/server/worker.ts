import assets from 'virtual:tracker-assets';
import { trackerApi } from './api';
import type { Database } from './storage';

export default {
  async fetch(request: Request, env: { DB: Database }) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/api/')) return trackerApi(request, env.DB);
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405 });
    }

    const asset = assets[pathname === '/' ? '/index.html' : pathname];
    if (!asset) return new Response('Not found', { status: 404 });
    const headers = {
      'Content-Type': asset.contentType,
      'Cache-Control': pathname.startsWith('/assets/')
        ? 'public, max-age=31536000, immutable'
        : 'public, no-cache',
      'X-Content-Type-Options': 'nosniff',
    };
    return new Response(
      request.method === 'HEAD'
        ? null
        : Uint8Array.from(atob(asset.base64), (byte) => byte.charCodeAt(0)),
      { headers },
    );
  },
};
