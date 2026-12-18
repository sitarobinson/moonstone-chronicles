// Serve just the game, numbered recordings and the update stream, even in LAN mode.
import {createServer} from 'node:http'
import {networkInterfaces} from 'node:os'
import {createReadStream,readdirSync,statSync,readFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {build} from './build.js'

function openPage(url){
 const cmd=process.platform==='darwin'?'open':process.platform==='win32'?'explorer':'xdg-open'
 const child=spawn(cmd,[url],{stdio:'ignore'})
 const manual=()=>console.log('Open this address in your browser',url)
 child.once('error',manual)
 child.once('exit',code=>{if(code)manual()})
}

function inputs(){
 const files=[]
 for(const dir of ['.','web','web/voices']){
  for(const name of readdirSync(dir).sort()){
   if((/\.(?:js|tsx?)$/.test(name)&&!['revision.js','dev.js','build.js','test.js','test-live.js','test-scenes.js'].includes(name))||
      (dir==='web'&&name.endsWith('.png'))||dir==='web/voices'||name==='game.html'){
    const file=dir+'/'+name
    files.push(file,statSync(file).mtimeMs)
   }
  }
 }
 return files.join('|')
}

export function preview(version){
 const page=()=>readFileSync('dist/index.html','utf8').replace('window.livePreview','true')
 let html=page()
 const clients=new Set()
 function handle(req,res){
  res.setHeader('Cache-Control','no-store')
  const route=req.url.split('?')[0]
  if(route==='/'||route==='/index.html'){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
   res.end(html)
  }else if(/^\/voices\/[A-Za-z]+-\d{2,}\.mp3$/.test(route)){
   const file=createReadStream('dist'+route)
   file.on('error',()=>res.headersSent?res.destroy():res.writeHead(404).end())
   file.on('open',()=>{
    res.writeHead(200,{'Content-Type':'audio/mpeg','Cache-Control':'private, max-age=3600'})
    file.pipe(res)
   })
  }else if(route==='/changes'){
   res.writeHead(200,{'Content-Type':'text/event-stream','Connection':'keep-alive'})
   clients.add(res)
   // Also send the current version on reconnect in case a tab was asleep.
   res.write('data: '+version+'\n\n')
   res.on('close',()=>clients.delete(res))
  }else res.writeHead(404).end()
 }
 function publish(after){
  if(after===version)return
  html=page()
  version=after
  for(const client of clients)client.write('data: '+version+'\n\n')
  console.log('Reloaded',version)
 }
 return {handle,publish}
}

async function start(){
 process.chdir(fileURLToPath(new URL('.',import.meta.url)))
 const port=Number(process.env.PORT??5173)
 const lan=process.argv.includes('--lan')
 let url=pathToFileURL(process.cwd()+'/index.html').href
 let changed=inputs(),running=false
 const {handle,publish}=preview(await build())
 if(!process.argv.includes('--file')){
  const server=createServer(handle)
  const listen=p=>new Promise((resolve,reject)=>{
   server.once('error',reject)
   server.listen(p,lan?'0.0.0.0':'127.0.0.1',()=>{server.off('error',reject);resolve()})
  })
  try{
   try{await listen(port)}
   catch(e){if(e.code!=='EADDRINUSE')throw e;await listen(0)}
   url='http://127.0.0.1:'+server.address().port+'/'
   if(lan){
    for(const {family,internal,address} of Object.values(networkInterfaces()).flat()){
     if(internal||family!=='IPv4')continue
     const home='http://'+address+':'+server.address().port+'/'
     console.log('Network game',home,'  Studio',home+'?studio')
    }
   }
  }catch(err){
   if(lan||!['EPERM','EACCES'].includes(err.code))throw err
   console.warn('Local port unavailable, using file reload.',err.code)
  }
 }
 console.log('Moonstone Chronicles live preview',url)
 if(process.argv.includes('--open'))openPage(url)
 // Poll the small set of source files. Atomic editor saves and file renames
 // work on macOS as well as shared directories without filesystem events.
 setInterval(async()=>{
  if(running)return
  running=true
  try{
   const next=inputs()
   if(next===changed)return
   changed=next
   publish(await build())
  }catch(e){
   console.error('Keeping last good build.',e.message)
  }finally{running=false}
 },450)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await start()
