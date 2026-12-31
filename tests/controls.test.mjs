import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const code=readFileSync(new URL('../dist/curtain-control-card.js',import.meta.url),'utf8');
const ctx={HTMLElement:class{},customElements:{get:()=>true}};
const {geometry,dragValue,command,Card}=runInNewContext(code+'\n;({geometry,dragValue,command,Card:CurtainControlCard})',ctx);
test('rails stay within the frame for every percentage pair',()=>{
  for(let p=0;p<=100;p++)for(let t=0;t<=100;t++){
    const {side,bottom,middle}=geometry(p,t);
    assert.ok(0<=middle && middle<=bottom && bottom<=100);
    assert.ok(side>=5 && side<=50);
    assert.equal(bottom,100-p);
  }
});
test('outward drags open from either side',()=>{
  for (const [k,x] of [['left',-90],['right',90]]) {
    assert.equal(dragValue(k,0,x,0,400,200,0),50);
    assert.equal(dragValue(k,100,-2*x,0,400,200,100),0);
  }
});
test('upward drag opens or darkens, relative to the remaining fabric',()=>{
  assert.equal(dragValue('open',20,0,-40,400,200,20),40);
  assert.equal(dragValue('shade',20,0,-40,400,200,50),60);
  assert.equal(dragValue('shade',20,0,-40,400,200,100),20);
  assert.equal(dragValue('shade',70,0,200,400,200,74),0);
  assert.equal(geometry(74,0).middle,26);
  assert.equal(geometry(74,100).middle,0);
});
test('open and shade call separate cover services with optional inversion',()=>{
  const call=(...args)=>JSON.parse(JSON.stringify(command('cover.demo',...args)));
  assert.deepEqual(call('open',74),['cover','set_cover_position',{entity_id:'cover.demo',position:74}]);
  assert.deepEqual(call('shade',70),['cover','set_cover_tilt_position',{entity_id:'cover.demo',tilt_position:70}]);
  assert.equal(call('shade',70,true)[2].tilt_position,30);
  assert.throws(()=>call('open',NaN));
});
test('only commit a changed pointer on release, never cancellation',()=>{
  const calls=[], node={setPointerCapture(){}};
  const c={ok:true,pos:50,shade:20,pane:{getBoundingClientRect:()=>({width:400,height:200})},
    $:()=>({}),paint(){},sync(){this.shade=20},commit(...args){calls.push(args)}};
  Card.prototype.bind.call(c,node,'shade');
  const d={button:0,pointerId:1,isPrimary:true,clientX:10,clientY:100,preventDefault(){}};
  node.onpointerdown(d);node.onpointermove({...d,clientY:60});assert.equal(c.shade,60);
  node.onpointercancel(d);node.onpointerup(d);assert.equal(calls.length,0);
  node.onpointerdown(d);node.onpointermove({...d,clientY:60});assert.equal(calls.length,0);
  node.onpointerup(d);assert.deepEqual(calls,[['shade',60]]);
});
