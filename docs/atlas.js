/* Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies. */
'use strict'
const $=s=>document.getElementById(s), esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fmt=(x,n=2)=>finite(x)?x.toLocaleString('en-US',{maximumFractionDigits:n,minimumFractionDigits:n}):'—'
const cap=x=>x[0].toUpperCase()+x.slice(1)
const link=(file,title)=>`<a href="data/${file}" download>${esc(title)} ↓</a>`
const table=(cols,rows)=>`<div class="scroll"><table><thead><tr>${cols.map(c=>'<th>'+c+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map((v,i)=>'<td'+(cols[i]==='Detail'?' class="reason"':'')+'>'+v+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`
const select=(id,label,items,choice)=>`<label>${label}<select id="${id}">${items.map(it=>{let [k,v]=Array.isArray(it)?it:[it,it];return `<option value="${esc(k)}" ${String(choice)===String(k)?'selected':''}>${esc(v)}</option>`}).join('')}</select></label>`
const heading=(i,title,sub)=>`<div class="eyebrow">GlobalFloodBench &nbsp; / &nbsp; ${i}</div><h1>${title}</h1><p class="lead">${sub}</p>`
const stat=(name,v)=>`<div><span class="sub">${name}</span><span class="val">${v}</span></div>`
const key=pairs=>'<div class="key">'+pairs.map(([k,c])=>`<span><i style="background:${c}"></i>${esc(k)}</span>`).join('')+'</div>'
const labels={missing:'Missing',restricted:'Restricted',proxy_only:'Proxy',available_coarse:'Coarse',available_high_res:'Detailed'}
const order=['houston','carlisle','calgary','boulder','mumbai']
const basins=['Brays Bayou','River Eden','Bow River','Boulder Creek','Mithi River']
const warnings={houston:'Development flood · late satellite proxy · unverified operating records.',carlisle:'Two suspect hours removed. Matched-bin fit only. Complete peak, volume and timing errors withheld.',calgary:'Only daily mean flow observed. The agency day uses fixed UTC−7. Reservoir operations unverified.',boulder:'Downstream gauge drains a larger area than the mapped reach. No matched extent.',mumbai:'No verified flow record. Houston transfer and assumed drainage. Early radar change is an indirect extent proxy.'}
const cache={},loadJSON=k=>cache[k]??=d3.json('data/'+k+'.json')
let ix,data={},city='houston',model='HBV',other='DL1',step='1',experiment='HBV-gauge',metric='nse',view,seq=0
const cname=k=>cap(k)+' · '+basins[order.indexOf(k)]
const modelName=k=>ix.models[k]?k+' · '+ix.models[k]:k
const pickCity=()=>select('city','Catchment',order.map(k=>[k,cname(k)]),city)
function chart(target,s,keys){
 const el=$(target),n=s.time.length
 const layers=keys.filter(k=>s[k]?.some(finite)).map((k,i)=>[k,k==='Observed'?'#233641':k===keys[1]?'#087370':'#b34b2c'])
 const rain=s.rain?.some(finite)
 el.innerHTML=key([...layers,...(rain?[['Rain · mm / bin','#8aa5c7']]:[])])+`<div class="flowchart"></div><div class="probe" aria-live="polite"></div>`
 if(!layers.length){el.innerHTML='<p>No complete series available.</p>';return}
 const w=Math.max(310,el.clientWidth),h=w<500?242:290
 const x=d3.scaleLinear([0,n-1],[48,w-14]),y=d3.scaleLinear([0,d3.max(layers,([k])=>d3.max(s[k]))||1],[h-35,rain?76:22]).nice()
 const svg=d3.select(el.querySelector('.flowchart')).append('svg').attr('viewBox',[0,0,w,h]).attr('class','plot').attr('role','img').attr('aria-label','Discharge hydrograph in cubic metres per second')
 const axis=svg.append('g').attr('transform','translate(48,0)').call(d3.axisLeft(y).ticks(5).tickSize(62-w).tickFormat(d3.format('.3~s')))
 axis.select('.domain').remove();axis.selectAll('line').attr('stroke','#d6d2c7')
 const ticks=d3.range(w<500?3:5).map(i=>Math.round(i*(n-1)/(w<500?2:4)))
 const t=i=>String(s.time[i]).slice(5,16).replace('T',' ')
 svg.append('g').attr('transform',`translate(0,${h-35})`).call(d3.axisBottom(x).tickValues([...new Set(ticks)]).tickFormat(t)).selectAll('text').attr('text-anchor',i=>i===0?'start':i===n-1?'end':'middle')
 if(rain){
   const ry=d3.scaleLinear([0,d3.max(s.rain)||1],[0,42])
   svg.selectAll('rect').data(s.rain).join('rect').attr('x',(_,i)=>x(i)-.4*(w-62)/n).attr('y',8).attr('width',Math.max(1,.82*(w-62)/n)).attr('height',v=>ry(v||0)).attr('fill','#8aa5c7')
   svg.append('text').attr('x',43).attr('y',24).attr('font-size',11).attr('text-anchor','end').text(fmt(d3.max(s.rain),1))
 }
 svg.append('text').attr('x',10).attr('y',rain?65:12).attr('font-size',12).text('m³/s')
 for(const [k,c] of layers.slice().reverse()){
   const path=d3.line().defined(finite).x((v,i)=>x(i)).y(y)
   svg.append('path').attr('d',path(s[k])).attr('fill','none').attr('stroke',c).attr('stroke-width',k==='Observed'?2.6:2).attr('stroke-dasharray',k==='Observed'?'5 3':null)
   if(n<30)svg.selectAll(null).data(s[k].map((v,i)=>[i,v]).filter(a=>finite(a[1]))).join('circle').attr('cx',a=>x(a[0])).attr('cy',a=>y(a[1])).attr('r',3).attr('fill',c)
 }
 let current=d3.maxIndex(s[layers[0][0]])
 const line=svg.append('line').attr('stroke','#687078').attr('y1',6).attr('y2',h-35)
 function point(i){
   current=Math.min(n-1,Math.max(0,i));line.attr('x1',x(current)).attr('x2',x(current))
   el.querySelector('.probe').textContent=t(current)+'  ·  '+layers.map(([k])=>k+' '+fmt(s[k][current],1)).join('  ·  ')+(rain?'  ·  '+fmt(s.rain[current],1)+' mm':'')
 }
 svg.attr('tabindex',0).on('pointermove',e=>point(Math.round(x.invert(d3.pointer(e)[0])))).on('keydown',e=>{if(e.key.startsWith('Arrow')){e.preventDefault();point(current+(e.key==='ArrowLeft'?-1:1))}})
 point(current)
}
function spark(k){
 const a=data[k].series[k==='calgary'?'24':'1'],o=a.Observed?.some(finite)?a.Observed:a.HBV
 const x=d3.scaleLinear([0,o.length-1],[0,170]),y=d3.scaleLinear([0,d3.max(o)],[38,3])
 return `<svg viewBox="0 0 170 40" preserveAspectRatio="none" aria-hidden="true"><path d="${d3.area().defined(finite).x((d,i)=>x(i)).y0(38).y1(y)(o)}" fill="${k==='mumbai'?'#eed4bc':'#b9d6d0'}"/><path d="${d3.line().defined(finite).x((d,i)=>x(i)).y(y)(o)}" stroke="${k==='mumbai'?'#a34126':'#146967'}" stroke-width="2" fill="none"/></svg>`
}
function mapgrid(id,a,n){
 const canvas=$(id);canvas.width=canvas.height=n
 const g=canvas.getContext('2d'),colors=['#dfdbcf','#177777','#cc764b','#344367','#b4b7b7']
 a.forEach((v,i)=>{g.fillStyle=colors[v];g.fillRect(i%n,Math.floor(i/n),1,1)})
}
function scoretable(m){
 return table(['Model','Bin h','Matched','NSE','KGE','RMSE','Peak m³/s','Peak bias %','Lag h','Volume bias %','CSI¹'],Object.entries(m).map(([k,v])=>[esc(modelName(k)),v.step_h??1,v.n_valid+'/'+v.n_total,...['nse','kge','rmse','peak','peak_bias_pct','timing_h','volume_bias_pct'].map(f=>fmt(v[f],['nse','kge'].includes(f)?3:1)),fmt(v.warnings?.['2yr']?.csi,3)]))
}

const mapKey=()=>key([['Model wet','#177777'],['Reference wet','#cc764b'],['Overlap','#344367'],['Dry','#dfdbcf'],['Masked','#b4b7b7']])
function events(){
 const a=data[city],c=ix.cities[city],b=a.scorecard
 const s=a.series[step],names=Object.keys(s).filter(k=>!['time','Observed','rain'].includes(k))
 if(!names.includes(model))model='HBV'
 if(!names.includes(other)||model===other)other=names.find(k=>k!==model)
 const m=Object.fromEntries(Object.entries(b.metrics).map(([k,v])=>[k,step==='24'?v.daily:v.native]).filter(([k,v])=>v&&(step==='24'||v.step_h===1)))
 const v=m[model]||{},flow=s.Observed?.some(finite),peak=d3.max(s[model])
 const inputs=names.map(k=>[k,modelName(k)])
 $('page').innerHTML=heading('04 · Five catchments','How well did the models replay the flood?','Compare a measured hydrograph with two model runs. Each small chart shows the local record on its own scale. Mumbai shows a simulated trace in rust.')+
 `<div class="sites">${order.map((k,i)=>`<button data-site="${k}" aria-pressed="${city===k}"><strong>${cap(k)}</strong><small>${basins[i]}</small>${spark(k)}<small>${k==='mumbai'?'Ungauged · HBV':k==='calgary'?'Daily means':k==='carlisle'?'70 / 72 hours':'Hourly flow'} · ${ix.cities[k].start.slice(0,4)}</small></button>`).join('')}</div>
 <div class="grid major"><div class="box"><div class="sub">${c.event} · ${city==='calgary'?'UTC−7':'UTC'}</div><h2>${cname(city)}</h2>
 <div class="actions">${select('step','Resolution',[['1','Hourly'],['24','Daily']],step)}${select('model','Primary model',inputs,model)}${select('other','Compare with',inputs.filter(x=>x[0]!==model),other)}</div>
 <div id="hydro"></div></div><div class="box"><span class="sub">Primary model &nbsp; / &nbsp; ${model}</span><h2>${flow?'Event fit':'Scenario only'}</h2>
 <div class="stats">${stat('Model peak · m³/s',fmt(peak,1))}${stat('Peak bias',finite(v.peak_bias_pct)?fmt(v.peak_bias_pct,1)+'%':'—')}${stat('NSE',fmt(v.nse,3))}${stat('KGE',fmt(v.kge,3))}</div>
 <div class="warn">${warnings[city]}</div><p class="small">${fmt(c.area,1)} km² · ${esc(c.gauge)} · ${step==='24'?'Largest daily mean':'Largest hourly mean'} · ${flow?'Observed bins '+s.Observed.filter(finite).length+'/'+s.time.length:'No observations at this resolution'}</p>
 <a href="#scarcity/${city}">Test the data assumptions →</a></div></div>
 <section><div class="row"><h2>${step==='24'?'Common daily means':'Hourly results'}</h2>${link('metrics.csv','All resolutions and seeds')}</div>
 <p>Negative NSE means the observed mean did better. ¹ CSI uses a short-record two-year threshold proxy. A dash means unavailable. GloFAS reach and day alignment are unverified. Historical hindcasts and calibrated replays have different information available.</p>
 ${Object.keys(m).length?scoretable(m):'<div class="note">Only daily flow labels are available. Switch to daily for comparative skill.</div>'}
 <p class="small">A complete gauge record is required for peak, volume and lag error. NWM and GloFAS are retrospective products. All controls and rating extrapolation remain uncertain. See the <a href="#audit">failure register</a> for omitted baselines.</p></section>
 <section><div class="sub">02 · Inundation / 2.1 km window</div><h2>Where did the simulated water go?</h2><p>${esc(a.spatial.note)}</p>${mapKey()}
 <div class="grid">${Object.entries(a.spatial.models).map(([k,v])=>`<div><h3>${k} &nbsp; · &nbsp; IoU ${fmt(v.iou,3)}</h3><canvas id="map${k}" aria-label="${k} flood comparison"></canvas><p class="small">Wet area ${fmt(v.wet,3)} km² · depth maximum ${fmt(v.depth,2)} m</p></div>`).join('')}</div><p class="small">North up. The mask may be late, partial or absent. Model-only cells are not verified false alarms without a reference.</p></section>
 <section><h2>How often did the intervals miss?</h2><p>Only 5 of 56 eligible nominal 90% peak intervals covered these event peaks. Model outputs share events and are correlated. This count cannot establish long-term coverage.</p>
 ${Object.keys(a.intervals).length?table(['Model','Native bin h','Calibration blocks','Peak covered · 90%'],Object.entries(b.metrics).filter(([k,v])=>v.native).map(([k,v])=>[k,v.native.step_h,v.native.calibration??'—',v.native.cover==null?'—':v.native.cover?'Inside':'Miss'])):'Local interval calibration unavailable.'}
 <p>${link(city+'.json','Full results, intervals and masks')} &nbsp; <a href="#watershed/${city}">Assess this evidence →</a></p></section>`
 chart('hydro',s,['Observed',model,other])
 for(const [k,v] of Object.entries(a.maps.layers))mapgrid('map'+k,v,a.maps.n)
 document.querySelectorAll('[data-site]').forEach(el=>el.onclick=()=>{location.hash='events/'+el.dataset.site})
 $('step').onchange=e=>{step=e.target.value;events()}
 $('model').onchange=e=>{model=e.target.value;events()}
 $('other').onchange=e=>{other=e.target.value;events()}
}
const titles={'HBV-gauge':'Gauge loss · HBV','SCS-gauge':'Gauge loss · SCS','HBV-rain':'Rainfall · HBV','SCS-rain':'Rainfall · SCS',policy:'Deep learning, hybrids & RL',fixed:'Fixed boosted trees',adaptive:'Adaptive forests',uq:'Adaptive intervals',inverse:'Map-only calibration',control:'Synthetic drainage',coast:'Tidal stage',terrain:'Terrain & OSM',replay:'Mumbai transfer',transparency:'Transparent satellite pixels'}
const cols={nse:'NSE',kge:'KGE',peak_bias_pct:'Peak bias %',csi:'CSI',iou:'Extent IoU',peak:'Peak m³/s',timing_h:'Lag h',volume_bias_pct:'Volume bias %',rain:'Rain mm',wet:'Wet km²',depth:'Depth m',lo:'Lower',hi:'Upper',width:'Width m³/s',coverage:'Peak hit',winkler:'Winkler'}
function waterfall([l,m,r,x,y,z]){
 const lo=Math.min(0,y-x,z-x),hi=Math.max(0,y-x,z-x),pos=v=>31+91*((hi-v)/(hi-lo||1))
 const blocks=[[0,y-x],[y-x,z-x],[0,z-x]].map(([a,b],j)=>{
   const X=20+j*107,Y=Math.min(pos(a),pos(b))
   return `<rect x="${X}" width="80" y="${Y}" height="${Math.max(1,Math.abs(pos(a)-pos(b)))}" fill="${j===2?'#445b7e':a>b?'#ae492e':'#167170'}"/><text x="${X+40}" y="${Y-6}">${b>a?'+':''}${fmt(b-a,3)}</text><text x="${X+40}" y="147">${['First change','Second','Net'][j]}</text>${j?'':'<path stroke="#7d817d" stroke-dasharray="4 3" d="M100 '+pos(b)+'h27"/>'}`
 }).join('')
 return `<div><b>${esc(l+' → '+m+' → '+r)}</b><svg class="plot" role="img" aria-label="Paired changes" viewBox="0 0 330 158" font-size="13" text-anchor="middle"><path stroke="#92948e" d="M6 ${pos(0)}h318"/>${blocks}</svg><small>Values &nbsp; ${[x,y,z].map(n=>fmt(n,3)).join(' → ')}</small></div>`
}
function scarcity(){
 const panels=data[city].models
 if(!panels[experiment])experiment='HBV-gauge'
 const a=panels[experiment],rows=Object.entries(a.rows),keys=Object.keys(cols).filter(k=>rows.some(([,v])=>finite(v[k])))
 const pairs=k=>a.pairs.map(t=>[...t,...t.map(j=>a.rows[j][k])]).filter(t=>t.slice(3).every(finite))
 const possible=keys.filter(k=>pairs(k).length)
 if(!possible.includes(metric))metric=possible[0]
 const comp=pairs(metric)
 $('page').innerHTML=heading('05 · Controlled changes','What did scarce data cost?','Follow the same event through a reference, a limited-data case and a proposed repair. A repeated reference isolates a single intervention.')+
 `<section><div class="actions">${pickCity()}${select('experiment','Experiment',Object.keys(titles).filter(k=>panels[k]).map(k=>[k,titles[k]]),experiment)}${select('metric','Measure',possible.map(k=>[k,cols[k]]),metric)}</div>
 <div class="warn">${warnings[city]}</div><p>${esc(a.note)}</p><p class="small">Changes are signed, including peak bias. Teal indicates an increase, rust a decrease. Smaller absolute errors and lower Winkler scores are better. Each chart has its own scale. Map CSI equals IoU. A flow peak without a reference measures magnitude only.</p>
 <div class="change">${comp.map(waterfall).join('')}</div>
 <h2>Every trial</h2>${table(['Case',...keys.map(k=>cols[k]),'Detail'],rows.map(([n,v])=>[esc(n),...keys.map(k=>fmt(v[k],3)),esc(v.skipped||v.note||'')]))}
 <div id="pair"></div><div class="links">${link('trials.csv','1,568 trial rows')+link('comparisons.csv','812 contrasts')}<a href="playbook.html">Recovery playbook</a></div></section>`
 const lines=rows.filter(([,v])=>v.series).map(([k])=>k)
 if(lines.length){
   const plot=(l,r)=>{
     const t=data[city].series[String(a.rows[l].step)]
     $('pair').innerHTML=`<h3>Compare the hydrographs</h3><div class="actions">${select('lhs','First',lines,l)+select('rhs','Second',lines,r)}</div><div id="diff"></div>`
     chart('diff',{time:t.time,Observed:t.Observed,[l]:a.rows[l].series,[r]:a.rows[r].series},['Observed',l,...(l===r?[]:[r])])
     $('lhs').onchange=e=>plot(e.target.value,r);$('rhs').onchange=e=>plot(l,e.target.value)
   }
   plot(lines[0],lines.at(-1))
 }
 if(experiment==='terrain'){
   $('pair').innerHTML=`<div class="grid">${['GLO30','burn'].map(k=>'<div><h3>'+k+'</h3><canvas id="'+k+'"></canvas></div>').join('')}</div>`+mapKey()
   const f=data[city].footprints
   const bit=(k,i)=>(parseInt(f[k].slice(2*(i>>3),2*(i>>3)+2),16)>>(7-i%8))&1
   for(const k of ['GLO30','burn'])mapgrid(k,Array.from({length:44100},(_,i)=>f.valid&&!bit('valid',i)?4:bit(k,i)+(f.truth?2*bit('truth',i):0)),210)
 }
 $('city').onchange=e=>{location.hash='scarcity/'+e.target.value}
 $('experiment').onchange=e=>{experiment=e.target.value;metric=experiment==='uq'?'width':['terrain','inverse','coast'].includes(experiment)?'iou':city==='mumbai'?'peak':'nse';scarcity()}
 $('metric').onchange=e=>{metric=e.target.value;scarcity()}
}

function confidence(a){
 return ['flow','extent'].map(k=>{
  const v=a.tasks[k]
  return `<h3>${cap(k)} · ${v.grade}</h3><meter max="100" value="${v.score}" aria-label="${k} evidence"></meter><small>${v.score} / 100 evidence points</small><p class="small">${esc(v.limits.join(' · '))}</p>`
 }).join('')
}
function watershed(base){
 let selected=base||'custom',result=null,audit=null
 const site=ix.cities[selected],profile=site?{...site.g4_status,coastal:site.coastal}:{...Object.fromEntries(fields.map(f=>[f,'missing'])),coastal:false}
 $('page').innerHTML=heading('06 · Local assessment','What would improve your watershed study?','Start with an evidence inventory. For a flow comparison, add an hourly CSV and an area or polygon audit. Files stay in this browser tab. Nothing you enter is uploaded.')+
 `<div class="grid major"><div class="box"><h2>Evidence inventory</h2><div class="actions">${select('preset','Starting profile',[['custom','New catchment'],...order.map(k=>[k,cname(k)])],selected)}
 ${select('coastal','Boundary',[['no','Inland'],['yes','Tidal or uncertain']],profile.coastal?'yes':'no')}</div>
 <div class="fields">${fields.map((f,i)=>select(f,dimensions[i],Object.entries(labels),profile[f])).join('')}</div>
 <p class="small">Detailed means direct, quality-checked measurements at the intended scale. Coarse includes aggregated or sparse records. Mark assumed, indirect or transferred information as proxy. Restricted data score as unavailable. Use the target event and outlet.</p>
 ${site?'<details><summary>Original evidence</summary>'+fields.map((f,i)=>'<p><b>'+dimensions[i]+'</b> · '+esc(site.g4_used[f])+'</p>').join('')+'</details>':''}</div>
 <div class="box"><span class="sub">Confidence in evidence</span><div id="confidence" aria-live="polite"></div><div class="warn">The index measures data support. It does not estimate the probability of a correct prediction.</div><a href="method.html">Weights, caps and assumptions</a></div></div>
 <section><h2>Compare a new event</h2><p>Supply regular hourly UTC data. Column names are <code>time,rain,temp,pet,q</code>. Only time and rain are required. Rain and potential evaporation use mm/h, temperature °C, and flow m³/s. Add optional <code>sim_name</code> columns for your own predictions.</p>
 <p class="small">Default spin-up is 720 hours. Missing temperature assumes 18 °C, missing PET 0.1 mm/h. Do not use these defaults for snow basins. No rainfall gaps are filled. Missing flow stays missing. Delineate the drainage area upstream of the outlet first.</p>
 <div class="actions"><label>Catchment name<input id="basin" maxlength="72" value="${site?cname(selected):''}"></label><label>Area · km²<input id="area" type="number" min="0" step="any" value="${site?site.area:''}"></label><label>Spin-up hours<input id="warm" type="number" value="720" min="0"></label></div>
 <div class="actions"><label>Hourly CSV<input id="csv" type="file" accept=".csv"></label><label>Optional polygon &amp; OSM audit<input id="osm" type="file" accept=".json"></label></div>
 <div class="actions"><button class="primary" id="simulate">Run local comparison</button><a href="data/example.csv" download>Houston example CSV ↓</a><a href="method.html">How to prepare inputs</a></div>
 <div id="local" role="status"></div></section>
 <section><div class="row"><h2>Data collection priorities</h2><button id="save">Save assessment ↓</button></div>
 <p>Priority combines the data gap with observed sensitivity in eligible reference replays. A change can hurt performance. Each city counts once. Presets exclude their own event. These are study priorities, without guaranteed gains.</p>
 <div id="advice"></div></section>`
 let assessment
 function update(){
   profile.coastal=$('coastal').value==='yes';$('coastal_boundary').disabled=!profile.coastal
   fields.forEach(k=>profile[k]=$(k).value)
   const effective={...profile},limitations=[]
   if(result){
      if(!result.valid)effective.streamflow='missing'
      if(result.valid<result.series.time.length)limitations.push('Incomplete evaluation record')
      if(result.notes.some(x=>x.includes('assume')||x.includes('initial')||x.includes('warm-up')))limitations.push('Forcing or initial state assumed')
   }
   if(selected==='carlisle')limitations.push('Two suspect hours')
   if(selected==='boulder')limitations.push('Downstream gauge mismatch')
   assessment=assess(data,effective,selected,limitations)
   $('confidence').innerHTML=confidence(assessment)
   $('advice').innerHTML=lesson6()+'<div class="grid">'+['flow','extent'].map(task=>'<div><h3>'+cap(task)+'</h3>'+ (assessment.suggestions.filter(p=>p.task===task).slice(0,4).map((p,i)=>{
     const e=p.evidence
     return `<div class="proposal"><b>${i+1} · ${p.name}</b> <span class="tier">+${fmt(p.gap,1)} evidence points if detailed</span><p>${p.action}</p>${e?`<details><summary>${e.wins} improved · ${e.losses} worse · ${e.n-e.wins-e.losses} tied</summary><p>${e.label} · mean Δ${e.metric} ${fmt(e.mean,3)}</p>${table(['Site','Δ'+e.metric],e.sample.map(x=>[cap(x.name),fmt(x.change,3)]))}<small>A paired sensitivity test. The exact effect of buying new data is unknown.</small></details>`:'<small>No paired comparison available.</small>'}</div>`
   }).join('')||'No remaining availability gaps. Validate on another event.')+'</div>').join('')+'</div>'
 }
 $('preset').onchange=e=>location.hash='watershed/'+e.target.value
 for(const id of ['coastal',...fields])$(id).onchange=update
 function clear(){result=null;audit=null;$('local').innerHTML='';update()}
 for(const id of ['area','warm','csv','osm','basin'])$(id).oninput=clear
 $('simulate').onclick=async()=>{
   clear()
   try{
     const file=$('csv').files[0],f=$('osm').files[0]
     if(!file||file.size>32000000||f?.size>2000000)throw Error('Choose an hourly CSV up to 32 MB and an optional audit up to 2 MB.')
     const rows=d3.csvParseRows((await file.text()).trim().replace(/^\uFEFF/,''))
     const names=rows.shift()
     if(!names||!names.includes('time')||!names.includes('rain')||new Set(names).size!==names.length||rows.some(r=>r.length!==names.length))throw Error('Check the CSV header and column counts.')
     if(names.some(n=>!['time','rain','q','temp','pet'].includes(n)&&!/^sim_[a-zA-Z0-9_-]{1,45}$/.test(n)))throw Error('Unsupported column. Use sim_ before each extra model name.')
     audit=f?JSON.parse(await f.text()):null
     if(audit&&!$('area').value)$('area').value=audit.area_km2
     if(!$('warm').value)throw Error('Specify spin-up hours')
     result=compare(rows.map(row=>Object.fromEntries(names.map((k,i)=>[k,row[i]]))),+$('area').value,+$('warm').value,audit)
     const a=result
     $('local').innerHTML=`<div class="note">Generic parameters · no local fitting · operations unknown. ${esc([...a.notes,...a.skipped].join(' '))}</div><div id="own"></div>${scoretable(a.metrics)}<p class="small">CSI needs an independent threshold and is omitted. Enter rainfall and gauge provenance in the inventory. User columns must be independent predictions.</p>`
     chart('own',a.series,['Observed','HBV','SCS'])
   }catch(e){$('local').textContent=e.message}
   update()
 }
 $('save').onclick=()=>{
    const b=new Blob([JSON.stringify({disclaimer:ix.disclaimer,name:$('basin').value,profile,selected,assessment,result,audit},null,2)],{type:'application/json'})
    const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='watershed-assessment.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)
 }
 update()
}

async function pilot(rev){
 const [a,h]=await Promise.all(['extended','hydrographs'].map(loadJSON))
 if(rev!==seq)return
 let sc='native',seed='mean',event='2017-08-25',k='DL1'
 function show(){
  const scores=a.scores[sc][seed]
  $('page').innerHTML=heading('07 · Brays Bayou','Can the models handle another storm?','The Houston pilot holds Harvey apart from the later event series. Inspect each seed and input scenario, including the cases where a hybrid lost to fixed HBV.')+
  `<section><h2>Event comparison</h2><div class="actions">${select('scenario','Scenario',Object.keys(a.scores),sc)+select('seed','Seed',Object.keys(a.scores[sc]),seed)}</div>
  ${table(['Model','NSE','KGE','CSI','Coverage','Harvey bias %'],Object.entries(scores).map(([m,v])=>[esc(modelName(m)),...['nse','kge','csi','coverage','harvey'].map(j=>fmt(v[j],3))]))}
  <p class="small">The mean uses the ensemble series. See the <a href="pilot.html">pilot study</a> for the event split and coverage definition. All individual seed scores are available below.</p></section>
  <section><h2>Native input ensemble</h2><p>The hydrograph below always shows the native three-seed output. It is independent of the table filters.</p><div class="actions">${select('date','Event',Object.keys(h).sort(),event)+select('pick','Compare against HBV',Object.keys(h[event]).filter(i=>!['Observed','rain','HBV'].includes(i)),k)}</div><div id="trace"></div></section>
  <section><h2>Pilot data</h2><p class="links">${['events','intervals','pairs','annual','neutral'].map(n=>link('extended-'+n+'.parquet',cap(n)+' · '+ix.rows[n].toLocaleString('en-US'))).join('')}${link('extended.json','Summary')+link('hydrographs.json','Traces')+link('training.json','Learning curves')}</p></section>`
  const s=h[event]
  chart('trace',{...s,time:s.Observed.map((_,i)=>new Date(Date.parse(event+'T00:00Z')+i*36e5).toISOString())},['Observed','HBV',k])
  $('scenario').onchange=e=>{sc=e.target.value;show()};$('seed').onchange=e=>{seed=e.target.value;show()}
  $('date').onchange=e=>{event=e.target.value;show()};$('pick').onchange=e=>{k=e.target.value;show()}
 }
 show()
}
async function audit(rev){
 const [jobs,early,sources]=await Promise.all(['jobs','pilot-failures','receipts'].map(loadJSON))
 if(rev!==seq)return
 const issues=jobs.filter(j=>j.status!=='done')
 const errors=sources.filter(s=>s.error||s.http>=400)
 $('page').innerHTML=heading('08 · Audit trail','What could not be established?','The event ledger includes completed, skipped and failed attempts. Source errors, training retries and trial exclusions overlap. Do not add their counts.')+
 `<section><h2>Daily experiment · 246 station checks</h2><p>203 Indian sites scored. Three lacked training pairs, 22 lacked test pairs and 14 failed the threshold or high-day requirement. The four international checks scored separately. The first export stopped on an empty result for a skipped station. We fixed that handling, recomputed the full panel and retained the exclusions.</p><p><a href="#regions">Filter by skipped station or worsening correction</a> · ${link('regions.csv','All station results')} · <a href="experiment.md">Study notes</a></p></section>
 <section><div class="row"><h2>Event execution ledger</h2>${link('jobs.json','436 attempts')}</div>
 <div class="warn">391 completed · 41 skipped · 4 failed and recovered. The scarcity study had 32 skipped jobs and 33 excluded trial rows. All 24 new calibration starts reached their iteration limit.</div>
 <p>Numerical IMERG retrieval failed. NASA colour classes were tested with explicit assumptions for transparent pixels. GSMaP was excluded. The alternative blend includes MERRA-2. No verified Mumbai flow, no matched Boulder outline, incomplete Carlisle flow and unobserved reservoir operations limit inference.</p>
 <div class="actions">${select('status','Attempts',[['issues','Failures and skips'],['failed','Failed'],['skipped','Skipped'],['done','Completed'],['all','All']], 'issues')}<label>Search<input type="search" id="search"></label></div><div id="ledger"></div>
 <details><summary>18 additional pilot failures · all subsequently recovered</summary>${table(['Seed','Model','Detail'],early.map(v=>[v.seed,v.model,esc(v.reason)]))}</details>
 <details><summary>${errors.length} source errors or HTTP failures across all stages</summary>${table(['Stage','ID','Detail'],errors.map(v=>[v.stage,v.id,esc(v.product+' · '+(v.http||'')+' '+(v.error||''))]))}</details>
 <p>${link('receipts.json','Source register with hashes')} · ${link('pilot-failures.json','Pilot incidents')} · ${link('optimization.csv','Solver outcomes')}</p></section>
 <section><h2>Availability across the five sites</h2>
 ${table(['Catchment',...dimensions],order.map(k=>[cap(k),...fields.map((f,i)=>{const a=ix.cities[k];return i===5&&!a.coastal?'Inland':labels[a.g4_status[f]]})]))}
 <p class="small">These labels describe the inputs used. Open a catchment below for evidence, omissions and assumptions.</p>
 ${order.map(k=>`<details><summary>${cname(k)}</summary>${fields.map((f,i)=>'<p><b>'+dimensions[i]+'</b> · '+esc(ix.cities[k].g4_used[f])+'</p>').join('')}</details>`).join('')}</section>
 <section><h2>Downloads &amp; methods</h2><p class="links"><a href="method.html">Watershed method</a><a href="playbook.html">Recovery playbook</a><a href="baselines.html">Five-site methods</a><a href="pilot.html">Houston pilot</a><a href="sources.html">Attribution</a></p>
 <p class="links">${order.map(k=>link(k+'.json',cap(k))).join('')}${['index.json','metrics.csv','trials.csv','comparisons.csv','pilot.json','pilot-hourly.csv','pilot-daily.csv','training.json','extended.json','hydrographs.json'].map(k=>link(k,k)).join('')}</p><p>Each site file includes the time series, intervals, source assumptions, map layers and seed diagnostics. Extended tables are on the <a href="#pilot">pilot page</a>.</p></section>`
 function render(){
  const s=$('status').value,q=$('search').value.toLowerCase()
  const a=(s==='issues'?issues:jobs.filter(j=>s==='all'||j.status===s)).filter(j=>[j.city,j.model,j.ablation,j.error_msg].join(' ').toLowerCase().includes(q))
  $('ledger').innerHTML=`<p>${a.length} attempts</p>`+table(['ID','Site','Task','Group','Status','Detail'],a.map(j=>[j.id,esc(cap(j.city)),esc(j.model),esc(j.ablation),j.status+(j.recovered?' · recovered':''),esc(j.error_msg)]))
 }
 $('status').onchange=render;$('search').oninput=render;render()
}
async function route(){
 const rev=++seq
 const [tab,arg]=location.hash.slice(1).split('/')
 const next=['events','regions','engineering','scarcity','watershed','audit','pilot'].includes(tab)?tab:'rank'
 if(next!==view)scrollTo(0,0)
 view=next
 if(order.includes(arg)){city=arg;step=city==='calgary'?'24':'1';metric=city==='mumbai'?'peak':'nse'}
 for(const a of document.querySelectorAll('nav a')){if(a.hash==='#'+view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
 try{
  if(view==='rank'){if(order.includes(arg))picked=true;rank6()}
  if(view==='regions')regions6()
  if(view==='engineering')engineering6()
  if(view==='events')events()
  if(view==='scarcity')scarcity()
  if(view==='watershed')watershed(order.includes(arg)?arg:null)
  if(view==='pilot')await pilot(rev)
  if(view==='audit')await audit(rev)
 }catch(e){$('page').textContent='Could not display results. '+e.message;throw e}
}
async function start(){
 ;[ix,urban,regional]=await Promise.all(['index','urban','regions'].map(loadJSON))
 await Promise.all(order.map(async k=>{data[k]=await loadJSON(k)}))
 window.addEventListener('hashchange',route)
 await route()
}
start().catch(e=>{$('page').textContent='Unable to open the benchmark. Serve docs over HTTP and reload. '+e.message;console.error(e)})

