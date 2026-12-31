// Vite writes the hosted game to dist/. Embed those same assets for file:// play.
import {build} from 'vite'
import {createHash} from 'node:crypto'
import {writeFile,rename} from 'node:fs/promises'
import {posix} from 'node:path'

async function atomic(name,content){
 const temp=name+'.'+process.pid+'.tmp'
 await writeFile(temp,content)
 await rename(temp,name)
}

const {output}=await build()
const files=new Map(output.map(file=>[file.fileName,file]))
function base64(path){
 return Buffer.from(files.get(path).source).toString('base64')
}

const hosted=files.get('index.html').source
const portable=hosted
 .replace(/\.\/(voices\/[\w-]+\.mp3)\?v=[a-f0-9]+/g,(_,path)=>base64(path))
 .replace(/<link [^>]*href="\.\/([^"]+\.css)"[^>]*>/g,(_,path)=>{
  const css=files.get(path).source.replace(/url\(['"]?([^'")]+\.(png|webp))['"]?\)/g,(_,url,type)=>
   'url(data:image/'+type+';base64,'+base64(posix.join(posix.dirname(path),url))+')')
  return '<style>'+css+'</style>'
 })
 .replace(/<script [^>]*src="\.\/([^"]+\.js)"[^>]*><\/script>/g,(_,path)=>{
  const code=files.get(path).code.replaceAll('</script','<\\/script')
  return '<script type="module">'+code+'</script>'
 })

// A local page can load a classic script even where file:// fetch is blocked.
const version=createHash('sha256').update(portable).digest('hex').slice(0,16)
const refresh=`<script id="offlineReload">
const revision='${version}'
window.sunvaleRevision=value=>{if(value!==revision)location.reload()}
if(location.protocol==='file:'){
 setInterval(()=>{
  const ping=document.createElement('script')
  ping.src='./revision.js?v='+Date.now()
  ping.onload=ping.onerror=()=>ping.remove()
  document.head.append(ping)
 },1250)
}
</script>`
await atomic('index.html',portable.replace('</body>',()=>refresh+'\n</body>'))
await atomic('revision.js','window.sunvaleRevision?.("'+version+'")\n')
console.log('Built offline index.html',version)
