const fs=require('fs');
const vm=require('vm');
const source=fs.readFileSync('second-program/index.html','utf8');
function check(name,ok){if(!ok)throw new Error('Data-tools regression failed: '+name);console.log('PASS:',name)}
for(const marker of [
 'format:\'bajil-association-full-backup\'','backupChecksum','async function backup()','async function restore(e)',
 'await getStoredFiles()','replaceStoredFiles(bundle.files)','bytesToBase64(f.data)','base64ToBuffer(f.data)',
 'function exportCSVSelected()','function exportExcel()','Object.keys(db).filter(k=>Array.isArray(db[k]))',
 'function replaceStoredFiles(files)','function printAssociationSection()','async function previewImport(fileOverride=null)','اكتشاف ذكي متعدد الأقسام','اعتماد الاستيراد وحفظ جميع الأقسام المكتشفة','fileName.endsWith(\'.csv\')','function targetFromSheetName(name)','function commitImport(){','const nextTables={},stats=[]','classificationMode:automatic?\'auto\':\'manual\'','f.classificationMode===\'manual\'','strict-zero-top-login-v23','viewport-fit=cover','height:100dvh!important','id="printAppButton"','function parseCSV(text)','const priority=[\'farmers\',\'crops\',\'contracts\',\'loans\',\'agServices\'','buildWorkbookImportPlans(wb,chosen=\'auto\')','function uploadAssociationFiles()','async function classifyAssociationFileContent(file)','function buildWorkbookImportPlans(wb,chosen=\'auto\')','function prepareImportRows(rows,target)','function redistributeFiles()','strict-edge-to-edge-header-v24',
 'function renderFileLibrary()','function downloadAssociationFile(id)',"function exportHeader(key,sectionKey='')",'function exportEnrichRow(key,item)','function styleExportSheet(ws)','EAF3FF','function exportExcel()','A4 landscape','function deleteAssociationFile(id)',
 'indexedDB.open(\'bajil-association-files\',1)','function classifyAssociationFile(name,type)',
 'if(b.dataset.tab===\'files\')renderFileLibrary()','full-data-tools-and-zero-top-gap-v22',
 '#app,.wrap{margin-top:0!important;padding-top:0!important}',
 '.panel.active{display:block!important}','<script src="./xlsx.full.min.js"></script>',
 'النسخة الكاملة بما فيها الملفات المرفوعة','exportCSVSelected()'
])check(marker,source.includes(marker));
const start=source.indexOf('function parseCSV(text)');
const end=source.indexOf('\nfunction commitImport()',start);
check('CSV parser exists in an isolated source block',start>=0&&end>start);
const parser=source.slice(start,end);
const parse=vm.runInNewContext(parser+';parseCSV');
const comma=parse('اسم,ملاحظة\r\nنايف,"قال ""مرحباً"", اليوم"');
check('CSV supports quoted commas and escaped quotes',comma.length===1&&comma[0].ملاحظة==='قال "مرحباً", اليوم');
const semi=parse('اسم;قرية\nمزارع 1;الخلفية');
check('CSV auto-detects semicolon delimiter',semi.length===1&&semi[0].قرية==='الخلفية');
const multiline=parse('name,notes\nA,"first line\nsecond line"');
check('CSV supports quoted multiline cells',multiline.length===1&&multiline[0].notes==='first line\nsecond line');
const checksumStart=source.indexOf('function backupChecksum('),checksumEnd=source.indexOf('\nfunction openFileStore',checksumStart);
check('Backup checksum helper exists',checksumStart>=0&&checksumEnd>checksumStart);
check('Restore snapshots existing file store before replacing the backup',source.includes('previousFiles=wrapped?await getStoredFiles():[]'));
check('Restore rollback restores prior IndexedDB files after a later failure',source.includes('replaceStoredFiles(previousFiles.map(f=>({...f,data:bytesToBase64(f.data)})))'));
check('Restore rollback restores the prior in-memory database reference',source.includes('catch(restoreError){db=previousDb;const rollbackErrors=[]'));
check('Restore reports rollback failures instead of silently leaving mixed data',source.includes("if(rollbackErrors.length)throw Error(restoreError.message+'؛ '+rollbackErrors.join('؛ '))"));
const checksum=vm.runInNewContext(source.slice(checksumStart,checksumEnd)+';backupChecksum');
check('Backup checksum is deterministic',checksum('bajil')===checksum('bajil')&&checksum('bajil')!==checksum('other'));

// Verify V39 section-specific export columns and card-free printing.
for(const marker of ['function getSectionExportColumns','function getSectionExportHeader',"marketingOps:'marketingUnit'","communityInitiatives:'initiativesUnit'","finDirectorOrders:'finDirector'","finAccountantEntries:'finAccountant'"]){
 check('V39 section-specific export schema marker: '+marker,source.includes(marker));
}
check('V39 Excel export no longer appends unrelated farmer identity fields',!source.includes('rows=(db[key]||[]).map(item=>exportEnrichRow(key,item))'));
check('V39 CSV and Excel share section field-order helper',source.includes('columns=getSectionExportColumns(key,rows)'));
check('V39 print function strips dashboard and statistic cards',source.includes('Always remove dashboard/statistic display cards')&&source.includes('.summary-card,.metric-card,.display-card,[data-print-exclude]'));
check('V39 print stylesheet hides dashboard/statistic cards',source.includes('.dashboard-kpis,.dashboard-card,.stat-card,.summary-card,.metric-card,.display-card,[data-print-exclude]{display:none!important}'));

for(const id of ['marketingUnit','initiativesUnit','financialUnitMaster','smartAccounting','finDirector','finAccountant']){
 check('V38 department tab and matching panel exist: '+id,
  new RegExp('data-tab="'+id+'"').test(source)&&new RegExp('<section id="'+id+'" class="panel"').test(source));
}
for(const marker of ['marketingOps:[]','communityInitiatives:[]','finDirectorOrders:[]','finAccountantEntries:[]',
 'function renderMarketing','function renderInitiatives','function renderMasterFinancialUnit',
 'function renderFinDirector','function renderFinAccountant','function runSmartAccountingEngine',
 'postToFinanceAndJournal({','id="marketingForm"','id="initiativeForm"','id="masterFinQuickForm"',
 'id="finDirectorForm"','id="finAccountantForm"']){
 check('V38 integrated unit data and workflow marker: '+marker,source.includes(marker));
}
check('V38 unit records are normalized when loading older local databases',
 source.includes('marketingOps:Array.isArray(d.marketingOps)?d.marketingOps:[]')&&
 source.includes('communityInitiatives:Array.isArray(d.communityInitiatives)?d.communityInitiatives:[]')&&
 source.includes('finDirectorOrders:Array.isArray(d.finDirectorOrders)?d.finDirectorOrders:[]')&&
 source.includes('finAccountantEntries:Array.isArray(d.finAccountantEntries)?d.finAccountantEntries:[]'));


for(const marker of ['function getSectionExportColumns','function getSectionExportHeader','marketingOps:\'marketingUnit\'','communityInitiatives:\'initiativesUnit\'','finDirectorOrders:\'finDirector\'','finAccountantEntries:\'finAccountant\'']){
 check('V39 section-specific export schema marker: '+marker,source.includes(marker));
}
check('V39 Excel export no longer enriches section records with unrelated farmer fields',!source.includes('rows=(db[key]||[]).map(item=>exportEnrichRow(key,item))'));
check('V39 CSV and Excel use the same section field-order helper',source.includes('columns=getSectionExportColumns(key,rows)'));
check('V40 export schema includes every form field even when the section has no records',source.includes('return [...fields,...extras]'));
check('V40 export headers always combine Arabic and English labels',source.includes("return arabic+' / '+english"));
check('V40 XLSX writer explicitly emits a real XLSX workbook',source.includes("{bookType:'xlsx',compression:true}"));
check('V40 section field schemas are mapped to their own forms for stable order',source.includes('const exportFormMap='));
check('V40 empty audit/file-library sheets retain explicit stable schemas',source.includes("const exportStaticFields={auditLog:['time','user','role','actionType','details'],fileLibrary:['id','name','type','size','category','detectedTables','classificationMode','uploadedAt']}"));
check('V39 invoice and report printing always strips display cards',source.includes('Always remove dashboard/statistic display cards')&&source.includes('.summary-card,.metric-card,.display-card,[data-print-exclude]'));
check('V39 section print CSS hides dashboard display cards',source.includes('.dashboard-kpis,.dashboard-card,.stat-card,.summary-card,.metric-card,.display-card,[data-print-exclude]{display:none!important}'));
check('V40 all direct print routes have a global card exclusion stylesheet',source.includes('id="bajil-universal-print-card-exclusion"')&&source.includes('@media print{.kpis,.kpi,.dashboard-kpis,.dashboard-card,.stat-card,.summary-card,.metric-card,.display-card,[data-print-exclude]{display:none!important;visibility:hidden!important}}'));
check('section printing resolves each table title from its own record toolbar or tbody id',source.includes('const recordToolbar=wrap.previousElementSibling?.matches(\'.bajil-record-toolbar\')?wrap.previousElementSibling:null')&&source.includes('const knownRecordTitles={agServiceRows:')&&source.includes('const title=String(explicitRecordTitle||knownRecordTitles[bodyId]||fallbackTitle)'));
check('each printed section record is isolated with its own title and page break',source.includes('bajil-print-record-page')&&source.includes('bajil-print-record-title')&&source.includes("index===recordTables.length-1?'auto':'page'"));
check('section print excludes unrelated forms and controls from each record',source.includes("tableCopy.querySelectorAll('button,.noprint,[data-print-exclude],input,select,textarea,.bajil-record-toolbar')"));
check('individual record print uses A4 without forcing orientation',source.includes('@page{size:auto!important;margin:4mm!important}')&&!source.includes('size:auto landscape'));
check('individual record print hides buttons and print-only controls',source.includes('.bajil-record-only .bajil-print-content button')&&source.includes('.bajil-record-only .bajil-print-close{display:none!important;visibility:hidden!important}'));

for(const marker of ['bajil-section-custom-fields-v1','customFieldDefinitions','data-new-label','data-new-type','data-new-options','data-add-custom','data-custom-fields-grid','bajil-custom-field','window.addEventListener(\'bajil:units-ready\',start)','Object.fromEntries(new FormData(e.target))']){
 check('V1 section custom-field extension marker: '+marker,source.includes(marker));
}

check('section Excel bilingual headers resolve labels from the exact data section, including linked-farmer schemas',source.includes('bajilStrictFarmerHeader(k,spec.dataKey,spec.departmentUnit?')&&source.includes("animalCount:['عدد الحيوانات','Animal Count']")&&source.includes("medicineName:['اسم الدواء أو اللقاح','Medicine Name']"));
check('section Excel metadata tracks the actual displayed columns so re-import remains aligned',source.includes('columns:JSON.stringify(outColumns),originalKeys:JSON.stringify(originalKeys)')&&source.includes("ws['!cols']=[...outColumns.map(()=>({wch:18})),{wch:2,hidden:true}]"));
console.log('All data management regression checks passed.');


const farmerProfileStart=source.indexOf('id="bajil-linked-farmer-profile-fields-v1"');
check('linked farmer profile auto-fill module exists',farmerProfileStart>=0);
const farmerProfileSource=source.slice(farmerProfileStart,farmerProfileStart+7000);
for(const key of ['linkedFarmerName','linkedFarmerCardType','linkedFarmerCardNumber','linkedFarmerVillage','linkedFarmerIsolation','linkedFarmerDistrict','linkedFarmerGovernorate','linkedFarmerPhone'])check('linked farmer snapshot field '+key,farmerProfileSource.includes(key));
check('farmer identity fields are synchronized before form submission',farmerProfileSource.includes("form.addEventListener('submit',sync,true)"));
check('farmer profile updates on selection changes',farmerProfileSource.includes("select.addEventListener('change',sync)"));
const farmerLinkedForms=[...source.matchAll(/<form\b[^>]*\bid=["']([^"']+)["'][^>]*>([\s\S]*?)<\/form>/gi)].filter(m=>/class=["'][^"']*farmerOpts/.test(m[2]));
check('all farmer-linked forms receive the shared profile fields',farmerLinkedForms.length===18);

check('export keeps farmer identity snapshots when a farmer master record is unavailable',source.includes('row.linkedFarmerName')&&source.includes('snapshot[field]'));

check('linked farmer export ordering helper exists',source.includes('function bajilOrderFarmerColumns(columns,rows,key='));
check('strict farmer export schema orders identity before section fields and location after',source.includes("columns:['farmerName','cardType','cardNumber',...sectionFields,'village','isolation','district','governorate','phone','notes']"));
check('strict farmer export schema excludes duplicate identity and metadata fields',source.includes("const reserved=new Set([...Object.values(aliases).flat()"));
check('notes are the final strict farmer export column',source.includes("'governorate','phone','notes']"));
check('full workbook projects linked records onto the strict field list',source.includes('bajilStrictFarmerSchema(key,rows,allowedFields=null)'));
check('department workbook projects rows onto the strict field list',source.includes('const outputRow=schema?bajilStrictFarmerRow(spec.dataKey,row,schema):row'));
check('CSV export uses strict farmer rows and exact headers',source.includes('bajilStrictFarmerRow(key,r,schema)'));
check('printed tables are rebuilt in the requested order without duplicate columns',source.includes('function bajilAugmentPrintedFarmerTables(content)'));

check('strict linked farmer export schema has only required identity section location and notes columns',source.includes("columns:['farmerName','cardType','cardNumber',...sectionFields,'village','isolation','district','governorate','phone','notes']"));
check('strict export schema excludes farmer metadata and duplicate identity aliases',source.includes("const reserved=new Set([...Object.values(aliases).flat(),'id','farmerId','memberId','farmer_id','member_id'"));
check('CSV uses strict linked farmer rows and exact headers',source.includes('schema?enriched.map(r=>bajilStrictFarmerRow(key,r,schema)):enriched'));
check('Excel exports project linked farmer rows onto strict columns',source.includes('schema?enriched.map(r=>bajilStrictFarmerRow(key,r,schema)):enriched'));
check('print rebuilds farmer-linked tables in the requested order without duplicate columns',source.includes('function bajilAugmentPrintedFarmerTables(content)')&&source.includes("['اسم المزارع','نوع البطاقة','رقم البطاقة'"));

check('linked farmer headers preserve the exact Arabic field name and include its English equivalent',source.includes("function bajilStrictFarmerHeader(k,key='',fieldLabels=null)")&&source.includes("farmerName:['اسم المزارع','Farmer Name']")&&source.includes("cardNumber:['رقم البطاقة','Card Number']"));

check('export headers show Arabic and English names of the same form field',source.includes("return arabic+' / '+english"));
check('all section Excel headers use the exact visible field label and bilingual counterpart without generic labels',source.includes("arabic=label||pair?.[0]||String(field||'')")&&source.includes("el?.getAttribute('data-english')||el?.getAttribute('data-en')")&&source.includes("english=el?.getAttribute('data-english')||el?.getAttribute('data-en')||el?.dataset?.english||el?.dataset?.en||pair?.[1]||exportEnglishFieldName(field)"));
check('farmer identity and location headers are bilingual names of the same fields',source.includes("farmerName:['اسم المزارع','Farmer Name']")&&source.includes("cardNumber:['رقم البطاقة','Card Number']"));
check('every main Excel sheet applies the strict section schema before writing rows',source.includes('bajilStrictFarmerSchema(dataKey,rows,columns)')&&source.includes('getSectionExportColumns(key,rows)')&&source.includes('k=>getSectionExportHeader(key,k),key'));
check('department sheets use the exact Arabic and English labels declared on each department form field',source.includes('fieldByKey=new Map(fields.map(f=>[f.key,f]))')&&source.includes("arabic=String(field?.arabic||'').trim(),english=String(field?.english||'').trim()")&&source.includes("return arabic+' / '+english")&&source.includes('اسم الحقل العربي أو الإنجليزي غير محدد في القسم'));
check('single-section Excel export uses the same bilingual field-label resolver',source.includes("schema?bajilStrictFarmerHeader(k,key):exportHeader(k,key)"));
check('no generic invented Arabic export headers remain',!source.includes("'البيان '+String(key)")&&!source.includes("arabic=label||pair?.[0]||'البيان'"));
check('CSV bilingual headers pass the section key and strict schema columns',source.includes('bajilStrictFarmerSchema(key,enriched,baseColumns)')&&source.includes('bajilStrictFarmerHeader(k,key)'));
check('Arabic form labels take precedence over technical field keys and English transliteration',source.includes("arabic=label||pair?.[0]||String(field||'')")&&!source.includes("arabic=label||pair?.[0]||'البيان'"));