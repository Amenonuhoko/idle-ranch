import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/** Dev server only: the page POSTs a canvas capture to /__save?name=x.png (or .webm, .mp4, .glb) and it lands in design/shots/.
 *  Used for repeatable wall screenshots (see ?shot in README). Refuses anything that is not from this PC. */
const saveShots = (): Plugin => ({
  name: 'save-shots',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__save', (req, res) => {
      const name = new URL(req.url ?? '', 'http://x').searchParams.get('name') ?? '';
      const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress ?? '');
      if (req.method !== 'POST' || !local || !/^[\w-]+\.(png|webm|mp4|glb)$/.test(name)) { res.statusCode = 400; res.end(); return; }
      const chunks: Buffer[] = [];
      req.on('data', (c: Buffer) => chunks.push(c)).on('end', () => {
        mkdirSync('design/shots', { recursive: true });
        writeFileSync(`design/shots/${name}`, Buffer.concat(chunks));
        res.end('ok');
      });
    });
  },
});

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

export default defineConfig({
  build: { target: 'es2022' },
  // shown in Settings and attached to bug reports, so a report says which build it came from
  define: { __APP_VERSION__: JSON.stringify(pkg.version), __BUILD_TIME__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC') },
  plugins: [
    saveShots(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Idle Ranch',
        short_name: 'Idle Ranch',
        description: 'A cozy ranch of mythical creatures that keeps working while you are away.',
        start_url: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#fff4ee',
        background_color: '#fff4ee',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,json,webmanifest,glb}'] },
    }),
  ],
});
