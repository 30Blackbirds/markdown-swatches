import { defineConfig } from 'tsup'
import { copyFileSync } from 'node:fs'

export default defineConfig({
  entry: ['src/index.ts', 'src/marked.ts', 'src/remark.ts', 'src/satteri.ts', 'src/client.ts'],
  format: ['esm'],
  dts: true,
  clean: true,
  external: ['markdown-it', 'marked'],
  onSuccess: async () => {
    copyFileSync('src/style.css', 'dist/style.css')
  },
})
