const fs=require('node:fs'),assert=require('node:assert/strict');
function E(tag,attrs={},children=[]){
 const state={disabled:false,checked:false,hidden:false};
 const e={tag,attrs:{},style:{},children:[],listeners:{},value:'',parentNode:null,
  append(...nodes){for(const node of nodes){if(node==null)continue;if(node&&typeof node==='object'){if(node.parentNode)node.parentNode.removeChild(node);node.parentNode=this;}this.children.push(node);}},
  appendChild(node){this.append(node);return node;},
  removeChild(node){const i=this.children.indexOf(node);assert(i>=0);this.children.splice(i,1);if(node&&typeof node==='object')node.parentNode=null;return node;},
  replaceChild(node,old){const i=this.children.indexOf(old);assert(i>=0);if(node.parentNode)node.parentNode.removeChild(node);this.children[i]=node;old.parentNode=null;node.parentNode=this;return old;},
  replaceChildren(...nodes){for(const old of this.children)if(old&&typeof old==='object')old.parentNode=null;this.children=[];this.append(...nodes);},
  addEventListener(name,handler){this.listeners[name]=handler;},
  setAttribute(name,value){this.attrs[name]=String(value);if(Object.hasOwn(state,name))state[name]=true;if(name==='value')this.value=String(value);},
  removeAttribute(name){delete this.attrs[name];if(Object.hasOwn(state,name))state[name]=false;},
  querySelectorAll(selector){const matches=node=>selector==='input[type=radio]'?node.tag==='input'&&node.attrs.type==='radio':node.tag===selector;const result=[];function walk(node){for(const child of node.children)if(child&&typeof child==='object'){if(matches(child))result.push(child);walk(child);}}walk(this);return result;},
  querySelector(selector){return this.querySelectorAll(selector)[0]||null;},
 };
 for(const name of Object.keys(state))Object.defineProperty(e,name,{get(){return state[name];},set(value){state[name]=!!value;if(value)this.attrs[name]='';else delete this.attrs[name];}});
 Object.defineProperty(e,'firstElementChild',{get(){return this.children.find(child=>child&&typeof child==='object')||null;}});
 Object.defineProperty(e,'className',{get(){return this.attrs.class||'';},set(value){this.attrs.class=String(value);}});
 Object.defineProperty(e,'textContent',{get(){return this.children.map(child=>child&&typeof child==='object'?child.textContent:String(child)).join('');},set(value){this.replaceChildren(String(value));}});
 const classes=()=>new Set(e.className.split(/\s+/).filter(Boolean));
 e.classList={add(...names){const set=classes();names.forEach(name=>set.add(name));e.className=[...set].join(' ');},remove(...names){const set=classes();names.forEach(name=>set.delete(name));e.className=[...set].join(' ');},toggle(name,force){const set=classes(),on=force==null?!set.has(name):!!force;if(on)set.add(name);else set.delete(name);e.className=[...set].join(' ');return on;}};
 // Native LuCI E() calls setAttribute even for false: disabled="false"
 // is still disabled. Explicit property assignment must clear it afterwards.
 for(const [name,value]of Object.entries(attrs)){if(value==null)continue;if(typeof value==='function')e.addEventListener(name,value);else e.setAttribute(name,value);}
 e.append(...(Array.isArray(children)?children:[children]));return e;
}
const L={resource:s=>s,url:(...p)=>'/'+p.join('/')};
// Exercise the real shared settings helper contract, including label/input
// association, card children, metrics and password input reparenting.
const kit=Function('baseclass','iconKit','E','L',fs.readFileSync(__dirname+'/../payload/www/luci-static/resources/chester-ui/settings.js','utf8'))(
 {extend:o=>o},{render:()=>E('span',{class:'st-icon'})},E,L);
function load(name,s){const calls=[],source=fs.readFileSync(name==='wifiwan'&&process.argv[2]?process.argv[2]:__dirname+'/../payload/www/luci-static/resources/view/lettucepi/'+name+'.js','utf8');
 const page=Function('view','rpc','poll','ui','E','L','kit',source)({extend:o=>o},{declare:d=>async(...args)=>{calls.push({method:d.method,args});if(d.method==='status')return s;if(d.method==='configure')return {success:true,id:'testjob'};if(d.method==='scan')return {success:true,queued:true};return {success:true};}},{add(){}},{createHandlerFn:(ctx,fn)=>fn.bind(ctx)},E,L,kit);
 page.render(s);assert.equal(calls.length,0,'Rendering must not change settings or start tests');return {page,calls};}
(async()=>{
 const s={config:{enabled:true,radio:'radio1',ssid:'Example',security:'psk2',has_key:true},radios:[{name:'radio1',band:'5g',enabled:true,station_supported:true}],connection:{ready:true,address:'192.0.2.2'},association:{signal:-61,frequency:5500},job:null};
 assert.equal(E('input',{disabled:false}).disabled,true,'DOM fixture must match native disabled attribute presence');
 let {page:p,calls}=load('wifiwan',s);assert.equal(p.key.value,'');assert.equal(p.upstream.detail.textContent,'Connected');
 await p.scanNetworks();assert.equal(p.scanning,true);p.update({...s,scan_result:{phase:'completed',networks:[{ssid:'<img onerror=alert(1)>',security:'psk2',signal:-50,band:5,channel:36}]}});assert.equal(p.scanning,false);assert.equal(p.list.children.length,1);assert.equal(p.list.children[0].querySelector('strong').children[0],'<img onerror=alert(1)>','SSID must remain a literal text child');
 p.drawNetworks({networks:[
  {ssid:'WPA2 test',security:'psk2',signal:-30,band:5,channel:36},
  {ssid:'WPA3 test',security:'sae',signal:-35,band:5,channel:40},
  {ssid:'Open test',security:'none',signal:-40,band:2,channel:1},
  {ssid:'',security:'psk2',signal:-45,band:5,channel:44},
  {ssid:'Enterprise test',security:'unsupported',signal:-50,band:5,channel:48},
 ]});
 assert.equal(p.list.children.length,4,'Unnamed hidden networks must not appear as selectable scan rows');
 const radios=p.list.children.map(row=>row.querySelector('input[type=radio]'));
 assert.deepEqual(radios.map(radio=>radio.disabled),[false,false,false,true],'Only supported named networks should be selectable');
 for(const [index,ssid,security]of [[0,'WPA2 test','psk2'],[1,'WPA3 test','sae'],[2,'Open test','none']]){
  p.key.value='unsaved draft';p.hidden.checked=true;p.hiddenControl.hidden=false;p.enabled.checked=false;
  radios[index].checked=true;radios[index].listeners.change();
  assert.equal(p.ssid.value,ssid);assert.equal(p.security.value,security);assert.equal(p.enabled.checked,true);
  assert.equal(p.hidden.checked,false);assert.equal(p.hiddenControl.hidden,true);assert.equal(p.key.value,'');
 }
 assert.equal(calls.filter(call=>call.method==='configure').length,0,'Selecting a scan row must only update the draft');
 p.ssid.value='Example';p.security.value='psk2';p.key.value='example-test-password';await p.applySettings(false);let saved=calls.find(c=>c.method==='configure');assert.equal(saved.args[5],'example-test-password');assert.equal(p.key.value,'','Submitted password should be cleared');
 p.update({...s,job:{id:'testjob',phase:'waiting'}});await Promise.resolve();assert(calls.some(c=>c.method==='confirm'),'Reachable ready connection must be confirmed');
 p.update({...s,job:{id:'testjob',phase:'completed'}});assert.equal(p.busy,false);assert.equal(p.message.textContent,'WiFi as WAN settings saved.');
 const a={address:'192.168.10.1',snmp:{installed:true,enabled:false,username:'check',role:'monitor',provisioned:false},netconf:{installed:true,enabled:false,role:'monitor',provisioned:false},iperf:{installed:true,job:null,result:null},job:null};
 ({page:p,calls}=load('advanced',a));assert.equal(p.currentTab,'snmp');p.showTab('netconf');assert.equal(p.panels.netconf.style.display,'');assert.equal(p.panels.snmp.style.display,'none');p.showTab('iperf');assert.equal(p.tabs.iperf.attrs['aria-selected'],'true');
 p.snmpEnabled.checked=true;p.snmpUser.value='check';p.snmpRole.value='operator';p.auth.value='test-auth-password';p.privacy.value='test-private-password';await p.save('snmp');saved=calls.find(c=>c.method==='configure');assert.deepEqual(saved.args.slice(0,6),['snmp','1','check','operator','test-auth-password','test-private-password']);assert.equal(p.auth.value,'');assert.equal(p.privacy.value,'');
 p.update({...a,job:{phase:'completed'}});assert.equal(p.message.textContent,'Settings saved.');
 p.update({...a,iperf:{installed:true,job:{phase:'completed'},result:{end:{sum_sent:{bits_per_second:1e7},sum_received:{bits_per_second:9e6}}}}});assert.equal(p.result.textContent,'Sent: 10.00 Mbps\nReceived: 9.00 Mbps');
 console.log('PASS WiFiWAN/Advanced UI: native disabled attributes, supported scan selection, hidden rows omitted, no configure on selection, safe scan text, password clearing, confirmation, three tabs, provisioning and iperf results.');
})().catch(e=>{console.error(e);process.exitCode=1;});
