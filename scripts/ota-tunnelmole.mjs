// OTA-only reverse tunnel. No dependency install, no arbitrary proxy target.
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

export function startOtaTunnel({port=8787,WebSocketImpl=WebSocket,fetchImpl=fetch,onReady=()=>{},onFailure=()=>{},endpoint='wss://service.tunnelmole.com:8083'}={}){
  const socket=new WebSocketImpl(endpoint);
  let origin=null,closed=false;
  let pending=0;
  const close=()=>{if(closed)return;closed=true;clearTimeout(timer);socket.close();};
  const fail=message=>{if(closed)return;close();onFailure(message);};
  const timer=setTimeout(()=>fail('Tunnelmole allocation timed out'),30000);
  const send=(m,status,headers,body)=>{if(!closed&&socket.readyState===1)socket.send(JSON.stringify({type:'forwardedResponse',requestId:m.requestId,url:m.url,statusCode:status,headers:{...headers,'content-length':String(body.length)},body:body.toString('base64')}));};
  socket.onopen=()=>socket.send(JSON.stringify({type:'initialise',clientId:randomUUID(),connectionInfo:{isCli:false,isNpm:false,nodeVersion:process.version}}));
  socket.onerror=()=>fail('Tunnelmole websocket error');
  socket.onclose=()=>fail('Tunnelmole websocket closed');
  socket.onmessage=async event=>{
    if(closed)return;
    let m;
    try{if(typeof event.data!=='string'||event.data.length>65536)throw Error();m=JSON.parse(event.data);}catch{fail('Invalid tunnel envelope');return;}
    if(m?.type==='clientMessage')return;
    if(m?.type==='hostnameAssigned'){
      if(origin||typeof m.hostname!=='string'||!/^([a-z0-9-]+\.)+tunnelmole\.net$/i.test(m.hostname)){fail('Invalid assigned tunnel host');return;}
      origin='https://'+m.hostname.toLowerCase();clearTimeout(timer);onReady(origin);return;
    }
    if(m?.type!=='forwardedRequest'||!origin||typeof m.requestId!=='string'||m.requestId.length>256||typeof m.url!=='string'){fail('Invalid tunnel message');return;}
    const error=(status)=>send(m,status,{'cache-control':'no-store'},Buffer.alloc(0));
    if(m.method!=='GET'){error(405);return;}
    if(m.url.length>8192||!m.url.startsWith('/')||m.url.startsWith('//')||m.headers?.['x-forwarded-proto']!=='https'){error(400);return;}
    let url;
    try{url=new URL(m.url,'http://127.0.0.1:'+port);}catch{error(400);return;}
    if(url.origin!=='http://127.0.0.1:'+port||!['/health','/api/manifest','/api/assets'].includes(url.pathname)){error(404);return;}
    if(pending>=8){error(503);return;}
    pending++;
    try{
      const headers={'x-forwarded-host':new URL(origin).host};
      for(const name of ['expo-platform','expo-runtime-version','expo-protocol-version','accept']){
        if(typeof m.headers?.[name]==='string'&&m.headers[name].length<=1024)headers[name]=m.headers[name];
      }
      const r=await fetchImpl(url,{headers,redirect:'error',signal:AbortSignal.timeout(30000)});
      const data=Buffer.from(await r.arrayBuffer());
      if(data.length>32*1024*1024){error(413);return;}
      const out={};
      for(const name of ['content-type','cache-control','expo-protocol-version','expo-sfv-version','expo-manifest-filters','expo-server-defined-headers']){
        if(r.headers.has(name))out[name]=r.headers.get(name);
      }
      send(m,r.status,out,data);
    }catch(e){console.error('OTA loopback forwarding failed:',e.message,e.cause?.code??'');error(502);}
    finally{pending--;}
  };
  return {close};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  const port=Number(process.argv[2]||8787);
  if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid loopback port');
  const tunnel=startOtaTunnel({port,onReady:origin=>console.log('OTA_TUNNEL_READY '+origin),onFailure:message=>{console.error(message);process.exitCode=1;}});
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>tunnel.close());
}
