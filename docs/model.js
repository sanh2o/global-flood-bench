/* Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies. */
// Pure functions shared by the browser and command line.
const fields=['precipitation','streamflow','topography','drainage','operations','coastal_boundary','land_use','inundation']
const dimensions=['Rainfall','Discharge','Terrain','Drainage','Control operations','Coastal boundary','Land cover','Flood outline']
const levels={missing:0,restricted:0,proxy_only:1,available_coarse:2,available_high_res:3}
const actions=[
 'Obtain time-aligned sub-hourly rain at several elevations. Hold one station out and verify storm totals.',
 'Obtain a same-outlet hydrograph, high-stage rating and quality codes. Reserve an independent flood.',
 'Survey channel cross-sections and bridge elevations on a common vertical datum. Compare against the elevation model.',
 'Survey inlet connections, pipe capacities and blocked crossings. Tune storage on minor storms only.',
 'Request time-stamped release, gate and pump records. Align clocks before explaining residuals.',
 'Obtain concurrent coastal stage and a datum tie to the river. Separate surge from astronomical tide.',
 'Date the building and road layers. Measure connected impervious cover on sample blocks.',
 'Collect an independently timed wet and dry perimeter with survey elevations and permanent water masked.'
]
const contrasts=[
 ['HBV-rain','G3','daily','nse','Hourly reference vs uniform daily totals'],
 ['HBV-gauge','local','generic','nse','Local calibration vs generic HBV'],
 ['terrain','DTM1','GLO30','iou','Local terrain vs GLO-30'],
 ['control','selected','bypass','nse','Synthetic storage vs bypass'],
 null,
 ['coast','NOAA harmonic','No tide','iou','Harmonic stage vs no tide'],
 ['control','OSM high','OSM low','nse','High vs low assumed connected cover'],
 ['inverse','map fit','generic','iou','Same-event map fit vs generic']
]
const finite=Number.isFinite
function contrast(data,exclude,i){
 const spec=contrasts[i]
 if(!spec)return null
 const [group,a,b,k,label]=spec, sample=[]
 for(const [name,city] of Object.entries(data)){
   if(name===exclude||name==='mumbai')continue
   const rows=city.models[group]?.rows
   const x=rows?.[a]?.[k],y=rows?.[b]?.[k]
   if(finite(x)&&finite(y))sample.push({name,change:x-y})
 }
 if(!sample.length)return null
 const v=sample.map(r=>r.change).sort((a,b)=>a-b)
 return {label,metric:k.toUpperCase(),sample,n:v.length,wins:v.filter(x=>x>1e-9).length,losses:v.filter(x=>x< -1e-9).length,mean:v.reduce((a,b)=>a+b,0)/v.length,min:v[0],max:v.at(-1)}
}
function assess(data,profile,exclude='',extra=[]){
 const rank=fields.map((f,i)=>i===5&&profile.coastal===false?null:levels[profile[f]])
 if(rank.some(n=>n!==null&&!finite(n)))throw Error('Specify all eight evidence dimensions')
 const tasks={}
 const suggestions=[]
 for(const [task,weights] of Object.entries({flow:[4,5,1,2,3,2,2,0],extent:[2,2,5,3,2,3,2,5]})){
   const w=weights.map((v,i)=>rank[i]===null?0:v)
   const total=w.reduce((a,b)=>a+b)
   const score=Math.round(100*w.reduce((a,v,i)=>a+v*rank[i],0)/(3*total))
   const ref=task==='flow'?1:7
   const limits=[]
   if(rank[0]<2)limits.push('Rainfall is missing or indirect')
   if(rank[ref]<2)limits.push('Independent '+(ref===1?'flow':'extent')+' evidence is missing or indirect')
   if(task==='extent'&&rank[2]<2)limits.push('Terrain support is weak')
   if(profile.coastal&&rank[5]<2)limits.push('Coastal boundary is unresolved')
   if(task==='flow')limits.push(...extra)
   const grade=rank[ref]<2?'Unverified':limits.length||score<50?'Low':score<80||rank[ref]!==3||rank[4]<2?'Moderate':'Strong'
   tasks[task]={score,grade,limits,weights:w}
   w.forEach((weight,i)=>{
     if(!weight||rank[i]===3)return
     const evidence=contrast(data,exclude,i)
     const gap=100*weight*(3-rank[i])/(3*total)
     // A bounded sensitivity modifier. The direction is displayed separately.
     const sensitivity=evidence&&evidence.n>=2?Math.min(.25,evidence.sample.reduce((a,r)=>a+Math.abs(r.change),0)/evidence.n):0
     const priority=gap*(1+sensitivity)+(i===ref&&rank[i]<2?100:0)
     suggestions.push({task,field:fields[i],name:dimensions[i],action:actions[i],priority,gap,evidence})
   })
 }
 return {tasks,suggestions:suggestions.sort((a,b)=>b.priority-a.priority)}
}
function sum(x){return x.reduce((a,b)=>a+b,0)}
function max(x){return x.reduce((a,b)=>Math.max(a,b),-Infinity)}
function scores(obs,p,step=1){
 const x=[],y=[]
 if(obs.length!==p.length||!p.length||!p.every(v=>finite(v)&&v>=0))throw Error('Invalid prediction series')
 obs.forEach((v,i)=>{if(finite(v)){if(v<0)throw Error('Negative observation');x.push(v);y.push(p[i])}})
 const n=x.length,peak=max(p)
 const r={peak,n_valid:n,n_total:p.length,nse:null,kge:null,rmse:null,peak_bias_pct:null,timing_h:null,volume_bias_pct:null}
 if(!n)return r
 const a=sum(x)/n,b=sum(y)/n
 let xx=0,yy=0,xy=0,e=0
 for(let i=0;i<n;i++){xx+=(x[i]-a)**2;yy+=(y[i]-b)**2;xy+=(x[i]-a)*(y[i]-b);e+=(x[i]-y[i])**2}
 r.rmse=Math.sqrt(e/n)
 if(xx>0&&x.some(v=>v!==x[0]))r.nse=1-e/xx
 if(r.nse!=null&&yy>0&&y.some(v=>v!==y[0])&&a>0)r.kge=1-Math.hypot(xy/Math.sqrt(xx*yy)-1,Math.sqrt(yy/xx)-1,b/a-1)
 if(n===p.length&&max(x)>0){
   r.peak_bias_pct=100*(peak/max(x)-1);r.timing_h=step*(p.indexOf(peak)-x.indexOf(max(x)))
   r.volume_bias_pct=100*(sum(p)/sum(x)-1)
 }
 return r
}
// Same generic parameters as the five-site no-target experiment.
function hbv(r,t,e,area,imp=.15){
 let soil=100,u=0,l=0,snow=0,store=0
 return r.map((water,i)=>{
   if(t[i]<=0){snow+=water;water=0}
   else{const melt=Math.min(snow,3*t[i]/24);water+=melt;snow-=melt}
   const direct=imp*water,infil=water-direct,drain=infil*(soil/200)**2
   soil+=infil-drain
   const overflow=Math.max(0,soil-200);soil-=overflow;soil-=Math.min(soil,e[i]*Math.min(1,soil/140))
   u+=drain+direct+overflow
   const per=Math.min(u,.12);u-=per;l+=per
   const fast=.45*Math.max(0,u-6);u-=fast
   const mid=.06*u;u-=mid
   const slow=.005*l;l-=slow;store+=fast+mid+slow
   const q=store*(1-Math.exp(-.25));store-=q
   return q*area/3.6
 })
}
function scs(r,area,imp=.2){
 const s=25400/75-254,x=.5*(1-3/(.0004*2*7200)),den=1.5-x
 const a=new Float64Array(r.length+8),kernel=[]
 let prev=0
 for(let j=1;j<=8;j++){
   const f=j/8,v=f<=.5?Math.SQRT2*f**1.5:1-Math.SQRT2*(1-f)**1.5
   kernel.push(v-prev);prev=v
 }
 let acc=0,dry=0,old=0,store=0,input=0,out=0
 return r.map((p,i)=>{
   dry=p<1e-6?dry+1:0
   if(dry>=12){acc=0;old=0}
   acc+=p
   const v=Math.max(0,acc-.2*s),ex=v*v/(v+s),run=(1-imp)*(ex-old)+imp*p;old=ex
   kernel.forEach((f,j)=>a[i+j]+=f*run)
   store+=a[i];const q=store*(1-Math.exp(-.25));store-=q
   out=((.5-x)*q+(.5+x)*input+(.5-x)*out)/den;input=q
   return out*area/3.6
 })
}
function compare(rows,area,warm=720,osm=null){
 if(!finite(area)||area<=0||area>1e8)throw Error('Enter a positive area in km²')
 if(!Number.isInteger(warm)||warm<0||rows.length<warm+2||rows.length>100000)throw Error('Provide 2–100,000 consecutive hourly rows with at least two after warm-up.')
 const r=[],t=[],e=[],obs=[],time=[],notes=[],out={}
 let last,gaps=[0,0]
 const external=Object.keys(rows[0]).filter(k=>/^sim_[a-zA-Z0-9_-]{1,45}$/.test(k))
 if(external.length>30)throw Error('At most 30 user models per comparison')
 const num=(x,k,min=0)=>{
   if(x==null||String(x).trim()==='')return null
   if(!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/.test(String(x).trim())||!finite(+x)||+x<min||+x>1e9)throw Error('Check values in '+k)
   return +x
 }
 for(const row of rows){
   const stamp=Date.parse(row.time)
   if(!/^\d{4}-\d\d-\d\dT\d\d:00(?::00(?:\.000)?)?Z$/.test(row.time)||!finite(stamp)||new Date(stamp).toISOString().slice(0,13)!==row.time.slice(0,13)||(last!=null&&stamp-last!==3600000))throw Error('Use consecutive UTC hour starts such as 2017-08-25T00:00:00Z')
   last=stamp;time.push(row.time)
   const rain=num(row.rain,'rain'),temp=num(row.temp,'temp',-100),pet=num(row.pet,'pet')
   if(rain==null)throw Error('Missing rainfall at '+row.time+' — no dry fill')
   if(temp==null)gaps[0]++
   if(pet==null)gaps[1]++
   r.push(rain);t.push(temp??18);e.push(pet??.1);obs.push(num(row.q,'q'))
 }
 if(gaps[0])notes.push(gaps[0]+' hours assume 18 °C. Inappropriate for snow or freezing conditions.')
 if(gaps[1])notes.push(gaps[1]+' hours assume PET of 0.1 mm/h.')
 if(warm<720)notes.push('Short warm-up. Initial storage may dominate.')
 out.HBV=hbv(r,t,e,area);out.SCS=scs(r,area)
 if(osm){
   if(!finite(osm.area_km2)||Math.abs(osm.area_km2/area-1)>.01)throw Error('OSM audit area differs from study area')
   if(osm.mapped?.roads&&osm.mapped?.buildings){
     for(const k of ['low','central','high']){
       const m=osm.cases?.[k]?.impervious
       if(!finite(m)||m<0||m>1)throw Error('Invalid OSM assumptions')
       out['HBV '+k]=hbv(r,t,e,area,m);out['SCS '+k]=scs(r,area,m)
     }
     notes.push('OpenStreetMap land cover is a scenario. Pipe and control properties remain unknown.')
   }else notes.push('Missing road or building coverage. OSM cases excluded.')
 }
 for(const k of external)out[k]=rows.map(row=>num(row[k],k))
 const series={time:time.slice(warm),rain:r.slice(warm),Observed:obs.slice(warm)},metrics={},skipped=[]
 for(const [k,v] of Object.entries(out)){
   const p=v.slice(warm)
   if(!p.every(finite)){skipped.push(k+' excluded due to missing predictions');continue}
   series[k]=p;metrics[k]=scores(series.Observed,p)
 }
 const valid=metrics.HBV.n_valid
 if(valid<series.time.length)notes.push(valid+' matched hours. No complete-event peak, volume or lag error.')
 return {series,metrics,notes,skipped,area,warm,valid}
}
if(typeof module!=='undefined')module.exports={assess,compare,fields,dimensions,hbv,scs,scores}

