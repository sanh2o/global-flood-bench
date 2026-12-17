/* Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies. */
const assert=require('node:assert/strict'),fs=require('node:fs')
const {compare,assess,scores,fields}=require('../docs/model.js')
const read=k=>JSON.parse(fs.readFileSync('docs/data/'+k+'.json','utf8'))
const ix=read('index'),data={}
let checks=0
for(const city in ix.cities){
 const a=read(city);data[city]=a
 for(const [resolution,series] of Object.entries(a.series)){
  const y=series.Observed
  if(!y?.some(Number.isFinite))continue
  for(const [name,m] of Object.entries(a.scorecard.metrics)){
   const v=resolution==='24'?m.daily:m.native,p=series[name]
   if(!p||!v||!p.every(Number.isFinite)||p.length!==y.length||v.step_h!==Number(resolution))continue
   const s=scores(y,p,v.step_h)
   for(const key of ['kge','nse','rmse','timing_h','peak_bias_pct','volume_bias_pct']){
    assert.ok(s[key]===v[key]||s[key]!=null&&v[key]!=null&&Math.abs(s[key]-v[key])<1e-5*Math.max(1,Math.abs(v[key])),[city,resolution,name,key,s[key],v[key]].join(' '))
    checks++
   }
  }
 }
}
assert.ok(checks>300)
const weather=Array.from({length:100},(_,i)=>({time:new Date(3600000*i).toISOString(),rain:i===1?10:0}))
const r=compare(weather,100,0)
assert.equal(r.metrics.HBV.nse,null)
assert.equal(r.metrics.SCS.peak_bias_pct,null)
assert.throws(()=>compare([weather[1],weather[3]],100,0))
assert.throws(()=>compare([weather[0],{...weather[1],rain:''}],100,0))
assert.equal(scores([1,null,3],[2,2,3]).timing_h,null)
assert.equal(scores([1,1],[2,1]).nse,null)
const p={coastal:false,...Object.fromEntries(fields.map(k=>[k,'missing']))}
const a=assess(data,p,'houston')
assert.equal(a.tasks.flow.grade,'Unverified')
assert.ok(a.suggestions.every(v=>v.field!=='coastal_boundary'&&!v.evidence?.sample.some(s=>s.name==='houston')))
for(const k of fields){
 const q=assess(data,{...p,[k]:'available_high_res'})
 assert.ok(q.tasks.flow.score>=a.tasks.flow.score&&q.tasks.extent.score>=a.tasks.extent.score)
}
console.log(checks,'paired score checks plus missingness, time, eligibility and holdout tests passed')
