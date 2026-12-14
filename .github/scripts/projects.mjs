import {readFileSync, writeFileSync} from 'node:fs'

function render(data,dark) {
  const [bg,fg,dim,line,cyan,violet,green,amber]=dark
    ? ['#0a101f','#f4f7ff','#abbcd1','#283950','#55e4ef','#baabff','#59e3ab','#ffd479']
    : ['#f7faff','#101c34','#435976','#c7d5e9','#076b80','#6041b5','#047554','#975600']
  const colors=[cyan,violet,green,amber]
  const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const text=(x,y,s,color=fg,size=20,extra='')=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" font-size="'+size+'" '+extra+'>'+escape(s)+'</text>'
  const bold='font-weight="700"', end='text-anchor="end"'
  const icons=[
    '<path d="M4 6l12 10L28 6M4 26l12-10 12 10"/>'+[[4,6],[4,26],[16,16],[28,6],[28,26]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="3.5" fill="'+bg+'"/>').join(''),
    '<path d="M16 1L29 6v9q0 10-13 16Q3 25 3 15V6Z M10 16l4 4 8-9"/>',
    '<path d="M2 12l4-9h20l4 9q-3 7-9 1-5 6-10 0-6 6-9-1ZM5 16v13h22V16M12 29V19h8v10"/>',
    '<rect x="1" y="5" width="30" height="23" rx="4"/><path d="M2 8l14 10L30 8M16 12V6M16 2v1"/>'
  ]
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1180" height="706" viewBox="0 0 1180 706" role="img" font-family="Consolas, Liberation Mono, monospace"><title>Project List · Rafael Maria Iamin</title>'+
    '<rect x="1" y="1" width="1178" height="704" rx="18" stroke="'+line+'" stroke-width="2" fill="'+bg+'"/>'+
    text(30,46,'PROJECT.LIST',cyan,25,bold+' letter-spacing="2"')+text(1148,45,'@rafaelvicentini',dim,20,end)
  data.forEach(({title,description,tags,meta,langs},i)=>{
    const accent=colors[i]
    svg+='<g transform="translate(0 '+(68+158*i)+')"><path d="M1 0H1179" stroke="'+line+'" stroke-width="2"/>'+
      '<g transform="translate(32 24) scale(1.35)" fill="none" stroke="'+accent+'" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'+icons[i]+'</g>'+
      text(102,43,title,fg,28,bold+' font-family="Arial, sans-serif"')+text(102,78,description,dim,20)+text(102,122,tags,accent,19)
    if(meta){
      svg+=text(725,42,'★ '+meta.stargazers_count,amber,20,end)+text(725,121,'Push '+meta.pushed_at.slice(0,10).split('-').reverse().join('/'),dim,17,end)
      const entries=Object.entries(langs||{}).sort((a,b)=>b[1]-a[1])
      const total=entries.reduce((s,e)=>s+e[1],0)
      if(total){
        const parts=entries.slice(0,3)
        if(entries.length>3)parts.push(['Outras',entries.slice(3).reduce((s,e)=>s+e[1],0)])
        let offset=0
        parts.forEach(([name,bytes],j)=>{
          const pct=100*bytes/total
          svg+='<circle cx="825" cy="79" r="42" fill="none" stroke="'+colors[j]+'" stroke-width="14" pathLength="100" stroke-dasharray="'+pct+' 100" stroke-dashoffset="'+(-offset)+'" transform="rotate(-90 825 79)"/>'
          const y=86+(j-(parts.length-1)/2)*28
          svg+=text(902,y,name.length>15?name.slice(0,14)+'…':name,colors[j],17)+text(1146,y,pct<0.1?'<0,1%':Number(pct.toFixed(1)).toString().replace('.',',')+'%',fg,17,end)
          offset+=pct
        })
      }else{
        svg+=text(790,70,meta.language?'LINGUAGEM PRINCIPAL':'LINGUAGENS',dim,17)+text(790,103,meta.language||'Sem dados no GitHub',accent,21)
      }
    }else{
      svg+=text(790,70,'STATUS',dim,17)+text(790,103,'Em desenvolvimento',accent,21)
    }
    svg+='</g>'
  })
  return svg+'</svg>\n'
}

async function github(path){
  const response=await fetch('https://api.github.com/repos/rafaelvicentini/'+path,{
    headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN,Accept:'application/vnd.github+json'},
    signal:AbortSignal.timeout(15000)
  })
  if(!response.ok) throw Error(path+' HTTP '+response.status)
  return response.json()
}

const projects=JSON.parse(readFileSync('projects.json','utf8'))
for(const project of projects){
  if(!project.repo) continue
  if(!/^[a-zA-Z0-9_.-]+$/.test(project.repo)) throw Error('Invalid repository')
  project.meta=await github(project.repo)
  if(project.meta.private!==false || !project.meta.pushed_at) throw Error('Missing public data')
  project.langs=await github(project.repo+'/languages')
}
for(const theme of ['dark','light']){
  writeFileSync('assets/projects-'+theme+'.svg',render(projects,theme==='dark'))
}
