const fs=require('fs'),es=require('esbuild')
let files=Object.fromEntries(fs.readdirSync('cars').filter(n=>n.endsWith('.glb')).map(n=>[n.split('.')[0],fs.readFileSync('cars/'+n).toString('base64')]))
let code=es.buildSync({entryPoints:['src/game.js'],bundle:true,write:false,minify:true,nodePaths:require.resolve.paths('three')}).outputFiles[0].text
fs.writeFileSync('index.html',fs.readFileSync('src/screen.html','utf8').replace('/*GAME*/',()=> 'const models='+JSON.stringify(files)+';'+code.replace(/<\/script/gi,'<\\/script')))
