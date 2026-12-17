/* Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies. */
// Run from the repository root with Node.js 18 or later.
const fs=require('node:fs')
const d3=require('../docs/d3.v7.min.js')
const {compare,assess,fields}=require('../docs/model.js')
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'))
const ref=read('docs/data/index.json')
const cities=Object.fromEntries(Object.keys(ref.cities).map(k=>[k,read('docs/data/'+k+'.json')]))
const inputs=process.argv.slice(2)
if(!inputs.length)throw Error('Provide one or more watershed JSON files')
const items=inputs.map(file=>{
 const c=read(file),a=c.audit?read(c.audit):null
 if(!c.name||!c.source||typeof c.profile?.coastal!=='boolean')throw Error('Supply name, source and coastal flag')
 const profile={...c.profile}
 const limits=[]
 let result=null
 if(c.hourly){
   const rows=d3.csvParseRows(fs.readFileSync(c.hourly,'utf8').trim().replace(/^\uFEFF/,''))
   const cols=rows.shift()
   if(!cols.includes('rain')||!cols.includes('time')||new Set(cols).size!==cols.length||rows.some(r=>r.length!==cols.length)||cols.some(n=>!['time','rain','q','temp','pet'].includes(n)&&!/^sim_[a-zA-Z0-9_-]{1,45}$/.test(n)))throw Error('Invalid hourly columns')
   result=compare(rows.map(r=>Object.fromEntries(cols.map((k,i)=>[k,r[i]]))),c.area_km2??a?.area_km2,c.spinup??720,a)
   if(!result.valid)profile.streamflow='missing'
   if(result.valid<result.series.time.length)limits.push('Incomplete evaluation record')
   if(result.notes.some(x=>x.includes('assume')||x.includes('warm-up')))limits.push('Forcing or initial state assumed')
 }
 return {name:c.name,source:c.source,profile,exclude:c.exclude,assessment:assess(cities,profile,c.exclude,limits),audit:a,result}
})
console.log(JSON.stringify({disclaimer:ref.disclaimer,items},null,2))
