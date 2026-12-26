// Tiny binary container: [u32 jsonLen][json][pad][typed arrays...]
export function pack(meta, arrays){ const parts=[]; let off=0; const desc={};
  for(const [k,a] of Object.entries(arrays)){ off=(off+3)&~3; desc[k]={t:a.constructor.name,o:off,n:a.length}; parts.push([off,Buffer.from(a.buffer,a.byteOffset,a.byteLength)]); off+=a.byteLength; }
  let j=Buffer.from(JSON.stringify({...meta,arrays:desc})); while((j.length+4)%4) j=Buffer.concat([j,Buffer.from(' ')]);
  const out=Buffer.alloc(4+j.length+off); out.writeUInt32LE(j.length,0); j.copy(out,4); for(const [o,b] of parts) b.copy(out,4+j.length+o); return out; }
