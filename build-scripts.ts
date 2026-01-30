/**
 * Build background + content scripts as IIFE.
 *
 * Rollup's IIFE format requires a single entry per output, so we
 * build each script entry individually using Vite's JS API.
 * This file is invoked via: npx tsx vite.config.scripts.ts
 */
import { build } from 'vite';
import { resolve } from 'path';

const __dir = import.meta.dirname ?? resolve('.');

const entries = [
  { name: 'background/service-worker', input: resolve(__dir, 'src/background/service-worker.ts') },
  { name: 'content/registration', input: resolve(__dir, 'src/content/registration.ts') },
  { name: 'content/injector', input: resolve(__dir, 'src/content/injector.ts') },
];

async function buildScripts() {
  for (const entry of entries) {
    await build({
      configFile: false,
      base: '',
      build: {
        outDir: 'dist',
        emptyOutDir: false,
        rollupOptions: {
          input: entry.input,
          output: {
            format: 'iife',
            entryFileNames: `${entry.name}.js`,
            // Prevent Vite from adding hash to filenames
            assetFileNames: 'assets/[name].[ext]',
          },
        },
        // Disable minification warnings for empty files
        reportCompressedSize: false,
      },
    });
  }
}

buildScripts().catch((err) => {
  console.error(err);
  process.exit(1);
});
