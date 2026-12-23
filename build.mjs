import { build } from 'esbuild'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { createServer } from 'node:http'

async function bundle() {
  const js = await build({
    entryPoints: ['src/app.js'], bundle: true, minify: true, write: false,
    legalComments: 'inline', target: 'es2020',
    loader: {'.glb':'binary','.jpg':'dataurl'}
  })
  const css = await readFile('src/style.css', 'utf8')
  const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#e6f5f9">
<link rel="icon" href="data:,">
<title>湖北理工学院 · 3D 校园漫游</title>
<style>${css}</style>
</head>
<body>
<canvas id="view" aria-label="湖北理工学院三维校园"></canvas>
<div id="ui"></div>
<script>${js.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>
<!--${(await readFile('node_modules/three/LICENSE', 'utf8')).replaceAll('--','—')}-->
</body></html>`
  await mkdir('dist', { recursive: true })
  await writeFile('dist/index.html', html)
  return html
}

await bundle()
const notice=await readFile('node_modules/ws/LICENSE','utf8')
await build({entryPoints:['host.mjs'],bundle:true,platform:'node',format:'cjs',target:'node22',
  minify:true,outfile:'dist/server.cjs',banner:{js:'/* ws — '+notice+' */'},
  external:['bufferutil','utf-8-validate']})
if (process.argv.includes('--serve')) {
  const port = Number(process.env.PORT || 5173)
  createServer(async (req, res) => {
    if (req.url !== '/' && !req.url.startsWith('/?') && req.url !== '/index.html') {
      res.writeHead(404).end()
      return
    }
    try {
      const page = await bundle()
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }).end(page)
    } catch (err) {
      console.error(err)
      res.writeHead(500).end('Build failed')
    }
  }).listen(port, process.env.HOST || '127.0.0.1', () => console.log(`http://localhost:${port}`))
}
