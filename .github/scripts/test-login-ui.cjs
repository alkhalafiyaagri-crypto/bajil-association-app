'use strict';
const { chromium } = require('playwright');
const fs = require('fs');
const source = fs.readFileSync('bajil_android_project/app/src/main/assets/index.html','utf8');
const TEST_ADMIN_PASSWORD='Bajil-CI-Admin-2026';
const DBKEY='bajil_khalfiyah_v11', OLDKEY='bajil_khalfiyah_v10';
async function seedPreviouslyConfiguredAdmin(page){
 const credential=await page.evaluate(async password=>await createPasswordRecord(password),TEST_ADMIN_PASSWORD);
 await page.evaluate(({key,credential})=>{
  const data=JSON.parse(localStorage.getItem(key)||'{}');
  data.users=[{username:'الخلفية',role:'admin',active:true,...credential}];
  localStorage.setItem(key,JSON.stringify(data));
 },{key:DBKEY,credential});
 await page.reload({waitUntil:'load'});
 await page.waitForTimeout(100);
 const direct=await page.evaluate(()=>({
  setupHidden:document.querySelector('#adminSetupBox')?.hidden===true,
  loginVisible:!document.querySelector('#loginFields')?.hidden,
  username:document.querySelector('#loginUser')?.value,
  password:document.querySelector('#loginPass')?.value
 }));
 if(!direct.setupHidden||!direct.loginVisible||direct.username||direct.password)
  throw new Error('Direct login must be shown with blank credential fields and no account-creation screen: '+JSON.stringify(direct));
 console.log('PASS: direct login is shown, account setup is hidden, and saved credentials are not exposed');
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();
  const pageErrors=[]; const consoleErrors=[];
  page.on('pageerror',e=>pageErrors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text());});
  await page.route('https://**',route=>route.abort());
  await page.setViewportSize({width:360,height:800});
  await page.addInitScript(()=>{window.__printCalls=0;window.print=()=>{window.__printCalls++}});
  await page.goto('http://127.0.0.1:8765/index.html',{waitUntil:'load'});
  await page.waitForTimeout(100);
  const loginFrame=await page.evaluate(()=>({top:document.querySelector('#login').getBoundingClientRect().top,height:document.querySelector('#login').getBoundingClientRect().height,viewport:innerHeight,padding:getComputedStyle(document.body).paddingTop,cardMargin:getComputedStyle(document.querySelector('#login .loginbox')).marginTop}));
  if(loginFrame.top!==0||loginFrame.height<loginFrame.viewport||loginFrame.padding!=='0px'||loginFrame.cardMargin!=='0px')throw new Error('Login screen still has an unwanted top gap: '+JSON.stringify(loginFrame));
  console.log('PASS: login green background fills the complete mobile viewport with zero top margin');
  const compactLogin=await page.evaluate(()=>{const box=document.querySelector('#login .loginbox'),labels=[...document.querySelectorAll('#loginFields label')],inputs=[...document.querySelectorAll('#loginFields input')];const b=box&&getComputedStyle(box),lb=labels.map(x=>getComputedStyle(x)),ins=inputs.map(x=>getComputedStyle(x));return{boxWidth:box?.getBoundingClientRect().width,boxBorder:b?.borderTopWidth,boxBorderColor:b?.borderTopColor,labelsCentered:lb.length===2&&lb.every(x=>x.textAlign==='center'),inputsSmall:ins.length===2&&ins.every(x=>parseFloat(x.width)<=210),inputsGreen:ins.length===2&&ins.every(x=>x.borderTopWidth==='2px'&&x.borderTopColor==='rgb(35, 131, 75)'),inputsCentered:ins.length===2&&ins.every(x=>x.textAlign==='center'),inputDetails:ins.map(x=>({width:x.width,borderTopWidth:x.borderTopWidth,borderTopColor:x.borderTopColor,borderLeftWidth:x.borderLeftWidth,borderLeftColor:x.borderLeftColor,textAlign:x.textAlign}))}});
  if(compactLogin.boxWidth>300||compactLogin.boxBorder!=='4px'||compactLogin.boxBorderColor!=='rgb(35, 131, 75)'||!compactLogin.labelsCentered||!compactLogin.inputsSmall||!compactLogin.inputsGreen||!compactLogin.inputsCentered)throw new Error('Compact green login design regression: '+JSON.stringify(compactLogin));
  console.log('PASS: compact green-framed login, centered labels and small green-bordered inputs verified');
  await seedPreviouslyConfiguredAdmin(page);
  await page.locator('#loginUser').fill('الخلفية');
  await page.locator('#loginPass').fill(TEST_ADMIN_PASSWORD);
  await page.locator('#loginSubmitButton').click();
  await page.waitForTimeout(700);
  const state=await page.evaluate(()=>({loginDisplay:getComputedStyle(document.querySelector('#login')).display,appDisplay:getComputedStyle(document.querySelector('#app')).display,error:document.querySelector('#loginError')?.textContent,loginType:typeof login,user:document.querySelector('#loginUser')?.value,passLength:document.querySelector('#loginPass')?.value.length}));
  if(state.appDisplay==='none'||state.loginDisplay!=='none')throw new Error('Real UI click did not complete login: '+JSON.stringify(state)+'; console='+consoleErrors.join(' | ')+'; pageErrors='+pageErrors.join(' | '));
  console.log('PASS: real rendered login button click opens the app with the previously configured administrator account');
  // Main login must land on the neutral home view. No department is selected or prompted automatically.
  const neutralLanding=await page.evaluate(()=>({activeTabs:document.querySelectorAll('.tab.active[data-tab]').length,activePanels:document.querySelectorAll('.panel.active').length}));
  if(neutralLanding.activeTabs!==0||neutralLanding.activePanels!==0)throw new Error('Main login automatically selected a department instead of showing the neutral home view: '+JSON.stringify(neutralLanding));
  console.log('PASS: main login opens the neutral home view without selecting or prompting for any department');
  // A department password prompt appears only after the user explicitly selects that department.
  await page.locator('[data-tab="farmers"]').click();
  await page.locator('#bajilUnitLoginOverlay').waitFor({state:'visible'});
  await page.locator('#bajilUnitLoginUsername').fill('nayef');
  await page.locator('#bajilUnitLoginPassword').fill('nawafnayef');
  await page.locator('#bajilUnitLoginForm button[type="submit"]').click();
  await page.locator('#farmers').waitFor({state:'visible'});
  await page.locator('#bajilUnitLoginOverlay').waitFor({state:'hidden'});
  if(!(await page.locator('[data-unit-tools="farmers"]').isVisible()))throw new Error('The default farmers section did not receive its own authenticated session');
  console.log('PASS: the default first section also requires its own independent login after the unchanged main login');
  const renamedLabels=await page.evaluate(()=>({accountingTab:document.querySelector('[data-tab="smartAccounting"]')?.textContent.trim(),accountingButton:[...document.querySelectorAll('#financialUnitMaster button')].find(b=>b.getAttribute('onclick')?.includes("goToFinTab('smartAccounting')"))?.textContent.trim(),accountingHeading:document.querySelector('#smartAccounting h2')?.textContent.trim(),filesTab:document.querySelector('[data-tab="files"]')?.textContent.trim(),filesHeading:document.querySelector('#files h2')?.textContent.trim()}));
  if(renamedLabels.accountingTab!=='النظام المحاسبي الآلي'||renamedLabels.accountingButton!=='النظام المحاسبي الآلي'||!renamedLabels.accountingHeading?.startsWith('النظام المحاسبي الآلي')||renamedLabels.filesTab!=='مركز الملفات والتوزيع الآلي'||renamedLabels.filesHeading!=='مركز الملفات والرفع والتوزيع الآلي'||Object.values(renamedLabels).some(v=>String(v||'').includes('الذكي')))throw new Error('Automatic system labels are not consistently updated: '+JSON.stringify(renamedLabels));
  console.log('PASS: accounting and file-distribution labels use الآلي consistently in navigation, shortcut and section headings');
  // Each organizational unit has an independent sub-login; changing one unit never changes another.
  await page.locator('[data-tab="unitAdmin"]').click();
  await page.locator('#bajilUnitLoginOverlay').waitFor({state:'visible'});
  await page.locator('#bajilUnitLoginUsername').fill('nayef');
  await page.locator('#bajilUnitLoginPassword').fill('incorrect-section-password');
  await page.locator('#bajilUnitLoginForm button[type="submit"]').click();
  await page.locator('#bajilUnitLoginError').waitFor({state:'visible'});
  if(await page.locator('#unitAdmin').isVisible())throw new Error('A department opened with an incorrect password');
  await page.locator('#bajilUnitLoginUsername').fill('nayef');
  await page.locator('#bajilUnitLoginPassword').fill('nawafnayef');
  await page.locator('#bajilUnitLoginForm button[type="submit"]').click();
  await page.locator('#unitAdmin').waitFor({state:'visible'});
  if(!(await page.locator('[data-unit-tools="unitAdmin"]').isVisible()))throw new Error('Authenticated department head cannot see department-only credential controls');
  await page.locator('[data-tab="unitPlanning"]').click();
  await page.locator('#bajilUnitLoginOverlay').waitFor({state:'visible'});
  await page.locator('#bajilUnitLoginUsername').fill('nayef');
  await page.locator('#bajilUnitLoginPassword').fill('nawafnayef');
  await page.locator('#bajilUnitLoginForm button[type="submit"]').click();
  await page.locator('#unitPlanning').waitFor({state:'visible'});
  await page.locator('[data-tab="unitAdmin"]').click();
  await page.locator('[data-unit-credentials="unitAdmin"]').click();
  await page.locator('#bajilUnitCredentialOverlay').waitFor({state:'visible'});
  await page.locator('#bajilUnitCurrentUsername').fill('nayef');
  await page.locator('#bajilUnitCurrentPassword').fill('nawafnayef');
  await page.locator('#bajilUnitNewUsername').fill('unit-admin-custom');
  await page.locator('#bajilUnitNewPassword').fill('Unit-Head-2026');
  await page.locator('#bajilUnitConfirmPassword').fill('Unit-Head-2026');
  await page.locator('#bajilUnitCredentialForm button[type="submit"]').click();
  await page.waitForFunction(()=>db.departmentCredentials?.unitAdmin?.username==='unit-admin-custom'&&!!db.departmentCredentials.unitAdmin.passwordHash&&!db.departmentCredentials.unitAdmin.password);
  const unitIsolation=await page.evaluate(()=>({admin:db.departmentCredentials.unitAdmin?.username,planning:db.departmentCredentials.unitPlanning||null,plain:db.departmentCredentials.unitAdmin?.password,hash:!!db.departmentCredentials.unitAdmin?.passwordHash,mainLoginUnchanged:getComputedStyle(document.querySelector('#login')).display==='none'&&document.querySelector('#loginUser')?.value==='الخلفية'&&document.querySelector('#loginPass')?.value===''}));
  if(unitIsolation.admin!=='unit-admin-custom'||unitIsolation.planning!==null||unitIsolation.plain!==undefined||!unitIsolation.hash||!unitIsolation.mainLoginUnchanged)throw new Error('Department credential change leaked across sections or affected the main login: '+JSON.stringify(unitIsolation));
  // Reload clears department sessions. The permanent default must still work after custom credentials are saved.
  await page.reload({waitUntil:'load'});await page.waitForTimeout(100);await seedPreviouslyConfiguredAdmin(page);
  await page.locator('#loginUser').fill('الخلفية');await page.locator('#loginPass').fill(TEST_ADMIN_PASSWORD);await page.locator('#loginSubmitButton').click();await page.locator('#app').waitFor({state:'visible',timeout:8000});await page.locator('#tabs .tab[data-tab="farmers"]').click();
  await page.locator('#bajilUnitLoginOverlay').waitFor({state:'visible'});await page.locator('#bajilUnitLoginUsername').fill('nayef');await page.locator('#bajilUnitLoginPassword').fill('nawafnayef');await page.locator('#bajilUnitLoginForm button[type="submit"]').click();await page.locator('#farmers').waitFor({state:'visible'});await page.locator('#bajilUnitLoginOverlay').waitFor({state:'hidden'});
  await page.locator('[data-tab="unitAdmin"]').click();await page.locator('#bajilUnitLoginOverlay').waitFor({state:'visible'});
  await page.locator('#bajilUnitLoginUsername').fill('nayef');await page.locator('#bajilUnitLoginPassword').fill('nawafnayef');await page.locator('#bajilUnitLoginForm button[type="submit"]').click();await page.locator('#unitAdmin').waitFor({state:'visible'});
  // Verify the replacement credential also works, independently of the permanent fallback.
  await page.reload({waitUntil:'load'});await page.waitForTimeout(100);await seedPreviouslyConfiguredAdmin(page);
  await page.locator('#loginUser').fill('الخلفية');await page.locator('#loginPass').fill(TEST_ADMIN_PASSWORD);await page.locator('#loginSubmitButton').click();await page.locator('#app').waitFor({state:'visible',timeout:8000});await page.locator('#tabs .tab[data-tab="farmers"]').click();
  await page.locator('#bajilUnitLoginOverlay').waitFor({state:'visible'});await page.locator('#bajilUnitLoginUsername').fill('nayef');await page.locator('#bajilUnitLoginPassword').fill('nawafnayef');await page.locator('#bajilUnitLoginForm button[type="submit"]').click();await page.locator('#farmers').waitFor({state:'visible'});await page.locator('#bajilUnitLoginOverlay').waitFor({state:'hidden'});
  await page.locator('[data-tab="unitAdmin"]').click();await page.locator('#bajilUnitLoginOverlay').waitFor({state:'visible'});
  await page.locator('#bajilUnitLoginUsername').fill('unit-admin-custom');await page.locator('#bajilUnitLoginPassword').fill('Unit-Head-2026');await page.locator('#bajilUnitLoginForm button[type="submit"]').click();await page.locator('#unitAdmin').waitFor({state:'visible'});
  console.log('PASS: department sessions are isolated; custom credentials are hashed and both permanent default and replacement credentials work without changing main login');
  // Re-login to clear all per-section sessions, then prove every top-level section (32 existing + 10 added units) is protected.
  await page.reload({waitUntil:'load'});await page.waitForTimeout(100);await seedPreviouslyConfiguredAdmin(page);
  await page.locator('#loginUser').fill('الخلفية');await page.locator('#loginPass').fill(TEST_ADMIN_PASSWORD);await page.locator('#loginSubmitButton').click();await page.locator('#app').waitFor({state:'visible',timeout:8000});await page.locator('#tabs .tab[data-tab="farmers"]').click();
  await page.locator('#bajilUnitLoginOverlay').waitFor({state:'visible'});
  await page.locator('#bajilUnitLoginUsername').fill('nayef');await page.locator('#bajilUnitLoginPassword').fill('nawafnayef');await page.locator('#bajilUnitLoginForm button[type="submit"]').click();await page.locator('#farmers').waitFor({state:'visible'});
  const allSectionIds=await page.locator('.tab[data-tab]').evaluateAll(tabs=>tabs.map(tab=>tab.dataset.tab));
  let checkedSections=['farmers'];
  for(const id of allSectionIds){
    if(id==='farmers')continue;
    await page.locator('[data-tab="'+id+'"]').click();
    await page.locator('#bajilUnitLoginOverlay').waitFor({state:'visible',timeout:5000});
    await page.locator('#bajilUnitLoginUsername').fill('nayef');
    await page.locator('#bajilUnitLoginPassword').fill('nawafnayef');
    await page.locator('#bajilUnitLoginForm button[type="submit"]').click();
    await page.locator('#'+id).waitFor({state:'visible',timeout:5000});
    const toolsVisible=await page.locator('[data-unit-tools="'+id+'"]').isVisible();
    const credentialControl=await page.locator('[data-unit-credentials="'+id+'"]').count();
    if(!toolsVisible)throw new Error('Missing section tools for '+id);
    if(['users','settings'].includes(id)?credentialControl!==0:credentialControl!==1)throw new Error('Section credential-change control does not match the restricted-section policy for '+id+': '+credentialControl);
    checkedSections.push(id);
  }
  if(checkedSections.length!==42)throw new Error('Expected 42 protected top-level sections, tested '+checkedSections.length+': '+checkedSections.join(','));
  console.log('PASS: all 42 top-level program sections independently require nayef/nawafnayef with credential-change controls hidden only in users/settings');
  // Exercise the shared landscape print document for every top-level section that contains a visible table.
  const printCoverage=[];
  for(const id of allSectionIds){
    await page.locator('[data-tab="'+id+'"]').click();
    const report=await page.evaluate(()=>{
      const panel=document.querySelector('#app .panel.active');
      const sourceTables=[...panel.querySelectorAll('table')].filter(t=>{const c=getComputedStyle(t);return c.display!=='none'&&c.visibility!=='hidden'&&t.getClientRects().length>0});
      if(!sourceTables.length)return{skip:true,sourceTables:0};
      const old=window.print;window.BajilAndroid=undefined;window.print=()=>{};
      const ok=printAssociationSection();
      const root=document.getElementById('bajil-section-print-root');
      const tables=[...(root?.querySelectorAll('table')||[])];
      window.dispatchEvent(new Event('beforeprint'));
      const result={ok,sourceTables:sourceTables.length,printTables:tables.length,logo:!!root?.querySelector('.bajil-print-logo img'),heading:!!root?.querySelector('.bajil-print-heading h1'),landscape:!!document.getElementById('bajil-section-print-style')?.textContent.includes('@page{size:A4 landscape;margin:0}'),tablesVisible:tables.length>0&&tables.every(t=>getComputedStyle(t).display==='table'&&getComputedStyle(t).visibility==='visible'),bodiesVisible:tables.every(t=>[...t.querySelectorAll('tbody')].every(b=>getComputedStyle(b).display==='table-row-group'&&getComputedStyle(b).visibility==='visible')),cellsVisible:tables.every(t=>[...t.querySelectorAll('th,td')].every(c=>getComputedStyle(c).display==='table-cell'&&getComputedStyle(c).visibility==='visible'))};
      window.dispatchEvent(new Event('afterprint'));window.print=old;return result;
    });
    if(!report.skip){if(!report.ok||!report.logo||!report.heading||!report.landscape||!report.tablesVisible||!report.bodiesVisible||!report.cellsVisible)throw new Error('Landscape print regression in section '+id+': '+JSON.stringify(report));printCoverage.push(id)}
  }
  if(!printCoverage.includes('farmers'))throw new Error('Farmer table was not included in all-section landscape print coverage');
  console.log('PASS: shared landscape print visibility, logo/header, table rows and cells verified across '+printCoverage.length+' sections: '+printCoverage.join(', '));
  // The generic section credential editor also works outside the ten organizational-unit panels.
  await page.locator('[data-tab="finance"]').click();
  await page.locator('[data-unit-credentials="finance"]').click();
  await page.locator('#bajilUnitCredentialOverlay').waitFor({state:'visible'});
  await page.locator('#bajilUnitCurrentUsername').fill('nayef');
  await page.locator('#bajilUnitCurrentPassword').fill('nawafnayef');
  await page.locator('#bajilUnitNewUsername').fill('finance-head-custom');
  await page.locator('#bajilUnitNewPassword').fill('Finance-Head-2026');
  await page.locator('#bajilUnitConfirmPassword').fill('Finance-Head-2026');
  await page.locator('#bajilUnitCredentialForm button[type="submit"]').click();
  await page.waitForFunction(()=>db.departmentCredentials?.finance?.username==='finance-head-custom'&&!!db.departmentCredentials.finance.passwordHash);
  const financeIsolation=await page.evaluate(()=>({finance:db.departmentCredentials.finance.username,adminUnit:db.departmentCredentials.unitAdmin.username,planning:db.departmentCredentials.unitPlanning||null,plain:db.departmentCredentials.finance.password}));
  if(financeIsolation.finance!=='finance-head-custom'||financeIsolation.adminUnit!=='unit-admin-custom'||financeIsolation.planning!==null||financeIsolation.plain!==undefined)throw new Error('Non-organizational section credentials were not isolated: '+JSON.stringify(financeIsolation));
  console.log('PASS: a standard finance section can change only its own credentials; other sections and the default fallback remain separate');
  await page.locator('[data-tab="followup"]').click();
  const followupSchema=await page.evaluate(()=>{const select=document.querySelector('#followupForm select[name="department"]');return{options:[...select.options].map(o=>({text:o.textContent.trim(),value:o.value})),nav:[...document.querySelectorAll('.tab[data-tab]')].map(b=>b.textContent.trim()),helper:document.querySelector('#followupForm .field small')?.textContent||''}});
  const expectedDepartments=['المزارعون','المحاصيل والتقارير','قسم المتابعة','الزراعة التعاقدية','القروض والتمويل','المخزون','بنك البذور','مركز الخدمات الزراعية','الثروة الحيوانية','العيادة البيطرية','تجميع وتسويق الألبان','الدواجن ومسلخ الدواجن','وحدة النحل وإنتاج العسل','وحدة الديزل والميكنة','الوحدة المالية (المركز المالي الشامل)','الوحدة المالية: قسم المدير المالي','وحدة التسويق بالجمعية','وحدة المبادرات المجتمعية','الهيئة الإدارية والوحدات'];
  if(JSON.stringify(followupSchema.options.map(o=>o.text))!==JSON.stringify(expectedDepartments)||followupSchema.options.some(o=>o.value!==o.text)||followupSchema.helper.trim()!=='')throw new Error('Follow-up linked-department selector does not contain the complete name-only section/unit list: '+JSON.stringify(followupSchema));
  await page.locator('#followupForm [name="department"]').selectOption('وحدة التسويق بالجمعية');
  await page.locator('#followupForm [name="subject"]').fill('متابعة اختبار القسم المرتبط');
  await page.locator('#followupForm [name="assignee"]').fill('اختبار Chromium');
  await page.locator('#followupForm [name="date"]').fill('2026-12-07');
  await page.locator('#followupForm button[type="submit"], #followupForm button:not([type])').click();
  await page.waitForFunction(()=>db.followup.some(x=>x.subject==='متابعة اختبار القسم المرتبط'&&x.department==='وحدة التسويق بالجمعية'));
  const followupRow=page.locator('#followupRows tr').filter({hasText:'متابعة اختبار القسم المرتبط'});
  if(!(await followupRow.innerText()).includes('وحدة التسويق بالجمعية'))throw new Error('Follow-up row did not retain the selected department name');
  const followupKey=await page.evaluate(()=>db.followup.find(x=>x.subject==='متابعة اختبار القسم المرتبط')?.key);
  await page.evaluate(k=>editFollowup(k),followupKey);
  if(await page.locator('#followupForm [name="department"]').inputValue()!=='وحدة التسويق بالجمعية')throw new Error('Editing a follow-up did not restore its selected department');
  await page.locator('#followupForm [name="subject"]').fill('متابعة اختبار القسم المرتبط بعد التعديل');
  await page.locator('#followupForm button[type="submit"], #followupForm button:not([type])').click();
  await page.waitForFunction(()=>db.followup.some(x=>x.subject==='متابعة اختبار القسم المرتبط بعد التعديل'));
  
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#followupRows tr').filter({hasText:'متابعة اختبار القسم المرتبط بعد التعديل'}).locator('button').filter({hasText:'حذف'}).click();
  await page.waitForFunction(()=>!db.followup.some(x=>x.subject.includes('متابعة اختبار القسم المرتبط')));
  console.log('PASS: follow-up lists all 19 allowed departments/units by name only and supports create, edit, search/list and delete without linking an individual record');

  const visual=await page.evaluate(()=>({background:getComputedStyle(document.body).backgroundColor,cards:document.querySelectorAll('.kpis>.kpi').length,border:getComputedStyle(document.querySelector('.kpis>.kpi')).borderTopColor,radius:getComputedStyle(document.querySelector('.kpis>.kpi')).borderTopLeftRadius}));
  if(visual.background!=='rgb(201, 241, 202)'||visual.cards<20||visual.border!=='rgb(33, 132, 71)'||parseFloat(visual.radius)<16)throw new Error('Vivid green background or rounded green KPI cards are missing: '+JSON.stringify(visual));
  console.log('PASS: vivid green system background and 20+ rounded green-outline KPI cards');
  const brand=await page.evaluate(()=>{const h=document.querySelector('body>header h1'),p=document.querySelector('body>header p'),logo=document.querySelector('body>header img');return {title:h?.textContent,subtitle:p?.textContent,titleAlign:getComputedStyle(h).textAlign,subtitleAlign:getComputedStyle(p).textAlign,logoWidth:logo?.getBoundingClientRect().width,logoHeight:logo?.getBoundingClientRect().height,greenWidth:document.querySelector('body>header .bajil-green-brand-box')?.getBoundingClientRect().width,greenHeight:document.querySelector('body>header .bajil-green-brand-box')?.getBoundingClientRect().height}});
  if(brand.title.includes('فرع عزلة الخلفية')||!brand.subtitle.includes('منظومة إدارة')||brand.titleAlign!=='center'||brand.subtitleAlign!=='center'||brand.logoWidth!==90||brand.logoHeight!==62||brand.greenHeight!==62||brand.greenWidth<90)throw new Error('Centered association header or preserved logo dimensions failed: '+JSON.stringify(brand));
  const printSource=await page.evaluate(()=>String(printHtml));
  if(!printSource.includes('bajil-print-brand')||!printSource.includes('شعار الجمعية')||!printSource.includes('A4 landscape'))throw new Error('Individual document print header does not include association logo and landscape page setup');
  console.log('PASS: centered association title/subtitle, preserved 86x58 logo content in 90x62 outer frame, and logo on individual printouts');
  await page.evaluate(()=>{db.farmers=[{id:'KEEP-CSV',name:'مزارع النسخة الاحتياطية'}]});
  await page.locator('[data-tab="files"]').click();
  await page.locator('#associationFiles').setInputFiles({name:'كشف المزارعين.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 test association file')});
  await page.locator('button[onclick="uploadAssociationFiles()"]').click();
  await page.waitForFunction(()=>document.querySelector('#fileUploadStatus')?.textContent.includes('تم حفظ 1'));
  const fileRow=page.locator('#associationFileRows tr').filter({hasText:'كشف المزارعين.pdf'});
  if(!(await fileRow.count()))throw new Error('Uploaded file was not classified and listed');
  if(!(await fileRow.innerText()).includes('المزارعون'))throw new Error('Smart file classifier did not route farmer document to the farmers section');
  console.log('PASS: file upload, IndexedDB storage and smart category distribution');
  await page.locator('#fileCategory').selectOption('farmers');
  await page.locator('#associationFiles').setInputFiles({name:'تقرير سنوي.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 manual category test')});
  await page.locator('button[onclick="uploadAssociationFiles()"]').click();
  await page.waitForFunction(()=>document.querySelector('#associationFileRows')?.innerText.includes('تقرير سنوي.pdf'));
  await page.locator('button[onclick="redistributeFiles()"]').click();
  const manualCategory=await page.evaluate(()=>db.fileLibrary.find(x=>x.name==='تقرير سنوي.pdf')?.category);
  if(manualCategory!=='farmers')throw new Error('Smart redistribution overwrote a manually assigned file category');
  console.log('PASS: smart redistribution preserves manually assigned categories');
  const fileDownloadPromise=page.waitForEvent('download');
  await fileRow.locator('button').filter({hasText:'تنزيل'}).click();
  const fileDownload=await fileDownloadPromise;
  if(fileDownload.suggestedFilename()!=='كشف المزارعين.pdf')throw new Error('Stored file download name mismatch');
  const backupPromise=page.waitForEvent('download');
  await page.locator('button[onclick="backup()"]').click();
  const backupDownload=await backupPromise;
  const backupPath='/tmp/bajil-full-backup-test.json';
  await backupDownload.saveAs(backupPath);
  const bundle=JSON.parse(fs.readFileSync(backupPath,'utf8'));
  if(bundle.format!=='bajil-association-full-backup'||!Array.isArray(bundle.files)||bundle.files.length!==2||bundle.data.farmers?.[0]?.id!=='KEEP-CSV')throw new Error('Full backup did not include complete database and all uploaded files');
  const checksumOk=await page.evaluate(b=>{const c={...b};delete c.checksum;return b.checksum===backupChecksum(JSON.stringify(c))},bundle);
  if(!checksumOk)throw new Error('Full backup checksum validation failed');
  console.log('PASS: full backup contains uploaded file and checksum validates');
  await fileRow.locator('button').filter({hasText:'حذف'}).click();
  await page.evaluate(async()=>{await putStoredFile({id:'STALE-ONLY',name:'stale.pdf',type:'application/pdf',size:3,lastModified:1,data:new TextEncoder().encode('old').buffer})});
  const restoreInput=page.locator('input[type="file"][onchange="restore(event)"]');
  page.once('dialog', dialog => dialog.accept());
  await restoreInput.setInputFiles(backupPath);
  await page.waitForFunction(()=>document.querySelector('#associationFileRows')?.innerText.includes('كشف المزارعين.pdf'));
  const restored=await page.evaluate(async()=>({farmer:db.farmers.find(x=>x.id==='KEEP-CSV')?.name,files:(await getStoredFiles()).map(x=>x.id)}));
  if(restored.farmer!=='مزارع النسخة الاحتياطية'||restored.files.length!==2||restored.files.includes('STALE-ONLY'))throw new Error('Full restore did not replace the complete data and file snapshot: '+JSON.stringify(restored));
  console.log('PASS: full restore restores database and files and removes stale files absent from backup');
  await page.locator('[data-tab="imports"]').click();
  await page.evaluate(()=>{db.farmers.push({id:'CSV-TEST-1',name:'مزارع اختبار CSV'})});
  await page.locator('#csvTarget').selectOption('farmers');
  const csvPromise=page.waitForEvent('download');
  await page.locator('button[onclick="exportCSVSelected()"]').click();
  const csvDownload=await csvPromise;
  if(!csvDownload.suggestedFilename().endsWith('.csv'))throw new Error('CSV export did not produce a CSV file');
  const csvPath='/tmp/bajil-export-test.csv';await csvDownload.saveAs(csvPath);
  if(!fs.readFileSync(csvPath,'utf8').includes('مزارع النسخة الاحتياطية'))throw new Error('CSV export content is missing the farmer record');
  console.log('PASS: section CSV export includes the expected Arabic data');
  await page.locator('#smartFile').setInputFiles({name:'farmers-import.csv',mimeType:'text/csv',buffer:Buffer.from('رقم العضوية,اسم المزارع,القرية,الهاتف\nCSV-IMPORTED,مزارع مستورد,الخلفية,777000001','utf8')});
  await page.locator('button[onclick="previewImport()"]').click();
  await page.locator('#importPreview button').filter({hasText:'اعتماد الاستيراد'}).click();
  await page.waitForFunction(()=>db.farmers.some(x=>x.id==='CSV-IMPORTED'));
  const csvLocality=await page.evaluate(()=>{const x=db.farmers.find(x=>x.id==='CSV-IMPORTED');return [x.isolation,x.district,x.governorate]});
  if(JSON.stringify(csvLocality)!==JSON.stringify(['الخلفية','باجل','الحديدة']))throw new Error('CSV import did not fill branch locality defaults: '+JSON.stringify(csvLocality));
  console.log('PASS: CSV import parses Arabic headers and fills missing branch locality fields');
  const xlsxBase64=await page.evaluate(()=>{const wb=XLSX.utils.book_new(),ws=XLSX.utils.aoa_to_sheet([['رقم العضوية\nMember ID','اسم المزارع\nFarmer Name','القرية\nVillage','العزلة\nIsolation','المديرية\nDistrict','المحافظة\nGovernorate','الهاتف\nPhone'],['XLSX-IMPORTED','مزارع Excel','قرية الاختبار','الخلفية','باجل','الحديدة','777000002']]);XLSX.utils.book_append_sheet(wb,ws,'بيانات تجريبية');return XLSX.write(wb,{bookType:'xlsx',type:'base64'})});
  await page.locator('#smartFile').setInputFiles({name:'farmers-import.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(xlsxBase64,'base64')});
  await page.locator('button[onclick="previewImport()"]').click();
  await page.locator('#importPreview button').filter({hasText:'اعتماد الاستيراد'}).click();
  await page.waitForFunction(()=>db.farmers.some(x=>x.id==='XLSX-IMPORTED'));
  const xlsxLocality=await page.evaluate(()=>{const x=db.farmers.find(x=>x.id==='XLSX-IMPORTED');return [x.isolation,x.district,x.governorate]});
  if(JSON.stringify(xlsxLocality)!==JSON.stringify(['الخلفية','باجل','الحديدة']))throw new Error('Excel import did not preserve the locality columns: '+JSON.stringify(xlsxLocality));
  console.log('PASS: Excel import preserves isolation, district and governorate columns');
  await page.evaluate(()=>{const store=db.departmentUnits||(db.departmentUnits={});for(const section of window.getBajilDepartmentExportData()){const row=Object.fromEntries(section.fields.map(field=>[field.key,'DEPT-EXPORT-'+field.key]));store[section.id]=[row]}});
  const excelPromise=page.waitForEvent('download');
  await page.locator('button[onclick="exportExcel()"]') .click();
  const excelDownload=await excelPromise,excelPath='/tmp/bajil-export-test.xlsx';await excelDownload.saveAs(excelPath);
  const excelBase64=fs.readFileSync(excelPath).toString('base64');
  const excelCheck=await page.evaluate(b64=>{const wb=XLSX.read(b64,{type:'base64'});const ws=wb.Sheets['المزارعون'];return{sheetNames:wb.SheetNames,rows:ws?XLSX.utils.sheet_to_json(ws,{defval:''}):[],headers:ws?XLSX.utils.sheet_to_json(ws,{header:1})[0]:[],expectedHeaders:getSectionExportColumns('farmers',db.farmers).map(k=>getSectionExportHeader('farmers',k))}},excelBase64);
  if(!excelCheck.sheetNames.includes('المزارعون')||JSON.stringify(excelCheck.headers)!==JSON.stringify(excelCheck.expectedHeaders)||!excelCheck.headers.every(x=>x.includes(' / '))||!excelCheck.rows.some(x=>x['رقم العضوية / Member ID']==='XLSX-IMPORTED'&&x['اسم المزارع / Farmer Name']==='مزارع Excel'&&!Object.keys(x).some(k=>k.includes('Farmer Name_1'))))throw new Error('Excel export workbook did not preserve sheet names and imported data: '+JSON.stringify(excelCheck));
  console.log('PASS: Excel export creates a readable multi-sheet workbook containing imported records');
  const departmentExcelCheck=await page.evaluate(b64=>{const wb=XLSX.read(b64,{type:'base64'}),sections=window.getBajilDepartmentExportData();return sections.map(section=>{const sheetName=section.name.slice(0,31),ws=wb.Sheets[sheetName],matrix=ws?XLSX.utils.sheet_to_json(ws,{header:1,defval:''}):[];const expected=section.fields.map(f=>f.arabic+' / '+f.english);return{id:section.id,name:sheetName,exists:!!ws,headers:matrix[0]||[],expected,keys:section.fields.map(f=>f.key),rows:matrix.slice(1)}})},excelBase64);
  if(departmentExcelCheck.length!==10||departmentExcelCheck.some(x=>!x.exists||JSON.stringify(x.headers)!==JSON.stringify(x.expected)||x.headers.some(h=>!String(h).includes(' / '))||x.rows.length!==1||x.rows[0].some((v,i)=>v!=='DEPT-EXPORT-'+x.keys[i])))throw new Error('Department-specific Excel sheets are missing, out of order, or lack bilingual headers: '+JSON.stringify(departmentExcelCheck.map(x=>({id:x.id,exists:x.exists,headerCount:x.headers.length,expectedCount:x.expected.length,rowCount:x.rows.length,firstHeader:x.headers[0]}))));
  console.log('PASS: all 10 organizational departments export as separate worksheets with every field in form order and Arabic/English headers');
  const invoicePrint=await page.evaluate(()=>{let calls=0;const originalPrint=window.print;window.print=()=>{calls++};printHtml('<h2>فاتورة اختبار V32</h2><p>إجمالي الفاتورة: 1250</p>','فاتورة اختبار');const root=document.getElementById('bajil-invoice-print-root'),style=document.getElementById('bajil-invoice-print-style');const result={calls,hasInvoice:root?.innerText.includes('فاتورة اختبار V32'),hasLogo:!!root?.querySelector('.bajil-print-brand img'),logoWidth:root?.querySelector('.bajil-print-brand img')?.style.width||getComputedStyle(root?.querySelector('.bajil-print-brand img')).width,landscape:style?.textContent.includes('@page{size:A4 landscape;margin:0}'),hideApp:style?.textContent.includes('body>*:not(#bajil-invoice-print-root)')};window.__closeBajilPrint?.();window.print=originalPrint;return result});
  if(invoicePrint.calls!==1||!invoicePrint.hasInvoice||!invoicePrint.hasLogo||!invoicePrint.landscape||!invoicePrint.hideApp)throw new Error('Invoice print preview/print routing failed: '+JSON.stringify(invoicePrint));
  console.log('PASS: invoice printing uses in-page print view with association logo, landscape A4 and no popup dependency');
  const cleanInvoice=await page.evaluate(()=>{let calls=0;const originalPrint=window.print;window.print=()=>{calls++};printHtml('<p>تعليمات أعلى الفاتورة يجب حذفها</p><section class="kpis"><div class="kpi">بطاقة مؤشرات لا تطبع</div></section><div class="notice">تنبيه أصفر لا يطبع</div><h2>بيانات الفاتورة المحفوظة</h2><p>اسم المزارع: مزارع الاختبار</p><table><tbody><tr><td>الكمية</td><td>25</td></tr></tbody></table>','فاتورة صفحة واحدة',{onePage:true,invoiceOnly:true});const root=document.getElementById('bajil-invoice-print-root'),content=root?.querySelector('.bajil-print-content');const result={calls,removedCards:!content?.querySelector('.kpis,.kpi'),invoiceOnly:root?.classList.contains('bajil-invoice-only'),keptFarmer:content?.innerText.includes('مزارع الاختبار'),keptTable:!!content?.querySelector('table'),onePage:root?.classList.contains('bajil-one-page'),zoom:content?.style.zoom,logo:!!root?.querySelector('.bajil-invoice-logo img'),logoFirst:root?.firstElementChild?.classList.contains('bajil-invoice-logo'),headingAfterLogo:root?.querySelector('.bajil-invoice-logo')?.nextElementSibling?.classList.contains('bajil-invoice-heading'),greenAfterHeading:root?.querySelector('.bajil-invoice-heading')?.nextElementSibling?.classList.contains('bajil-invoice-green-strip'),yellowNoticeRemoved:!content?.querySelector('.notice'),noPreLogoText:!content?.innerText.includes('تعليمات أعلى الفاتورة'),landscapeNoMargins:document.getElementById('bajil-invoice-print-style')?.textContent.includes('@page{size:A4 landscape;margin:0}')};window.__closeBajilPrint?.();window.print=originalPrint;return result});
  if(cleanInvoice.calls!==1||!cleanInvoice.removedCards||!cleanInvoice.invoiceOnly||!cleanInvoice.keptFarmer||!cleanInvoice.keptTable||!cleanInvoice.onePage||!cleanInvoice.zoom||!cleanInvoice.logo||!cleanInvoice.logoFirst||!cleanInvoice.headingAfterLogo||!cleanInvoice.greenAfterHeading||!cleanInvoice.yellowNoticeRemoved||!cleanInvoice.noPreLogoText||!cleanInvoice.landscapeNoMargins)throw new Error('Invoice KPI removal/one-page layout regression: '+JSON.stringify(cleanInvoice));
  console.log('PASS: invoice excludes KPI cards, preserves farmer and table data, retains logo, and enables one-page landscape layout');
  const onePageFit=await page.evaluate(()=>{const rows=Array.from({length:55},(_,i)=>'<tr><td>فاتورة صف '+i+'</td><td>مزارع اختبار '+i+'</td><td>كمية '+(i+1)+'</td><td>إجمالي '+((i+1)*125)+'</td></tr>').join('');window.print=()=>{};printHtml('<h2>فاتورة طويلة لاختبار صفحة واحدة</h2><table><thead><tr><th>البيان</th><th>المزارع</th><th>الكمية</th><th>الإجمالي</th></tr></thead><tbody>'+rows+'</tbody></table>','فاتورة طويلة',{onePage:true,invoiceOnly:true});const root=document.getElementById('bajil-invoice-print-root'),content=root?.querySelector('.bajil-print-content');const scale=Number(root?.dataset.printFitScale||0);const result={scale,contentZoom:Number(content?.style.zoom||0),headerHeight:root?.querySelector('.bajil-invoice-logo')?.getBoundingClientRect().height||0,rows:content?.querySelectorAll('tbody tr').length||0,landscape:document.getElementById('bajil-invoice-print-style')?.textContent.includes('@page{size:A4 landscape;margin:0}')};window.__closeBajilPrint?.();return result});
  if(!(onePageFit.scale>0&&onePageFit.scale<1)||Math.abs(onePageFit.contentZoom-onePageFit.scale)>.001||onePageFit.rows!==55||onePageFit.headerHeight<=0||!onePageFit.landscape)throw new Error('Long invoice did not scale all rows and header to one A4 landscape page: '+JSON.stringify(onePageFit));
  console.log('PASS: long invoice scales its full header and all 55 rows to fit one landscape A4 page without dropping data: '+JSON.stringify(onePageFit));
  const greenUi=await page.evaluate(()=>{const search=document.createElement('input');search.type='search';search.className='search';search.setAttribute('aria-label','اختبار حقل البحث');document.body.appendChild(search);const before=getComputedStyle(search);const css=[...document.querySelectorAll('style')].map(x=>x.textContent).join('').replace(/\\s/g,'');const focusRule=css.includes('input.search:focus,.search:focus{outline:none!important;border-color:#0b6b32!important;box-shadow:0 0 0 3px rgba(35,131,75,.20)!important}');const result={body:getComputedStyle(document.body).backgroundColor,borderWidth:before.borderTopWidth,borderColor:before.borderTopColor,focusRule};search.remove();return result});
  if(greenUi.body!=='rgb(201, 241, 202)'||greenUi.borderWidth!=='2px'||greenUi.borderColor!=='rgb(35, 131, 75)'||!greenUi.focusRule)throw new Error('Green system background/search field styling failed: '+JSON.stringify(greenUi));
  console.log('PASS: green system canvas and clear green search border/focus ring are applied');
  const normalReport=await page.evaluate(()=>{const originalPrint=window.print;window.print=()=>{};printHtml('<section class="kpis"><div class="kpi">بطاقات تقرير عادي يجب ألا تطبع</div></section><div class="summary-card">ملخص</div><p>محتوى التقرير</p>','تقرير عادي');const content=document.querySelector('#bajil-invoice-print-root .bajil-print-content');const result={cardsRemoved:!content?.querySelector('.kpis,.kpi,.summary-card'),reportKept:content?.innerText.includes('محتوى التقرير'),invoiceOnly:document.getElementById('bajil-invoice-print-root')?.classList.contains('bajil-invoice-only')};window.__closeBajilPrint?.();window.print=originalPrint;return result});
  if(!normalReport.cardsRemoved||!normalReport.reportKept||normalReport.invoiceOnly)throw new Error('Non-invoice report card exclusion failed: '+JSON.stringify(normalReport));
  console.log('PASS: dashboard/statistic cards are removed from all reports, not only invoices');
  const nativeInvoicePrint=await page.evaluate(()=>{let calls=0;window.BajilAndroid={printPage(){calls++}};window.alert=()=>{};printHtml('<h2>فاتورة Android</h2>','فاتورة Android');const result={nativeCalls:calls,visible:!!document.getElementById('bajil-invoice-print-root')};window.__closeBajilPrint?.();delete window.BajilAndroid;return result});
  if(nativeInvoicePrint.nativeCalls!==1||!nativeInvoicePrint.visible)throw new Error('Android invoice print did not route to the native print bridge: '+JSON.stringify(nativeInvoicePrint));
  console.log('PASS: invoice print action routes to Android native PrintManager when running in the APK');
  // Explicitly select the section before testing its section-specific print action; main login intentionally lands on a neutral home view.
  await page.locator('[data-tab="farmers"]').click();
  await page.locator('#farmers').waitFor({state:'visible'});
  // Exercise the Android-native route explicitly. The app correctly prefers BajilAndroid.printPage
  // inside the APK, so spying on window.print alone can miss a successful native print invocation.
  await page.evaluate(()=>{window.__printCalls=0;window.__sectionPrintPreviousBridge=window.BajilAndroid;window.BajilAndroid={printPage(){window.__printCalls++}}});
  await page.locator('#printAppButton').click();
  await page.waitForFunction(()=>window.__printCalls===1,{timeout:2500}).catch(()=>{});
  const printCalls=await page.evaluate(()=>{const calls=window.__printCalls;if(window.__sectionPrintPreviousBridge===undefined)delete window.BajilAndroid;else window.BajilAndroid=window.__sectionPrintPreviousBridge;delete window.__sectionPrintPreviousBridge;return calls});
  if(printCalls!==1)throw new Error('Print button did not invoke either the Android native print bridge or browser print handler');
  const sectionPrint=await page.evaluate(()=>{const root=document.getElementById('bajil-section-print-root');const logo=root?.querySelector('.bajil-print-logo');const heading=root?.querySelector('.bajil-print-heading');const brand=root?.querySelector('.bajil-print-brand');const content=root?.querySelector('.bajil-section-print-content');return{root:!!root,logoFirst:!!logo&&root.firstElementChild===logo,headingAfterLogo:!!logo&&logo.nextElementSibling===heading,brandAfterHeading:!!heading&&heading.nextElementSibling===brand,brandStatic:!!brand&&getComputedStyle(brand).position==='static',contentAfterBrand:!!brand&&brand.nextElementSibling===content,zeroTopGap:!!content&&getComputedStyle(content.querySelector('h2')).marginTop==='0px',pageSize:document.getElementById('bajil-section-print-style')?.textContent.includes('@page{size:A4 landscape;margin:0}')}});
  if(!sectionPrint.root||!sectionPrint.logoFirst||!sectionPrint.headingAfterLogo||!sectionPrint.brandAfterHeading||!sectionPrint.brandStatic||!sectionPrint.contentAfterBrand||!sectionPrint.zeroTopGap||!sectionPrint.pageSize)throw new Error('Section print must place centered logo, association heading, green strip and table content in order with zero page margins: '+JSON.stringify(sectionPrint));
  console.log('PASS: section print uses centered logo, association heading, green strip, immediate table content and zero page margins');
  await page.locator('[data-tab="farmers"]').click();
  const farmersLandscape=await page.evaluate(()=>{
    db.farmers=[{id:'PRINT-FARMER-001',name:'مزارع طباعة تجريبي أول',village:'الخلفية'},{id:'PRINT-FARMER-002',name:'مزارع طباعة تجريبي ثان',village:'باجل'}];
    renderFarmers();
    const previous=window.print;window.BajilAndroid=undefined;window.print=()=>{};
    const ok=printAssociationSection();
    const root=document.getElementById('bajil-section-print-root');
    const table=root?.querySelector('#farmerRows')?.closest('table');
    const body=root?.querySelector('#farmerRows');
    const rows=body?[...body.querySelectorAll('tr')]:[];
    const values=body?.innerText||'';
    const style=document.getElementById('bajil-section-print-style');
    const result={ok,table:!!table,rowCount:rows.length,first:values.includes('PRINT-FARMER-001'),second:values.includes('PRINT-FARMER-002'),forcedTableCss:!!style?.textContent.includes('tbody{display:table-row-group!important')};
    window.dispatchEvent(new Event('beforeprint'));
    const visible=!!table&&getComputedStyle(table).display==='table'&&getComputedStyle(body).display==='table-row-group'&&rows.every(row=>getComputedStyle(row).display==='table-row');
    result.visibleInPrint=visible;
    window.dispatchEvent(new Event('afterprint'));window.print=previous;
    return result;
  });
  if(!farmersLandscape.ok||!farmersLandscape.table||farmersLandscape.rowCount!==2||!farmersLandscape.first||!farmersLandscape.second||!farmersLandscape.forcedTableCss||!farmersLandscape.visibleInPrint)throw new Error('FARMERS LANDSCAPE PRINT REGRESSION: all farmer rows and table elements must remain visible in print media: '+JSON.stringify(farmersLandscape));
  console.log('PASS: landscape farmer print contains all live farmer rows and forces table visibility in print media');

  await page.locator('[data-tab="agServices"]').click();
  const serviceLedgerPrint=await page.evaluate(()=>{const source=document.querySelector('#agServices .notice');const originalPrint=window.print;window.print=()=>{};const result=printAssociationSection();const root=document.getElementById('bajil-section-print-root');const content=root?.querySelector('.bajil-section-print-content');const out={result,noticeRemoved:!content?.querySelector('.notice'),tableKept:!!content?.querySelector('#agServiceRows')||!!content?.querySelector('table'),sourceNoticePreserved:!!source&&source.isConnected};window.dispatchEvent(new Event('afterprint'));window.print=originalPrint;return out});
  if(!serviceLedgerPrint.result||!serviceLedgerPrint.noticeRemoved||!serviceLedgerPrint.tableKept||!serviceLedgerPrint.sourceNoticePreserved)throw new Error('Printed agricultural services ledger must omit the yellow notice while preserving its table and on-screen notice: '+JSON.stringify(serviceLedgerPrint));
  console.log('PASS: agricultural services print removes yellow notice only from print copy and preserves screen content');
  await page.locator('[data-tab="finance"]').click();
  const financePrint=await page.evaluate(()=>{const cards=Array.from(document.querySelectorAll('#app > .kpis'));const before=cards.map(el=>el.style.getPropertyValue('display'));const originalPrint=window.print;window.print=()=>{};const result=printAssociationSection();const root=document.getElementById('bajil-section-print-root');const clean=!!root&&!root.querySelector('.kpis,.kpi,.dashboard-card,.stat-card');const sourceCardsPreserved=cards.every((el,i)=>el.isConnected&&el.style.getPropertyValue('display')===before[i]);window.dispatchEvent(new Event('afterprint'));window.print=originalPrint;return{result,cardCount:cards.length,clean,sourceCardsPreserved,rootRemoved:!document.getElementById('bajil-section-print-root'),active:document.querySelector('#app .panel.active')?.id}});
  if(!financePrint.result||financePrint.active!=='finance'||financePrint.cardCount<1||!financePrint.clean||!financePrint.sourceCardsPreserved||!financePrint.rootRemoved)throw new Error('Finance print must exclude dashboard cards from print copy while preserving the original screen: '+JSON.stringify(financePrint));
  console.log('PASS: finance printing excludes dashboard cards from the print copy and preserves the original screen');
  await page.emulateMedia({media:'print'});
  const printState=await page.evaluate(()=>({active:getComputedStyle(document.querySelector('.panel.active')).display,inactive:getComputedStyle(document.querySelector('.panel:not(.active)')).display}));
  if(printState.active!=='block'||printState.inactive!=='none')throw new Error('Print mode does not isolate the active panel: '+JSON.stringify(printState));
  await page.emulateMedia({media:'screen'});
  console.log('PASS: print mode shows only the active section');
  const enter=await browser.newPage();
  await enter.route('https://**',route=>route.abort());
  await enter.goto('http://127.0.0.1:8765/index.html',{waitUntil:'load'});
  await enter.waitForTimeout(100);
  await seedPreviouslyConfiguredAdmin(enter);
  await enter.locator('#loginUser').fill('الخلفية');
  await enter.locator('#loginPass').fill(TEST_ADMIN_PASSWORD);
  await enter.locator('#loginPass').press('Enter');
  await enter.locator('#app').waitFor({state:'visible',timeout:8000});
  console.log('PASS: real Enter key submits the login form');
  const legacy=await browser.newPage();
  await legacy.route('https://**',route=>route.abort());
  await legacy.addInitScript(({DBKEY,OLDKEY})=>{
   localStorage.setItem(DBKEY,'{corrupt-json');
   localStorage.setItem(OLDKEY,JSON.stringify({farmers:[{id:'KEEP-001',name:'preserved farmer'}],users:[{username:'الخلفية',password:'old-pass',role:'admin',active:true}]}));
  },{DBKEY,OLDKEY});
  await legacy.goto('http://127.0.0.1:8765/index.html',{waitUntil:'load'});
  await legacy.waitForTimeout(100);
  await legacy.locator('#loginUser').fill('الخلفية');
  await legacy.locator('#loginPass').fill('old-pass');
  await legacy.locator('#loginSubmitButton').click();
  await legacy.locator('#app').waitFor({state:'visible',timeout:8000});
  const saved=await legacy.evaluate(key=>JSON.parse(localStorage.getItem(key)),DBKEY);
  if(!saved.farmers||saved.farmers[0]?.id!=='KEEP-001')throw new Error('Legacy farmer record was not preserved after corrupted current database');
  if(!saved.users?.[0]?.passwordHash||saved.users?.[0]?.password!==undefined)throw new Error('Legacy plaintext password was not migrated to a salted PBKDF2 hash');
  console.log('PASS: corrupted current storage falls back to legacy farmer records and migrates plaintext passwords to PBKDF2 hashes');
  await page.locator('[data-tab="users"]').click();
  await page.locator('#userForm [name="username"]').fill('staff-privacy-test');
  await page.locator('#userForm [name="password"]').fill('Temporary-Staff-42');
  await page.locator('#userForm [name="role"]').selectOption('staff');
  await page.locator('#userForm [name="active"]').selectOption('true');
  await page.locator('#userForm button[type="submit"], #userForm button:not([type])').click();
  await page.waitForFunction(()=>db.users.some(x=>x.username==='staff-privacy-test'&&x.passwordHash&&!x.password));
  const editPrivacy=await page.evaluate(()=>{editUser('staff-privacy-test');return{username:document.querySelector('#userForm [name="username"]').value,password:document.querySelector('#userForm [name="password"]').value,old:document.querySelector('#userForm [name="oldUsername"]').value}});
  if(editPrivacy.username!==''||editPrivacy.password!==''||editPrivacy.old!=='staff-privacy-test')throw new Error('Editing an account exposed stored username/password: '+JSON.stringify(editPrivacy));
  await page.locator('#userForm button[type="submit"], #userForm button:not([type])').click();
  const preserved=await page.evaluate(()=>{const u=db.users.find(x=>x.username==='staff-privacy-test');return{hash:u?.passwordHash,plain:u?.password}});
  if(!preserved.hash||preserved.plain!==undefined)throw new Error('Saving account details without a new password did not preserve the protected credential');
  console.log('PASS: account edit never pre-fills stored username/password and blank password leaves the saved password unchanged');
  await page.evaluate(()=>logout());
  await page.locator('#loginUser').fill('staff-privacy-test');
  await page.locator('#loginPass').fill('Temporary-Staff-42');
  await page.locator('#loginSubmitButton').click();
  await page.locator('#app').waitFor({state:'visible',timeout:8000});await page.locator('#tabs .tab[data-tab="farmers"]').click();
  await page.locator('#bajilUnitLoginOverlay').waitFor({state:'visible'});await page.locator('#bajilUnitLoginUsername').fill('nayef');await page.locator('#bajilUnitLoginPassword').fill('nawafnayef');await page.locator('#bajilUnitLoginForm button[type="submit"]').click();await page.locator('#farmers').waitFor({state:'visible'});await page.locator('#bajilUnitLoginOverlay').waitFor({state:'hidden'});
  const staffAccess=await page.evaluate(()=>{const hidden=id=>document.querySelector('[data-tab="'+id+'"]')?.classList.contains('hidden');return{usersTabHidden:hidden('users'),importsTabHidden:hidden('imports'),auditTabHidden:hidden('auditLog'),settingsTabHidden:hidden('settings'),settingsPanelHidden:document.querySelector('#settings')?.classList.contains('hidden'),userPanelHidden:document.querySelector('#users')?.classList.contains('hidden'),drivePanelHidden:document.querySelector('#drivePanel')?.classList.contains('hidden'),filesTabHidden:hidden('files'),filePickerDisabled:document.querySelector('#associationFiles')?.disabled,farmerFormHidden:document.querySelector('#farmerForm')?.classList.contains('hidden'),printButtonExists:!!document.querySelector('#printAppButton'),passwordInputs:document.querySelectorAll('#settings input[type=password]').length}});
  if(!staffAccess.usersTabHidden||!staffAccess.auditTabHidden||!staffAccess.userPanelHidden||staffAccess.importsTabHidden||!staffAccess.settingsTabHidden||!staffAccess.settingsPanelHidden||!staffAccess.drivePanelHidden||staffAccess.filesTabHidden||staffAccess.filePickerDisabled||staffAccess.farmerFormHidden||!staffAccess.printButtonExists||staffAccess.passwordInputs!==3)throw new Error('Data-entry role permission matrix failed: '+JSON.stringify(staffAccess));
  const ownSettings=await page.locator('#credentialsForm').isVisible();
  if(ownSettings)throw new Error('Data-entry role can still view account credential settings');
  const deniedSettings=await page.evaluate(()=>{const before=db.users.find(x=>x.username==='staff-privacy-test')?.passwordHash;let prevented=false,alertText='';const oldAlert=window.alert;window.alert=m=>alertText=String(m);document.querySelector('#credentialsForm').onsubmit({preventDefault(){prevented=true}});window.alert=oldAlert;return{before,after:db.users.find(x=>x.username==='staff-privacy-test')?.passwordHash,prevented,alertText}});
  if(!deniedSettings.prevented||deniedSettings.before!==deniedSettings.after||!deniedSettings.alertText.includes('مدير النظام'))throw new Error('Data-entry credential change was not blocked: '+JSON.stringify(deniedSettings));
  console.log('PASS: data-entry staff cannot open or submit account credential changes');
  await page.locator('[data-tab="imports"]').click();await page.locator('#bajilUnitLoginOverlay').waitFor({state:'visible'});await page.locator('#bajilUnitLoginUsername').fill('nayef');await page.locator('#bajilUnitLoginPassword').fill('nawafnayef');await page.locator('#bajilUnitLoginForm button[type="submit"]').click();await page.locator('#imports').waitFor({state:'visible'});await page.locator('#bajilUnitLoginOverlay').waitFor({state:'hidden'});
  await page.locator('#smartFile').setInputFiles({name:'staff-import.csv',mimeType:'text/csv',buffer:Buffer.from('رقم العضوية,اسم المزارع,القرية\nSTAFF-IMPORT,مزارع مدخل,الخلفية','utf8')});
  await page.locator('button[onclick="previewImport()"]').click();
  await page.locator('#importPreview button').filter({hasText:'اعتماد الاستيراد'}).click();
  await page.waitForFunction(()=>db.farmers.some(x=>x.id==='STAFF-IMPORT'));
  console.log('PASS: data-entry staff can import CSV records; user administration and admin-only Drive settings remain hidden');
  await page.locator('[data-tab="files"]').click();await page.locator('#bajilUnitLoginOverlay').waitFor({state:'visible'});await page.locator('#bajilUnitLoginUsername').fill('nayef');await page.locator('#bajilUnitLoginPassword').fill('nawafnayef');await page.locator('#bajilUnitLoginForm button[type="submit"]').click();await page.locator('#files').waitFor({state:'visible'});await page.locator('#bajilUnitLoginOverlay').waitFor({state:'hidden'});
  const uploadVisible=await page.locator('#associationFiles').isVisible();
  if(!uploadVisible)throw new Error('Data-entry staff cannot access the file upload center');
  const staffPrint=await page.evaluate(()=>{let calls=0;const original=window.print;window.print=()=>calls++;const ok=printAssociationSection();window.print=original;return{ok,calls}});
  if(!staffPrint.ok||staffPrint.calls!==1)throw new Error('Data-entry staff cannot invoke printing: '+JSON.stringify(staffPrint));
  console.log('PASS: data-entry staff can edit records, upload files and print while user permissions remain inaccessible');

  const enterSection=async id=>{await page.locator('[data-tab="'+id+'"]').click();await page.locator('#bajilUnitLoginOverlay').waitFor({state:'visible'});await page.locator('#bajilUnitLoginUsername').fill('nayef');await page.locator('#bajilUnitLoginPassword').fill('nawafnayef');await page.locator('#bajilUnitLoginForm button[type="submit"]').click();await page.locator('#'+id).waitFor({state:'visible'});await page.locator('#bajilUnitLoginOverlay').waitFor({state:'hidden'});};
  const fillUnitForm=async(form,values)=>{for(const [name,value] of Object.entries(values))await page.locator('#'+form+' [name="'+name+'"]').fill(String(value));};
  await enterSection('marketingUnit');
  await fillUnitForm('marketingForm',{itemDesc:'V38 test sesame',buyerName:'V38 test buyer',qty:'3',sellPrice:'120',costAndExpense:'20',date:'2026-12-07',notes:'Chromium test'});
  await page.locator('#marketingForm button[type="submit"], #marketingForm button:not([type])').click();
  await page.waitForFunction(()=>db.marketingOps.some(x=>x.itemDesc==='V38 test sesame'&&x.saleTotal===360));
  console.log('PASS: V38 marketing unit creates sales records and calculates gross sales and net margin');
  await enterSection('initiativesUnit');
  await fillUnitForm('initiativeForm',{title:'V38 community initiative test',location:'الخلفية',coordinator:'Chromium tester',beneficiaries:'12',budget:'500',spentAmount:'100',startDate:'2026-12-07',notes:'Chromium test'});
  await page.locator('#initiativeForm button[type="submit"], #initiativeForm button:not([type])').click();
  await page.waitForFunction(()=>db.communityInitiatives.some(x=>x.title==='V38 community initiative test'&&x.beneficiaries===12));
  console.log('PASS: V38 community initiatives unit stores beneficiary, budget and spending data');
  await enterSection('financialUnitMaster');
  await fillUnitForm('masterFinQuickForm',{amount:'75',date:'2026-12-07',directorName:'V38 financial director',desc:'V38 finance integration test'});
  await page.locator('#masterFinQuickForm button[type="submit"], #masterFinQuickForm button:not([type])').click();
  await page.waitForFunction(()=>db.finDirectorOrders.some(x=>x.notes==='V38 finance integration test')&&db.finance.some(x=>x.amount===75));
  console.log('PASS: V38 master financial unit posts approved entries into the existing finance and journal workflow');
  await enterSection('finDirector');
  await fillUnitForm('finDirectorForm',{directorName:'V38 director',accountantName:'V38 accountant',amount:'45',date:'2026-12-07',notes:'V38 director approval test'});
  await page.locator('#finDirectorForm button[type="submit"], #finDirectorForm button:not([type])').click();
  await page.waitForFunction(()=>db.finDirectorOrders.some(x=>x.notes==='V38 director approval test'));
  console.log('PASS: V38 finance director section records approvals');
  await enterSection('finAccountant');
  await fillUnitForm('finAccountantForm',{accountantName:'V38 accountant',debitAcc:'الصندوق',creditAcc:'الإيرادات',amount:'25',date:'2026-12-07',notes:'V38 accountant entry test'});
  await page.locator('#finAccountantForm button[type="submit"], #finAccountantForm button:not([type])').click();
  await page.waitForFunction(()=>db.finAccountantEntries.some(x=>x.notes==='V38 accountant entry test'));
  console.log('PASS: V38 finance accountant section records ledger entries');
  await enterSection('smartAccounting');
  const smartVisible=await page.locator('#smartAccounting').isVisible();
  if(!smartVisible||!(await page.evaluate(()=>typeof window.runSmartAccountingEngine==='function')))throw new Error('V38 smart accounting panel is not available');
  console.log('PASS: V38 smart accounting panel is accessible from the application navigation');

  const exportCheck=await page.evaluate(()=>{
    const form=[...document.querySelectorAll('#marketingForm input[name],#marketingForm select[name],#marketingForm textarea[name]')].filter(x=>!['hidden','submit','button','reset'].includes(String(x.type||'').toLowerCase())).map(x=>x.name).filter((x,i,a)=>x&&a.indexOf(x)===i);
    const record={};for(const k of form)record[k]='sample';record.unrelatedForeignField='MUST_NOT_EXPORT';record.password='MUST_NOT_EXPORT';
    const columns=window.getSectionExportColumns('marketingOps',[record]);
    return {form,columns,foreign:columns.includes('unrelatedForeignField'),password:columns.includes('password')};
  });
  if(!exportCheck.columns.length||exportCheck.foreign||exportCheck.password||exportCheck.columns.some((x,i)=>x!==exportCheck.form.filter(k=>exportCheck.columns.includes(k))[i]))throw new Error('V39 section Excel export field order/isolation failed: '+JSON.stringify(exportCheck));
  console.log('PASS: V39 Excel export preserves marketing form field order and excludes foreign/password fields');
  const emptyExportSchema=await page.evaluate(()=>{const form=[...document.querySelectorAll('#marketingForm input[name],#marketingForm select[name],#marketingForm textarea[name]')].filter(x=>!['hidden','submit','button','reset'].includes(String(x.type||'').toLowerCase())).map(x=>x.name).filter((x,i,a)=>x&&a.indexOf(x)===i);const columns=getSectionExportColumns('marketingOps',[]);const header=columns.length?getSectionExportHeader('marketingOps',columns[0]):'';return{form,columns,header}});
  if(!emptyExportSchema.form.length||JSON.stringify(emptyExportSchema.columns)!==JSON.stringify(emptyExportSchema.form)||!emptyExportSchema.header.includes(' / '))throw new Error('V40 empty-section export does not preserve all bilingual ordered headers: '+JSON.stringify(emptyExportSchema));
  console.log('PASS: empty sections export every form field in original order with Arabic/English headers');
  const emptySpecialSchemas=await page.evaluate(()=>({audit:getSectionExportColumns('auditLog',[]),files:getSectionExportColumns('fileLibrary',[])}));
  if(emptySpecialSchemas.audit.join(',')!=='time,user,role,actionType,details'||emptySpecialSchemas.files.join(',')!=='id,name,type,size,category,detectedTables,classificationMode,uploadedAt')throw new Error('V40 empty non-form sections lack stable export headers: '+JSON.stringify(emptySpecialSchemas));
  console.log('PASS: empty audit and file-library sheets retain their complete predefined column schemas');
  const agLedgerPrint=await page.evaluate(()=>{
    window.print=()=>{};
    db.agServices=[{key:'CI-AG-1',noticeNo:'AG-TEST-001',date:'2026-12-08',farmerId:'CI-FARMER',serviceCategory:'مستلزمات ري حديث',itemName:'أنابيب اختبار',qty:4,unitPrice:125,totalAmount:500,paymentMode:'نقداً',dueDate:'2026-12-15'}];
    const before=typeof window.printAgServicesReport==='function';
    if(before)window.printAgServicesReport();
    const root=document.getElementById('bajil-invoice-print-root');
    const page=root?.querySelector('.bajil-ledger-page');const brand=page?.querySelector('.bajil-print-brand');
    return {hasAction:before,brandFirst:!!brand&&page?.firstElementChild===brand,hasLogo:!!brand?.querySelector('img[alt="شعار الجمعية"]'),hasTitle:root?.innerText.includes('سجل عمليات صرف المستلزمات والري الحديث'),hasRecord:root?.innerText.includes('AG-TEST-001'),hasItem:root?.innerText.includes('أنابيب اختبار'),hasTotal:root?.innerText.includes('500'),pageCount:root?.querySelectorAll('.bajil-ledger-page').length};
  });
  if(!agLedgerPrint.hasAction||!agLedgerPrint.brandFirst||!agLedgerPrint.hasLogo||!agLedgerPrint.hasTitle||!agLedgerPrint.hasRecord||!agLedgerPrint.hasItem||!agLedgerPrint.hasTotal)throw new Error('Agricultural supplies/modern irrigation ledger print header or data failed: '+JSON.stringify(agLedgerPrint));
  console.log('PASS: agricultural supplies and modern irrigation ledger prints as a complete report with the association logo above the title and all selected records');
  const sectionBrandPrint=await page.evaluate(()=>{window.print=()=>{};const ok=printAssociationSection();const root=document.getElementById('bajil-section-print-root');const logo=root?.querySelector('.bajil-print-logo');const heading=root?.querySelector('.bajil-print-heading');const brand=root?.querySelector('.bajil-print-brand');const content=root?.querySelector('.bajil-section-print-content');const style=document.getElementById('bajil-section-print-style');return{ok,logoFirst:!!logo&&root?.firstElementChild===logo,logoLoaded:!!logo?.querySelector('img')?.naturalWidth,headingAfterLogo:logo?.nextElementSibling===heading,greenAfterHeading:heading?.nextElementSibling===brand,brandStatic:!!brand&&getComputedStyle(brand).position==='static',contentImmediatelyAfterGreen:!!brand&&brand.nextElementSibling===content,zeroGap:!!content&&getComputedStyle(content.querySelector('h2')).marginTop==='0px',pageTop:style?.textContent.includes('@page{size:A4 landscape;margin:0}')}});
  if(!sectionBrandPrint.ok||!sectionBrandPrint.logoFirst||!sectionBrandPrint.logoLoaded||!sectionBrandPrint.headingAfterLogo||!sectionBrandPrint.greenAfterHeading||!sectionBrandPrint.brandStatic||!sectionBrandPrint.contentImmediatelyAfterGreen||!sectionBrandPrint.zeroGap||!sectionBrandPrint.pageTop)throw new Error('Section print header order or zero-gap layout failed: '+JSON.stringify(sectionBrandPrint));
  console.log('PASS: selected section title and table start directly below the association logo without a blank area');

  await enterSection('crops');
  await page.evaluate(()=>{
    db.farmers=[{id:'PRINT-001',name:'مزارع اختبار الطباعة'}];
    db.crops=[{key:'PRINT-CROP-1',farmerId:'PRINT-001',type:'ذرة بيضاء',area:6,seed:60,yield:0,season:'2026',date:'2026-12-08'}];
    renderCrops();
    window.print=()=>{};
    printAssociationSection();
  });
  await page.emulateMedia({media:'screen'});
  await page.addStyleTag({content:'@media screen{#bajil-section-print-root{display:block!important}}'});
  const sectionGeometry=await page.evaluate(()=>{
    const root=document.querySelector('#bajil-section-print-root');
    const brand=root?.querySelector('.bajil-print-brand');
    const logo=root?.querySelector('.bajil-print-logo img');
    const heading=root?.querySelector('.bajil-print-heading');
    const content=root?.querySelector('.bajil-section-print-content');
    const title=content?.querySelector('h2');
    const table=content?.querySelector('table');
    const rect=e=>{if(!e)return null;const r=e.getBoundingClientRect();return{top:r.top,bottom:r.bottom,height:r.height,display:getComputedStyle(e).display,marginTop:getComputedStyle(e).marginTop}};
    const brandStyle=brand?getComputedStyle(brand):null;return{bodyDisplay:getComputedStyle(document.body).display,root:rect(root),brand:rect(brand),brandDisplay:brandStyle?.display,brandBackground:brandStyle?.backgroundColor,logo:rect(logo),logoLoaded:!!logo&&logo.complete&&logo.naturalWidth>0,logoSrc:logo?.currentSrc||logo?.src,heading:rect(heading),content:rect(content),title:rect(title),table:rect(table)};
  });
  if(!sectionGeometry.brand||sectionGeometry.brandDisplay!=='block'||sectionGeometry.brandBackground!=='rgb(20, 83, 45)'||!sectionGeometry.logoLoaded||sectionGeometry.logo.height<50||!sectionGeometry.heading||!sectionGeometry.title||!sectionGeometry.table||
     sectionGeometry.heading.top-sectionGeometry.logo.bottom>4||
     sectionGeometry.brand.top-sectionGeometry.heading.bottom>4||
     sectionGeometry.title.top-sectionGeometry.brand.bottom>4||
     sectionGeometry.table.top-sectionGeometry.title.bottom>12||
     sectionGeometry.title.top<sectionGeometry.logo.top)
    throw new Error('REAL PRINT GEOMETRY FAIL: centered logo, invoice heading, green strip and table must be contiguous without a blank gap: '+JSON.stringify(sectionGeometry));
  fs.mkdirSync('/tmp/bajil-print-regression',{recursive:true});
  await page.screenshot({path:'/tmp/bajil-print-regression/section-preview.png',fullPage:true});
  await page.emulateMedia({media:'print'});
  // Chromium media emulation does not fire the native print lifecycle; trigger beforeprint explicitly.
  await page.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));
  const printIsolation=await page.evaluate(()=>({app:getComputedStyle(document.querySelector('#app')).display,login:getComputedStyle(document.querySelector('#login')).display,header:getComputedStyle(document.querySelector('body>header')).display,root:getComputedStyle(document.querySelector('#bajil-section-print-root')).display}));
  if(printIsolation.app!=='none'||printIsolation.login!=='none'||printIsolation.header!=='none'||printIsolation.root!=='block')throw new Error('PRINT ISOLATION FAIL: original app must be hidden and only the logo-first print document shown: '+JSON.stringify(printIsolation));
  await page.pdf({path:'/tmp/bajil-print-regression/section-print.pdf',landscape:true,printBackground:true});
  await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  const restoredApp=await page.evaluate(()=>getComputedStyle(document.querySelector('#app')).display!=='none');
  if(!restoredApp)throw new Error('PRINT RESTORE FAIL: original app must return after printing');
  console.log('PASS: Chromium print-media geometry and afterprint restoration verified: '+JSON.stringify(sectionGeometry));
  await page.evaluate(()=>{document.getElementById('bajil-section-print-root')?.remove();document.getElementById('bajil-section-print-style')?.remove()});
  await page.evaluate(()=>{
    window.print=()=>{};
    printHtml('<h2>فاتورة اختبار موضع الطباعة</h2><p>اسم المزارع: مزارع اختبار الطباعة</p><table><tbody><tr><td>الإجمالي</td><td>600</td></tr></tbody></table>','فاتورة اختبار');
  });
  await page.addStyleTag({content:'@media screen{#bajil-invoice-print-root .bajil-print-close,#bajil-invoice-print-root .bajil-print-save-note{display:none!important}}'});
  const invoiceGeometry=await page.evaluate(()=>{
    const root=document.querySelector('#bajil-invoice-print-root'),brand=root?.querySelector('.bajil-print-brand'),content=root?.querySelector('.bajil-print-content'),first=content?.firstElementChild;
    const r=e=>{if(!e)return null;const x=e.getBoundingClientRect();return{top:x.top,bottom:x.bottom,marginTop:getComputedStyle(e).marginTop}};
    const bs=brand?getComputedStyle(brand):null;const logo=brand?.querySelector('img');return{brand:r(brand),brandDisplay:bs?.display,brandBackground:bs?.backgroundColor,logoLoaded:!!logo&&logo.complete&&logo.naturalWidth>0,content:r(content),first:r(first),bodyDisplay:getComputedStyle(document.body).display};
  });
  if(!invoiceGeometry.brand||invoiceGeometry.brandDisplay!=='flex'||invoiceGeometry.brandBackground!=='rgb(20, 83, 45)'||!invoiceGeometry.logoLoaded||!invoiceGeometry.first||invoiceGeometry.first.top-invoiceGeometry.brand.bottom>4)
    throw new Error('REAL PRINT GEOMETRY FAIL: invoice content must start immediately below association logo: '+JSON.stringify(invoiceGeometry));
  console.log('PASS: Chromium print-media geometry proves invoice content starts immediately below the association logo: '+JSON.stringify(invoiceGeometry));
  await page.evaluate(()=>window.__closeBajilPrint?.());
  await page.emulateMedia({media:'screen'});
  await page.evaluate(()=>{document.getElementById('bajil-section-print-root')?.remove();document.getElementById('bajil-section-print-style')?.remove()});

  const printCheck=await page.evaluate(()=>{
    window.print=()=>{};
    window.printHtml('<div class="kpi">CARD</div><div class="dashboard-card">CARD2</div><div id="print-business-data">KEEP</div>','V39 print test');
    const root=document.getElementById('bajil-invoice-print-root');
    const style=document.getElementById('bajil-invoice-print-style');return {root:!!root,cards:root?.querySelectorAll('.kpi,.dashboard-card').length,content:root?.querySelector('#print-business-data')?.textContent,brandFirst:root?.firstElementChild?.classList.contains('bajil-print-brand'),brandFlow:getComputedStyle(root.querySelector('.bajil-print-brand')).position==='relative',pageNoExtraMargins:!!style?.textContent.includes('@page{size:A4 landscape;margin:0}')};
  });
  if(!printCheck.root||printCheck.cards!==0||printCheck.content!=='KEEP'||!printCheck.brandFirst||!printCheck.brandFlow||!printCheck.pageNoExtraMargins)throw new Error('V39 print card exclusion/logo-first layout failed: '+JSON.stringify(printCheck));
  console.log('PASS: V39 invoice/report print output excludes dashboard cards and retains business content');
  await page.emulateMedia({media:'print'});
  const directPrintCards=await page.evaluate(()=>{const classes=['kpis','kpi','dashboard-kpis','dashboard-card','stat-card','summary-card','metric-card','display-card'];const nodes=classes.map(c=>{const e=document.createElement('div');e.className=c;document.body.appendChild(e);return e});const marked=document.createElement('div');marked.setAttribute('data-print-exclude','');document.body.appendChild(marked);const result={style:!!document.getElementById('bajil-universal-print-card-exclusion'),hidden:nodes.every(e=>getComputedStyle(e).display==='none')&&getComputedStyle(marked).display==='none'};nodes.forEach(e=>e.remove());marked.remove();return result});
  await page.emulateMedia({media:'screen'});
  if(!directPrintCards.style||!directPrintCards.hidden)throw new Error('Direct window.print path does not hide every dashboard/statistic card: '+JSON.stringify(directPrintCards));
  console.log('PASS: global print media rules hide every dashboard/statistic card on direct window.print routes');


    if(pageErrors.length)throw new Error('Browser JavaScript errors: '+pageErrors.join(' | '));
  console.log('PASS: no uncaught browser JavaScript errors during real UI login');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
