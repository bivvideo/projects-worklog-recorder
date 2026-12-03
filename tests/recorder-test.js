/* node tests/recorder-test.js — mocked speech API and UI. */
function run(html){
 const checks=[],check=(x,l)=>{if(!x)throw Error(l);checks.push(l)};
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 function harness(token='abc',supported=true){
  const nodes=new Map(),instances=[],timers=new Map(),messages=[];let seq=0,closed=false;
  function node(){const classes=new Set(),handlers={};return {value:'',textContent:'',disabled:false,readOnly:false,hidden:false,title:'',classList:{toggle:(k,v)=>v?classes.add(k):classes.delete(k),contains:k=>classes.has(k)},setAttribute(){},addEventListener:(k,fn)=>handlers[k]=fn,click(){if(!this.disabled)handlers.click?.()},focus(){}}}
  const get=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)};
  class Speech{constructor(){instances.push(this)}start(){this.starts=(this.starts||0)+1}stop(){this.stopped=true}abort(){this.aborted=true}}
  const w={SpeechRecognition:supported?Speech:undefined,opener:{closed:false,postMessage:d=>messages.push(d)},close:()=>closed=true,addEventListener(){}};
  const timeout=fn=>{timers.set(++seq,fn);return seq},cancel=id=>timers.delete(id);
  class Params{get(k){return k==='token'?token:k==='employee'?'Test':null}}
  new Function('document','window','location','URLSearchParams','setTimeout','clearTimeout',script)({getElementById:get},w,{search:''},Params,timeout,cancel);
  return {get,instances,timers,messages,flush(){const list=[...timers.values()];timers.clear();list.forEach(f=>f())},closed:()=>closed};
 }
 const a=harness(),r=a.instances[0];check(a.instances.length===1&&r.starts===1,'autostart exactly once');
 check(a.get('record').classList.contains('rec'),'stop icon while starting');r.onstart();
 r.onresult({results:[[{transcript:'first words'}]]});check(a.get('text').value==='first words','live transcript');
 r.onresult({results:[[{transcript:'first words revised'}]]});check(a.get('text').value==='first words revised','interim revision no duplicates');
 r.onerror({error:'network'});r.onend();a.flush();check(a.instances.length===1&&a.get('status').textContent.includes('недоступен по сети'),'network error stable, no restart');
 check(a.get('text').value==='first words revised'&&!a.get('text').readOnly,'network error preserves editable draft');
 a.get('record').click();const r2=a.instances[1];r2.onstart();r2.onresult({results:[[{transcript:'next'}]]});check(a.get('text').value==='first words revised next','manual retry appends');
 a.get('send').click();check(r2.stopped&&!a.messages.length,'send while recording waits for end');
 r2.onresult({results:[[{transcript:'next final'}]]});r2.onend();check(a.messages.length===1&&a.messages[0].text==='first words revised next final','send includes last result');a.get('send').click();check(a.messages.length===1,'no duplicate send');a.flush();check(a.closed(),'popup closes after sending');
 const b=harness(),r3=b.instances[0];r3.onstart();r3.onresult({results:[[{transcript:'draft'}]]});b.get('clear').click();r3.onresult({results:[[{transcript:'stale'}]]});r3.onend();check(!b.get('text').value&&r3.aborted&&b.instances.length===1,'clear aborts and ignores stale results');
 b.get('record').click();const r4=b.instances[1];r4.onstart();b.get('record').click();r4.onend();check(!b.get('record').classList.contains('rec'),'stop returns microphone icon');
 const c=harness();c.instances[0].onerror({error:'not-allowed'});c.instances[0].onend();c.flush();check(c.instances.length===1&&c.get('status').textContent.includes('Разрешите'),'autostart denied fallback, no loop');
 const d=harness('');check(!d.instances.length,'direct visit does not autostart without app token');
 const e=harness('abc',false);check(e.get('status').textContent.includes('Web Speech API'),'unsupported browser fallback');
 check(html.includes('grid-template-columns:1fr 1fr 1fr'),'three buttons in one row');
 return checks;
}
if(typeof require==='function'&&require.main===module){const fs=require('node:fs'),path=require('node:path');const a=run(fs.readFileSync(path.join(__dirname,'..','test','index.html'),'utf8'));console.log(a.length+' checks passed\n'+a.join('\n'));}
