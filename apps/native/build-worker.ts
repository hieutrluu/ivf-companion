import esbuild from 'esbuild';
import type { Plugin, PluginBuild, OnResolveArgs } from 'esbuild';

// Plugin to create a virtual module for __STATIC_CONTENT_MANIFEST
const staticManifestPlugin: Plugin = {
  name: 'static-manifest',
  setup(build: PluginBuild) {
    // Intercept imports of __STATIC_CONTENT_MANIFEST
    build.onResolve({ filter: /^__STATIC_CONTENT_MANIFEST$/ }, (args: OnResolveArgs) => {
      return {
        path: args.path,
        namespace: 'static-manifest',
      };
    });

    // Provide the content for the virtual module
    build.onLoad({ filter: /.*/, namespace: 'static-manifest' }, () => {
      return {
        contents: 'export default "{}";',
        loader: 'js',
      };
    });
  },
};

await esbuild.build({
  entryPoints: ['worker.ts'],
  bundle: true,
  format: 'esm',
  outfile: 'dist-worker/worker.js',
  external: [],
  minify: true,
  loader: {
    '.html': 'text',
    '.css': 'text',
    '.json': 'json',
    '.ts': 'ts',
    '.tsx': 'tsx',
  },
  platform: 'neutral',
  target: 'esnext',
  mainFields: ['module', 'main'],
  conditions: ['default'],
  plugins: [
    staticManifestPlugin,
  ],
});
