const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
(async function () {
  const events = {}, removed = [], origin = 'https://app.invalid';
  const self = {location:{origin,href:origin+'/sw.js'}, clients:{claim(){}}, addEventListener:(k,f)=>events[k]=f};
  vm.runInNewContext(fs.readFileSync('sw.js','utf8'), {self, URL, importScripts(){}, caches:{
    keys: async()=>['unrelated','catops-bundle','catops-shell-v15','catops-shell-v16'],
    delete:k=>removed.push(k)
  }});
  let wait;
  events.activate({waitUntil:p=>wait=p});
  await wait;
  assert.deepEqual(removed,['catops-shell-v15']);
  events.fetch({request:{method:'GET',url:origin+'/account.json'},respondWith(){assert.fail('unrelated request intercepted')}});
  const timers = new Map(), calls = [], errors = [], window = {};
  vm.runInNewContext(fs.readFileSync('gas-run.js','utf8'),{window,self,console,AbortController,
    setTimeout:(fn,ms)=>timers.set(ms,fn),clearTimeout:()=>timers.clear(),
    fetch:(_,opts)=>new Promise((resolve,reject)=>{
      calls.push(opts);
      if(opts.signal) opts.signal.addEventListener('abort',()=>reject(new Error('aborted')));
      else resolve({ok:true,json:async()=>({ok:true,r:'saved'})});
    })});
  let saved;
  const api=window.google.script.run.withFailureHandler(e=>errors.push(e.message));
  api.rpc('','getBootData',[]);
  api.withSuccessHandler(v=>saved=v).rpc('','saveSession',[]);
  timers.get(60000)();
  await new Promise(r=>setImmediate(r));
  assert.equal(calls.length,2);
  assert.equal(calls[1].signal,undefined);
  assert.equal(saved,'saved');
  assert.equal(errors.length,1);
  assert.match(errors[0],/늦습니다/);
  console.log('PASS cache isolation, read timeout and no write retry');
})().catch(e=>{console.error(e); process.exitCode=1});
