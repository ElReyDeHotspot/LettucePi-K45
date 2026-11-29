const fs=require('node:fs'),assert=require('node:assert/strict');
const root=__dirname+'/../payload/';
assert(fs.readFileSync(root+'usr/share/ucode/luci/template/header.ut','utf8').includes('chester-fw-apps-20261129'),'Repair must invalidate older app resource caches');
const source=fs.readFileSync(root+'www/luci-static/resources/view/chester-update/index.js','utf8');
const choose=new Function(source.slice(source.indexOf('function chooseRelease('),source.indexOf('function releaseNotes('))+'return chooseRelease;')();
const app={ok:true,release_verified:true,app_update:true,installed_bin:'20',latest_bin:'20',latest_app:1,update_available:true};
const full={ok:true,release_verified:true,installed_bin:'20',latest_bin:'22',latest_build:'202611290022',update_available:true};
assert.equal(choose(app,full).latest_bin,'22');
assert.equal(choose(app,full).app_update,false,'Full firmware takes precedence over an older app update');
assert.equal(choose(app,{...full,release_verified:false}).app_update,true,'Unverified firmware rejected');
assert.equal(choose(app,{...full,update_available:false}).app_update,true);
assert.equal(choose({...app,update_available:false},{ok:false}).ok,false,'Failed full check must not report current');
assert.equal(choose({ok:false},full).latest_bin,'22','A failed app check must not hide verified firmware');
const acl=JSON.parse(fs.readFileSync(root+'usr/share/rpcd/acl.d/luci-app-chester-update.json'))['luci-app-chester-update'];
assert.deepEqual(acl.read.file['/usr/sbin/chester-update firmware-status'],['exec']);
assert.deepEqual(acl.write.file['/usr/sbin/chester-update firmware-install *'],['exec']);
const progress=fs.readFileSync(root+'www/luci-static/resources/chester-ui/update-progress.js','utf8');
const Window=new Function('baseclass','rpc','poll',progress.slice(0,progress.indexOf('return baseclass.extend('))+'return Window;')({}, {}, {});
assert(progress.includes('kind:m.kind'),'Reload must preserve firmware/app selection');
async function run(){
 for(const kind of ['firmware','app']){
  const calls=[],ctx={model:{id:'a'.repeat(32),kind,issued:false},baseline:Promise.resolve(),persist(){},paint(){},io:{async exec(args){calls.push(args);return {code:0,stdout:'OK: queued'};}}};
  await Window.prototype.install.call(ctx);await Window.prototype.install.call(ctx);
  assert.deepEqual(calls,[[kind==='firmware'?'firmware-install':'install','a'.repeat(32)]]);
  assert(ctx.model.accepted);
 }
 console.log('PASS signed full/app selection, channel failure handling, exact ACLs, install routing and duplicate-request protection. Installs mocked.');
}
run().catch(error=>{console.error(error);process.exitCode=1;});
