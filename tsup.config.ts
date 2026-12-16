import { defineConfig } from 'tsup';
import fs from 'fs';
import path from 'path';
import glslPlugin from 'esbuild-plugin-glsl';

function glslIncludePlugin(): any {
  const featuresRoot = path.resolve(__dirname, 'src', 'lib', 'effects', 'imageEffect', 'shaders', 'features');
  const helpersRoot = path.resolve(__dirname, 'src', 'lib', 'effects', 'imageEffect', 'shaders', 'helpers');
  return {
    name: 'glsl-include-inliner',
    setup(build: any) {
      build.onLoad({ filter: /\.glsl$/ }, async (args: { path: string }) => {
        let src = await fs.promises.readFile(args.path, 'utf8');

        const resolver = (text: string, dir: string) => {
          return text.replace(/#include\s*<([^>]+)>/g, (m: string, inc: string) => {
            // Try candidate paths in order:
            // 1. relative to the current shader file
            const p1 = path.resolve(dir, inc + '.glsl');
            if (fs.existsSync(p1)) return fs.readFileSync(p1, 'utf8');

            // 2. features root, try to find file directly under features or nested folders
            // first try direct match
            const p2 = path.resolve(featuresRoot, inc + '.glsl');
            if (fs.existsSync(p2)) return fs.readFileSync(p2, 'utf8');

            // 3. try to search for the file name under features subfolders (non-recursive)
            const dirs = fs.readdirSync(featuresRoot, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
            for (const d of dirs) {
              const candidate = path.resolve(featuresRoot, d, inc + '.glsl');
              if (fs.existsSync(candidate)) return fs.readFileSync(candidate, 'utf8');
            }

            // 4. helpers root, try to find file directly
            const p3 = path.resolve(helpersRoot, inc + '.glsl');
            if (fs.existsSync(p3)) return fs.readFileSync(p3, 'utf8');

            // Not found — leave a comment to help debugging
            return `// MISSING_INCLUDE: ${inc}`;
          });
        };

        // Resolve includes once (supports nested includes if included content also has #include)
        let prev: string | undefined;
        do {
          prev = src;
          src = resolver(src, path.dirname(args.path));
        } while (src !== prev);

        return { contents: src, loader: 'text' };
      });
    }
  };
}

const shared = {
  treeshake: 'smallest' as const,
  minify: true,
  sourcemap: false,
  injectStyle: true,
  target: 'es2020',
  define: { 'process.env.NODE_ENV': '"production"' },
  loader: { '.glsl': 'text' as const },
  esbuildPlugins: [glslIncludePlugin(), glslPlugin({ minify: true })],
};

export default defineConfig([
  // npm package: ESM + CJS with lazy chunks, dependencies left to the bundler
  {
    ...shared,
    entry: ['src/index.ts'],
    format: ['cjs', 'esm'],
    dts: true,
    clean: true,
    splitting: true,
    external: [
      'gsap',
      'three',
      'tweakpane',
      'scene-bridge-3d',
      '@0b5vr/tweakpane-plugin-rotation',
      '@kitschpatrol/tweakpane-image-plugin',
      '@tweakpane/plugin-essentials',
    ],
  },
  // CDN build: one self-contained file exposing the global `Shery`
  {
    ...shared,
    entry: { Shery: 'src/index.ts' },
    format: ['iife'],
    globalName: 'Shery',
    // rollup's 'smallest' treeshake drops side effects some bundled deps rely on
    treeshake: true,
    splitting: false,
    clean: false,
    noExternal: [/.*/],
    outExtension: () => ({ js: '.js' }),
  },
]);
