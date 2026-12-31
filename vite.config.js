import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import lines from './web/voices/lines.json' with {type:'json'}

// Only the caption lookup travels with the hosted page. Fetch each MP3 on demand.
function voices(building){
 const clips={}
 return {
  name:'moonstone-voices',
  buildStart(){
   // Both Traveler performances follow the same numbered captions.
   for(const [actor,texts] of Object.entries({...lines,Hero:lines.Traveler})){
    clips[actor]={}
    for(const [i,text] of texts.entries()){
     const fileName='voices/'+actor+'-'+String(i+1).padStart(2,'0')+'.mp3'
     let url='./'+fileName
     if(building){
      const source=readFileSync(new URL('./web/'+fileName,import.meta.url))
      this.emitFile({type:'asset',fileName,source})
      url+='?v='+createHash('sha256').update(source).digest('hex').slice(0,12)
     }
     clips[actor][text]=url
    }
   }
  },
  transformIndexHtml(){
   return [{tag:'script',attrs:{id:'voices',type:'application/json'},
    children:JSON.stringify(clips).replaceAll('<','\\u003c'),injectTo:'head'}]
  }
 }
}

export default defineConfig(({command})=>({
 root:'web',
 base:'./',
 publicDir:false,
 appType:'mpa',
 plugins:[react(),voices(command==='build')],
 server:{
  host:'127.0.0.1',
  port:Number(process.env.PORT||5173),
  fs:{allow:[fileURLToPath(new URL('.',import.meta.url))]}
 },
 preview:{host:'127.0.0.1'},
 build:{
  outDir:'../dist',
  emptyOutDir:true,
  assetsInlineLimit:0,
  // Keep one script and one stylesheet for the portable export.
  chunkSizeWarningLimit:1350,
  cssCodeSplit:false,
  modulePreload:false,
  rolldownOptions:{output:{codeSplitting:false}}
 }
}))
