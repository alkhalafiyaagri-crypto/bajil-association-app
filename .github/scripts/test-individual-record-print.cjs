'use strict';
const {chromium}=require('playwright');
const DBKEY='bajil_khalfiyah_v11';
const ADMIN_PASSWORD='Bajil-CI-Admin-2026';
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.route('https://**',route=>route.abort());
  await page.setViewportSize({width:390,height:844});
  await page.goto('http://127.0.0.1:8765/index.html',{waitUntil:'load'});
  const loginBefore=await page.evaluate(()=>({visible:getComputedStyle(document.querySelector('#login')).display!=='none',width:document.querySelector('#login .loginbox')?.getBoundingClientRect().width}));
  if(!loginBefore.visible||loginBefore.width>302)throw new Error('Main login visual changed before authentication: '+JSON.stringify(loginBefore));
  const credential=await page.evaluate(async p=>await createPasswordRecord(p),ADMIN_PASSWORD);
  await page.evaluate(({key,credential})=>{const d=JSON.parse(localStorage.getItem(key)||'{}');d.users=[{username:'اختبار',role:'admin',active:true,...credential}];localStorage.setItem(key,JSON.stringify(d));},{key:DBKEY,credential});
  await page.reload({waitUntil:'load'});
  await page.locator('#loginUser').fill('اختبار');
  await page.locator('#loginPass').fill(ADMIN_PASSWORD);
  await page.locator('#loginSubmitButton').click();
  await page.locator('#app').waitFor({state:'visible'});
  await page.locator('[data-tab="farmers"]').click();
  await page.locator('#bajilUnitLoginOverlay').waitFor({state:'visible'});
  await page.locator('#bajilUnitLoginUsername').fill('nayef');
  await page.locator('#bajilUnitLoginPassword').fill('nawafnayef');
  await page.locator('#bajilUnitLoginForm button[type="submit"]').click();
  await page.locator('#farmers').waitFor({state:'visible'});
  await page.waitForFunction(()=>[...document.querySelectorAll('#app .panel .tablewrap')].every(w=>w.dataset.recordPrintReady==='true'&&w.previousElementSibling?.matches('[data-record-toolbar]')));
  const coverage=await page.evaluate(()=>{const bar=document.querySelector('#farmers [data-record-toolbar]'),title=bar?.querySelector('.bajil-record-title'),button=bar?.querySelector('button');const br=bar?.getBoundingClientRect(),tr=title?.getBoundingClientRect(),pr=button?.getBoundingClientRect(),bs=button?getComputedStyle(button):null;return {tables:document.querySelectorAll('#app .panel .tablewrap').length,toolbars:document.querySelectorAll('#app .panel [data-record-toolbar]').length,titleCentered:title?getComputedStyle(title).textAlign:'',toolbarDirection:bar?getComputedStyle(bar).flexDirection:'',button:button?.textContent.trim(),buttonBackground:bs?.backgroundColor,buttonColor:bs?.color,buttonOnLeft:!!(pr&&tr&&pr.left<tr.left),toolbarHeight:br?.height}});
  if(!coverage.tables||coverage.tables!==coverage.toolbars||coverage.titleCentered!=='center'||coverage.toolbarDirection!=='row'||coverage.button!=='طباعة هذا السجل'||!coverage.buttonBackground?.includes('255, 255, 255')||!coverage.buttonOnLeft||coverage.toolbarHeight>42)throw new Error('Every record must have a centered title and compact one-row green toolbar with a white print button on the left: '+JSON.stringify(coverage));
  await page.evaluate(()=>{db.farmers=[{id:'PRINT-001',name:'مزارع اختبار الطباعة',village:'قرية الاختبار'}];save();window.print=()=>{};});
  await page.waitForFunction(()=>document.querySelector('#farmerRows tr'));
  const before=await page.evaluate(()=>JSON.stringify(db.farmers));
  await page.locator('#farmers [data-record-toolbar] button').click();
  const printed=await page.evaluate(()=>{
   const root=document.getElementById('bajil-invoice-print-root');
   const content=root?.querySelector('.bajil-print-content');
   const tables=content?[...content.querySelectorAll('table')]:[];
   return {root:!!root,recordOnly:root?.classList.contains('bajil-record-only'),heading:content?.querySelector('h2')?.textContent.trim(),rootChildren:root?[...root.children].map(x=>x.className):[],children:content?[...content.children].map(x=>x.tagName):[],tables:tables.length,rows:tables[0]?.querySelectorAll('tbody tr').length,hasBrand:!!root?.querySelector('.bajil-print-brand'),hasActionButtons:!!root?.querySelector('button'),hasSaveNote:!!root?.querySelector('.bajil-print-save-note'),columns:tables[0]?.querySelectorAll('thead th').length,active:document.querySelector('#farmers').classList.contains('active'),pageRule:document.getElementById('bajil-invoice-print-style')?.textContent.includes('@page{size:auto!important')};
  });
  if(!printed.root||!printed.recordOnly||printed.rootChildren.length!==1||printed.children.length!==2||printed.children[1]!=='TABLE'||printed.tables!==1||printed.rows!==1||printed.hasBrand||printed.hasActionButtons||printed.hasSaveNote||!printed.pageRule||!printed.active)throw new Error('Dedicated print must contain only the selected record title and table without other sections or controls: '+JSON.stringify(printed));
  const after=await page.evaluate(()=>JSON.stringify(db.farmers));
  if(before!==after)throw new Error('Printing changed the underlying record data');
  const titles=await page.evaluate(()=>{
   const records=[...document.querySelectorAll('#app .panel .tablewrap')].filter(w=>w.querySelector('tbody[id]'));
   return {
   total:records.length,
   named:records.map(w=>({id:w.querySelector('tbody')?.id,title:w.previousElementSibling?.querySelector('.bajil-record-title')?.textContent?.trim()})),
   farmers:document.querySelector('#farmers [data-record-toolbar] .bajil-record-title')?.textContent,
   crops:(()=>{const w=document.querySelector('#crops .tablewrap');return w?.previousElementSibling?.querySelector('.bajil-record-title')?.textContent})(),
   users:(()=>{const w=document.querySelector('#users .tablewrap');return w?.previousElementSibling?.querySelector('.bajil-record-title')?.textContent})(),
   agServices:(()=>{const w=[...document.querySelectorAll('#app .panel .tablewrap')].find(x=>x.querySelector('#agServiceRows'));return w?.previousElementSibling?.querySelector('.bajil-record-title')?.textContent})(),
   agConsult:(()=>{const w=[...document.querySelectorAll('#app .panel .tablewrap')].find(x=>x.querySelector('#agConsultRows'));return w?.previousElementSibling?.querySelector('.bajil-record-title')?.textContent})()
   };
  });
  const unnamed=titles.named.filter(x=>!x.id||!x.title||x.title==='سجل القسم');
  if(titles.total!==39||titles.named.length!==39||unnamed.length||titles.farmers!=='سجل المزارعين'||titles.crops!=='سجل المحاصيل الزراعية'||titles.users!=='سجل المستخدمين والصلاحيات'||titles.agServices!=='سجل عمليات صرف المستلزمات الزراعية والري الحديث'||titles.agConsult!=='سجل الاستشارات الزراعية والإرشاد الفني ومواعيد المتابعة')
   throw new Error('Every one of the 39 record titles must be explicit and match its own record fields: '+JSON.stringify({total:titles.total,unnamed,agServices:titles.agServices,farmers:titles.farmers,crops:titles.crops,users:titles.users}));
  await page.evaluate(()=>window.__closeBajilPrint?.());
  if(errors.length)throw new Error('Uncaught browser errors: '+errors.join(' | '));
  console.log('PASS: every records table has a centered title and its own print button');
  console.log('PASS: individual print contains only its title and selected table, without logo, dashboard, other sections or action controls');
  console.log('PASS: printing preserves login state, active section and all record data');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
