import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm,mkdir,writeFile,stat} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import {setTimeout as sleep} from 'node:timers/promises';
import {connect,connections} from './cdp.mjs';

const root=path.resolve(process.argv[2]||'dist/web');
const binary=process.env.TNDEV_BROWSER||path.join(process.env['ProgramFiles(x86)']||'','Microsoft/Edge/Application/msedge.exe');
if(!existsSync(binary))throw Error('Chromium/Edge unavailable');
const dir=await mkdtemp(path.join(os.tmpdir(),'tndev-smoke-'));
const output='.expo/smoke';
await mkdir(output,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 try{
  const request=new URL(req.url,'http://localhost');
  let file=path.resolve(root,'.'+decodeURIComponent(request.pathname));
  if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
  if(!await stat(file).then(s=>s.isFile()).catch(()=>false)){
    if(path.extname(file)){res.writeHead(404);res.end();return;}
    file=path.join(root,'index.html');
  }
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
  res.end(await readFile(file));
 }catch{res.writeHead(500);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port;
const child=spawn(binary,['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--no-first-run','--disable-background-networking','--disable-extensions','--window-size=430,932','about:blank'],{stdio:'ignore'});
try{
 let port;
 for(let i=0;i<100&&!port;i++){try{port=(await readFile(path.join(dir,'DevToolsActivePort'),'utf8')).split(/\r?\n/)[0];}catch{await sleep(100);}}
 if(!port)throw Error('Browser debug port unavailable');
 const targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 const page=await connect(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
 const errors=[];
 page.on('Runtime.exceptionThrown',e=>errors.push(e.exceptionDetails.exception?.description||e.exceptionDetails.text));
 page.on('Fetch.requestPaused',async e=>{const u=new URL(e.request.url);const ok=u.origin===url;await page.send(ok?'Fetch.continueRequest':'Fetch.failRequest',ok?{requestId:e.requestId}:{requestId:e.requestId,errorReason:'BlockedByClient'}).catch(()=>{});});
 await page.send('Runtime.enable');
 await page.send('Fetch.enable',{patterns:[{urlPattern:'http*'}]});
 await page.send('Emulation.setDeviceMetricsOverride',{width:430,height:932,deviceScaleFactor:1,mobile:false});
 await page.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'dark'}]});
 await page.send('Page.enable');
 const evalJS=async expression=>{const r=await page.send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 const wait=async expression=>{for(let i=0;i<100;i++){try{if(await evalJS(expression))return;}catch{}if(errors.length)throw Error(errors[0]);await sleep(150);}throw Error('Timed out: '+expression+' body='+await evalJS('document.body.innerText'));};
 const click=async label=>{const q='[aria-label="'+label+'"]';await wait('!!document.querySelector('+JSON.stringify(q)+')');await evalJS('document.querySelector('+JSON.stringify(q)+').click()');};
 const shot=async name=>{const s=await page.send('Page.captureScreenshot',{format:'png'});await writeFile(path.join(output,name+'.png'),Buffer.from(s.data,'base64'));};
 if(process.env.TNDEV_BRAND_SMOKE==='1'){
   const phases=[['loading','Opening TNDev'],['checking','Verificando'],['downloading','42%'],['ready','Update ready'],['applying','Aplicando'],['error','Tentar novamente'],['storage-error','Storage unavailable']];
   for(const theme of ['dark','light']){
     await page.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:theme}]});
     for(const [phase,expected] of phases){
       await page.send('Page.navigate',{url:url+'/brand-preview?phase='+phase});
       await wait('document.body.innerText.includes('+JSON.stringify(expected)+')');
       await sleep(400);
       await shot('startup-'+phase+'-'+theme);
     }
   }
   assert.deepEqual(errors,[]);
   console.log('PASS: 14 actual component captures in fixture-only web build; illustrative OTA states, no real download.');
 }
 await page.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'dark'}]});
 await page.send('Page.navigate',{url});
 await wait("!!document.querySelector('[aria-label=\"Quick note\"]')");
 const composerAboveTabs=async()=>assert.equal(await evalJS(`(()=>{const a=document.querySelector('[data-testid="feed-composer"]');if(!a)return false;const r=a.getBoundingClientRect();return r.height>0&&r.bottom<=innerHeight+1&&!document.querySelector('[role="tab"]')})()`),true,'Composer remains within the unified home and no tabs exist');
 await composerAboveTabs();
 await evalJS("document.querySelector('[aria-label=\"Quick note\"]').focus()");
 await page.send('Emulation.setDeviceMetricsOverride',{width:430,height:580,deviceScaleFactor:1,mobile:false});
 await sleep(300);
 await composerAboveTabs();
 await shot('feed-compact-dark');
 await page.send('Emulation.setDeviceMetricsOverride',{width:430,height:932,deviceScaleFactor:1,mobile:false});
 await sleep(300);
 await composerAboveTabs();
 await evalJS("document.querySelector('[aria-label=\"Quick note\"]').focus()");
 await page.send('Input.insertText',{text:'TNDev synthetic smoke note'});
 await click('Save note');
 await wait("document.body.innerText.includes('TNDev synthetic smoke note')");
 await wait("JSON.parse(localStorage.getItem('tndev:v1')||'{}').notes?.length===1");
 await evalJS('document.activeElement?.blur()');
 await sleep(500);
 await shot('feed-dark');
 await page.send('Page.reload');
 await wait("document.body.innerText.includes('TNDev synthetic smoke note')");
 await click('Open note');
 await wait(`!!document.querySelector('[aria-label="Note title"]')`);
 assert.equal(await evalJS(`document.querySelectorAll('[role="tab"]').length`),0);
 await sleep(700);
 await shot('editor-dark');
 await click('Insert checklist');
 await wait("document.querySelectorAll('[aria-label=\"Task text\"]').length===1 && document.activeElement?.getAttribute('aria-label')==='Task text'");
 await page.send('Input.insertText',{text:'First task'});
 await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
 await page.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
 await wait("document.querySelectorAll('[aria-label=\"Task text\"]').length===2 && document.activeElement===document.querySelectorAll('[aria-label=\"Task text\"]')[1]");
 await sleep(150);
 await page.send('Input.insertText',{text:'Second task'});
 await sleep(150);
 await wait("document.querySelectorAll('[aria-label=\"Task text\"]')[1].value==='Second task'");
 const checkRect=await evalJS("(()=>{const el=document.querySelector('[role=checkbox][aria-label=\"First task\"]');if(!el)return null;el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
 assert.ok(checkRect,'First task checkbox exists after Enter');
 await evalJS('document.activeElement?.blur()');
 await sleep(300);
 await page.send('Input.dispatchMouseEvent',{type:'mousePressed',...checkRect,button:'left',clickCount:1});
 await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',...checkRect,button:'left',clickCount:1});
 await sleep(250);
 await wait("document.querySelector('[role=checkbox][aria-label=\"First task\"]').getAttribute('aria-checked')==='true'");
 await evalJS('document.activeElement?.blur()');
 await shot('checklist-dark');
 console.log('PASS: inline checklist Enter creates and focuses the next item; checkbox state updates.');
 await click('More actions');
 await wait("document.body.innerText.includes('Add title')");
 await sleep(300);
 await shot('note-menu-dark');
 await click('Dismiss menu');
 if(process.env.TNDEV_MEDIA_SMOKE==='1'){
   const fixtureDir=await mkdtemp(path.join(os.tmpdir(),'tndev-media-'));
   try{
     const imagePath=path.join(fixtureDir,'photo.png'),audioPath=path.join(fixtureDir,'voice.wav'),videoPath=path.join(fixtureDir,'clip.webm'),documentPath=path.join(fixtureDir,'example.txt');
     await writeFile(documentPath,'TNDev synthetic document');
     const png=await evalJS("(()=>{const c=document.createElement('canvas');c.width=160;c.height=100;const x=c.getContext('2d');x.fillStyle='#008ff5';x.fillRect(0,0,160,100);x.fillStyle='#fff';x.fillRect(20,20,120,60);return c.toDataURL().split(',')[1]})()");
     await writeFile(imagePath,Buffer.from(png,'base64'));
     const wav=Buffer.alloc(44+16000);wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(16000,40);for(let i=0;i<8000;i++)wav.writeInt16LE(Math.round(Math.sin(i*2*Math.PI*440/8000)*(i<4000?1800:18000)),44+i*2);await writeFile(audioPath,wav);
     const video=await evalJS("(async()=>{const c=document.createElement('canvas');c.width=160;c.height=100;const x=c.getContext('2d');x.fillStyle='blue';x.fillRect(0,0,160,100);const stream=c.captureStream(12);const r=new MediaRecorder(stream,{mimeType:'video/webm'});const chunks=[];r.ondataavailable=e=>chunks.push(e.data);const done=new Promise(resolve=>r.onstop=resolve);r.start();await new Promise(resolve=>setTimeout(resolve,180));x.fillStyle='red';x.fillRect(0,0,80,100);await new Promise(resolve=>setTimeout(resolve,180));r.stop();await done;stream.getTracks().forEach(t=>t.stop());const blob=new Blob(chunks,{type:'video/webm'});return await new Promise(resolve=>{const f=new FileReader();f.onload=()=>resolve(f.result.split(',')[1]);f.readAsDataURL(blob)})})()");
     await writeFile(videoPath,Buffer.from(video,'base64'));
     await page.send('Page.setInterceptFileChooserDialog',{enabled:true});
     let chosen=null;page.on('Page.fileChooserOpened',e=>{chosen=e.backendNodeId;});
     const select=async(label,file)=>{chosen=null;const q='[aria-label="'+label+'"]';await wait('!!document.querySelector('+JSON.stringify(q)+')');const rect=await evalJS('(()=>{const e=document.querySelector('+JSON.stringify(q)+');e.scrollIntoView({block:"center"});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');await page.send('Input.dispatchMouseEvent',{type:'mousePressed',...rect,button:'left',clickCount:1});await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',...rect,button:'left',clickCount:1});for(let i=0;i<100&&!chosen;i++)await sleep(50);assert.ok(chosen,'file chooser opened: '+label);await page.send('DOM.setFileInputFiles',{files:[file],backendNodeId:chosen});};
     await click('Attach photos or videos');await select('Choose photos',imagePath);await wait("document.querySelectorAll('[data-testid^=\"attachment-block-\"]').length===1");
     await select('Audio file',audioPath);await wait("document.querySelectorAll('[data-testid^=\"attachment-block-\"]').length===2");
     await wait("document.querySelectorAll('[data-testid=\"waveform-peak\"]').length===68");
     assert.ok(await evalJS("new Set(Array.from(document.querySelectorAll('[data-testid=\"waveform-peak\"]'),el=>el.getBoundingClientRect().height)).size>1"),'Decoded test audio has different amplitudes');
     await click('Attach photos or videos');await select('Choose videos',videoPath);await wait("document.querySelectorAll('[data-testid^=\"attachment-block-\"]').length===3");
     await click('Attach photos or videos');await select('Choose documents',documentPath);await wait("document.querySelectorAll('[data-testid^=\"attachment-block-\"]').length===4");
     await wait("document.body.innerText.includes('example.txt')");
     await click('Markdown and font size');await wait(`!!document.querySelector('[aria-label="Font size"]')`);await click('Markdown and font size');await click('More actions');await click('Text formatting');await click('Insert block');await click('Link');
     await evalJS("document.querySelector('[aria-label=\"Link title\"]').focus()");
     await page.send('Input.insertText',{text:'Example link'});
     await evalJS("document.querySelector('[aria-label=\"Link URL\"]').focus()");
     await page.send('Input.insertText',{text:'https://example.org/path'});
     await click('Insert link');await wait("!!document.querySelector('[aria-label=\"Open link\"]')");
     assert.equal(await evalJS("document.querySelectorAll('[aria-label=\"Remove attachment\"]').length"),0,'Attachment buttons are hidden until a hold');
     await shot('media-editor-dark');
     await click('Close');await wait("JSON.parse(localStorage.getItem('tndev:v1')).notes[0].attachments.length===4");
     assert.equal(await evalJS("(JSON.parse(localStorage.getItem('tndev:v1')).notes[0].text.match(/tndev-attachment:/g)||[]).length"),4);
     await page.send('Page.reload');await wait("document.body.innerText.includes('TNDev synthetic smoke note')");
     await click('Open note');await wait("document.querySelectorAll('[data-testid^=\"attachment-block-\"]').length===4");
     assert.deepEqual(await evalJS("JSON.parse(localStorage.getItem('tndev:v1')).notes[0].attachments.map(a=>a.kind).sort()"),['audio','document','image','video']);
     await wait("!!document.querySelector('[aria-label=\"Open link\"]')");
     console.log('PASS: photo, audio, video, document and link blocks imported, persisted and restored');
   }finally{await rm(fixtureDir,{recursive:true,force:true}).catch(()=>{});}
 }
 await click('Close');
 await wait(`!!document.querySelector('[aria-label="Quick note"]')&&!document.querySelector('[aria-label="Note title"]')`);
 console.log('PASS: close saves and returns to the unified home');
 await click('Previous day');await wait("!document.body.innerText.includes('TNDev synthetic smoke note')");await click('Next day');await wait("document.body.innerText.includes('TNDev synthetic smoke note')");
 await click('Search');
 await wait("!!document.querySelector('[aria-label=\"Search notes\"]')");
 await evalJS("document.querySelector('[aria-label=\"Search notes\"]').focus()");
 await page.send('Input.insertText',{text:'synthetic'});
 await wait("document.body.innerText.includes('TNDev synthetic smoke note')");
 await evalJS('document.activeElement?.blur()');
 await sleep(500);
 await shot('search-dark');
 await click('Close search');
 await click('Create folder');
 await wait("!!document.querySelector('[aria-label=\"Folder name\"]')");
 await evalJS("document.querySelector('[aria-label=\"Folder name\"]').focus()");
 await page.send('Input.insertText',{text:'Project ideas'});
 await click('Choose folder icon');await click('Heart');await click('Choose folder color');await click('Folder color #54b887');
 await click('Create');
 await wait("JSON.parse(localStorage.getItem('tndev:v1')||'{}').folders?.some(f=>f.name==='Project ideas'&&f.icon==='heart'&&f.color==='#54b887')");
 await evalJS('document.activeElement?.blur()');
 await sleep(500);
 await shot('folders-dark');
 await click('Open folder Project ideas');
 await click('Folder actions');
 await wait("document.body.innerText.includes('Edit folder')");
 await sleep(300);
 await shot('folder-menu-dark');
 await click('Dismiss menu');
 await click('Back to parent');
 await wait(`!!document.querySelector('[aria-label="Open folder Project ideas"]')`);
 await shot('unified-home-dark');
 console.log('PASS: date navigation, inline search, folder creation and appearance persistence');
 if(process.env.TNDEV_HOME_ONLY==='1'){assert.deepEqual(errors,[]);console.log('PASS: unified home smoke; no uncaught JS exceptions.');}else{
 await click('Settings');
 await wait("document.body.innerText.includes('Appearance')");
 await sleep(500);
 await shot('settings-dark');
 await click('Appearance');
 await wait("document.body.innerText.includes('System')&&document.body.innerText.includes('Light')&&document.body.innerText.includes('Dark')");
 await sleep(500);
 await shot('settings-appearance-dark');
 await click('System');
 await click('Privacy & security');
 await wait("document.body.innerText.includes('AES-GCM encryption')");
 await sleep(500);
 await shot('settings-privacy-dark');
 await click('Close');
 await wait("document.body.innerText.includes('Buscar atualização agora')");
 await sleep(500);
 await shot('settings-updates-dark');
 assert.deepEqual(errors,[]);
 console.log('PASS: web boot, create note, persistence after reload, editor open/close, search, create folder, settings. No uncaught JS exceptions.');
 }
 console.log('Screenshots: '+output);
}finally{
 for(const socket of connections)socket.close();
 child.kill();
 server.close();
 await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:300}).catch(()=>{});
}
