// Run at the repository root after installing the bundle in lab28.
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import assert from 'node:assert/strict';
const child=spawn(process.execPath,[process.argv[2],'--profile','lab28','--patch','dsh/test/host.patch.yml'],{stdio:['ignore','pipe','inherit']});
const timer=setTimeout(()=>child.kill(),30000);
const results=[];
try{
 for await(const line of createInterface({input:child.stdout})){
  if(!line.startsWith('SVG_RESULT '))continue;
  results.push(JSON.parse(line.slice(11)));
  if(results.length===3)break;
 }
 assert.deepEqual(results.map(r=>r.report.issues.length),[0,3,1]);
 assert.equal(results[0].report.shapes,5);
 assert.equal(results[2].report.complete,false);
 console.log(JSON.stringify(results,null,2));
}finally{clearTimeout(timer);child.kill();}
