import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  accountId: "1003dc1d93af0ebea56b2f1252f89627",
  worker: {
    name: "composer-linkcheck",
    compatibilityDate: "2026-10-13",
    compatibilityFlags: ["nodejs_compat", "global_fetch_strictly_public"],
    entrypoint: "src/worker.ts",
    workersDev: true,
    previewUrls: false,
    limits: {
      cpuMs: 100,
    },
    observability: {
      enabled: true,
      headSamplingRate: 0.1,
    },
    assets: {
      runWorkerFirst: true,
    },
    domains: ["share.loftwah.com"],
    env: {
      INSPECTION_LIMIT: bindings.rateLimit({
        namespace: "2026101350",
        simple: {
          limit: 20,
          period: 60,
        },
      }),
      ASSETS: bindings.assets(),
    },
  },
});
