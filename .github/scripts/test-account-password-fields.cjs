'use strict';
const fs=require('fs');
const html=fs.readFileSync('bajil_android_project/app/src/main/assets/index.html','utf8');
function check(ok,message){if(!ok)throw new Error(message)}
function formBody(id){
 const start=html.indexOf('<form id="'+id+'">');
 if(start<0)throw new Error(id+' is missing');
 const bodyStart=html.indexOf('>',start)+1;
 const end=html.indexOf('</form>',bodyStart);
 if(end<0)throw new Error(id+' closing tag is missing');
 return html.slice(bodyStart,end);
}
const users=formBody('userForm');
const settings=formBody('credentialsForm');
check((users.split('<label>كلمة المرور الجديدة</label>').length-1)===1,'userForm password label must be exactly كلمة المرور الجديدة');
check(!users.includes('اتركها فارغة دون تغيير'),'userForm helper phrase was not removed');
check((settings.split('<label>كلمة المرور الجديدة</label>').length-1)===1,'credentialsForm password label must be exactly كلمة المرور الجديدة');
check(!settings.includes('12 حرفاً على الأقل'),'settings helper phrase was not removed');
check(html.includes('id="bajil-user-password-fields-uniform-v1"'),'scoped equal-field CSS is missing');
check(html.includes('#users #userForm .grid')&&html.includes('#settings #credentialsForm .grid'),'uniform CSS must target only the two requested forms');
check(html.includes('grid-template-columns:repeat(4,minmax(0,1fr))'),'four equal columns are missing');
check(html.includes('height:39px!important')&&html.includes('height:36px!important'),'uniform field heights are missing');
check((html.split('كلمة المرور الجديدة (12 حرفاً على الأقل)').length-1)===1,'the separate main-login password policy label must remain unchanged');
console.log('PASS: requested password labels shortened; both target forms have scoped equal-width, one-line, equal-height fields; main login policy label preserved.');
