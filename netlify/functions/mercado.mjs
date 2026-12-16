async function load(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(8500)})
 if(!r.ok)throw Error()
 return r.text()
}
export default async()=>{
 const quotes={}
 async function local(group,names){
  const data=JSON.parse(await load('https://data912.com/live/arg_'+group))
  for(const n of names){
   const row=data.find(x=>x.symbol===n)
   if(row?.c>0&&Number.isFinite(row.c))quotes[n]={price:row.c,pct:row.pct_change,checked:new Date().toISOString()}
  }
 }
 async function brent(){
  const csv=await load('https://fred.stlouisfed.org/graph/fredgraph.csv?id=DCOILBRENTEU')
  const last=csv.trim().split(/\r?\n/).reverse().find(r=>/^\d{4}-\d\d-\d\d,\d+(\.\d+)?$/.test(r))
  const [date,p]=last.split(',')
  if(+p>0)quotes.Brent={date,price:+p}
 }
 async function stages(){
  const {records,meta}=JSON.parse(await load('https://www.fracstages.com/data.json'))
  const {lastYear:y,lastMonth:m,totalFracs}=meta
  if(!Number.isInteger(y)||!Number.isInteger(m)||m<1||m>12||y*100+m<202611||!records.every(r=>Number.isSafeInteger(r[5])&&r[5]>=0))return
  if(records.reduce((n,r)=>n+r[5],0)!==totalFracs)return
  const count=records.filter(r=>r[0]===y&&r[1]===m).reduce((n,r)=>n+r[5],0)
  if(count>0)quotes.stages={count,period:y+'-'+String(m).padStart(2,'0')}
 }
 await Promise.allSettled([stages(),local('stocks',['YPFD']),local('cedears',['HAL','SLB','VIST']),brent()])
 return Response.json(quotes,{headers:{'Cache-Control':'public,max-age=60','Netlify-CDN-Cache-Control':'public,s-maxage=600,stale-while-revalidate=120'}})
}
