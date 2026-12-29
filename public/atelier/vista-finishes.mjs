// Keep the finished model's individual board shades in the viewer and export.
const boards = {
 pine:['#d3a06c','#d8aa73','#e0b67e','#dcaf79','#dab386','#d6ac7f','#d8b07e','#c59163','#cc9867','#bc8c5e','#e5bc90','#ecc79e','#eac493','#deb68b','#e9c298'],
 oak:['#d2b18a','#d4b492','#ddbe98','#cead87','#e1c19d','#d5b893','#d7b691'],
 cedar:['#a2653b','#815743']
}
const natural={pine:'#e0b67e',oak:'#d5b893',cedar:'#a2653b'}
const stains={
 Dark:{oak:'#634532',cedar:'#603926',pine:'#906a4c'},
 Blond:{oak:'#e7c491',cedar:'#d6ad79',pine:'#edcf9b'}
}
for(const [type,list] of Object.entries(boards)){
 for(const finish of Object.values(stains)){
  for(const shade of list){
   const shift=i=>parseInt(shade.slice(i,i+2),16)-parseInt(natural[type].slice(i,i+2),16)
   const adjust=i=>Math.max(0,Math.min(255,parseInt(finish[type].slice(i,i+2),16)+shift(i))).toString(16).padStart(2,'0')
   finish[shade]='#'+[1,3,5].map(adjust).join('')
  }
 }
}
const silver=new Set(['#e4e8eb','#d8dde1','#c6ced2','#c3c6c5'])
export {stains,silver}
