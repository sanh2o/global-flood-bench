/* Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies. */
'use strict'
let urban,regional,objective='flow',picked=false
const pct6=x=>finite(x)?fmt(100*x,1)+'%':'—'
const delta6=x=>finite(x)?(x>0?'+':'')+fmt(x,1)+'%':'—'
const why6={
 houston:'On this low-relief reach, a raised road or a submerged outfall can redirect water. Check culvert inverts and downstream stage before adjusting infiltration. A late image can miss the crest.',
 carlisle:'The floodplain at the confluence connects through local low points. Compare embankment crests, bridge openings and bypass routes to the mapped flood edge. Two missing flow hours still matter even with a detailed survey.',
 calgary:'The small urban window misses upstream mountain snow and reservoir releases. A daily mean smooths the crest. Check melt timing and operating logs before attributing a peak error to local paving.',
 boulder:'Steep terrain concentrates runoff quickly. A storm moving between foothills and city can be missed by a coarse rain grid. Trace tributaries between the model outlet and downstream gauge before fitting a faster response.',
 mumbai:'Flat terrain and a tidal outlet can delay drainage even where the ground looks permeable. Sample high and low tide stages with rainfall and inspect blocked crossings. Without local flow the imported hydrograph remains unverified.'
}
const checklist6=[
 ['Rainfall','Several clocks aligned across elevation bands, with radar checked against gauges.','A missed burst shifts the crest.'],
 ['Flow','A rated gauge at the model outlet, high-stage checks and intact extremes.','A downstream tributary changes the target.'],
 ['Terrain','Bare earth, cross sections, kerbs and crossing levels on one vertical datum.','A road crest a grid cell wide may decide the route.'],
 ['Drainage','Inlets linked to pipes, storage, outfalls and documented overflow streets.','A park disconnected by a kerb may receive little runoff.'],
 ['Operations','Time-stamped pump, gate, reservoir and blockage logs.','Operators can alter a hydrograph during a storm.'],
 ['Tailwater','Synchronous tide and backwater stages where relevant.','A submerged outfall can restrict discharge.'],
 ['Surfaces','Sample infiltration, connected roofs, soils and seasonal vegetation.','Compaction or a direct drain can defeat a cover-based estimate.'],
 ['Flood outline','Time-stamped wet and dry marks, depths and an independent validation event.','A late image can look like underprediction or overprediction.']
]
function reference6(k){
 const c=ix.cities[k],a=urban[k]
 return `<section><div class="eyebrow">Field checklist · ${cap(k)}</div><h2>What a well-observed district can tell us</h2>
 <p><a href="https://essd.copernicus.org/articles/13/4779/2021/">Bellinge, Denmark ↗</a> is a useful instrumentation example. Its 1.7 km² combined-sewer catchment has up to ten years of observations, three rain gauges, two radars, 13 level sensors and one flow sensor. Sharing the network models and inspection records lets another team check how a burst moved from rain gauge to pipe. It has no benchmark score here.</p>
 <p>Open each check for local evidence. Detailed source availability can still leave a field check unresolved.</p>
 ${checklist6.map(([n,ask,why],i)=>`<details class="check6"><summary><span class="tag6 l${levels[c.g4_status[fields[i]]]}">${i===5&&!c.coastal?'Inland':labels[c.g4_status[fields[i]]]}</span> <strong>${n}</strong> · ${ask}</summary><p>${why} <b>${cap(k)}</b> · ${esc(c.g4_used[fields[i]])}</p></details>`).join('')}
 <details class="check6"><summary><span class="tag6 l1">Partial</span> <strong>Sharing</strong> · Publish timestamps, units, quality flags, licences, revisions and reproducible tests.</summary><p>This atlas shares derived results, omissions and methods. Original inputs have separate access conditions. Network completeness, telemetry uptime and open utility logs are unverified. Sharing is outside the numerical score.</p></details>
 <p><a href="#watershed/${k}">Edit this checklist for your watershed →</a></p></section>`
}
function draw6(a){
 const ctx=$('map6').getContext('2d'),lo=Math.min(...a.z),hi=Math.max(...a.z),line=new Set(a.channel),pond=new Set(a.pockets)
 const color=d3.scaleLinear().domain([lo,(hi+lo)/2,hi]).range(['#447872','#c2d4b5','#f6e8c7'])
 a.z.forEach((h,i)=>{
 ctx.fillStyle=line.has(i)?'#082e54':pond.has(i)&&$('overlay6').checked?'#c7512b':color(h)
 ctx.fillRect(i%70*8,Math.floor(i/70)*8,8,8)
 })
}
function rank6(){
 const all=order.map(k=>{
 const c=ix.cities[k],a=assess(data,{...c.g4_status,coastal:c.coastal},k,k==='carlisle'?['Two suspect hours']:k==='boulder'?['Downstream gauge mismatch']:[])
 return {k,...a.tasks[objective],tips:a.suggestions.filter(p=>p.task===objective).slice(0,4)}
 }).sort((a,b)=>b.score-a.score)
 if(!picked)city=all[0].k
 step=city==='calgary'?'24':'1';metric=city==='mumbai'?'peak':'nse'
 const k=city,a=urban[k],c=ix.cities[k],focus=all.find(x=>x.k===k),models=data[k].models
 const skill=(id,m)=>data[id].scorecard.metrics[m]?.native?.nse
 const iou=(id,m)=>data[id].models.terrain.rows[m]?.iou
 const peak=m=>fmt(models.control.rows[m]?.peak,1)
 const tags=o=>Object.entries(o.tags).filter(([t])=>t!=='unknown').slice(0,4).map(([t,n])=>esc(t)+' × '+n).join(', ')||'No tagged material'
 const flow=objective==='flow'
 $('page').innerHTML=heading('01 · Urban comparison','Where does the evidence hold up?','Five historical floods, ranked by the data behind each reconstruction. Switch targets to see why a well-gauged river may still have a poorly observed floodplain.')+`
 <div class="row"><div class="actions">${select('goal6','Rank by',[['flow','River flow'],['extent','Flood extent']],objective)}<a href="#regions">Explore 242 Indian catchments →</a></div><span>Most to least support · out of 100</span></div>
 <div class="sites">${all.map((v,i)=>`<button data-rank="${v.k}" aria-pressed="${v.k===k}"><span class="sub">0${1+all.findIndex(x=>x.score===v.score)} / ${v.grade}</span><strong>${cap(v.k)}</strong><span class="score6">${v.score}</span><span class="track6"><i style="width:${v.score}%"></i></span><span>${flow?'HBV · NSE '+fmt(skill(v.k,'HBV')):'Local 1 m · IoU '+fmt(iou(v.k,'DTM1'))}</span></button>`).join('')}</div>
 <div class="small">${flow?'Observed-bin Nash–Sutcliffe efficiency (NSE) for one common rainfall–runoff model. Perfect is 1. Below zero loses to the observed mean. Calgary is daily. Carlisle is partial. Boulder has an outlet mismatch.':'Intersection over union (IoU) of modelled and reference wet areas, 0 to 1. Houston uses a late proxy. Reference timings vary.'} A dash means unavailable. Select a city for its evidence.</div>
 <details class="check6"><summary>How the ranks work · inspect the evidence matrix</summary>
 <p>Each field scores 0 for missing or restricted, 1 for proxy, 2 for coarse and 3 for detailed. Multiply by the weights below and divide by the weighted maximum, excluding inland coastal fields. Equal rounded scores tie. A missing independent target leaves skill unverified. Flags can lower confidence even when a source is detailed. These judgement weights measure coverage only. Model skill never enters the rank.</p>
 ${table(['Site',...dimensions],[['Weight',...focus.weights.map((v,i)=>i===5?(flow?2:3):v)],...all.map(v=>[cap(v.k),...fields.map((f,i)=>{const b=ix.cities[v.k],t=b.g4_status[f];return i===5&&!b.coastal?'—':`<span class="tag6 l${levels[t]}">${labels[t]}</span>`})])])}</details>
 <div class="grid major"><div class="box"><div class="eyebrow">${esc(c.event)} · ${focus.grade}</div><h2>${cname(k)}</h2><p>${why6[k]}</p><div class="warn">${warnings[k]}</div>
 <h3>What changed in the replays?</h3>
 ${table(['Input varied','First','Second','Third'],[
 ['Flow NSE','HBV '+fmt(skill(k,'HBV')),'Boosted '+fmt(skill(k,'LGB')),'Adaptive '+fmt(skill(k,'ARF'))],
 ['Hybrid NSE','HBV '+fmt(skill(k,'HBV')),'Boosted + HBV '+fmt(skill(k,'LGB+HBV')),'Adaptive + HBV '+fmt(skill(k,'ARF+HBV'))],
 ['Flood IoU','Surface 30 m '+fmt(iou(k,'GLO30')),'Terrain 1 m '+fmt(iou(k,'DTM1')),'Channel cut '+fmt(iou(k,'burn'))],
 ['Peak m³/s','Low cover '+peak('OSM low'),'High cover '+peak('OSM high'),'Bypass '+peak('bypass')]])}
 <p>Adaptive forests trailed boosted trees at all four gauged sites on their own. Paired with HBV they led the boosted hybrids at three. Both were frozen for the event. Other model differences and one flood per site limit what we can infer about adaptation.</p>
 <p>Low and high connected cover are assumptions. Bypass removes synthetic storage. Cutting a channel into the grid changes routing. These are separate sensitivity tests. Check <a href="#scarcity/${k}">all variants</a> or <a href="#events/${k}">compare hydrographs</a>.</p>
 <h3>What the map can support</h3><p><b>${a.roads.known} of ${a.roads.total}</b> road features carry surface tags · ${tags(a.roads)}.<br><b>${a.building.known} of ${a.building.total}</b> buildings carry material tags · ${tags(a.building)}.</p>
 <p>Mapped footprints cover ${pct6(a.roof)} and selected park, grass and woodland polygons cover ${pct6(a.green)}. ${a.culverts} mapped culvert segments. Tags are present-day clues. A paved road may shed water quickly, but its kerbs, inlets and downstream connections decide where it goes. A wall tag says little about roof drainage. Permeability, canopy and pipe capacity need field checks.</p></div>
 <div class="box"><div class="eyebrow">Local surface · north up · 2.1 km square</div><h2>Where could water collect?</h2>
 <canvas id="map6" width="560" height="560" role="img" aria-label="Relative surface of ${cap(k)}. ${pct6(a.pocket)} of cells are potential pockets."></canvas>
 ${key([['Lower','#447872'],['Higher','#f6e8c7'],['Mapped river','#082e54'],['Pocket','#c7512b']])}
 <label class="toggle6"><input type="checkbox" id="overlay6" checked> Show potential pockets</label>
 <div class="stats">${stat('Relief · P95 − P5',fmt(a.relief,1)+' m')}${stat('Pocket area',pct6(a.pocket))}${stat('Median local slope',pct6(a.slope))}${stat('Grid spacing','30 m')}</div>
 <small>Copernicus GLO-30 surface and OpenStreetMap. Orange cells need ≥0.5 m rise along the lowest escape to an open edge or river. Buildings and trees can create false barriers. Pipes and outlet stage are absent. This is a terrain screen, never a predicted depth.</small></div></div>
 <section><div class="eyebrow">Priorities for ${cap(k)} · ${flow?'flow':'extent'}</div><h2>What to collect next</h2>
 <div class="change">${focus.tips.map((p,i)=>{const e=p.evidence;return `<div><h3>${i+1} · ${p.name}</h3><p>${p.action}</p><small>${e?esc(e.label)+' · '+e.wins+' better, '+e.losses+' worse, '+(e.n-e.wins-e.losses)+' tied elsewhere. Mean Δ'+e.metric+' '+fmt(e.mean,3)+'.':'No paired comparison. Field priority only.'}</small></div>`}).join('')}</div>
 <p>Priorities use the weighted gap, missing target and sensitivity at other sites. Differences can have either sign. Changing a scenario does not measure the gain from a survey. <a href="#regions">See held-out tests of three data additions →</a></p></section>${reference6(k)}`
 $('goal6').onchange=e=>{objective=e.target.value;rank6()}
 document.querySelectorAll('[data-rank]').forEach(el=>el.onclick=()=>{picked=true;city=el.dataset.rank;rank6();document.querySelector('[data-rank="'+city+'"]').focus({preventScroll:true})})
 $('overlay6').onchange=()=>draw6(a);draw6(a)
}
const changes6={gauge:['Yesterday’s flow','Keep a rated outlet gauge reporting daily. Check transmission gaps and test a lagged-flow input against rain alone.'],timing:['Daily rainfall','Retain dated daily totals. Compare them with a trailing seven-day average.'],history:['Longer record','Recover older paired days with quality flags. Compare the full training period with the last 365 pairs.'],adaptive:['Adaptive bias','Keep fixed and persistence baselines. Trial a running error correction only if it beats both on independent floods.']}
const variants6={short:'Short history',smooth:'Smoothed rain',daily:'Daily rain',lag:'Add previous flow',adapt:'Correct past bias',persistence:'Repeat yesterday'}
function lesson6(){
 return `<div class="note"><strong>Daily flow · three additions worth testing</strong><p>${['gauge','timing','history'].map(k=>{const v=regional.evidence[k];return changes6[k][0]+' improved high-flow error at '+v.sites.wins+' of '+v.sites.n+' Indian sites'}).join('. ')}. Adaptive bias correction worsened error at ${regional.evidence.adaptive.sites.losses}. These reconstructed daily tests cannot estimate gains for an hourly crest or a flood footprint. <a href="#regions">Review paired results →</a></p></div>`
}
function regions6(){
 const rows=regional.rows,india=rows.filter(r=>r.source==='CAMELS-IND'),others=rows.filter(r=>r.source!=='CAMELS-IND'),eligible=india.filter(r=>r.effects),keys=Object.keys(changes6)
 const cells=r=>[pct6(r.support/100),r.ntest,fmt(r.metrics?.lag.nse),...keys.map(k=>delta6(r.effects?.[k]))]
 const cols=['Coverage','Pairs','Lag NSE',...keys.map(k=>changes6[k][0])]
 const med=(a,f)=>d3.median(a,f)
 $('page').innerHTML=heading('02 · Daily comparisons','Which data changes helped?','242 Indian stations across 15 basin groups. At 203 stations we could compare the same high-flow days. The other 39 stay in the ranking with the reason we withheld a score.')+`
 <section><div class="eyebrow">India · test years 2015–20</div><h2>Change in high-flow error</h2><p>Positive means a smaller mean absolute error on days above the training 95th percentile. Each bar spans the middle half of station results. The dot is the station median. The last column gives each basin group equal weight.</p>
 ${keys.map(k=>{const e=regional.evidence[k],s=e.sites;return `<div class="range6"><strong>${changes6[k][0]}</strong><div><div class="axis6"><i style="left:${(s.q25+20)*100/70}%;width:${(s.q75-s.q25)*100/70}%"></i><b style="left:${(s.median+20)*100/70}%"></b></div><small>${delta6(s.q25)} to ${delta6(s.q75)} · median ${delta6(s.median)}</small></div><span>${s.wins} better · ${s.losses} worse</span><strong>${delta6(e.median)} across groups</strong></div>`}).join('')}
 <small>Common axis −20% to +50% · vertical line at zero. Group result = median of group medians. Sites may be nested. The archive favours gauged sites. No extrapolation to ungauged urban peaks.</small>
 <details><summary>What we changed and how we checked transfer</summary>
 <p>Fit ridge regressions to seasonal and current and preceding rain inputs for 2000–14. Compare on matched days with flow today and yesterday. Daily rain includes the day being reconstructed. Require 1,095 training and 365 test pairs, a positive threshold and ten high days. Timing uses a trailing weekly mean. Adaptive bias adds a correction based on past errors with weight 0.2 and resets after gaps. These are historical reconstructions.</p>
 <p>Exclude the entire named group. Use the fraction of remaining groups with a positive median to predict the sign of the excluded group’s median. A Brier score of 0 is perfect. Always predicting 50% gives 0.25. A constant majority rule can also do well here. The final two columns check signs at individual stations using the other groups’ median or five landscape peers.</p>
 ${table(['Change','Group sign','Brier','Pooled sign','Peer sign'],keys.map(k=>{const e=regional.evidence[k],m=regional.matching[k];return [changes6[k][0],e.correct+'/'+e.decisions,fmt(e.brier,3),pct6(m.pooled_hit),pct6(m.peer_hit)]}))}
 <p>Matching on log area, slope, trees, built fraction, mapped soil conductivity and log(1 + dams) did no better on direction. The peer view is exploratory. Cover dates extend through 2022. <a href="experiment.md">Protocol and limitations</a></p></details></section>
 <section><h2>Station ranking</h2><p>Coverage is the lowest of training flow, test flow and rainfall completeness. This daily scale is distinct from the urban checklist. Missing days may cluster in one season. Select a station to see all six runs and what other basins suggest.</p>
 <div class="actions"><label>Find a station<input id="find6" type="search" placeholder="Name, river or ID"></label>${select('group6','Basin',['All basins',...Array.from(new Set(india.map(r=>r.group))).sort()],'All basins')}${select('status6','Result',['All','Scored','Skipped','Correction worse'],'All')}${select('sort6','Highest first',[['support','Data coverage'],['nse','Lag NSE'],...keys.map(k=>[k,changes6[k][0]])],'support')}</div>
 <p class="sub" id="count6" aria-live="polite"></p><div id="list6"></div></section>
 <div id="profile6" aria-live="polite"></div>
 <section><h2>How missing data changes the sample</h2>
 ${table(['Coverage','Stations','Scored','Median rain NSE','Median lag NSE','Median gauge effect'],[0,25,50,75].map(n=>{const a=india.filter(r=>(n===0||r.support>n)&&r.support<=n+25),b=a.filter(r=>r.effects);return [(n?'Over '+n+' to ':'0 to ')+(n+25)+'%',a.length,b.length,fmt(med(b,r=>r.metrics.daily.nse)),fmt(med(b,r=>r.metrics.lag.nse)),delta6(med(b,r=>r.effects.gauge))]}))}
 <p>Only six of the 31 stations in the lowest band qualified. Wetter years, regulation, basin size and seasonal gaps can all change which days survive. These differences cannot establish the effect of increasing coverage.</p></section>
 <section><h2>Does it travel?</h2><p>Four additional daily station checks use five training years and the following two test years. They are separate from the urban flood replays and the Indian evidence pool. Mumbai lacks a verified reference.</p>
 ${table(['Site','Test',...cols],others.sort((a,b)=>b.support-a.support).map(r=>[`<button data-cross="${r.id}">${esc(r.name)}</button>`,r.years[1]+'–'+(r.years[2]-1),...cells(r)]))}
 <p>Yesterday’s flow helped in Calgary and Boulder far more than Houston and worsened error in Carlisle. The correction helped only in Boulder. Same-day rain, station alignment and the short windows limit transfer.</p><div id="cross6"></div></section>
 <p>${link('regions.csv','All daily results')} · ${link('regions.json','Evidence and peers')} · <a href="https://doi.org/10.5281/zenodo.14999580">CAMELS-IND data</a> · <a href="https://essd.copernicus.org/articles/17/461/2025/">Mangukiya et al.</a> · <a href="experiment.md">Methods</a></p>`
 function detail(r){
 const g=r.group
 return `<section><div class="eyebrow">${esc(g)} · ${esc(r.id)}</div><h2>${esc(r.name)} · ${pct6(r.support/100)} coverage</h2>
 <p>Flow present in ${pct6(r.q_train)} of training days and ${pct6(r.q_test)} of test days. Rain present on ${pct6(r.rain)}. Matched pairs · ${r.ntrain} training and ${r.ntest} test of ${r.possible} possible test days.</p>
 ${r.skip?'<div class="warn">Withheld · '+esc(r.skip)+'</div>':`<p>${r.high} high days above ${fmt(r.threshold,1)} m³/s. Lower error is better. NSE uses all paired test days and can be negative.</p>${table(['Run','High-day MAE · m³/s','All-day NSE'],Object.keys(variants6).map(k=>[variants6[k],fmt(r.metrics[k].mae),fmt(r.metrics[k].nse,3)]))}`}
 ${r.peers?`<h3>${esc(r.river)} · landscape context</h3><p>${fmt(r.area,0)} km² · mean slope ${fmt(r.grade,1)}% · trees ${pct6(r.trees)} · built ${pct6(r.built)} · mapped soil conductivity ${fmt(r.soil,1)} cm/day · ${r.dams} dams.</p>
 <p>${r.grade>=med(india,x=>x.grade)?'Steeper than or near the sample median. Test sub-daily response before relying on a one-day lag.':'Lower slopes may increase the role of storage. Check channel controls and downstream stage.'} ${r.dams?'Check release histories before assigning residuals to rainfall.':'A zero dam count does not exclude small controls.'} Regional soil and cover cannot resolve local paving or infiltration.</p>
 <h3>Priorities from outside ${esc(g)}</h3><p>Compare the median from the other 14 groups with five similar stations, one per outside group. Last column shows what actually happened here. A skipped site has no measured effect.</p>
 ${table(['Change','Other groups','Five peers','Here'],keys.slice().sort((x,y)=>regional.evidence[y].held[g].median-regional.evidence[x].held[g].median).map(k=>{const e=regional.evidence[k].held[g],s=r.signals[k];return [changes6[k][0],delta6(e.median)+' · '+e.wins+'/'+e.n+' better',delta6(s.median)+' · '+s.wins+'/5 better',delta6(r.effects?.[k])] }))}
 <p>Peers · ${r.peers.map(id=>{const z=india.find(v=>v.id===id);return esc(z.name)+' ('+esc(z.group)+')'}).join(', ')}</p>
 <ol>${keys.slice().sort((x,y)=>regional.evidence[y].held[g].median-regional.evidence[x].held[g].median).map(k=>'<li>'+changes6[k][1]+'</li>').join('')}</ol>`:warnings[r.id]}</section>`
 }
 function render(){
 const term=$('find6').value.toLowerCase(),group=$('group6').value,status=$('status6').value,sort=$('sort6').value
 const val=r=>(sort==='support'?r.support:sort==='nse'?r.metrics?.lag.nse:r.effects?.[sort])??-Infinity
 const a=india.filter(r=>(group==='All basins'||group===r.group)&&[r.id,r.name,r.river].join(' ').toLowerCase().includes(term)&&(status==='All'||(status==='Skipped'?r.skip:status==='Scored'?r.effects:r.effects?.adaptive<0))).sort((a,b)=>val(b)-val(a)||a.name.localeCompare(b.name))
 $('count6').textContent=a.length+' of '+india.length+' stations · equal values share rank'
 $('list6').innerHTML=table(['Rank','Station','Basin',...cols,'Detail'],a.map(r=>[finite(val(r))?a.findIndex(x=>val(x)===val(r))+1:'—',`<button data-station="${r.id}">${esc(r.name)} · ${r.id}</button>`,esc(r.group),...cells(r),esc(r.skip||'Scored')]))
 $('profile6').innerHTML=a.length?detail(a[0]):'<p>No stations match. Try clearing a filter.</p>'
 document.querySelectorAll('[data-station]').forEach(el=>el.onclick=()=>{$('profile6').innerHTML=detail(a.find(r=>r.id===el.dataset.station));$('profile6').scrollIntoView()})
 }
 document.querySelectorAll('[data-cross]').forEach(el=>el.onclick=()=>$('cross6').innerHTML=detail(others.find(r=>r.id===el.dataset.cross)))
 for(const id of ['find6','group6','status6','sort6'])$(id).oninput=render
 render()
}
function engineering6(){
 $('page').innerHTML=heading('03 · Engineering explainer','From rainfall to a flooded street','Follow a storm from the watershed to a single inlet. The right model depends on which question you need to answer.')+`
 <div class="box chain6">${[['01 · Catchment','Rain → runoff','How much reaches the river?'],['02 · Network','Inlet → pipe','When does the system surcharge?'],['03 · Streets','Overflow → ponding','Which route does water take?'],['04 · Structure','Jet → turbulence','What happens at the opening?']].map(x=>'<div><div class="eyebrow">'+x[0]+'</div><h3>'+x[1]+'</h3>'+x[2]+'</div>').join('')}</div>
 <section><h2>How much fluid physics is enough?</h2>
 <p>Two-dimensional hydraulics is already computational fluid dynamics (CFD). A fully three-dimensional city simulation resolves more of the motion through depth. That difference matters near abrupt transitions.</p>
 <div class="grid"><div><h3>Hydrology · water balance</h3><p>Rain, evaporation, snow, soil and storage determine the runoff hydrograph. Conceptual models like HBV represent stores. Distributed models vary properties across terrain. Machine learning can fit residuals and update states as readings arrive. A close outlet fit can still hide the wrong street route.</p></div>
 <div><h3>1D drainage + 2D surface</h3><p>A coupled model exchanges water between inlets, manholes, pipes, channels and a surface mesh. The shallow-water equations conserve mass and horizontal momentum using depth averages and a hydrostatic pressure assumption. Diffusion-wave options simplify inertia. Mesh size, surveyed openings and downstream stage can dominate the result. See <a href="https://www.epa.gov/water-research/storm-water-management-model-swmm">EPA SWMM</a> and <a href="https://www.hec.usace.army.mil/confluence/rasdocs/hecras/latest/technical-reference/hydraulic-equations/shallow-water-equations">USACE equations</a>.</p></div>
 <div><h3>3D free-surface CFD</h3><p>Navier–Stokes models can resolve vertical accelerations, jets, vortices and local pressure. They must track the moving water surface and represent turbulence, for example with Reynolds averaging or large-eddy simulation. Fine cells require many time steps. A whole-city ensemble needs detailed geometry, inflows, roughness and validation that are rarely observed together. See a <a href="https://doi.org/10.1029/2023WR035149">laboratory comparison</a>.</p></div>
 <div><h3>Where this benchmark stops</h3><p>Use a catchment model for inflows, a coupled network and surface model for routing, then a small 3D domain for a critical crossing if measurements justify it. This study ran hydrological replays, surrogate storage and simplified terrain tests. No full city sewer coupling or 3D CFD was run. An adaptive fit cannot establish the existence of an unmapped drain.</p></div></div></section>
 <section><h2>Same green cover, different flood paths</h2>
 <div class="grid"><div><h3>Roof → kerb → pipe</h3><p>A connected roof sends water straight to the street. A raised kerb can bypass a park. When an inlet blocks, road crowns, low doorways and bridge openings can determine the next route.</p></div><div><h3>Roof → planted storage → overflow</h3><p>A connected depression may hold and infiltrate runoff until soils saturate. A controlled overflow still needs a continuous path. Check downstream capacity, erosion, maintenance and exposure along it. <a href="https://klimakvarter.dk/en/skybrudsveje/">Copenhagen’s cloudburst streets</a> illustrate the design intent.</p></div></div>
 <p>Measure infiltration under wet and compacted conditions. Record surface condition, connected area, inlet elevations and the observed spill route. Materials and green fraction alone cannot establish these. See <a href="https://www.usgs.gov/water-science-school/science/impervious-surfaces-and-flooding">USGS on impervious surfaces</a> and <a href="https://pubs.usgs.gov/publication/sir20245018/full">urban soil measurements</a>.</p></section>
 <section><div class="eyebrow">Design probability · interactive</div><h2>What does a 100-year event mean?</h2>
 <div class="grid"><div><label>Return period T · years<input id="return6" type="number" min="1" max="10000" value="100"></label><br><label>Service life N · years<input id="life6" type="number" min="1" max="500" value="30"></label></div><div id="risk6" aria-live="polite"></div></div>
 <p>Under independent years with a constant annual exceedance probability, the chance of at least one exceedance is 1 − (1 − 1/T)ᴺ. Consecutive events are possible. Changing climate, land cover and operations can break this assumption. A rainfall return period does not automatically carry through to discharge, inundation or system failure. <a href="https://www.usgs.gov/water-science-school/science/100-year-flood">USGS explanation</a>.</p>
 <h3>Design for service and for exceedance</h3>
 <ol><li>Define acceptable consequences for buildings, routes and critical services using local standards. Select design probabilities for each service level.</li><li>Check local intensity–duration–frequency data, storm patterns, antecedent wetness, future climate allowances and coincident tailwater.</li><li>Test the minor drainage system for routine storms and trace the major overland route when capacity is exceeded. Include blockage and pump failure.</li><li>Review depth, velocity, freeboard, access and downstream impacts with qualified engineers. Validate on independent events and maintain the assets.</li></ol>
 <p><a href="https://www.gov.uk/government/publications/national-standards-for-sustainable-drainage-systems/national-standards-for-sustainable-drainage-systems-suds">England’s sustainable drainage standards</a> are one jurisdictional example. This demonstration selects no local design standard.</p></section>`
 function risk(){
 const t=$('return6').valueAsNumber,n=$('life6').valueAsNumber
 if(![t,n].every(Number.isInteger)||t<1||n<1||t>10000||n>500){$('risk6').textContent='Use whole years, T from 1 to 10,000 and N from 1 to 500.';return}
 const a=100/t,b=-100*Math.expm1(n*Math.log1p(-1/t))
 $('risk6').innerHTML=`<div class="stats">${stat('Annual chance',fmt(a,2)+'%')}${stat('At least once in '+n+' years',fmt(b,2)+'%')}</div><div class="track6"><i style="width:${b}%"></i></div><p>Chance of no exceedance · ${fmt(100-b,2)}%</p>`
 }
 $('life6').oninput=$('return6').oninput=risk;risk()
}
