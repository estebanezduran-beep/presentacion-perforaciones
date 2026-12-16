import {getStore} from '@netlify/blobs'
import {createHash} from 'node:crypto'
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
export default async req=>{
 const admin=createHash('sha256').update(req.headers.get('authorization')||'').digest('hex')==='6b6894f268fa075e5959238329bfd82786d47b963d230160e0c07a2aa437e0e4'
 if(req.headers.has('authorization')&&!admin)return reply({},403)
 const db=getStore({name:'visitas-v1',consistency:'strong'})
 if(req.method==='POST'){
  if(req.headers.get('origin')!==new URL(req.url).origin || !req.headers.get('content-type')?.startsWith('application/json'))return reply({},403)
  const body=await req.json().catch(()=>null)
  if(typeof body?.visible==='boolean'&&admin)await db.set('visibility',body.visible?'yes':'no')
  else if(typeof body?.id==='string'&&/^[0-9a-f-]{36}$/.test(body.id)){
   if(!/bot|crawler|spider|preview/i.test(req.headers.get('user-agent')||''))await db.set('visit/'+body.id,'1',{onlyIfNew:true})
  }else return reply({},400)
 }else if(req.method!=='GET')return reply({},405)
 const visible=(await db.get('visibility'))==='yes'
 if(!visible&&!admin)return reply({visible})
 const {blobs}=await db.list({prefix:'visit/'})
 return reply({visible,total:blobs.length})
}
