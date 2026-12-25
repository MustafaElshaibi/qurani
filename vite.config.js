import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { CONTACT, asHtml, pages } from './src/content/policy.js'

// The privacy policy and the page about deleting an account also stand in the built files as plain
// text, for readers without JavaScript, Google Play's checks among them. React takes over from there.
const textPages = () => {
  let out
  return {
    name: 'text-pages',
    apply: 'build',
    configResolved: (config) => (out = resolve(config.root, config.build.outDir)),
    closeBundle() {
      if (!CONTACT.includes('@')) throw new Error('src/content/policy.js needs the public contact address in CONTACT.')
      const shell = readFileSync(resolve(out, 'index.html'), 'utf8')
      for (const page of Object.values(pages)) {
        const html = shell
          .replace(/<title>.*?<\/title>/, `<title>${page.title[0]} | Qurani</title>`)
          .replace(/(<meta name="description" content=")[^"]*/, `$1${page.description[0]}`)
          .replace('<div id="root"></div>', `<div id="root"><main class="shell">${asHtml(page)}</main></div>`)
        if (!html.includes(page.title[1])) throw new Error('index.html changed, so the text pages could not be written.')
        mkdirSync(resolve(out, `.${page.path}`), { recursive: true })
        writeFileSync(resolve(out, `.${page.path}`, 'index.html'), html)
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), textPages()],
})
