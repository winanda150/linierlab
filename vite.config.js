import { defineConfig } from "vite";

export default defineConfig({
    base: "/",
    server: {
        port: 5501,
        open: false
    },
    build: {
        outDir: "dist",
        sourcemap: false
    },
    test: {
        environment: "node",
        include: ["tests/**/*.test.js"]
    }
});
