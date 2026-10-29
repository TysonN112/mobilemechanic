import { build } from "esbuild";
import { copyFileSync } from "node:fs";
await build({
  entryPoints: ["lib/browser-loaders.js"],
  outfile: "public/vendor/model-loaders.js",
  bundle: true,
  format: "esm",
  minify: true,
  plugins: [
    {
      name: "shared-three-runtime",
      setup(builder) {
        builder.onResolve({ filter: /^three$/ }, () => ({
          path: "/vendor/three/three.module.js",
          external: true,
        }));
      },
    },
  ],
  banner: {
    js: "/*! Three.js model loaders. MIT License. See THREE-LICENSE.txt. */",
  },
});
copyFileSync("node_modules/three/LICENSE", "public/vendor/THREE-LICENSE.txt");
