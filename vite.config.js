import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import {
  DEFAULT_EXTENSION_DIR,
  DEFAULT_OUTPUT_ZIP,
  buildExtensionZipBuffer,
  writeExtensionZip
} from './scripts/packExtension.mjs';

function specguardExtensionPlugin() {
  return {
    name: 'specguard-extension-packager',
    buildStart() {
      if (fs.existsSync(path.join(DEFAULT_EXTENSION_DIR, 'manifest.json'))) {
        writeExtensionZip(DEFAULT_EXTENSION_DIR, DEFAULT_OUTPUT_ZIP);
      }
    },
    configureServer(server) {
      server.middlewares.use('/specguard-extension.zip', (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next();
        try {
          const buf = fs.existsSync(path.join(DEFAULT_EXTENSION_DIR, 'manifest.json'))
            ? buildExtensionZipBuffer(DEFAULT_EXTENSION_DIR)
            : fs.readFileSync(DEFAULT_OUTPUT_ZIP);

          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/zip');
          res.setHeader('Content-Disposition', 'attachment; filename="specguard-extension.zip"');
          res.setHeader('Content-Length', buf.length);
          res.setHeader('Cache-Control', 'no-store');
          if (req.method === 'HEAD') {
            res.end();
          } else {
            res.end(buf);
          }
        } catch (err) {
          next(err);
        }
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), specguardExtensionPlugin()],
  server: {
    port: 5173
  }
});
