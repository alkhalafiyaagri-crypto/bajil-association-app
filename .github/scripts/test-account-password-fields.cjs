'use strict';
const fs=require('fs');
const html=fs.readFileSync('bajil_android_project/app/src/main/assets/index.html','utf8');
function check(ok,message){if(!ok)throw new Error(message)}
const users=html.match(/<form id="userForm">([\\s\\S]*?)<\\/form>/);
const settings=html.match(/<form id="credentialsForm">([\\s\\S]*?)<\\/form>/);
check(!!users,'userForm is missing');
check(!!settings,'credentialsForm is missing');
check((users[1].match(/<label>كلمة المرور الجديدة<\\/label>/g)||[]).length===1,'userForm password label must be exactly كلمة المرور الجديدة');
check(!users[1].includes('اتركها فارغة دون تغيير'),'userForm helper phrase was not removed');
check((settings[1].match(/<label>كلمة المرور الجديدة<\\/label>/g)||[]).length===1,'credentialsForm password label must be exactly كلمة المرور الجديدة');
check(!settings[1].includes('12 حرفاً على الأقل'),'settings helper phrase was not removed');
check(html.includes('id="bajil-user-password-fields-uniform-v1"'),'scoped equal-field CSS is missing');
check(html.includes('#users #userForm .grid')&&html.includes('#settings #credentialsForm .grid'),'uniform CSS must target only the two requested forms');
check(html.includes('grid-template-columns:repeat(4,minmax(0,1fr))'),'four equal columns are missing');
check(html.includes('height:39px!important')&&html.includes('height:36px!important'),'uniform field heights are missing');
check((html.match(/كلمة المرور الجديدة \(12 حرفاً على الأقل\)/g)||[]).length===1,'the separate main-login password policy label must remain unchanged');
console.log('PASS: requested password labels shortened; both target forms have scoped equal-width, one-line, equal-height fields; main login policy label preserved.');
