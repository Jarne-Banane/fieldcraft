// Run local TypeScript data loaders under Node without introducing another runtime.
const ts=require("typescript"),fs=require("node:fs"),path=require("node:path");
const Module=require("node:module"),resolve=Module._resolveFilename;
Module._resolveFilename=function(name,...args){
  return resolve.call(this,name.startsWith("@/")?path.resolve("src",name.slice(2)):name,...args);
};
require.extensions[".ts"]=function(mod,file){
  mod._compile(ts.transpileModule(fs.readFileSync(file,"utf8"),{
    compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true}
  }).outputText,file);
};
