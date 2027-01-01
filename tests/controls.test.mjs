import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const code=readFileSync(new URL('../dist/curtain-control-card.js',import.meta.url),'utf8');
const ctx={HTMLElement:class{},customElements:{get:()=>true}};
const {geometry,dragValue,command,Card,editorPatch,presetRows:rows}=runInNewContext(code+'\n;({geometry,dragValue,command,presetRows,editorPatch,Card:CurtainControlCard})',ctx);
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
const zh=(en,cn)=>cn;
const options=['夜帘','混合','日帘','半开','全开','自定义'];
const attrs={options,shade_presets:options.slice(0,5),mixed_shade:50,partial_opening:74};
const config={mode_entity:'select.demo'};
test('five live preset targets, never the status-only Custom option',()=>{
  const r=rows(config,{attributes:attrs},zh);
  assert.equal(r.length,5);
  assert.equal(r[1][1],'遮光50%');
  assert.equal(r[3][1],'开启74%');
  const updated={...attrs,mixed_shade:65,partial_opening:30};
  assert.equal(rows(config,{attributes:updated},zh)[1][1],'遮光65%');
  assert.equal(rows(config,{attributes:updated},zh)[3][1],'开启30%');
});
test('migrate old names only with shade metadata, respect reordered presets',()=>{
  const c={...config,presets:['通风','半日半夜']};
  const r=rows(c,{attributes:attrs},zh);
  assert.equal(r[0][0],'半开');
  assert.equal(r[0][1],'开启74%');
  assert.equal(r[1][0],'混合');
  assert.equal(rows(c,{attributes:{options:c.presets}},zh)[0][0],'通风');
  assert.equal(rows(config,{attributes:{options}},zh)[1][1],'');
  assert.equal(rows({},null,zh)[2][0],50);
});
test('editor preserves nested Mushroom, colors and dashboard metadata',()=>{
  const c={type:'custom:curtain-control-card',entity:'cover.test',layout:'dual',
    mushroom:{show_position_control:true},drape_color:'#D1B99F',grid_options:{columns:6}};
  const before={display:'mushroom',layout:'dual',name:'Test'};
  const next=editorPatch(c,before,{...before,name:'Room'});
  assert.equal(next.name,'Room');
  assert.equal(next.mushroom,c.mushroom);
  assert.equal(next.drape_color,c.drape_color);
  assert.equal(next.grid_options,c.grid_options);
  assert.equal(c.name,undefined);
  assert.equal(editorPatch(c,before,{...before,display:'inline'}).inline,true);
});
test('editor clears stale shortcuts when replacing a selector',()=>{
  const c={mode_entity:'select.one',presets:['Night'],entity:'cover.one'};
  const next=editorPatch(c,c,{...c,mode_entity:'select.two'});
  assert.equal(next.mode_entity,'select.two');
  assert.equal(next.presets,undefined);
  assert.equal(editorPatch(c,c,{...c,presets:[]}).presets,undefined);
  assert.equal(editorPatch(c,c,{...c,entity:''}).entity,c.entity);
  assert.equal(typeof Card.getConfigElement,'function');
});
