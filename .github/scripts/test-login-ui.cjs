'use strict';
const { chromium } = require('playwright');
const fs = require('fs');
const source = fs.readFileSync('bajil_android_project/app/src/main/assets/index.html','utf8');
const codes = source.match(/String\.fromCharCode\(([0-9,]+)\)/);
if (!codes) throw new Error('Could not read the configured recovery credential from source');
const recoveryPassword = String.fromCharCode(...codes[1].split(',').map(Number));
const DBKEY='bajil_khalfiyah_v11', OLDKEY='bajil_khalfiyah_v10';
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();
  const pageErrors=[];
  page.on('pageerror',e=>pageErrors.push(String(e)));
  await page.route('https://**',route=>route.abort());
  await page.goto('http://127.0.0.1:8765/index.html',{waitUntil:'domcontentloaded'});
  await page.locator('#loginUser').fill('الخلفية');
  await page.locator('#loginPass').fill(recoveryPassword);
  await page.locator('#loginSubmitButton').click();
  await page.locator('#app').waitFor({state:'visible',timeout:8000});
  if(await page.locator('#login').isVisible())throw new Error('Fresh-install login left the login panel visible');
  console.log('PASS: real rendered login button click opens the app on a fresh install');
  const enter=await browser.newPage();
  await enter.route('https://**',route=>route.abort());
  await enter.goto('http://127.0.0.1:8765/index.html',{waitUntil:'domcontentloaded'});
  await enter.locator('#loginUser').fill('الخلفية');
  await enter.locator('#loginPass').fill(recoveryPassword);
  await enter.locator('#loginPass').press('Enter');
  await enter.locator('#app').waitFor({state:'visible',timeout:8000});
  console.log('PASS: real Enter key submits the login form');
  const legacy=await browser.newPage();
  await legacy.route('https://**',route=>route.abort());
  await legacy.addInitScript(({DBKEY,OLDKEY})=>{
   localStorage.setItem(DBKEY,'{corrupt-json');
   localStorage.setItem(OLDKEY,JSON.stringify({farmers:[{id:'KEEP-001',name:'preserved farmer'}],users:[{username:'الخلفية',password:'old-pass',role:'admin',active:true}]}));
  },{DBKEY,OLDKEY});
  await legacy.goto('http://127.0.0.1:8765/index.html',{waitUntil:'domcontentloaded'});
  await legacy.locator('#loginUser').fill('الخلفية');
  await legacy.locator('#loginPass').fill(recoveryPassword);
  await legacy.locator('#loginSubmitButton').click();
  await legacy.locator('#app').waitFor({state:'visible',timeout:8000});
  const saved=await legacy.evaluate(key=>JSON.parse(localStorage.getItem(key)),DBKEY);
  if(!saved.farmers||saved.farmers[0]?.id!=='KEEP-001')throw new Error('Legacy farmer record was not preserved after corrupted current database');
  if(saved.users?.[0]?.password!==recoveryPassword)throw new Error('Administrator recovery was not persisted');
  console.log('PASS: real UI recovery falls back from corrupt current storage and preserves legacy farmer records');
  if(pageErrors.length)throw new Error('Browser JavaScript errors: '+pageErrors.join(' | '));
  console.log('PASS: no uncaught browser JavaScript errors during real UI login');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
