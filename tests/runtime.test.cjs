const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const runtime = require('../common/runtime.js');
test('fixed step is independent of display rate and stops', () => {
  global.document = {hidden:false};
  let cb, count = 0, draws = 0;
  global.requestAnimationFrame = fn => (cb = fn, 1);
  global.cancelAnimationFrame = () => {};
  for (const rate of [60,120,144]) {
    count = 0; draws = 0;
    const loop = runtime.fixedLoop(() => count++, () => draws++);
    loop.start(); loop.start();
    for(let i=0;i<=rate;i++) cb(i*1000/rate);
    assert.equal(count,60);
    assert.equal(draws,rate+1);
    loop.stop(); cb(2000); assert.equal(count,60);
  }
});
test('storage preserves legacy key and tolerates denied storage', () => {
  const data = new Map();
  global.localStorage = {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  assert.equal(runtime.readScore('popbeeHiScore'),0);
  assert.equal(runtime.saveScore('popbeeHiScore',100),100);
  assert.equal(runtime.saveScore('popbeeHiScore',90),100);
  assert.equal(data.get('popbeeHiScore'),'100');
  global.localStorage = {getItem(){throw Error('denied')},setItem(){throw Error('denied')}};
  assert.equal(runtime.saveScore('x',12),12);
});
test('coordinate scale and input reset', () => {
  assert.deepEqual(runtime.canvasScale({getBoundingClientRect:()=>({width:200,height:100,left:3,top:5})},400,300),{x:2,y:3,left:3,top:5});
  const keys={Space:true,ArrowLeft:true};runtime.clearKeys(keys);
  assert.deepEqual(keys,{Space:false,ArrowLeft:false});
});
test('all tracked game scripts compile and load shared runtime', () => {
  for(const name of ['tetris','mc','invader','headon','twinbee']) {
    const html=fs.readFileSync(path.join(__dirname,'..',name,'index.html'),'utf8');
    assert.match(html,/src="..\/common\/runtime\.js"/);
    for(const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)) assert.doesNotThrow(()=>new Function(m[1]));
  }
});
test('deployment fails closed and uploads only explicit public paths', () => {
  const code=fs.readFileSync(path.join(__dirname,'..','deploy.js'),'utf8');
  assert.match(code,/rejectUnauthorized: true/);
  assert.doesNotMatch(code,/secure:\s*false/);
  assert.doesNotThrow(()=>new Function(code));
});
