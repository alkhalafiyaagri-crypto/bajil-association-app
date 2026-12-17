const fs=require('fs');
const source=fs.readFileSync('bajil_android_project/app/src/main/assets/index.html','utf8');
const required=[
 'id="bajil-uniform-form-fields-v1"',
 'grid-template-columns:repeat(4,minmax(0,1fr))!important',
 '-webkit-line-clamp:2!important',
 'height:2.7em!important',
 'height:40px!important',
 'height:38px!important',
 'العميل / المشتري',
 'المنتج / النشاط',
 'الموقع / القرية'
];
for(const value of required) if(!source.includes(value)) throw new Error('Uniform field layout requirement missing: '+value);
if(!source.includes('id="associationLoginForm"')||!source.includes('id="loginUser"')||!source.includes('id="loginPass"')) throw new Error('Association login markup is missing.');
if(!source.includes('function login(e)')) throw new Error('Association login handler is missing.');
console.log('PASS: section fields use one four-column row, labels share a two-line height, long labels are concise, and association login markup/handler remain present.');
