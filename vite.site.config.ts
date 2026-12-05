import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const project = import.meta.dirname;
const clientDirectory = resolve(project, 'dist/client');
const contentTypes: Record<string, string> = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  svg: 'image/svg+xml',
  woff2: 'font/woff2',
  txt: 'text/plain; charset=utf-8',
};

export default defineConfig(({ isSsrBuild }) => ({
  root: resolve(project, 'site'),
  publicDir: isSsrBuild ? false : resolve(project, 'public'),
  resolve: { alias: { '@': project } },
  css: { postcss: project },
  ssr: { noExternal: true },
  plugins: isSsrBuild
    ? [
        {
          name: 'tracker-worker-assets',
          resolveId(id) {
            return id === 'virtual:tracker-assets' ? '\0' + id : undefined;
          },
          load(id) {
            if (id !== '\0virtual:tracker-assets') return;
            const assets = Object.fromEntries(
              readdirSync(clientDirectory, {
                recursive: true,
                withFileTypes: true,
              })
                .filter((entry) => entry.isFile())
                .map((entry) => {
                  const path = resolve(entry.parentPath, entry.name);
                  const contentType =
                    contentTypes[entry.name.split('.').pop() ?? ''];
                  if (!contentType)
                    throw new Error('Unknown asset type for ' + entry.name);
                  return [
                    path.slice(clientDirectory.length).replaceAll('\\', '/'),
                    {
                      contentType,
                      base64: readFileSync(path).toString('base64'),
                    },
                  ];
                }),
            );
            return 'export default ' + JSON.stringify(assets);
          },
        },
      ]
    : [],
  build: {
    outDir: isSsrBuild ? resolve(project, 'dist/server') : clientDirectory,
    emptyOutDir: true,
    ...(isSsrBuild
      ? {
          rollupOptions: {
            output: { entryFileNames: 'index.js', codeSplitting: false },
          },
        }
      : {}),
  },
}));
