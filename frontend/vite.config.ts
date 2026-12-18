import fs from "node:fs"
import path from "node:path"
import tailwindcss from "@tailwindcss/vite"
import { tanstackRouter } from "@tanstack/router-plugin/vite"
import react from "@vitejs/plugin-react-swc"
import { defineConfig, type Plugin } from "vite"

const avatarDir = path.resolve(import.meta.dirname, "./avatar")

function avatarTextures(): Plugin {
  return {
    name: "sessio-avatar-textures",
    configureServer(server) {
      server.middlewares.use("/avatar", (req, res, next) => {
        const fileName = path.basename((req.url ?? "").split("?")[0] ?? "")
        const filePath = path.join(avatarDir, fileName)
        if (
          !fileName.endsWith(".png") ||
          !fs.existsSync(filePath) ||
          !fs.statSync(filePath).isFile()
        ) {
          next()
          return
        }
        res.setHeader("Content-Type", "image/png")
        fs.createReadStream(filePath).pipe(res)
      })
    },
    generateBundle() {
      for (const entry of fs.readdirSync(avatarDir, { withFileTypes: true })) {
        if (entry.isFile() && entry.name.endsWith(".png")) {
          this.emitFile({
            type: "asset",
            fileName: `avatar/${entry.name}`,
            source: fs.readFileSync(path.join(avatarDir, entry.name)),
          })
        }
      }
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  build: {
    outDir: "../backend/app/frontend",
    emptyOutDir: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  plugins: [
    avatarTextures(),
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
    }),
    react(),
    tailwindcss(),
  ],
})
