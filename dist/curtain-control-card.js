/* Curtain Control Card · a local Home Assistant dashboard component */
const tag = "curtain-control-card";
const percent = n => Math.max(0, Math.min(100, Math.round(n)));
const valid = n => Number.isFinite(n) && n >= 0 && n <= 100;

// Position is the exposed part of the window. Shade is relative to the covered part.
function geometry(open, shade) {
  const bottom = 100 - open;
  return { bottom, middle: bottom * (100 - shade) / 100, side: 50 - 0.45 * open };
}
function dragValue(kind, initial, dx, dy, width, height, open) {
  if (kind === "shade") {
    if (open === 100) return initial;
    return percent(initial - 10000 * dy / (height * (100 - open)));
  }
  if (kind === "open") return percent(initial - 100 * dy / height);
  return percent(initial + (kind === "left" ? -1 : 1) * dx * 100 / (width * 0.45));
}
function command(id, kind, value, invert) {
  if (!valid(value)) throw Error("Invalid percentage");
  return kind === "shade"
    ? ["cover", "set_cover_tilt_position", {entity_id:id, tilt_position:invert ? 100-value : value}]
    : ["cover", "set_cover_position", {entity_id:id, position:value}];
}
// Presets come from the selector, including the configured target percentages.
function presetRows(c, selector, tr) {
  if (!c.mode_entity) return [0,25,50,75,100].map(v=>[v,""]);
  const a=selector?.attributes || {};
  const names=Array.isArray(a.shade_presets) && a.shade_presets.length===5 ? a.shade_presets : null;
  const aliases=new Map([["半日半夜",1],["通风",3],["Half and half",1],["Vent",3]]);
  return (c.presets || names || a.options || []).map(value=>{
    if (names && aliases.has(value) && !a.options?.includes(value)) value=names[aliases.get(value)];
    let hint="";
    if (value===names?.[1] && valid(a.mixed_shade))
      hint=tr("Shade ","遮光")+a.mixed_shade+"%";
    if (value===names?.[3] && valid(a.partial_opening))
      hint=tr("Open ","开启")+a.partial_opening+"%";
    return [value,hint];
  });
}
const styles = `
:host{display:block;color:var(--primary-text-color,#1d303b);font:15px/1.45 var(--ha-font-family-body,system-ui,sans-serif)}
*{box-sizing:border-box}
dialog{width:min(420px,95vw);max-width:none;max-height:94vh;max-height:94dvh;overscroll-behavior:contain;padding:0;border:0;border-radius:26px;color:inherit;background:var(--card-background-color,#fff);box-shadow:0 20px 70px #13283433}
dialog::backdrop{background:#08162066;backdrop-filter:blur(4px)}
section{padding:20px;container-type:inline-size}
header,.stats,footer,.actions{display:flex;align-items:center;gap:8px}
header,footer{justify-content:space-between}
h2{font-size:20px;line-height:1.25;margin:0;overflow-wrap:anywhere}
button{color:inherit;background:var(--secondary-background-color,#edf1f3);border:none;min-height:42px;border-radius:14px;padding:0 9px;font:inherit;cursor:pointer;touch-action:manipulation}
button:hover{filter:brightness(.94)}
button:disabled{opacity:.45;cursor:default}
button:focus-visible,.grab:focus-visible{outline:3px solid var(--primary-color,#2186a5);outline-offset:2px}
.x{width:42px;border-radius:50%;font-size:23px;flex:none}
.launch{display:flex;align-items:center;gap:12px;background:none;width:100%;min-height:64px;text-align:start;padding:12px 16px;font-weight:550}
.launch span{margin-inline-start:auto;font-weight:400;white-space:nowrap}
.stats{justify-content:center;flex-wrap:wrap;column-gap:22px;margin:10px 0 24px;font-size:14px}
.stats b{padding-inline-start:6px;font-size:20px;font-variant-numeric:tabular-nums;font-weight:600}
.window{height:clamp(158px,32vh,282px);height:clamp(158px,32dvh,282px);margin:0 12px;position:relative;isolation:isolate;touch-action:none;user-select:none;-webkit-user-select:none;direction:ltr}
.glass{position:absolute;inset:0;overflow:hidden;border-radius:10px;box-shadow:0 0 0 5px #849da333,inset 0 0 18px #20394328;background:radial-gradient(circle at 69% 25%,#fff9db 0 6%,transparent 6.5%),linear-gradient(#94c7db,#e7efe7 72%,#d0ded3)}
.glass svg{position:absolute;width:100%;height:58%;bottom:0;left:0}
.glass:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent 49.3%,#ffffffa8 49.3% 50.7%,transparent 50.7%)}
.sheet{position:absolute;box-shadow:0 3px 12px #15232c30;z-index:1;background:repeating-linear-gradient(var(--axis),var(--dark-a),var(--dark-b) 30%,var(--dark-c) 54%,var(--dark-b) 80%,var(--dark-a));background-size:var(--fold)}
.sheer .sheet,.dual .day{background-image:linear-gradient(var(--axis),var(--pale-a),var(--pale-b) 35%,var(--pale-c) 65%,var(--pale-a))}
.pair{--axis:90deg;--fold:31px 100%}
.pair .sheet{top:0;bottom:0;min-width:2px}
.day{left:0;top:0}
.pair .night{right:0;transform:scaleX(-1)}
.dual{--axis:180deg;--fold:100% 10px}
.dual .sheet{width:100%;left:0}
.dual .night{box-shadow:0 1px 4px #20394366}
.grab{position:absolute;transform:translate(-50%,-50%);display:grid;place-items:center;cursor:grab;min-width:46px;height:48px;z-index:2;touch-action:none;border-radius:24px}
.grab span{display:flex;align-items:center;justify-content:center;gap:5px;white-space:nowrap;background:#fff;color:#26485b;border:1px solid #21324120;box-shadow:0 1px 7px #142f4550;border-radius:24px;font-size:13px;font-weight:650;height:44px;width:32px}
.grab span:before{content:'↔';font:20px system-ui}
.dual .grab span{width:auto;padding:0 12px;height:33px}
.dual .grab span:before{content:'↕';font-size:17px}
.dual .end span{color:white;background:#354d60;border-color:#ffffffa0}
.grab:active{cursor:grabbing}
.hint,footer{color:var(--secondary-text-color,#60737d);font-size:13px}
.hint{text-align:center;margin:25px 0 13px}
.actions>*{flex:1;padding:0 4px;font-weight:550}
.stop{background:#d5eaf0;color:#154e60}
.quick{display:flex;gap:5px;margin:10px 0 4px;flex-wrap:wrap}
.quick button{flex:1 0 auto;font-size:13px;min-height:39px;max-width:100%;overflow-wrap:anywhere;padding:0 7px}
.quick.has-hints button{min-height:50px;padding:4px;line-height:1.3;font-weight:550}
.quick.has-hints small{display:block;font-size:11px;font-weight:400;line-height:1.35;opacity:.88;margin-top:3px;font-variant-numeric:tabular-nums}
.quick.has-hints.five{display:grid;grid-template-columns:repeat(5,minmax(0,1fr))}
.quick.has-hints.five button{padding-inline:1px}
@container(max-width:310px){.quick.has-hints.five{gap:3px}.quick.has-hints.five small{font-size:10px}}
@container(max-width:255px){.quick.has-hints.five{grid-template-columns:repeat(3,minmax(0,1fr))}}
.quick [aria-pressed=true]{background:#245f70;color:white}
.warning{color:var(--error-color,#b53830);text-align:center;font-size:13px}
footer{font-size:12px;margin-top:4px;gap:6px}
footer button{padding:0 2px;background:none;color:inherit;font-size:13px;flex:none}
.muted{opacity:.55;pointer-events:none}
@container(max-width:315px){.quick button{padding:0 4px;font-size:12px}.stats{column-gap:10px}.dual .grab span{padding:0 7px}.stats b{font-size:17px}}
@media(max-width:360px){section{padding:14px}}
`;
const panel = `
<section>
 <header><h2 id="title"></h2><button class="x">×</button></header>
 <div class="stats"><span class="pos"></span><span class="shade"></span></div>
 <div class="window">
  <div class="glass">
   <svg viewBox="0 0 340 140" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 57 Q44 4 89 46 T180 38 T290 40 L340 16 V140 H0Z" fill="#92b6b9"/>
    <path d="M0 69 Q44 55 105 81 T264 59 Q300 40 340 55 V140 H0Z" fill="#609596"/>
    <path d="M0 119 Q71 67 155 106 T340 80 V140 H0Z" fill="#416d73"/>
   </svg>
   <div class="sheet day"></div><div class="sheet night"></div>
  </div>
  <div class="grab start" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="100"><span></span></div>
  <div class="grab end" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="100"><span></span></div>
 </div>
 <p class="hint"></p>
 <div class="actions"><button class="close"></button><button class="stop"></button><button class="open"></button></div>
 <div class="quick"></div><div class="warning" role="status"></div>
 <footer><span></span><button class="more"></button></footer>
</section>`;

// A separate editor keeps dashboard-only options out of service calls.
function editorPatch(config, before, after) {
  const next={...config};
  for (const key of Object.keys(before)) {
    const v=after[key];
    if (JSON.stringify(before[key])===JSON.stringify(v)) continue;
    if (key==="display") {
      if (v==="inline") next.inline=true;
      else {
        delete next.inline;
        if (v==="mushroom") next.mushroom=config.mushroom||true;
        else delete next.mushroom;
      }
    } else if (v==null || v==="" || (Array.isArray(v)&&!v.length)) {
      if (key!=="entity") delete next[key];
    } else next[key]=v;
  }
  if (next.mode_entity!==config.mode_entity) delete next.presets;
  return next;
}

class CurtainControlEditor extends HTMLElement {
  constructor(){
    super();
    const root=this.attachShadow({mode:"open"});
    root.innerHTML=`<style>
      :host{display:block}
      .colors{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0}
      label{font-size:13px;color:var(--secondary-text-color);min-width:0}
      .row{display:flex;align-items:center;gap:6px;border-radius:10px;padding:8px;margin-top:6px;background:var(--secondary-background-color,#eee)}
      input{min-width:0;font:inherit;color:inherit;border:0;background:none;width:100%}
      input[type=color]{cursor:pointer;padding:0;width:32px;height:32px;flex:none}
      input:invalid{color:var(--error-color,#bf3434)}
      @media(max-width:420px){.colors{grid-template-columns:1fr}}
    </style><ha-form></ha-form><div class="colors"></div>`;
    this.form=root.querySelector("ha-form");
    this.form.computeLabel=s=>this.labels[s.name]||s.name;
    this.form.addEventListener("value-changed",e=>{
      e.stopPropagation();
      this.emit(editorPatch(this.c,this.data,e.detail.value));
    });
    this.colors=["drape_color","sheer_color"].map((key,i)=>{
      const label=document.createElement("label");
      label.innerHTML='<span></span><div class="row"><input type="color"><input type="text" spellcheck="false"></div>';
      const [swatch,field]=label.querySelectorAll("input");
      const save=value=>{
        const next={...this.c};
        if(value) next[key]=value; else delete next[key];
        this.emit(next);
      };
      swatch.onchange=()=>save(swatch.value);
      field.oninput=()=>field.setCustomValidity(!field.value.trim()||CSS.supports("color",field.value.trim())?"":this.invalid);
      field.onchange=()=>{if(field.reportValidity())save(field.value.trim())};
      root.querySelector(".colors").append(label);
      return {key,label,swatch,field,fallback:i?"#f7f8ef":"#637f92"};
    });
  }
  emit(config){
    this.setConfig(config);
    this.dispatchEvent(new CustomEvent("config-changed",{detail:{config},bubbles:true,composed:true}));
  }
  setConfig(config){this.c=config;this.render()}
  set hass(value){this.h=value;this.form.hass=value;this.render()}
  render(){
    if(!this.h||!this.c)return;
    const c=this.c,zh=this.h.language.startsWith("zh"),t=(en,cn)=>zh?cn:en;
    const attrs=this.h.states[c.mode_entity]?.attributes;
    const presets=attrs?.options||[];
    const signature=JSON.stringify([zh,c,presets]);
    if(signature===this.signature)return;
    this.signature=signature;
    this.labels={
      entity:t("Cover","窗帘实体"),layout:t("Curtain type","窗帘类型"),display:t("Display","显示方式"),
      mode_entity:t("Preset selector","模式选择器"),presets:t("Shortcuts (empty for automatic)","快捷模式（留空自动跟随）"),
      invert_tilt:t("Invert tilt","反转倾斜方向"),name:t("Name","名称"),icon:t("Icon","图标"),
      note:t("Footer note","底部说明"),language:t("Language","语言"),
      drape_color:t("Drape / night","布帘 / 夜帘"),sheer_color:t("Sheer / day","纱帘 / 日帘")
    };
    const select=opts=>({select:{mode:"dropdown",options:opts.map(([value,label])=>({value,label}))}});
    const schema=[], data={};
    const add=(name,selector,value=c[name],required=false)=>{
      schema.push({name,selector,required});
      data[name]=value;
    };
    add("entity",{entity:{domain:"cover"}},c.entity,true);
    add("layout",select([["pair",t("Center opening","双开布帘")],["sheer",t("Sheer","双开纱帘")],["dual",t("Day / night","日夜蜂巢帘")]]),c.layout||"pair",true);
    add("display",select([["plain",t("Popup","弹窗")],["mushroom",t("Mushroom popup","Mushroom 弹窗")],["inline",t("Inline","直接展示")]]),c.inline?"inline":c.mushroom?"mushroom":"plain",true);
    if(c.layout==="dual") add("invert_tilt",{boolean:{}},!!c.invert_tilt);
    add("mode_entity",{entity:{domain:"select"}});
    if(c.mode_entity) add("presets",{select:{multiple:true,custom_value:true,mode:"dropdown",options:[...new Set([...presets,...(c.presets||[])])]}});
    add("name",{text:{}});
    add("icon",{icon:{}});
    add("note",{text:{}});
    add("language",select([["zh","中文"],["en","English"]]));
    this.form.schema=schema;
    this.form.data=this.data=data;
    this.invalid=t("Enter a CSS color","请输入有效的 CSS 颜色");
    for(const {key,label,swatch,field,fallback} of this.colors){
      label.querySelector("span").textContent=this.labels[key];
      field.placeholder=t("Default","默认");
      field.setAttribute("aria-label",this.labels[key]+" CSS");
      swatch.setAttribute("aria-label",this.labels[key]);
      if(this.shadowRoot.activeElement!==field)field.value=c[key]||"";
      swatch.value=/^#[0-9a-f]{6}/i.test(c[key])?c[key].slice(0,7):fallback;
    }
  }
}

class CurtainControlCard extends HTMLElement {
  static getConfigElement(){return document.createElement(tag+"-editor")}
  constructor() {
    super();
    this.root = this.attachShadow({mode:"open"});
    this.$ = selector => this.root.querySelector(selector);
  }
  static getStubConfig(hass) {
    const entity = Object.keys(hass.states).find(id=>id.startsWith("cover.") &&
      valid(hass.states[id].attributes.current_position));
    return {entity:entity || "cover.example", layout:"pair"};
  }
  getCardSize(){return this.config?.inline ? 8 : this.child?.getCardSize?.() || 2}
  getGridOptions(){return this.config?.inline ? {columns:12,rows:"auto"} : {columns:6,rows:"auto"}}
  get hass(){return this._hass}
  set hass(value){
    this._hass=value;
    if(this.child)this.child.hass=value;
    if(this.config)this.sync();
  }
  disconnectedCallback(){this.cancel();this.dialog?.close();clearTimeout(this.timer)}
  connectedCallback(){if(this.config)this.sync()}
  setConfig(c) {
    if(!/^cover\.[a-z0-9_]+$/.test(c.entity))throw Error("Set entity to a cover.* entity");
    if(!["pair","sheer","dual"].includes(c.layout||"pair"))throw Error("Use pair, sheer or dual");
    if(c.mode_entity && !/^select\.[a-z0-9_]+$/.test(c.mode_entity))throw Error("Expected a select.* entity");
    if(c.presets && (!Array.isArray(c.presets)||c.presets.some(v=>typeof v!=="string")))throw Error("presets must be a list of option names");
    this.dialog?.close();
    clearTimeout(this.timer);
    this.config=c;
    this.child=this.drag=this.pending=null;
    this.dual=c.layout==="dual";
    this.tr=(en,zh)=> (c.language || this.hass?.language || navigator.language).startsWith("zh")?zh:en;
    const t=this.tr;
    this.root.innerHTML='<style>'+styles+'</style>'+(c.inline?'<ha-card>'+panel+'</ha-card>':
      '<div class="entry"></div><dialog aria-labelledby="title">'+panel+'</dialog>');
    this.dialog=this.$("dialog");
    this.pane=this.$(".window");
    this.pane.classList.add(this.dual?"dual":"pair");
    if(c.layout==="sheer")this.pane.classList.add("sheer");
    const palette={dark:["#3a5467","#637f92","#8297a5"],pale:["#f7f8efdc","#ffffff94","#cedbe0d9"]};
    for(const [name,colors] of Object.entries(palette)){
      const custom=name==="dark"?c.drape_color:c.sheer_color;
      const ok=custom&&CSS.supports("color",custom);
      colors.forEach((v,i)=>this.pane.style.setProperty("--"+name+"-"+"abc"[i],
        ok?["color-mix(in srgb, "+custom+" 82%, black)",custom,"color-mix(in srgb, "+custom+" 78%, white)"][i]:v));
    }
    const first=this.$(".start"),last=this.$(".end");
    this.grips=[first,last];
    const labels=this.dual?[t("Open","开启"),t("Shade","遮光")]:[t("Left panel","左帘开启度"),t("Right panel","右帘开启度")];
    this.grips.forEach((node,i)=>{
      node.setAttribute("aria-label",labels[i]);
      node.setAttribute("aria-orientation",this.dual?"vertical":"horizontal");
      if(this.dual)node.firstElementChild.textContent=labels[i];
      this.bind(node,this.dual?(i?"shade":"open"):(i?"right":"left"));
    });
    this.$(".hint").textContent=this.dual?t("Drag Open for height and Shade for the fabric mix","上下拖动「开启」调底杆，「遮光」调日夜比例"):t("Drag either handle out to open or in to close","拖动任意一侧，向外打开，向内合拢");
    this.$("footer span").textContent=c.note??(this.dual?t("Day / night shade","日夜蜂巢帘"):t("Center opening","双开帘"));
    this.$(".more").textContent=t("Details ↗","原生详情 ↗");
    this.$(".more").onclick=()=>{
      this.dialog?.close();
      this.dispatchEvent(new CustomEvent("hass-more-info",{detail:{entityId:c.entity},bubbles:true,composed:true}));
    };
    for(const [cls,label] of [["close",t("Close","全关")],["stop",t("Stop","停止")],["open",t("Open","全开")]]){
      const button=this.$("."+cls);
      button.textContent=label;
      button.onclick=()=>{this.cancel();this.send("cover",cls+"_cover",{entity_id:c.entity})};
    }
    if(this.dialog){
      const d=this.dialog;
      this.$(".x").setAttribute("aria-label",t("Dismiss","关闭弹窗"));
      this.$(".x").onclick=()=>d.close();
      d.onclose=()=>this.cancel();
      d.onclick=e=>{
        if(e.target!==d)return;
        const r=d.getBoundingClientRect();
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
      };
      this.entry(c);
    }else this.$(".x").remove();
    this.lastOptions=null;
    this.sync();
  }
  entry(c){
    const entry=this.$(".entry");
    entry.innerHTML='<ha-card><button class="launch"><ha-icon></ha-icon><strong></strong><span></span></button></ha-card>';
    this.$("ha-icon").icon=c.icon||(this.dual?"mdi:blinds":"mdi:curtains");
    this.$(".launch").onclick=()=>this.show();
    if(!c.mushroom)return;
    // Listen only to this card's child. No document-level listener or dashboard patch.
    customElements.whenDefined("mushroom-cover-card").then(()=>{
      if(this.config!==c)return;
      const child=document.createElement("mushroom-cover-card");
      const options=typeof c.mushroom==="object"?c.mushroom:{};
      child.setConfig({...options,type:"custom:mushroom-cover-card",entity:c.entity,
        ...(c.icon?{icon:c.icon}:{}),...(c.name?{name:c.name}:{}),
        tap_action:{action:"more-info"},hold_action:{action:"more-info"}});
      child.addEventListener("hass-more-info",e=>{
        if(e.detail?.entityId!==c.entity)return;
        this.show(); e.stopPropagation();
      });
      if(this.hass)child.hass=this.hass;
      this.child=child;entry.replaceChildren(child);
    }).catch(()=>{/* The plain launcher works even without Mushroom. */});
  }
  show(){this.sync();if(!this.dialog.open)this.dialog.showModal()}
  cancel(){
    this.drag=null;this.pending=null;clearTimeout(this.timer);
  }
  options(){
    const c=this.config, selector=this.hass.states[c.mode_entity];
    const rows=presetRows(c,selector,this.tr);
    const values=rows.map(([v])=>v);
    const key=JSON.stringify(rows);
    if(this.lastOptions!==key){
      this.lastOptions=key;
      const bar=this.$(".quick");
      bar.classList.toggle("has-hints",rows.some(([,hint])=>hint));
      bar.classList.toggle("five",rows.length===5);
      this.quick=rows.map(([v,hint])=>{
        const n=document.createElement("button");
        n.textContent=c.mode_entity?v:v+"%";
        if(hint){
          const detail=document.createElement("small");
          detail.textContent=hint;
          n.append(detail);
          n.setAttribute("aria-label",v+" · "+hint);
        }
        n.onclick=()=>c.mode_entity?this.send("select","select_option",{entity_id:c.mode_entity,option:v}):this.commit("open",v);
        return n;
      });
      this.$(".quick").replaceChildren(...this.quick);
    }
    this.quick.forEach((n,i)=>{
      n.disabled=!this.ok||!!(c.mode_entity&&(!selector?.attributes.options?.includes(values[i])||["unavailable","unknown"].includes(selector.state)));
      n.setAttribute("aria-pressed",this.ok&&!this.drag&&(c.mode_entity?selector?.state===values[i]:this.pos===values[i]));
    });
  }
  sync(){
    if(!this.hass||!this.config)return;
    const c=this.config,s=this.hass.states[c.entity],t=this.tr;
    const name=c.name||s?.attributes.friendly_name||c.entity;
    const open=s?.attributes.current_position, tilt=s?.attributes.current_tilt_position;
    const online=!!s&&!["unknown","unavailable"].includes(s.state);
    this.ok=online&&valid(open)&&(!this.dual||valid(tilt));
    if(this.$(".launch")){
      this.$(".launch strong").textContent=name;
      this.$(".launch span").textContent=this.ok?open+"%":"—";
    }
    if(!this.ok)this.cancel();
    if(this.drag)return;
    this.$("h2").textContent=name;
    const flags=s?.attributes.supported_features||0;
    this.$(".stop").disabled=!online||!(flags&8);
    this.$(".open").disabled=!online||!(flags&1);
    this.$(".close").disabled=!online||!(flags&2);
    this.pane.classList.toggle("muted",!this.ok);
    const msg=this.$(".warning");
    if(!this.ok)msg.textContent=t("Position unavailable","暂时无法读取帘位");
    else if(!this.wasOK)msg.textContent="";
    this.wasOK=this.ok;
    const shownTilt=this.dual&&valid(tilt)?(c.invert_tilt?100-tilt:tilt):0;
    if(this.pending&&(this.pending.kind==="shade"?shownTilt:open)===this.pending.value)this.pending=null;
    this.pos=this.ok?percent(open):0;this.shade=percent(shownTilt);
    if(this.pending)this[this.pending.kind==="shade"?"shade":"pos"]=this.pending.value;
    this.paint();
  }
  paint(){
    const t=this.tr;
    const stat=(cls,label,v)=>{
      const node=this.$(cls);
      if(!node.firstElementChild){node.textContent=label;node.append(document.createElement("b"))}
      node.firstElementChild.textContent=this.ok?v+"%":"—";
    };
    stat(".pos",t("Open","开启"),this.pos);
    if(this.dual)stat(".shade",t("Shade","遮光"),this.shade);
    else this.$(".shade").hidden=true;
    const {bottom,middle,side}=geometry(this.pos,this.shade);
    const bar=(i,x,y,v)=>{
      const node=this.grips[i];
      node.style.left=x+"%";node.style.top=y+"%";
      node.setAttribute("aria-valuenow",v);node.setAttribute("aria-valuetext",v+"%");
      node.setAttribute("aria-disabled",!this.ok||(this.dual&&i===1&&this.pos===100));
    };
    const a=this.$(".day"),b=this.$(".night");
    if(this.dual){
      a.style.height=middle+"%";b.style.top=middle+"%";b.style.height=(bottom-middle)+"%";
      bar(0,24,bottom,this.pos);bar(1,76,middle,this.shade);
    }else{
      a.style.width=b.style.width=side+"%";
      const offset=12*Math.max(0,1-this.pos/20);
      bar(0,side,50-offset,this.pos);bar(1,100-side,50+offset,this.pos);
    }
    this.options();
  }
  bind(node,kind){
    const value=()=>kind==="shade"?this.shade:this.pos;
    const blocked=()=>{
      if(!this.ok||this.drag)return true;
      if(kind==="shade"&&this.pos===100){
        this.$(".warning").textContent=this.tr("Lower the bottom rail first","请先下放底杆，再调整遮光度");
        return true;
      }
      return false;
    };
    node.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary||blocked())return;
      e.preventDefault();
      this.$(".warning").textContent="";
      node.setPointerCapture(e.pointerId);
      this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,initial:value(),rect:this.pane.getBoundingClientRect()};
    };
    node.onpointermove=e=>{
      const d=this.drag;
      if(!d||d.id!==e.pointerId)return;
      const next=dragValue(kind,d.initial,e.clientX-d.x,e.clientY-d.y,d.rect.width,d.rect.height,this.pos);
      if(value()===next)return;
      this[kind==="shade"?"shade":"pos"]=next;
      this.paint();
    };
    node.onpointerup=e=>{
      const d=this.drag;
      if(!d||d.id!==e.pointerId)return;
      this.drag=null;
      if(d.initial!==value())this.commit(kind,value());else this.sync();
    };
    node.onpointercancel=node.onlostpointercapture=e=>{
      if(!this.drag||this.drag.id!==e.pointerId)return;
      this.drag=null;this.sync();
    };
    node.onkeydown=e=>{
      const v=value(),step=kind==="left"?-5:5;
      const next={Home:0,End:100,ArrowLeft:v-step,ArrowRight:v+step,ArrowUp:v+5,ArrowDown:v-5}[e.key];
      if(next==null||blocked())return;
      e.preventDefault();e.stopPropagation();
      this.commit(kind,percent(next));
    };
  }
  commit(kind,value){
    if(!this.ok)return;
    this.pending={kind,value};
    clearTimeout(this.timer);
    this.timer=setTimeout(()=>{this.pending=null;this.sync()},3000);
    this[kind==="shade"?"shade":"pos"]=value;
    this.paint();
    this.send(...command(this.config.entity,kind,value,this.config.invert_tilt));
  }
  async send(domain,service,data){
    if(domain==="select"){this.cancel();this.sync()}
    this.$(".warning").textContent="";
    try{await this.hass.callService(domain,service,data)}
    catch{this.cancel();this.sync();this.$(".warning").textContent=this.tr("Could not send command","指令未成功，请检查设备")}
  }
}

if(!customElements.get(tag+"-editor"))customElements.define(tag+"-editor",CurtainControlEditor);
if(!customElements.get(tag)){
  customElements.define(tag,CurtainControlCard);
  window.customCards=window.customCards||[];
  window.customCards.push({type:tag,name:"Curtain Control Card",description:"Center-opening curtains and day/night shades",preview:true});
}
