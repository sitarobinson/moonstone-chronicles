import {renderTrack} from './music.js'

self.onmessage=async({data})=>{
 const result=await renderTrack(data.track,undefined,data.restored)
 self.postMessage(result,[result.left.buffer,result.right.buffer])
}
