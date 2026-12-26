import { createStudio } from "./server/http.mjs";
const attach = (server: any) => {
  server.middlewares.use("/api/delegate", createStudio());
};
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "agent-space",
      configureServer: attach,
      configurePreviewServer: attach,
    },
  ],
  server: {
    host: "127.0.0.1",
    port: 5173,
  },
});
