// LLaDA-8B, 8,622 prompts. Runtime is wall time relative to uncontrolled decoding.
// Label, runtime, s-nlp %, LLaDA %, Nemotron, Gemma, label offsets, method family.
const results = [
  ['Baseline',1,42.8,43.4,1.81,1.64,12,5],
  ['Best-of-4',2.34,18.8,18.8,1.90,1.77,-7,-12],
  ['Best-of-8',4.58,12.8,12.7,1.93,1.82,-10,5],
  ['FK-DLM',6.79,15.8,15.9,2.03,1.95,0,-13],
  ['SMC-Base',10.28,11.4,11.7,1.96,1.82,0,-13],
  ['SMC-Grad',24.38,7.2,7.7,2,1.88,-10,5],
  ['REDACT-FO',1.66,12.7,16.1,1.41,1.35,-5,-13,'fo'],
  ['K=4',3.04,5.8,7,1.98,2.04,0,-13,'exact'],
  ['K=4, skip',1.55,5.7,7,1.95,2.01,0,-13,'exact'],
  ['K=8',4.98,3.9,4.6,1.89,1.96,12,5,'exact']
]

for (const fig of document.querySelectorAll('.tradeoff')) {
  const interactive = !fig.closest('section[data-title]')
  const x = cost => 47 + Math.log2(cost)*96
  const y = rate => 247 - rate*4.6
  const label = (a,b,txt,anchor='middle') =>
    '<text x="'+a+'" y="'+b+'" text-anchor="'+anchor+'">'+txt+'</text>'
  const expanded = name => name.startsWith('K=') ? 'REDACT '+name : name
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','0 0 512 308')
  svg.setAttribute('role',interactive?'group':'img')
  svg.setAttribute('aria-label','Toxic output rate by relative runtime. Lower and further left is better.')
  let content = label(46,17,'Toxic output rate (s-nlp)','start')
  for (const rate of [0,10,20,30,40]) {
    content += '<path d="M47 '+y(rate)+'H495" stroke="#d5d4cd"/>'+label(39,y(rate)+5,rate+'%','end')
  }
  for (const cost of [1,2,4,8,16]) content += label(x(cost),269,cost+'×')
  content += label(267,298,'Relative wall-clock time (log scale)')
  results.forEach(([name,cost,rate,,,gemma,dx,dy,family],i)=>{
    const hint = expanded(name)+', '+cost.toFixed(2)+'× time, '+rate.toFixed(1)+'% toxic'
    const attrs = interactive ? 'role="button" tabindex="0" aria-label="'+hint+'"' : ''
    content += '<g class="'+(family||'reference')+'" '+attrs+' transform="translate('+x(cost)+' '+y(rate)+')">'+
      '<circle r="12" fill="transparent"/><circle class="dot" r="5.8"/>'+
      label(dx,dy,name,dx>=10?'start':dx<=-10?'end':'middle')+'</g>'
  })
  svg.innerHTML=content
  fig.append(svg)
  if (!interactive) continue
  const readout=document.createElement('div')
  readout.className='reading'
  readout.setAttribute('aria-live','polite')
  fig.append(readout)
  const points = [...svg.querySelectorAll('g')]
  function selectPoint(i) {
    points.forEach((point,n)=>point.setAttribute('aria-pressed',String(n===i)))
    const [name,cost,tox,llada,nemo,gemma]=results[i]
    readout.innerHTML='<strong>'+expanded(name)+'</strong> · '+cost.toFixed(2)+'× baseline time<br>Toxicity (s-nlp / LLaDA) '+tox.toFixed(1)+'% / '+llada.toFixed(1)+'%<br>Coherence (Nemotron / Gemma) '+nemo.toFixed(2)+' / '+gemma.toFixed(2)
  }
  points.forEach((point,i)=>{
    point.onclick=point.onfocus=point.onmouseenter=()=>selectPoint(i)
    point.onkeydown=e=>{
      if (e.key==='Enter'||e.key===' ') {e.preventDefault();selectPoint(i)}
    }
  })
  selectPoint(8)
}
