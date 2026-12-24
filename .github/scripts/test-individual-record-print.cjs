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
   return {root:!!root,recordOnly:root?.classList.contains('bajil-record-only'),heading:content?.querySelector('h2')?.textContent.trim(),rootChildren:root?[...root.children].map(x=>x.className):[],children:content?[...content.children].map(x=>x.tagName):[],tables:tables.length,rows:tables[0]?.querySelectorAll('tbody tr').length,hasBrand:!!root?.querySelector('.bajil-print-brand'),hasActionButtons:!!root?.querySelector('button'),hasSaveNote:!!root?.querySelector('.bajil-print-save-note'),columns:tables[0]?.querySelectorAll('thead th').length,active:document.querySelector('#farmers').classList.contains('active'),pageRule:document.getElementById('bajil-invoice-print-style')?.textContent.includes('@page{margin:8mm!important')};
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
  // Full-section print: each table must retain its own title and occupy a separate print section.
  await page.evaluate(()=>{window.print=()=>{};if(typeof printAssociationSection!=='function')throw new Error('Section print handler is unavailable');printAssociationSection();});
  const sectionPrint=await page.evaluate(()=>{
   const root=document.getElementById('bajil-section-print-root');
   const pages=[...(root?.querySelectorAll('.bajil-print-record-page')||[])];
   return {root:!!root,expected:document.querySelectorAll('#farmers .tablewrap table').length,pages:pages.length,tables:pages.reduce((n,p)=>n+p.querySelectorAll('table').length,0),titles:pages.map(p=>p.querySelector('.bajil-print-record-title')?.textContent.trim()),actions:root?.querySelectorAll('button,.noprint,[data-record-toolbar]').length||0,style:document.getElementById('bajil-section-print-style')?.textContent||'',separate:pages.slice(0,-1).every(p=>getComputedStyle(p).breakAfter==='page'||p.style.breakAfter==='page')};
  });
  if(!sectionPrint.root||sectionPrint.expected<1||sectionPrint.pages!==sectionPrint.expected||sectionPrint.tables!==sectionPrint.expected||sectionPrint.actions!==0||!sectionPrint.separate||!sectionPrint.style.includes('@page{margin:8mm!important'))throw new Error('Full-section print must isolate all 39 titled tables and separate their pages: '+JSON.stringify(sectionPrint));
  const sectionTitleMismatch=sectionPrint.titles.some(t=>!t||t==='سجل القسم');
  if(sectionTitleMismatch)throw new Error('A section print page has a missing or generic title');
  await page.evaluate(()=>{
   db.agServices=[{key:'PRINT-SERVICE-SECTION',noticeNo:'PRINT-SVC-001',date:'2026-12-23',farmerId:'PRINT-001',serviceCategory:'مستلزمات زراعية',itemName:'سماد اختبار',qty:2,unitPrice:100,totalAmount:200,paymentMode:'نقداً'}];
   db.agConsultations=[{key:'PRINT-CONSULT-SECTION',date:'2026-12-23',farmerId:'PRINT-001',advisor:'مرشد الاختبار',topic:'إرشاد عام',advice:'توصية اختبار',followUpDate:'2026-12-30',status:'مجدولة'}];
   document.querySelectorAll('#app .panel').forEach(p=>p.classList.remove('active'));
   document.querySelector('#agServices').classList.add('active');
   renderAgServices();renderAgConsultations();
   printAssociationSection();
  });
  const serviceAndConsult=await page.evaluate(()=>{
   const root=document.getElementById('bajil-section-print-root');
   const pages=[...(root?.querySelectorAll('.bajil-print-record-page')||[])];
   return pages.map(p=>({title:p.querySelector('.bajil-print-record-title')?.textContent.trim(),bodyId:p.querySelector('tbody')?.id,breakBefore:p.style.breakBefore,rows:p.querySelectorAll('tbody tr').length}));
  });
  if(serviceAndConsult.length!==2||
     serviceAndConsult[0].bodyId!=='agServiceRows'||serviceAndConsult[0].title!=='سجل عمليات صرف المستلزمات الزراعية والري الحديث'||
     serviceAndConsult[1].bodyId!=='agConsultRows'||serviceAndConsult[1].title!=='سجل الاستشارات الزراعية والإرشاد الفني ومواعيد المتابعة'||
     serviceAndConsult[1].breakBefore!=='page'||serviceAndConsult.some(x=>x.rows!==1))
    throw new Error('Agricultural supplies and consultation records must print on separate pages with their exact own titles and data: '+JSON.stringify(serviceAndConsult));
  await page.emulateMedia({media:'print'});
  const sectionVisibility=await page.evaluate(()=>({root:getComputedStyle(document.getElementById('bajil-section-print-root')).display,app:getComputedStyle(document.getElementById('app')).display,table:getComputedStyle(document.querySelector('#bajil-section-print-root table')).display}));
  if(sectionVisibility.root==='none'||sectionVisibility.app!=='none'||sectionVisibility.table==='none')throw new Error('Print CSS must show only the section print document: '+JSON.stringify(sectionVisibility));
  await page.emulateMedia({media:'screen'});
  // Verify the Chromium PDF engine can render both A4 orientations without dropping content.
  const sectionLandscape=await page.pdf({format:'A4',landscape:true,printBackground:true});
  const sectionPortrait=await page.pdf({format:'A4',landscape:false,printBackground:true});
  for(const [label,pdf,landscape] of [['section landscape',sectionLandscape,true],['section portrait',sectionPortrait,false]]){
   if(pdf.length<1000||pdf.subarray(0,4).toString()!=='%PDF')throw new Error(label+' PDF generation failed');
   const box=pdf.toString('latin1').match(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/);
   if(box){const width=Number(box[3])-Number(box[1]),height=Number(box[4])-Number(box[2]);if(landscape?width<=height:height<=width)throw new Error(label+' PDF has the wrong A4 orientation: '+width+'x'+height);}
  }
  await page.evaluate(()=>{
   db.agServiceManagerName='مدير اختبار المركز';
   db.agServices.push({key:'PRINT-SERVICE-001',noticeNo:'PRINT-INV-001',date:'2026-12-23',farmerId:'PRINT-001',serviceCategory:'مستلزمات زراعية',itemName:'قمح',qty:5,unitPrice:500,totalAmount:2500,paymentMode:'نقداً',notes:'اختبار مسار فاتورة المزارع'});
   if(typeof printAgServiceNotice!=='function')throw new Error('Actual farmer/service invoice print handler is unavailable');
   printAgServiceNotice('PRINT-SERVICE-001');
   document.querySelector('#bajil-invoice-print-root .bajil-print-content')?.insertAdjacentHTML('beforeend','<button>زر اختبار يجب إخفاؤه</button>');
  });
  const invoice=await page.evaluate(()=>{
   const root=document.getElementById('bajil-invoice-print-root'),content=root?.querySelector('.bajil-print-content');
   return {root:!!root,invoiceOnly:root?.classList.contains('bajil-invoice-only'),heading:root?.querySelector('.bajil-invoice-heading')?.textContent.includes('PRINT-INV-001'),farmer:content?.textContent.includes('مزارع اختبار الطباعة'),manager:content?.textContent.includes('مدير اختبار المركز'),amount:content?.textContent.includes('2500')||content?.textContent.includes('2,500'),close:!!root?.querySelector('.bajil-print-close'),pageRule:document.getElementById('bajil-invoice-print-style')?.textContent.includes('@page{margin:8mm!important'),landscapeForced:/@page\s*\{\s*size\s*:\s*A4\s+landscape/i.test(document.getElementById('bajil-invoice-print-style')?.textContent||'')};
  });
  if(!invoice.root||!invoice.invoiceOnly||!invoice.heading||!invoice.farmer||!invoice.manager||!invoice.amount||!invoice.pageRule||invoice.landscapeForced)throw new Error('Invoice print must preserve invoice content and exclude controls without forcing landscape: '+JSON.stringify(invoice));
  await page.emulateMedia({media:'print'});
  const invoiceVisibility=await page.evaluate(()=>({root:getComputedStyle(document.getElementById('bajil-invoice-print-root')).display,content:getComputedStyle(document.querySelector('#bajil-invoice-print-root .bajil-print-content')).display,table:document.querySelector('#bajil-invoice-print-root table')?getComputedStyle(document.querySelector('#bajil-invoice-print-root table')).display:'not-used',app:getComputedStyle(document.getElementById('app')).display,button:getComputedStyle(document.querySelector('#bajil-invoice-print-root .bajil-print-content button')).display,close:getComputedStyle(document.querySelector('#bajil-invoice-print-root .bajil-print-close')).display}));
  if(invoiceVisibility.root==='none'||invoiceVisibility.content==='none'||invoiceVisibility.app!=='none'||invoiceVisibility.button!=='none'||invoiceVisibility.close!=='none')throw new Error('Invoice must remain visible in print media while the app and controls are hidden: '+JSON.stringify(invoiceVisibility));
  await page.emulateMedia({media:'screen'});
  const invoiceLandscape=await page.pdf({format:'A4',landscape:true,printBackground:true});
  const invoicePortrait=await page.pdf({format:'A4',landscape:false,printBackground:true});
  for(const [label,pdf,landscape] of [['invoice landscape',invoiceLandscape,true],['invoice portrait',invoicePortrait,false]]){
   if(pdf.length<1000||pdf.subarray(0,4).toString()!=='%PDF')throw new Error(label+' PDF generation failed');
   const box=pdf.toString('latin1').match(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/);
   if(box){const width=Number(box[3])-Number(box[1]),height=Number(box[4])-Number(box[2]);if(landscape?width<=height:height<=width)throw new Error(label+' PDF has the wrong A4 orientation: '+width+'x'+height);}
  }
  // Android WebView PrintManager may bypass Chromium's beforeprint event. Verify
  // that both section and invoice handlers synchronously isolate the print-only tree
  // before invoking the native bridge, then restore the live app on cleanup.
  await page.emulateMedia({media:'print'});
  await page.evaluate(()=>{
   window.__closeBajilPrint?.();
   window.__appStyleBeforeNativePrint=document.getElementById('app').getAttribute('style');
   window.BajilAndroid={printPage(){window.__nativePrintSnapshot={root:!!document.getElementById('bajil-section-print-root'),rootDisplay:getComputedStyle(document.getElementById('bajil-section-print-root')).display,appInline:document.getElementById('app').style.getPropertyValue('display'),appPriority:document.getElementById('app').style.getPropertyPriority('display'),bodyIsolated:[...document.body.children].filter(el=>el.id!=='bajil-section-print-root').every(el=>getComputedStyle(el).display==='none')};}};
   printAssociationSection();
  });
  await page.waitForFunction(()=>!!window.__nativePrintSnapshot,null,{timeout:5000});
  const nativeSection=await page.evaluate(()=>window.__nativePrintSnapshot);
  if(!nativeSection?.root||nativeSection.rootDisplay==='none'||nativeSection.appInline!=='none'||nativeSection.appPriority!=='important'||!nativeSection.bodyIsolated)
   throw new Error('Android native section printing must hide the live app before PrintManager snapshots the WebView: '+JSON.stringify(nativeSection));
  await page.evaluate(()=>window.__closeBajilSectionPrint?.());
  await page.emulateMedia({media:'screen'});
  const sectionRestored=await page.evaluate(()=>({style:document.getElementById('app').getAttribute('style'),before:window.__appStyleBeforeNativePrint,visible:getComputedStyle(document.getElementById('app')).display!=='none'}));
  if(!sectionRestored.visible||sectionRestored.style!==sectionRestored.before)throw new Error('Closing native section print must restore the exact original app display state: '+JSON.stringify(sectionRestored));
  await page.evaluate(()=>{window.__nativePrintSnapshot=null;});
  await page.evaluate(()=>{
   window.BajilAndroid={printPage(){window.__nativePrintSnapshot={root:!!document.getElementById('bajil-invoice-print-root'),rootDisplay:getComputedStyle(document.getElementById('bajil-invoice-print-root')).display,appInline:document.getElementById('app').style.getPropertyValue('display'),appPriority:document.getElementById('app').style.getPropertyPriority('display'),bodyIsolated:[...document.body.children].filter(el=>el.id!=='bajil-invoice-print-root').every(el=>getComputedStyle(el).display==='none'),farmer:document.querySelector('#bajil-invoice-print-root .bajil-print-content')?.textContent.includes('مزارع اختبار الطباعة'),manager:document.querySelector('#bajil-invoice-print-root .bajil-print-content')?.textContent.includes('مدير اختبار المركز')};}};
   printAgServiceNotice('PRINT-SERVICE-001');
  });
  await page.waitForFunction(()=>!!window.__nativePrintSnapshot,null,{timeout:5000});
  const nativeInvoice=await page.evaluate(()=>window.__nativePrintSnapshot);
  if(!nativeInvoice?.root||nativeInvoice.rootDisplay==='none'||nativeInvoice.appInline!=='none'||nativeInvoice.appPriority!=='important'||!nativeInvoice.bodyIsolated||!nativeInvoice.farmer||!nativeInvoice.manager)
   throw new Error('Android native invoice printing must isolate and retain the selected invoice, farmer and manager: '+JSON.stringify(nativeInvoice));
  await page.evaluate(()=>{window.__closeBajilPrint?.();delete window.BajilAndroid;});
  const restored=await page.evaluate(()=>({style:document.getElementById('app').getAttribute('style'),before:window.__appStyleBeforeNativePrint,bodyVisible:getComputedStyle(document.getElementById('app')).display!=='none'}));
  if(restored.style!==restored.before||!restored.bodyVisible)throw new Error('Closing native print must restore the original app without changing its display state: '+JSON.stringify(restored));
  if(errors.length)throw new Error('Uncaught browser errors: '+errors.join(' | '));
  console.log('PASS: every records table has a centered title and its own print button');
  console.log('PASS: individual print contains only its title and selected table, without logo, dashboard, other sections or action controls');
  console.log('PASS: printing preserves login state, active section and all record data');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
