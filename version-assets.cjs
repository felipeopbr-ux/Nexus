const fs=require('node:fs');
const {createHash}=require('node:crypto');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const html=read('index.html');
let updated=html;
for(const name of ['nexus.css','nexus.js']){
  const version=createHash('sha256').update(read(name).replaceAll('\r\n','\n')).digest('hex').slice(0,12);
  const tag=new RegExp('"(\\./'+name.replace('.','\\.')+')(?:\\?v=[a-f0-9]+)?"');
  if(!tag.test(updated))throw Error(name+' ausente em index.html');
  updated=updated.replace(tag, '"./'+name+'?v='+version+'"');
}
if(updated!==html){
  if(process.argv.includes('--check'))throw Error('Execute node version-assets.cjs antes de publicar.');
  fs.writeFileSync(path.join(__dirname,'index.html'),updated);
}
