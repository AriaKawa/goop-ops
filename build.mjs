// Packs code, styles and the .glb models into one offline HTML file.
import{build}from'esbuild';import fs from'fs';import{gzipSync}from'zlib';
const r=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'esm',write:false,target:'es2022'});
const ids=['peanut','cloakzy','hutch','gingy','summit','coconut','gimmick'];const models='window.MODELS={'+ids.map(i=>`${i}:"${gzipSync(fs.readFileSync(`models/${i}.glb`),{level:9}).toString('base64')}"`).join(',')+'};';
const sky='window.SKY={'+['nutville','yard'].map(i=>`${i}:"${fs.readFileSync(`art/sky-${i}.webp`).toString('base64')}"`).join(',')+'};';
const js=(models+sky+r.outputFiles[0].text).replace(/<\/script/g,'<\\/script');
fs.writeFileSync('index.html',fs.readFileSync('src/index.html','utf8').replace('/*CSS*/',()=>fs.readFileSync('src/style.css','utf8').replace('FONT',fs.readFileSync('node_modules/@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2').toString('base64'))).replace('/*JS*/',()=>js));console.log('index.html',(fs.statSync('index.html').size/1e6).toFixed(1)+' MB');
