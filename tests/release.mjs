// A build missing the project license or a runtime notice, or shipping extra private files, must fail.
import assert from 'node:assert/strict'
import {mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {join} from 'node:path'
import {build} from 'vite'

const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n')
const files = readdirSync('dist',{recursive:true,withFileTypes:true})
  .filter(f=>f.isFile()).map(f=>(f.parentPath+'/'+f.name).replaceAll('\\','/')).sort()
assert.ok(files.includes('dist/NOTICE.txt'),'Production distribution lacks third-party notices')
const notices=read('dist/NOTICE.txt')
assert.ok(notices.includes('Copyright (c) 2026 Vinicius Rodrigues'),'Missing Desk to Valley copyright')
assert.ok(notices.includes(read('LICENSE').trim()),'Incomplete project license in browser distribution')
for(const path of ['three/LICENSE','vite/LICENSE.md']){
  const terms=read('node_modules/'+path).split('# Licenses of bundled dependencies')[0].trim()
  assert.ok(notices.includes(terms),'Incomplete runtime license for '+path)
}
assert.equal(files.length,5)
const inventory=files.map(path=>{
  assert.match(path,/^dist\/(NOTICE\.txt|bridge\.svg|index\.html|assets\/index-[\w-]+\.(css|js))$/)
  const data=readFileSync(path)
  const flags={
    private:/[A-Z]:[\\/]Users[\\/]|\/home\/|\/Users\/|[\w.+-]+@[\w.-]+\.\w{2,}/i,
    secrets:/-----BEGIN [A-Z ]*PRIVATE KEY|github_pat_|gh[pousr]_[\w]{30}|AKIA[A-Z0-9]{16}|sk-[\w-]{24}|Bearer [\w.-]{15}|(?:api[_-]?key|password|token)\s*[:=]\s*["'][^"']{8}/i,
    debug:/sourceMappingURL=|@vite\/client|localhost:|127\.0\.0\.1:|\bdebugger\b|playwright-core/
  }
  for(const [name,re] of Object.entries(flags)) assert.ok(!re.test(data.toString()),path+' flagged '+name)
  return {path,bytes:data.length,gzip:gzipSync(data).length,sha256:createHash('sha256').update(data).digest('hex')}
})
const result=await build({logLevel:'error',build:{write:false}})
const chunk=result.output.find(x=>x.type==='chunk')
assert.equal(chunk.code,readFileSync('dist/'+chunk.fileName,'utf8'))
const rendered={}
for(const [id,m] of Object.entries(chunk.modules)){
  const key=id.includes('/three/')?id.split('/').at(-1):id.includes('/src/')?'game/'+id.split('/src/')[1].split('/')[0]:'vite'
  rendered[key]=(rendered[key]??0)+m.renderedLength
}
console.table(inventory)
console.table(rendered)
const dir=process.env.QA_EVIDENCE||'evidence/fast07g'
mkdirSync(dir,{recursive:true})
writeFileSync(join(dir,'bundle.json'),JSON.stringify({inventory,rendered},null,2))
