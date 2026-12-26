const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs");
const returns = vm.runInNewContext(fs.readFileSync(__dirname+"/../management.js","utf8")+"; BoardGame.returns");
for(const [boom,policy,available,winner] of [[true,0,60,0],[true,1,28,1],[false,2,60,2],[false,1,60,3]]){
 const net=Array.from(returns(boom,policy),(v,i)=>available<[60,28,36,0][i]?-Infinity:v-[60,28,36,0][i]);
 assert.equal(net.indexOf(Math.max(...net)),winner);
 assert.equal(net.filter(x=>x===net[winner]).length,1);
}
