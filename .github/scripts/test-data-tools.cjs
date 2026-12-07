const fs=require('fs');
const vm=require('vm');
const source=fs.readFileSync('second-program/index.html','utf8');
function check(name,ok){if(!ok)throw new Error('Data-tools regression failed: '+name);console.log('PASS:',name)}
for(const marker of [
 'format:\'bajil-association-full-backup\'','backupChecksum','async function backup()','async function restore(e)',
 'await getStoredFiles()','replaceStoredFiles(bundle.files)','bytesToBase64(f.data)','base64ToBuffer(f.data)',
 'function exportCSVSelected()','function exportExcel()','Object.keys(db).filter(k=>Array.isArray(db[k]))',
 'function replaceStoredFiles(files)','function printAssociationSection()','async function previewImport(fileOverride=null)','اكتشاف ذكي متعدد الأقسام','اعتماد الاستيراد وحفظ جميع الأقسام المكتشفة','fileName.endsWith(\'.csv\')','function targetFromSheetName(name)','function commitImport(){','const nextTables={},stats=[]','classificationMode:automatic?\'auto\':\'manual\'','f.classificationMode===\'manual\'','strict-zero-top-login-v23','viewport-fit=cover','height:100dvh!important','id="printAppButton"','function parseCSV(text)','const priority=[\'farmers\',\'crops\',\'contracts\',\'loans\',\'agServices\'','buildWorkbookImportPlans(wb,chosen=\'auto\')','function uploadAssociationFiles()','async function classifyAssociationFileContent(file)','function buildWorkbookImportPlans(wb,chosen=\'auto\')','function prepareImportRows(rows,target)','function redistributeFiles()','strict-edge-to-edge-header-v24',
 'function renderFileLibrary()','function downloadAssociationFile(id)','function exportHeader(key)','function exportEnrichRow(key,item)','function styleExportSheet(ws)','EAF3FF','function exportExcel()','A4 landscape','function deleteAssociationFile(id)',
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
const checksum=vm.runInNewContext(source.slice(checksumStart,checksumEnd)+';backupChecksum');
check('Backup checksum is deterministic',checksum('bajil')===checksum('bajil')&&checksum('bajil')!==checksum('other'));

// Verify bilingual, single-cell headings and automatic farmer identity enrichment in every section export.
const exportStart=source.indexOf('const exportFieldLabels=');
const exportEnd=source.indexOf('\nfunction styleExportSheet',exportStart);
check('Bilingual export helper block exists',exportStart>=0&&exportEnd>exportStart);
const exportHelpers=vm.runInNewContext(source.slice(exportStart,exportEnd)+';({exportHeader,exportEnrichRow,farmerExportFields})',{
 db:{farmers:[{id:'F-100',name:'مزارع الاختبار',cardType:'بطاقة شخصية',cardNumber:'123456',village:'قرية الاختبار',isolation:'الخلفية',district:'باجل',governorate:'الحديدة',phone:'777123456'}]}
});
check('Arabic and English headings share one cell without line break',exportHelpers.exportHeader('farmerName')==='اسم المزارع Farmer Name'&&!exportHelpers.exportHeader('farmerName').includes('\n'));
const linked=exportHelpers.exportEnrichRow('crops',{farmerId:'F-100',type:'ذرة بيضاء',area:2});
check('Section rows automatically receive all linked farmer identity fields',linked.farmerName==='مزارع الاختبار'&&linked.cardType==='بطاقة شخصية'&&linked.cardNumber==='123456'&&linked.village==='قرية الاختبار'&&linked.isolation==='الخلفية'&&linked.district==='باجل'&&linked.governorate==='الحديدة'&&linked.phone==='777123456');
const farmerRow=exportHelpers.exportEnrichRow('farmers',{id:'F-100',name:'مزارع الاختبار'});
check('Farmer export resolves its own identity and contact fields',farmerRow.name==='مزارع الاختبار'&&farmerRow.phone==='777123456'&&farmerRow.cardNumber==='123456');
const unmatched=exportHelpers.exportEnrichRow('loans',{farmerId:'UNKNOWN'});
check('Missing farmer link stays blank instead of inventing locality or identity',unmatched.farmerName===''&&unmatched.village===''&&unmatched.isolation===''&&unmatched.district===''&&unmatched.governorate===''&&unmatched.phone==='');
check('All mandatory farmer columns are included in every export',JSON.stringify(exportHelpers.farmerExportFields)===JSON.stringify(['farmerName','cardType','cardNumber','village','isolation','district','governorate','phone']));
check('Farmer section does not duplicate the farmer name column',source.includes("key==='farmers'?farmerExportFields.filter(k=>k!=='farmerName'):farmerExportFields"));
check('CSV and Excel selected-section exporters use enriched bilingual rows',source.includes("keys.map(k=>cell(exportHeader(k)))")&&source.includes("rows.map(x=>exportEnrichRow(target,x))")&&source.includes("const identityColumns=key==='farmers'?farmerExportFields.filter")&&source.includes("...identityColumns"));
check('Landscape print uses zero page margins and fills page row groups',source.includes('@page{size:A4 landscape;margin:0}')&&source.includes('min-height:196mm')&&source.includes('const extra=Math.max(0,g.capacity-g.used)/g.rows.length'));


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
check('V39 invoice and report printing always strips display cards',source.includes('Always remove dashboard/statistic display cards')&&source.includes('.summary-card,.metric-card,.display-card,[data-print-exclude]'));
check('V39 section print CSS hides dashboard display cards',source.includes('.dashboard-kpis,.dashboard-card,.stat-card,.summary-card,.metric-card,.display-card,[data-print-exclude]{display:none!important}'));
\nconsole.log('All data management regression checks passed.');
