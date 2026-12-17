import { resolve } from 'node:path';
import { boot,root } from './host/Bootstrap.js';
import { configuration,load,type Entry } from './host/Loader.js';
import { Repl } from './cli/Repl.js';

const defaults:Entry[]=[
];
const {registry,cli}=await boot();
const args=process.argv.slice(2);
const file=args[0]==='--config'?resolve(args[1]??''):resolve(root,'plugins.config.json');
const report=(s:string)=>console.log(s.replace(/[\r\n]+/g,' '));
const entries=args[0]==='--config'?configuration(file,report):args[0]==='--bare'?[]:defaults;
await load(registry,entries,file,report);
await new Repl(cli).run();
