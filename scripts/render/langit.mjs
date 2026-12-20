import {GlobalFonts,createCanvas,loadImage} from '../../out/langit/node_modules/@napi-rs/canvas/index.js'
import {draw} from '../../src/videos/langit-nusantara/film.mjs'
import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
GlobalFonts.registerFromPath('node_modules/@fontsource/anton/files/anton-latin-400-normal.woff','Anton')
const sky=await Promise.all([0,1].map(i=>loadImage('public/langit/sky'+i+'.jpg')))
const caps=JSON.parse(fs.readFileSync('src/videos/langit-nusantara/captions.json','utf8'))
const test=process.argv.includes('--sheet')
const c=createCanvas(1080,1920),g=c.getContext('2d')
g.scale(2,2)
function render(t){g.save();draw(g,t,sky,caps);g.restore()}
if(test){
 const sheet=createCanvas(1080,1536),ctx=sheet.getContext('2d')
 const ts=[.7,4.6,10,16,21,26,29,34,39,47,51,56,60.8,66,70,74,79.7,84,87.3,89.6]
 ts.forEach((t,i)=>{render(t);ctx.drawImage(c,i%5*216,Math.floor(i/5)*384,216,384)})
 fs.writeFileSync('out/langit/sheet.jpg',sheet.toBuffer('image/jpeg',90))
}else{
 const proc=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1080x1920','-framerate','24','-i','-','-i','public/audio/langit_master.mp3','-c:a','aac','-b:a','192k','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart','-t','90','exports/langit-nusantara-v1.mp4'],{stdio:['pipe','inherit','inherit']})
 for(let f=0;f<2160;f++){
  render(f/24)
  if(!proc.stdin.write(c.data()))await once(proc.stdin,'drain')
  if(f%120===0)console.log(f,new Date().toISOString())
 }
 proc.stdin.end()
 const [code]=await once(proc,'close')
 process.exitCode=code
}


