import {cpSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const npm=process.platform==='win32'?'npm.cmd':'npm';
execFileSync(npm,['--prefix','release-v18/privy','run','build','--','--base=/privy/'],{stdio:'inherit'});
rmSync('site-dist',{recursive:true,force:true});
cpSync('release-v18/site','site-dist',{recursive:true});
cpSync('release-v18/privy/dist','site-dist/privy',{recursive:true});
