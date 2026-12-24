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
 const loginLanding=await page.evaluate(()=>({settingsTabActive:document.querySelector('.tab[data-tab="settings"]')?.classList.contains('active'),settingsPanelActive:document.querySelector('#settings')?.classList.contains('active'),activeTabs:document.querySelectorAll('.tab[data-tab].active').length,activePanels:document.querySelectorAll('#app .panel.active').length,sectionLoginVisible:getComputedStyle(document.querySelector('#bajilUnitLoginOverlay')).display!=='none',resetFlagPreserved:!!db.users.find(x=>x.username==='الخلفية')?.passwordResetRequired}));
 if(loginLanding.settingsTabActive||loginLanding.settingsPanelActive||loginLanding.activeTabs!==0||loginLanding.activePanels!==0||loginLanding.sectionLoginVisible||!loginLanding.resetFlagPreserved)throw new Error('Login must leave every section closed until the user selects one: '+JSON.stringify(loginLanding));
 await page.locator('[data-tab="farmers"]').click();
 await page.locator('#bajilUnitLoginOverlay').waitFor({state:'visible',timeout:5000});
 await page.locator('#bajilUnitLoginUsername').fill('nayef');
 await page.locator('#bajilUnitLoginPassword').fill('nawafnayef');
 await page.locator('#bajilUnitLoginForm button[type="submit"]').click();
 await page.locator('#farmers').waitFor({state:'visible'});
 console.log('PASS: main login leaves all sections closed; a section opens only after the user selects it and supplies its password');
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
  const loginVisual=await page.evaluate(()=>{
   const card=document.querySelector('#login .loginbox'),user=document.querySelector('#login #loginUser'),pass=document.querySelector('#login #loginPass'),label=document.querySelector('#login label');
   if(!card||!user||!pass||!label)return null;
   const c=getComputedStyle(card),u=getComputedStyle(user),l=getComputedStyle(label);
   return {width:card.getBoundingClientRect().width,border:c.borderTopColor,borderWidth:c.borderTopWidth,inputHeight:user.getBoundingClientRect().height,inputBorder:getComputedStyle(user).borderTopColor,labelAlign:l.textAlign,inputsCentered:u.textAlign};
  });
  if(!loginVisual||loginVisual.width>302||loginVisual.inputHeight!==38||loginVisual.borderWidth!=='4px'||loginVisual.labelAlign!=='center'||loginVisual.inputsCentered!=='center'||loginVisual.border!=='rgb(23, 107, 58)')throw new Error('Main login preservation regression failed: '+JSON.stringify(loginVisual));
  console.log('PASS: main login preserved unchanged with its original green frame, field sizing and centered labels');
  const stockLabel=await page.locator('#agServices label').filter({hasText:'الصنف من المخزون'}).first().textContent();
  if(stockLabel.trim()!=='الصنف من المخزون')throw new Error('Agricultural services stock field label still contains optional deduction instructions: '+stockLabel);
  console.log('PASS: agricultural services stock field uses the concise label without the parenthetical instruction');
  const dueDateLabel=await page.locator('#agServices label').filter({hasText:'تاريخ الاستحقاق'}).first().textContent();
  if(dueDateLabel.trim()!=='تاريخ الاستحقاق')throw new Error('Services due-date label still contains instructional wording: '+dueDateLabel);
  await seedAdmin(page);
  const financialTabs=await page.evaluate(()=>['financialUnitMaster','finDirector','finAccountant'].map(id=>{
   const el=document.querySelector('#tabs .tab[data-tab="'+id+'"]');
   if(!el)return {id,missing:true};
   const css=getComputedStyle(el),r=el.getBoundingClientRect();
   const range=document.createRange();range.selectNodeContents(el);
   const lineRects=[...range.getClientRects()].filter(x=>x.width>0&&x.height>0);
   return {id,height:r.height,cssHeight:css.height,whiteSpace:css.whiteSpace,fontSize:css.fontSize,lineCount:lineRects.length,scrollHeight:el.scrollHeight,clientHeight:el.clientHeight};
  }));
  if(financialTabs.some(x=>x.missing||x.height!==40||x.cssHeight!=='40px'||x.whiteSpace!=='normal'||x.lineCount<1||x.lineCount>2||x.scrollHeight>x.clientHeight+1))throw new Error('Financial section titles do not fit inside their unchanged 40px rectangles: '+JSON.stringify(financialTabs));
  console.log('PASS: all three long financial section names wrap inside their existing 40px rectangles without clipping');

  await page.evaluate(()=>{
   const panel=document.querySelector('#app .panel.active');
   const wrap=document.createElement('div');wrap.className='tablewrap';
   const table=document.createElement('table');table.innerHTML='<thead><tr>'+Array.from({length:14},(_,i)=>'<th>حقل طويل رقم '+(i+1)+'</th>').join('')+'</tr></thead><tbody><tr>'+Array.from({length:14},(_,i)=>'<td>بيانات طويلة للاختبار '+(i+1)+'</td>').join('')+'</tr></tbody>';
   wrap.appendChild(table);panel.appendChild(wrap);
   window.print=()=>{};printAssociationSection();
  });
  const printVisual=await page.evaluate(()=>{
   const root=document.getElementById('bajil-section-print-root'),table=root?[...root.querySelectorAll('table')].find(t=>t.querySelector('td')):null,cell=table?.querySelector('td'),css=document.getElementById('bajil-section-print-style')?.textContent||'';
   return {root:!!root,a4WithoutForcedOrientation:/size:A4(?:!important)?;margin:0/.test(css)&&!/size:A4 landscape/.test(css),tableLayout:table?.style.getPropertyValue('table-layout'),fontSize:table?.style.getPropertyValue('font-size'),wrap:cell?.style.getPropertyValue('overflow-wrap'),repeatHeader:/table-header-group/.test(css)};
  });
  if(!printVisual.root||!printVisual.a4WithoutForcedOrientation||printVisual.tableLayout!=='fixed'||!printVisual.fontSize||printVisual.wrap!=='anywhere')throw new Error('A4 orientation-neutral print layout/wrapping check failed: '+JSON.stringify(printVisual));
  await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  console.log('PASS: section print uses selectable A4 orientation and 14-column tables fit by wrapping and adaptive font sizing');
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
   noLoginStatusText:[...document.querySelectorAll('[data-unit-tools]')].every(bar=>!bar.querySelector('[data-section-status]')&&!bar.textContent.includes('تم التحقق من دخول هذا القسم')&&!bar.textContent.includes('حالة القسم: تم تسجيل الدخول')),
   rowLayoutDetails:[...document.querySelectorAll('.tab[data-tab]')].filter(t=>!['users','settings'].includes(t.dataset.tab)).map(t=>{
    const bar=document.querySelector('[data-unit-tools="'+t.dataset.tab+'"]');
    const controls=bar?[...bar.children]:[],wrap=bar?getComputedStyle(bar).flexWrap:'missing',direction=bar?getComputedStyle(bar).flexDirection:'missing';
    const ok=!!bar&&controls.length===4&&wrap==='nowrap'&&direction==='row'&&controls.every((x,i)=>x.matches('[data-unit-credentials],[data-section-export],label.filebtn,[data-section-exit]')&&getComputedStyle(x).flexGrow===['1.75','0.85','0.95','0.65'][i]);
    return {id:t.dataset.tab,ok,childCount:controls.length,wrap,direction,flexGrow:controls.map(x=>getComputedStyle(x).flexGrow),barParent:bar?.parentElement?.id};
   }),
   farmersControlsInOneRow:(()=>{const bar=document.querySelector('[data-unit-tools="farmers"]'),controls=bar?[...bar.children]:[],rects=controls.map(x=>x.getBoundingClientRect());return !!bar&&controls.length===4&&rects.every(r=>r.width>0&&Math.abs(r.top-rects[0].top)<1)})(),
   controlsInOneRow:[...document.querySelectorAll('.tab[data-tab]')].filter(t=>!['users','settings'].includes(t.dataset.tab)).every(t=>{const bar=document.querySelector('[data-unit-tools="'+t.dataset.tab+'"]'),r=[...(bar?.children||[])].map(x=>x.getBoundingClientRect());return r.length===4&&r.every(x=>x.width>0&&Math.abs(x.top-r[0].top)<1)}),
   farmersExportControl:!!document.querySelector('[data-unit-tools="farmers"] [data-section-export="farmers"]'),
   mainLoginHidden:getComputedStyle(document.querySelector('#login')).display==='none',
   mainLoginPassword:document.querySelector('#loginPass').value,
   mainLoginPasswordForm:!!document.querySelector('#mainLoginPasswordForm'),
   settingsMainLoginForm:!!document.querySelector('#credentialsForm')
  }));
  if(ui.count!==42||ui.toolbars!==42||!ui.complete||!ui.restrictedSectionsClean||!ui.noLoginStatusText||ui.rowLayoutDetails.some(x=>!x.ok)||!ui.farmersControlsInOneRow||!ui.farmersExportControl||!ui.mainLoginHidden||ui.mainLoginPassword!==''||!ui.mainLoginPasswordForm||!ui.settingsMainLoginForm)throw new Error('Per-section controls are incomplete, status text remains, controls are not in one row, or main login changed: '+JSON.stringify(ui));
  console.log('PASS: section login-status messages are removed; all four department controls fit in one horizontal row; protected account settings and user permissions remain unchanged');
  const requestedStyleVisual=await page.evaluate(()=>{
   const bar=document.querySelector('[data-unit-tools="farmers"]');
   const credential=bar?.querySelector('[data-unit-credentials]');
   const exportButton=bar?.querySelector('[data-section-export]');
   const importLabel=bar?.querySelector('label.filebtn');
   const exitButton=bar?.querySelector('[data-section-exit]');
   const search=document.querySelector('#contracts input.search');
   const phoneImport=document.querySelector('#imports #smartFile');
   const color=el=>el?getComputedStyle(el).backgroundColor:'';
   const border=el=>el?getComputedStyle(el).borderTopColor:'';
   return {credential:color(credential),exportButton:color(exportButton),importLabel:color(importLabel),exitButton:color(exitButton),searchBorder:border(search),phoneImportBorder:border(phoneImport)};
  });
  if(requestedStyleVisual.credential!=='rgb(22, 131, 75)'||requestedStyleVisual.exportButton!=='rgb(22, 131, 75)'||requestedStyleVisual.importLabel!=='rgb(22, 131, 75)'||requestedStyleVisual.exitButton!=='rgb(217, 45, 53)'||requestedStyleVisual.searchBorder!=='rgb(37, 131, 75)'||requestedStyleVisual.phoneImportBorder!=='rgb(37, 131, 75)')throw new Error('Requested green/red controls or green field borders failed: '+JSON.stringify(requestedStyleVisual));
  console.log('PASS: department credential/export/import controls are green, exit is red, search fields and phone database import have green frames');
  const typography=await page.evaluate(()=>({body:getComputedStyle(document.querySelector('#app')).fontSize,table:getComputedStyle(document.querySelector('#farmers table')).fontSize,field:getComputedStyle(document.querySelector('#farmers input')).fontSize,label:getComputedStyle(document.querySelector('#farmers label')).fontSize}));
  if(typography.body!=='15px'||typography.table!=='13px'||typography.field!=='13px'||typography.label!=='13px')throw new Error('Application typography readability regression: '+JSON.stringify(typography));
  console.log('PASS: application text, table cells, form fields and labels use the clearer Arabic typography sizes');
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
  await page.evaluate(async()=>{
   await putStoredFile({id:'rollback-old-file',name:'old.txt',type:'text/plain',size:3,lastModified:1,data:new TextEncoder().encode('old').buffer});
   db.farmers=[{id:'ROLLBACK-OLD',name:'البيانات السابقة'}];
   save();
   const previousRaw=localStorage.getItem(DBKEY);
   const backupData={...db,farmers:[{id:'ROLLBACK-NEW',name:'بيانات النسخة'}]};
   const payload={format:'bajil-association-full-backup',version:2,createdAt:new Date().toISOString(),data:backupData,files:[{id:'rollback-new-file',name:'new.txt',type:'text/plain',size:3,lastModified:2,data:btoa('new')}]};
   const bundle={...payload,checksum:backupChecksum(JSON.stringify(payload))};
   const originalRenderAll=window.renderAll;
   window.renderAll=()=>{throw new Error('forced post-file-restore failure')};
   const file=new File([JSON.stringify(bundle)],'rollback-test.json',{type:'application/json'});
   await restore({target:{files:[file]}});
   window.renderAll=originalRenderAll;
   const stored=await getStoredFiles();
   const persisted=JSON.parse(localStorage.getItem(DBKEY)||'{}');
   if(db.farmers[0]?.id!=='ROLLBACK-OLD'||persisted.farmers?.[0]?.id!=='ROLLBACK-OLD')throw new Error('Restore failure did not roll back both in-memory and persisted database data');
   if(stored.length!==1||stored[0].id!=='rollback-old-file'||new TextDecoder().decode(stored[0].data)!=='old')throw new Error('Restore failure did not roll back the previous IndexedDB file set');
   if(localStorage.getItem(DBKEY)!==previousRaw)throw new Error('Restore failure changed the exact previous persisted database snapshot');
  });
  console.log('PASS: failed full-backup restore rolls back both database storage and IndexedDB attachments to the exact previous state');
  if(pageErrors.length)throw new Error('Browser JavaScript errors: '+pageErrors.join(' | '));
  console.log('PASS: no uncaught browser JavaScript errors during section Excel, import, lock, restore and main-login password tests');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
