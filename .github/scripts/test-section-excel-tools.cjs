'use strict';
const { chromium } = require('playwright');
const fs = require('fs');
const TEST_ADMIN_PASSWORD='Bajil-CI-Admin-2026';
const DBKEY='bajil_khalfiyah_v11';
async function seedAdmin(page){
 const credential=await page.evaluate(async password=>await createPasswordRecord(password),TEST_ADMIN_PASSWORD);
 await page.evaluate(({key,credential})=>{
  const data=JSON.parse(localStorage.getItem(key)||'{}');
  data.users=[{username:'الخلفية',role:'admin',active:true,passwordResetRequired:true,...credential}];
  localStorage.setItem(key,JSON.stringify(data));
 },{key:DBKEY,credential});
 await page.reload({waitUntil:'load'});
 await page.locator('#loginUser').fill('الخلفية');
 await page.locator('#loginPass').fill(TEST_ADMIN_PASSWORD);
 await page.locator('#loginSubmitButton').click();
 await page.locator('#app').waitFor({state:'visible',timeout:8000});
 const loginLanding=await page.evaluate(()=>({activeTabs:document.querySelectorAll('.tab.active[data-tab]').length,activePanels:document.querySelectorAll('.panel.active').length,resetFlagPreserved:!!db.users.find(x=>x.username==='الخلفية')?.passwordResetRequired}));
 if(loginLanding.activeTabs!==0||loginLanding.activePanels!==0||!loginLanding.resetFlagPreserved)throw new Error('Main login must open the neutral home view without selecting or opening any department: '+JSON.stringify(loginLanding));
 console.log('PASS: main login opens the home interface with no department selected and does not force entry to Farmers or another section');
 await page.locator('[data-tab="farmers"]').click();
 await page.locator('#bajilUnitLoginOverlay').waitFor({state:'visible',timeout:5000});
 await page.locator('#bajilUnitLoginUsername').fill('nayef');
 await page.locator('#bajilUnitLoginPassword').fill('nawafnayef');
 await page.locator('#bajilUnitLoginForm button[type="submit"]').click();
 await page.locator('#farmers').waitFor({state:'visible'});
 await page.locator('#bajilUnitLoginOverlay').waitFor({state:'hidden'});
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({acceptDownloads:true});
  const pageErrors=[];const consoleErrors=[];
  page.on('pageerror',e=>pageErrors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text())});
  page.on('dialog',d=>d.accept());
  await page.route('https://**',route=>route.abort());
  await page.setViewportSize({width:390,height:844});
  await page.goto('http://127.0.0.1:8765/index.html',{waitUntil:'load'});
  await seedAdmin(page);
  const ui=await page.evaluate(()=>({
   count:document.querySelectorAll('.tab[data-tab]').length,
   toolbars:document.querySelectorAll('[data-unit-tools]').length,
   complete:[...document.querySelectorAll('.tab[data-tab]')].every(t=>{
    const id=t.dataset.tab,bar=document.querySelector('[data-unit-tools="'+id+'"]');
    if(!bar)return false;
    if(['users','settings'].includes(id))return !bar.querySelector('[data-unit-credentials],[data-section-export],[data-section-exit],[data-section-import-file]')&&!!bar.querySelector(id==='users'?'#mainLoginPasswordForm':'#credentialsForm');
    return !!bar.querySelector('[data-unit-credentials="'+id+'"]')&&!!bar.querySelector('[data-section-export="'+id+'"]')&&!!bar.querySelector('[data-section-import-file="'+id+'"]')&&!!bar.querySelector('[data-section-exit="'+id+'"]');
   }),
   restrictedSectionsClean:['users','settings'].every(id=>{const bar=document.querySelector('[data-unit-tools="'+id+'"]');return !!bar&&!bar.querySelector('[data-unit-credentials]')&&!bar.querySelector('[data-section-export]')&&!bar.querySelector('[data-section-exit]')&&!!bar.querySelector(id==='users'?'#mainLoginPasswordForm':'#credentialsForm')&&!bar.querySelector('[data-section-import-file]')}),
   farmersExportControl:!!document.querySelector('[data-unit-tools="farmers"] [data-section-export="farmers"]'),
   mainLoginHidden:getComputedStyle(document.querySelector('#login')).display==='none',
   mainLoginPassword:document.querySelector('#loginPass').value,
   mainLoginPasswordForm:!!document.querySelector('#mainLoginPasswordForm'),
   settingsMainLoginForm:!!document.querySelector('#credentialsForm')
  }));
  if(ui.count!==42||ui.toolbars!==42||!ui.complete||!ui.restrictedSectionsClean||!ui.farmersExportControl||!ui.mainLoginHidden||ui.mainLoginPassword!==''||!ui.mainLoginPasswordForm||!ui.settingsMainLoginForm)throw new Error('Per-section controls are incomplete or main login changed: '+JSON.stringify(ui));
  console.log('PASS: account settings and user permissions have no section Excel export, password-change control, or section exit; all other sections retain their controls and main login is unchanged');
  await page.evaluate(()=>{
   db.farmers=[{id:'EX-F-001',name:'مزارع التصدير',village:'قرية الاختبار',phone:'777000001'}];
   db.crops=[{key:'KEEP-CROP-001',farmerId:'OLD-FARMER',type:'الذرة',area:3,seed:10,yield:100,season:'2026',date:'2026-12-09'}];
   save();
  });
  const [farmerDownload]=await Promise.all([
   page.waitForEvent('download'),
   page.locator('[data-section-export="farmers"]').click()
  ]);
  const farmerPath=await farmerDownload.path();
  if(!farmerPath||!fs.existsSync(farmerPath))throw new Error('Farmers Excel export did not create a downloadable file');
  await page.evaluate(()=>{
   db.farmers=[{id:'SHOULD-BE-RESTORED',name:'بيانات مؤقتة'}];
   db.crops=[{key:'KEEP-CROP-001',farmerId:'OLD-FARMER',type:'الذرة',area:3,seed:10,yield:100,season:'2026',date:'2026-12-09'}];
   save();
  });
  await page.locator('[data-section-import-file="farmers"]').setInputFiles(farmerPath);
  await page.waitForFunction(()=>db.farmers.length===1&&db.farmers[0].id==='EX-F-001',{timeout:8000});
  const farmerRestore=await page.evaluate(()=>({farmers:db.farmers.map(x=>x.id),crops:db.crops.map(x=>x.key)}));
  if(JSON.stringify(farmerRestore.farmers)!=='["EX-F-001"]'||JSON.stringify(farmerRestore.crops)!=='["KEEP-CROP-001"]')throw new Error('Farmers restore changed another section: '+JSON.stringify(farmerRestore));
  console.log('PASS: farmers Excel round-trip restores only farmers and leaves crop records untouched');
  await page.locator('[data-tab="crops"]').click();
  await page.locator('#bajilUnitLoginOverlay').waitFor({state:'visible'});
  await page.locator('#bajilUnitLoginUsername').fill('nayef');
  await page.locator('#bajilUnitLoginPassword').fill('nawafnayef');
  await page.locator('#bajilUnitLoginForm button[type="submit"]').click();
  await page.locator('#crops').waitFor({state:'visible'});
  const cropsBefore=await page.evaluate(()=>JSON.stringify(db.crops));
  await page.locator('[data-section-import-file="crops"]').setInputFiles(farmerPath);
  await page.waitForTimeout(300);
  const cropsAfter=await page.evaluate(()=>JSON.stringify(db.crops));
  if(cropsAfter!==cropsBefore)throw new Error('A farmers workbook was accepted by the crops section');
  console.log('PASS: a workbook exported for one section is rejected by another section without modifying its data');
  await page.locator('[data-tab="farmers"]').click();
  await page.locator('[data-section-exit="farmers"]').click();
  await page.waitForFunction(()=>document.getElementById('farmers').dataset.sectionLocked==='true');
  const locked=await page.evaluate(()=>({records:db.farmers.map(x=>x.id),hidden:getComputedStyle(document.querySelector('#farmers .formbox')).display==='none',toolbar:getComputedStyle(document.querySelector('[data-unit-tools="farmers"]')).display}));
  if(JSON.stringify(locked.records)!=='["EX-F-001"]'||!locked.hidden||locked.toolbar==='none')throw new Error('Section exit did not lock content while preserving data and controls: '+JSON.stringify(locked));
  await page.locator('[data-tab="farmers"]').click();
  await page.locator('#bajilUnitLoginOverlay').waitFor({state:'visible'});
  await page.locator('#bajilUnitLoginUsername').fill('nayef');
  await page.locator('#bajilUnitLoginPassword').fill('nawafnayef');
  await page.locator('#bajilUnitLoginForm button[type="submit"]').click();
  await page.locator('#farmers').waitFor({state:'visible'});
  const reopened=await page.evaluate(()=>({authorized:document.getElementById('farmers').dataset.sectionLocked!=='true',locked:document.getElementById('farmers').dataset.sectionLocked,records:db.farmers.map(x=>x.id)}));
  if(!reopened.authorized||reopened.locked||JSON.stringify(reopened.records)!=='["EX-F-001"]')throw new Error('Re-entering a section did not require and accept its password with data intact: '+JSON.stringify(reopened));
  console.log('PASS: exit clears only the section session, hides its data, and the next entry requires the section password while preserving records');
  await page.locator('[data-tab="unitAdmin"]').click();
  await page.locator('#bajilUnitLoginOverlay').waitFor({state:'visible'});
  await page.locator('#bajilUnitLoginUsername').fill('nayef');
  await page.locator('#bajilUnitLoginPassword').fill('nawafnayef');
  await page.locator('#bajilUnitLoginForm button[type="submit"]').click();
  await page.locator('#unitAdmin').waitFor({state:'visible'});
  await page.evaluate(()=>{
   db.departmentUnits.unitAdmin=[{transactionNo:'UNIT-EX-001',subject:'سجل الوحدة الأصلي',status:'مكتمل',createdAt:'2026-12-09T00:00:00.000Z'}];
   db.departmentUnits.unitPlanning=[{projectName:'يجب أن يبقى كما هو'}];
   save();
  });
  const [unitDownload]=await Promise.all([
   page.waitForEvent('download'),
   page.locator('[data-section-export="unitAdmin"]').click()
  ]);
  const unitPath=await unitDownload.path();
  if(!unitPath||!fs.existsSync(unitPath))throw new Error('Organizational unit Excel export failed');
  await page.evaluate(()=>{
   db.departmentUnits.unitAdmin=[{transactionNo:'UNIT-CHANGED',subject:'سجل مختلف'}];
   db.departmentUnits.unitPlanning=[{projectName:'بيانات أخرى لا تتغير'}];
   save();
  });
  await page.locator('[data-section-import-file="unitAdmin"]').setInputFiles(unitPath);
  await page.waitForFunction(()=>db.departmentUnits.unitAdmin?.[0]?.transactionNo==='UNIT-EX-001',{timeout:8000});
  const unitRestore=await page.evaluate(()=>({admin:db.departmentUnits.unitAdmin?.[0]?.transactionNo,planning:db.departmentUnits.unitPlanning?.[0]?.projectName}));
  if(unitRestore.admin!=='UNIT-EX-001'||unitRestore.planning!=='بيانات أخرى لا تتغير')throw new Error('Organizational unit restore affected another unit: '+JSON.stringify(unitRestore));
  console.log('PASS: organizational unit Excel restore is isolated to that unit and preserves other unit data');
  await page.locator('[data-tab="users"]').click();
  await page.locator('#bajilUnitLoginOverlay').waitFor({state:'visible'});
  await page.locator('#bajilUnitLoginUsername').fill('nayef');
  await page.locator('#bajilUnitLoginPassword').fill('nawafnayef');
  await page.locator('#bajilUnitLoginForm button[type="submit"]').click();
  await page.locator('#users').waitFor({state:'visible'});
  await page.locator('[data-main-login-password-toggle="users"]').click();
  const nextAdminPassword='Bajil-Main-Login-2026!';
  const oldAdminHash=await page.evaluate(()=>db.users.find(x=>x.username==='الخلفية')?.passwordHash||'');
  await page.locator('#mainLoginPasswordForm [name="oldPassword"]').fill(TEST_ADMIN_PASSWORD);
  await page.locator('#mainLoginPasswordForm [name="newPassword"]').fill(nextAdminPassword);
  await page.locator('#mainLoginPasswordForm [name="confirmPassword"]').fill(nextAdminPassword);
  await page.locator('#mainLoginPasswordForm button[type="submit"]').click();
  await page.waitForFunction(previousHash=>{const u=db.users.find(x=>x.username==='الخلفية');return !!u?.passwordHash&&u.passwordHash!==previousHash},oldAdminHash,{timeout:10000});
  const passwordRecordValid=await page.evaluate(async password=>{const u=db.users.find(x=>x.username==='الخلفية');return !!u&&await verifyUserPassword(u,password)},nextAdminPassword);
  if(!passwordRecordValid)throw new Error('Stored main-login password hash does not verify against the new password');
  const mainLoginChanged=await page.evaluate(()=>({username:currentUser.username,role:currentUser.role,hasHash:!!currentUser.passwordHash,hasPlaintext:typeof currentUser.password==='string'}));
  if(mainLoginChanged.username!=='الخلفية'||mainLoginChanged.role!=='admin'||!mainLoginChanged.hasHash||mainLoginChanged.hasPlaintext)throw new Error('Main login password change modified the wrong account or stored plaintext: '+JSON.stringify(mainLoginChanged));
  await page.evaluate(()=>window.logout());
  await page.locator('#login').waitFor({state:'visible'});
  await page.locator('#loginUser').fill('الخلفية');
  await page.locator('#loginPass').fill(nextAdminPassword);
  await page.locator('#loginSubmitButton').click();
  await page.locator('#app').waitFor({state:'visible',timeout:10000});
  await page.waitForFunction(()=>currentUser?.username==='الخلفية');
  console.log('PASS: new user-section fields update only the main administrator login using PBKDF2; the main login accepts the new password');
  if(pageErrors.length)throw new Error('Browser JavaScript errors: '+pageErrors.join(' | '));
  console.log('PASS: no uncaught browser JavaScript errors during section Excel, import, lock, restore and main-login password tests');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
