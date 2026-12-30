const fs=require('fs'),vm=require('vm');const D='/home/claude/agence-minuit/';
const c=vm.createContext({console,setTimeout,fetch:async u=>({ok:true,text:async()=>fs.readFileSync(D+u,'utf8')}),Map,Set});
vm.runInContext(fs.readFileSync(D+'js/lexique.js','utf8')+';'+fs.readFileSync(D+'js/regles.js','utf8').replace(/if \(typeof module.*$/m,'')+';this.L=Lexique;this.R=Regles;',c);
(async()=>{await c.L.tout();
 const mode=process.argv[2];
 // échantillon : par règle, mots fréquents pris à intervalles réguliers
 const all=[];for(const f of fs.readdirSync(D+'data/lex'))for(const l of fs.readFileSync(D+'data/lex/'+f,'utf8').split('\n').slice(1)){const x=l.split(';');if(x[11]!=='1'&&(+x[6]||0)>=(+process.argv[3]||2)&&(!x[2]||x[3]==='NOM'&&x[5]==='p'&&/aux$/.test(x[0])))all.push(x)}
 const cat={NOM:'nom',VER:'verbe',ADJ:'adjectif',ADV:'invariable'};const par={};let couv=0,tot=0;const vus=new Set();
 for(const x of all){if(!cat[x[3]]||vus.has(x[0]+x[3]))continue;vus.add(x[0]+x[3]);tot++;const r=c.R.appliquer(x[0],cat[x[3]]);if(r.length)couv++;for(const k of r)(par[k.id]??=[]).push([x[0],k.txt])}
 console.log('mots',tot,'avec règle',couv);
 const N=+process.argv[4]||14;
 for(const[k,v]of Object.entries(par)){const p=Math.max(1,Math.floor(v.length/N));const e=v.filter((_,i)=>i%p===0).slice(0,N);console.log(`\n## ${k} (${v.length})  ${e[0][1]}`);console.log(e.map(z=>mode==='rev'&&/revelee|ment|prefixe|participe|pluriel|y-deux/.test(k)?z[0]+' → '+(z[1].match(/«[^»]*»/g)||[]).join(''):z[0]).join(', '))}
})()
