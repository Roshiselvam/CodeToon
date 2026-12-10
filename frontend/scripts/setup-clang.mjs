import fs from "node:fs";
import path from "node:path";

const distDir = path.join("node_modules", "clang.js", "dist");
const outDir = path.join("public", "clang");

fs.mkdirSync(outDir, { recursive: true });

// 1. Copy the compiler files so the site serves them itself
for (const file of ["clang.wasm", "lld.wasm", "memfs.wasm", "sysroot.tar"]) {
  fs.copyFileSync(path.join(distDir, file), path.join(outDir, file));
  console.log("Copied", file);
}

// 2. Extract the worker that is embedded (base64) inside clang.js
const source = fs.readFileSync(path.join(distDir, "clang.js"), "utf8");
const match = source.match(/"(Lyog[A-Za-z0-9+\/=]+)"/);

if (!match) {
  console.error("FAILED: could not find the embedded worker in clang.js");
  process.exit(1);
}

let worker = Buffer.from(match[1], "base64").toString("utf8");


// Allow the same compiler to select C or C++ mode.
function replaceRequired(source, search, replacement, label) {
  if (!source.includes(search)) {
    console.error(`FAILED: could not find ${label}`);
    process.exit(1);
  }

  return source.replace(search, replacement);
}

// Default to C++ so the existing C++ runner remains compatible.
worker = replaceRequired(
  worker,
  '"-x","c++",e)',
  '"-x",t.language||"c++",e)',
  "compiler language flag"
);

// Pass the selected language into the compiler.
worker = replaceRequired(
  worker,
  'async compileLinkRun({name:t,code:e}){',
  'async compileLinkRun({name:t,code:e,language:l}){',
  "compileLinkRun language parameter"
);

worker = replaceRequired(
  worker,
  'this.compile({input:i,code:e,obj:r})',
  'this.compile({input:i,code:e,obj:r,language:l})',
  "compiler language parameter"
);


// 3. Patch: report when a run ends, feed input, and wait for typed input
const anchor = "r=await s.compileLinkRun(h)";

if (!worker.includes(anchor)) {
  console.error("FAILED: the expected code was not found in the worker");
  process.exit(1);
}

const replacement = `i.postMessage({id:"started"}),s.memfs.setStdinStr(h.stdin||"");
if(h.sab){
  var ctl=new Int32Array(h.sab,0,2),dat=new Uint8Array(h.sab,8),dec=new TextDecoder(),buf=h.stdin||"",eof=false,mf=s.memfs;
  mf.stdinStr={
    get length(){
      if(!eof&&mf.stdinStrPos>=buf.length){
        Atomics.store(ctl,0,0);
        i.postMessage({id:"needInput"});
        Atomics.wait(ctl,0,0);
        if(Atomics.load(ctl,0)===2){eof=true}
        else{buf+=dec.decode(dat.slice(0,Atomics.load(ctl,1)))}
      }
      return buf.length
    },
    substr:function(a,b){return buf.substr(a,b)}
  }
}
try{r=await s.compileLinkRun(h);i.postMessage({id:"done",ok:true})}catch(x){i.postMessage({id:"done",ok:false,error:String(x&&x.message||x)})}`;

worker = worker.replace(anchor, () => replacement);

// 4. Syntax check (parses only, does not run)
try {
  new Function(worker);
  console.log("Syntax check OK");
} catch (error) {
  console.error("FAILED: patched worker has a syntax error:", error.message);
  process.exit(1);
}

fs.writeFileSync(path.join(outDir, "worker.js"), worker);
console.log("Wrote public/clang/worker.js");