// Roll the game into a portable, CDN-free page. Static image URLs become
// data URLs as well so a double-click works under file:// security rules.
import {rolldown} from 'rolldown'
import {readFile,writeFile,rename,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'

async function atomic(name,content){
 const temp=name+'.'+process.pid+'.tmp'
 await writeFile(temp,content)
 await rename(temp,name)
}
export async function build(){
 const bundle=await rolldown({input:'main.js',transform:{define:{'process.env.NODE_ENV':'"production"'}}})
 try{
  const {output}=await bundle.generate({format:'iife',minify:true})
  let html=await readFile('game.html','utf8')
  for(const [token,file] of [['portrait','web/Heroine.png'],['items','web/Relics.png']]){
   const data=await readFile(file)
   html=html.replaceAll('{{'+token+'}}','data:image/png;base64,'+data.toString('base64'))
  }
  const lines=JSON.parse(await readFile('web/voices/lines.json','utf8'))
  const dialogue={},links={}
  await mkdir('dist/voices',{recursive:true})
  for(const [actor,texts] of Object.entries(lines)){
   dialogue[actor]={}
   links[actor]={}
   for(const [i,text] of texts.entries()){
    const file=actor+'-'+String(i+1).padStart(2,'0')+'.mp3'
    const data=await readFile('web/voices/'+file)
    dialogue[actor][text]=data.toString('base64')
    const path='voices/'+file
    links[actor][text]='./'+path+'?v='+createHash('sha256').update(data).digest('hex').slice(0,12)
    const previous=await readFile('dist/'+path).catch(()=>null)
    if(!previous?.equals(data))await atomic('dist/'+path,data)
   }
  }

  const code=output[0].code.replaceAll('</script','<\\/script')
  html=html.replace('<!--bundle-->',()=>'<script>'+code+'</script>')
  const withVoices=clips=>html.replace('{{voices}}',()=>JSON.stringify(clips).replaceAll('<','\\u003c'))
  const offline=withVoices(dialogue),hosted=withVoices(links)
  const version=createHash('sha256').update(offline).update(hosted).digest('hex').slice(0,16)
  const standalone=offline.replaceAll('{{version}}',version)
  const online=hosted.replaceAll('{{version}}',version)
  await atomic('index.html',standalone)
  await atomic('dist/index.html',online)
  console.log('Page sizes in bytes',{offline:Buffer.byteLength(standalone),hosted:Buffer.byteLength(online)})
  await atomic('revision.js','window.sunvaleRevision?.("'+version+'")\n')
  return version
 }finally{await bundle.close()}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 console.log('Built index.html',await build())
