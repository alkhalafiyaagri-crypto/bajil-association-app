'use strict';
const {chromium}=require('playwright');
const fs=require('fs');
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
   return {root:!!root,recordOnly:root?.classList.contains('bajil-record-only'),heading:content?.querySelector('h2')?.textContent.trim(),rootChildren:root?[...root.children].map(x=>x.className):[],children:content?[...content.children].map(x=>x.tagName):[],tables:tables.length,rows:tables[0]?.querySelectorAll('tbody tr').length,hasBrand:!!root?.querySelector('.bajil-print-brand'),hasActionButtons:!!root?.querySelector('button'),hasSaveNote:!!root?.querySelector('.bajil-print-save-note'),columns:tables[0]?.querySelectorAll('thead th').length,active:document.querySelector('#farmers').classList.contains('active'),pageRule:document.getElementById('bajil-invoice-print-style')?.textContent.includes('@page{size:auto!important;margin:4mm!important}')&&!document.getElementById('bajil-invoice-print-style')?.textContent.includes('size:A4')};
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
  await page.evaluate(()=>{
    db.farmers=[{id:'CI-LEDGER-FARMER',name:'مزارع اختبار السجلات'}];
    db.agServices=[{key:'CI-LEDGER-SERVICE',noticeNo:'CI-PRINT-SUPPLY-ONLY',date:'2026-12-24',farmerId:'CI-LEDGER-FARMER',serviceCategory:'أسمدة',itemName:'CI-PRINT-SUPPLY-ITEM',qty:2,unitPrice:50,totalAmount:100,paymentMode:'نقداً',dueDate:''}];
    db.agConsultations=[{key:'CI-LEDGER-CONSULT',date:'2026-12-24',farmerId:'CI-LEDGER-FARMER',advisor:'مهندس اختبار',topic:'إرشاد عام',advice:'CI-PRINT-CONSULT-ONLY',followUpDate:'2026-12-30',status:'مجدولة'}];
    db.serviceCenterManagerName='مدير مركز الاختبار';
    renderAgServices();
    renderAgConsultations();
    document.querySelectorAll('#app .panel').forEach(panel=>panel.classList.toggle('active',panel.id==='agServices'));
    window.print=()=>{};
  });
  await page.waitForFunction(()=>['agServiceRows','agConsultRows'].every(id=>{const w=document.getElementById(id)?.closest('.tablewrap');return w?.dataset.recordPrintReady==='true'&&w.previousElementSibling?.matches('[data-record-toolbar]')}));
  for(const item of [
    {body:'agServiceRows',title:'سجل عمليات صرف المستلزمات الزراعية والري الحديث',keep:'CI-PRINT-SUPPLY-ONLY',reject:'CI-PRINT-CONSULT-ONLY'},
    {body:'agConsultRows',title:'سجل الاستشارات الزراعية والإرشاد الفني ومواعيد المتابعة',keep:'CI-PRINT-CONSULT-ONLY',reject:'CI-PRINT-SUPPLY-ONLY'}
  ]){
    const result=await page.evaluate(item=>{
      const wrap=document.getElementById(item.body)?.closest('.tablewrap');
      wrap?.previousElementSibling?.querySelector('.bajil-record-print-button')?.click();
      const root=document.getElementById('bajil-invoice-print-root');
      const content=root?.querySelector('.bajil-print-content');
      return {root:!!root,recordOnly:root?.classList.contains('bajil-record-only'),title:content?.querySelector('h2')?.textContent.trim(),tableCount:content?.querySelectorAll('table').length,kept:content?.innerText.includes(item.keep),rejected:content?.innerText.includes(item.reject),controls:content?.querySelectorAll('button,.noprint,[data-record-toolbar]').length||0,actionHeaders:content?[...content.querySelectorAll('thead th')].filter(th=>/^(?:ال)?(?:إجراء|إجراءات|اجراء|اجراءات|عمليات|actions?)$/i.test(th.textContent.trim())).length:0,headingCount:content?.querySelectorAll('h1,h2,h3').length};
    },item);
    if(!result.root||!result.recordOnly||result.title!==item.title||result.tableCount!==1||!result.kept||result.rejected||result.controls!==0||result.actionHeaders!==0||result.headingCount!==1)throw new Error('Independent ledger print isolation failed for '+item.body+': '+JSON.stringify(result));
    await page.evaluate(()=>window.__closeBajilPrint?.());
  }
  console.log('PASS: agricultural supplies and consultation print buttons each produce only their own title and data, without the other ledger or controls');
  const mixedLedgerGuard=await page.evaluate(()=>{
    const messages=[];window.alert=message=>messages.push(String(message));window.print=()=>{window.__unexpectedWholePanelPrint=true};
    const result=printAssociationSection();
    return {result,messages,sectionRoot:!!document.getElementById('bajil-section-print-root'),invoiceRoot:!!document.getElementById('bajil-invoice-print-root'),unexpectedPrint:!!window.__unexpectedWholePanelPrint};
  });
  if(mixedLedgerGuard.result!==false||!mixedLedgerGuard.messages.some(x=>x.includes('سجلين مستقلين'))||mixedLedgerGuard.sectionRoot||mixedLedgerGuard.invoiceRoot||mixedLedgerGuard.unexpectedPrint)
    throw new Error('The global section print action must refuse to merge the supplies and consultation ledgers: '+JSON.stringify(mixedLedgerGuard));
  console.log('PASS: global section printing refuses to combine the supplies and consultation ledgers');
  const supplyReport=await page.evaluate(()=>{
    window.print=()=>{};printAgServicesReport();
    const root=document.getElementById('bajil-invoice-print-root'),content=root?.querySelector('.bajil-print-content');
    return {root:!!root,record:content?.innerText.includes('CI-PRINT-SUPPLY-ONLY'),consultation:content?.innerText.includes('CI-PRINT-CONSULT-ONLY'),title:content?.innerText.includes('سجل عمليات صرف المستلزمات الزراعية والري الحديث'),tables:content?.querySelectorAll('table').length||0,controls:content?.querySelectorAll('button,.noprint,[data-print-exclude]').length||0};
  });
  if(!supplyReport.root||!supplyReport.record||supplyReport.consultation||!supplyReport.title||supplyReport.tables!==1||supplyReport.controls!==0)
    throw new Error('The dedicated supplies report must print only the supplies ledger and no controls: '+JSON.stringify(supplyReport));
  await page.evaluate(()=>window.__closeBajilPrint?.());
  console.log('PASS: dedicated supplies report contains only the supplies ledger and hides all controls');
  const invoiceContent=await page.evaluate(()=>{printAgServiceNotice('CI-LEDGER-SERVICE');const root=document.getElementById('bajil-invoice-print-root');const content=root?.querySelector('.bajil-print-content');return{title:root?.innerText.includes('إشعار / فاتورة صرف مركز الخدمات الزراعية'),farmer:content?.innerText.includes('مزارع اختبار السجلات'),number:content?.innerText.includes('CI-PRINT-SUPPLY-ONLY'),date:content?.innerText.includes('2026-12-24'),item:content?.innerText.includes('CI-PRINT-SUPPLY-ITEM'),manager:content?.innerText.includes('مدير مركز الاختبار'),farmerSignature:content?.innerText.includes('توقيع المزارع'),managerSignature:content?.innerText.includes('توقيع مدير مركز الخدمات'),controls:content?.querySelectorAll('button,.noprint,[data-print-exclude]').length||0,otherLedger:content?.innerText.includes('CI-PRINT-CONSULT-ONLY')};});
  if(!invoiceContent.title||!invoiceContent.farmer||!invoiceContent.number||!invoiceContent.date||!invoiceContent.item||!invoiceContent.manager||!invoiceContent.farmerSignature||!invoiceContent.managerSignature||invoiceContent.controls!==0||invoiceContent.otherLedger)throw new Error('Agricultural service invoice must include farmer, document/date, line items, saved service-center manager and signature fields only: '+JSON.stringify(invoiceContent));
  console.log('PASS: service invoice includes farmer identity, document/date, quantities/prices, saved manager name and both signature lines; no controls or unrelated consultation data');
  const serviceInvoicePdfDir='/tmp/bajil-print-regression';
  fs.mkdirSync(serviceInvoicePdfDir,{recursive:true});
  await page.emulateMedia({media:'print'});
  await page.pdf({path:serviceInvoicePdfDir+'/service-invoice-landscape.pdf',format:'A4',landscape:true,printBackground:true});
  await page.emulateMedia({media:'screen'});
  await page.evaluate(()=>window.__closeBajilPrint?.());
  await page.evaluate(()=>{window.print=()=>{};printAgServiceNotice('CI-LEDGER-SERVICE')});
  await page.emulateMedia({media:'print'});
  await page.pdf({path:serviceInvoicePdfDir+'/service-invoice-portrait.pdf',format:'A4',landscape:false,printBackground:true});
  await page.emulateMedia({media:'screen'});
  await page.evaluate(()=>window.__closeBajilPrint?.());
  const serviceInvoiceBox=path=>{const bytes=fs.readFileSync(path,'latin1');const match=bytes.match(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)/);return match?{width:Number(match[1]),height:Number(match[2])}:null;};
  const serviceInvoiceDimensions={landscape:serviceInvoiceBox(serviceInvoicePdfDir+'/service-invoice-landscape.pdf'),portrait:serviceInvoiceBox(serviceInvoicePdfDir+'/service-invoice-portrait.pdf')};
  if(!serviceInvoiceDimensions.landscape||!serviceInvoiceDimensions.portrait||serviceInvoiceDimensions.landscape.width<=serviceInvoiceDimensions.landscape.height||serviceInvoiceDimensions.portrait.width>=serviceInvoiceDimensions.portrait.height)throw new Error('Actual service invoice must produce landscape and portrait A4 PDFs: '+JSON.stringify(serviceInvoiceDimensions));
  console.log('PASS: actual service invoice with saved manager name generated true A4 landscape and portrait PDFs: '+JSON.stringify(serviceInvoiceDimensions));
  await page.evaluate(()=>{window.print=()=>{};const w=document.getElementById('agServiceRows')?.closest('.tablewrap');w?.previousElementSibling?.querySelector('.bajil-record-print-button')?.click()});
  await page.emulateMedia({media:'print'});
  const pdfDir='/tmp/bajil-print-regression';
  fs.mkdirSync(pdfDir,{recursive:true});
  await page.pdf({path:pdfDir+'/ag-services-landscape.pdf',format:'A4',landscape:true,printBackground:true});
  await page.emulateMedia({media:'screen'});
  await page.evaluate(()=>window.__closeBajilPrint?.());
  await page.evaluate(()=>{window.print=()=>{};const w=document.getElementById('agConsultRows')?.closest('.tablewrap');w?.previousElementSibling?.querySelector('.bajil-record-print-button')?.click()});
  await page.emulateMedia({media:'print'});
  await page.pdf({path:pdfDir+'/ag-consultations-portrait.pdf',format:'A4',landscape:false,printBackground:true});
  await page.emulateMedia({media:'screen'});
  await page.evaluate(()=>window.__closeBajilPrint?.());
  // Exercise the opposite paper orientation for each ledger, not merely one orientation per ledger.
  await page.evaluate(()=>{window.print=()=>{};const w=document.getElementById('agServiceRows')?.closest('.tablewrap');w?.previousElementSibling?.querySelector('.bajil-record-print-button')?.click()});
  await page.emulateMedia({media:'print'});
  await page.pdf({path:pdfDir+'/ag-services-portrait.pdf',format:'A4',landscape:false,printBackground:true});
  await page.emulateMedia({media:'screen'});
  await page.evaluate(()=>window.__closeBajilPrint?.());
  await page.evaluate(()=>{window.print=()=>{};const w=document.getElementById('agConsultRows')?.closest('.tablewrap');w?.previousElementSibling?.querySelector('.bajil-record-print-button')?.click()});
  await page.emulateMedia({media:'print'});
  await page.pdf({path:pdfDir+'/ag-consultations-landscape.pdf',format:'A4',landscape:true,printBackground:true});
  await page.emulateMedia({media:'screen'});
  await page.evaluate(()=>window.__closeBajilPrint?.());
  const pdfBox=path=>{const bytes=fs.readFileSync(path,'latin1');const match=bytes.match(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)/);return match?{width:Number(match[1]),height:Number(match[2])}:null;};
  const pdfFiles=['ag-services-landscape','ag-services-portrait','ag-consultations-landscape','ag-consultations-portrait'];
  const pdfSizes=Object.fromEntries(pdfFiles.map(name=>[name,fs.statSync(pdfDir+'/'+name+'.pdf').size]));
  const pdfDimensions=Object.fromEntries(pdfFiles.map(name=>[name,pdfBox(pdfDir+'/'+name+'.pdf')]));
  if(pdfFiles.some(name=>pdfSizes[name]<1000||!pdfDimensions[name])||
     pdfDimensions['ag-services-landscape'].width<=pdfDimensions['ag-services-landscape'].height||
     pdfDimensions['ag-services-portrait'].width>=pdfDimensions['ag-services-portrait'].height||
     pdfDimensions['ag-consultations-landscape'].width<=pdfDimensions['ag-consultations-landscape'].height||
     pdfDimensions['ag-consultations-portrait'].width>=pdfDimensions['ag-consultations-portrait'].height)
   throw new Error('Both independent ledgers must each generate non-empty A4 portrait and landscape PDFs: '+JSON.stringify({pdfSizes,pdfDimensions}));
  console.log('PASS: both independent ledgers generated actual non-empty A4 portrait and landscape PDFs: '+JSON.stringify({pdfSizes,pdfDimensions}));
  if(errors.length)throw new Error('Uncaught browser errors: '+errors.join(' | '));
  console.log('PASS: every records table has a centered title and its own print button');
  console.log('PASS: individual print contains only its title and selected table, without logo, dashboard, other sections or action controls');
  console.log('PASS: printing preserves login state, active section and all record data');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
