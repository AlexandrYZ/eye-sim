import { defineConfig } from "vite";

// GitHub project Pages serves this repo at /<name>/. An empty value is the domain root.
// Local dev, preview and the browser checks leave BASE_PATH unset and stay at /.
const raw = process.env.BASE_PATH;
const base = !raw || raw === "/" ? "/" : raw.endsWith("/") ? raw : `${raw}/`;

export default defineConfig({
  base,
  plugins: [
    {
      name: "coi-serviceworker",
      transformIndexHtml: {
        // Inject after Vite rewrites assets. A classic script in the source is not bundled.
        order: "post",
        handler(html) {
          const tag = `<script src="${base}coi-serviceworker.js"></script>`;
          return html.replace("</head>", `${tag}\n  </head>`);
        },
      },
    },
  ],
  server: { port: 5173, strictPort: true },
  build: {
    target: "es2022",
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/node_modules/three/")) return "three";
        },
      },
    },
  },
});
