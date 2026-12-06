const fs=require('fs');
const vm=require('vm');
const source=fs.readFileSync('second-program/index.html','utf8');
function check(name,ok){if(!ok)throw new Error('Data-tools regression failed: '+name);console.log('PASS:',name)}
for(const marker of [
 'format:\'bajil-association-full-backup\'','backupChecksum','async function backup()','async function restore(e)',
 'await getStoredFiles()','replaceStoredFiles(bundle.files)','bytesToBase64(f.data)','base64ToBuffer(f.data)',
 'function exportCSVSelected()','function exportExcel()','Object.keys(db).filter(k=>Array.isArray(db[k]))',
 'function replaceStoredFiles(files)','function printAssociationSection()','async function previewImport(fileOverride=null)','اكتشاف ذكي متعدد الأقسام','اعتماد الاستيراد وحفظ جميع الأقسام المكتشفة','fileName.endsWith(\'.csv\')','function targetFromSheetName(name)','function commitImport(){','const nextTables={},stats=[]','classificationMode:automatic?\'auto\':\'manual\'','f.classificationMode===\'manual\'','strict-zero-top-login-v23','viewport-fit=cover','height:100dvh!important','id="printAppButton"','function parseCSV(text)','const priority=[\'farmers\',\'crops\',\'contracts\',\'loans\',\'agServices\']','buildWorkbookImportPlans(wb,chosen=\'auto\')','function uploadAssociationFiles()','async function classifyAssociationFileContent(file)','function buildWorkbookImportPlans(wb,chosen=\'auto\')','function prepareImportRows(rows,target)','function redistributeFiles()','strict-edge-to-edge-header-v24',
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
console.log('All data management regression checks passed.');
