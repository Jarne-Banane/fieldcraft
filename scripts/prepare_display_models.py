"""Normalize display coordinates, close missing cylinder bases and separate touching solids.
Uses archived sources, never modifies design coordinates in the source archive."""
import sys, json, struct, shutil
from collections import Counter
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from scripts.render_all_thumbnails import read_glb,load_transformed_primitives
from qa_gate import run_geometric_checks

def edges(idx):
    return [tuple(sorted((a,b))) for a,b,c in idx for a,b in ((a,b),(b,c),(c,a))]

def separate(pos,idx):
    # Sequentially emitted closed components. Never cut a shell at a shared edge.
    _,inv=np.unique(np.rint(pos*10000),axis=0,return_inverse=True)
    e=edges(inv[idx].tolist())
    if max(Counter(e).values())<=2:return [idx]
    parts=[];start=0;open_set=set();seen=set()
    for i in range(len(idx)):
        for edge in e[3*i:3*i+3]:
            if edge in open_set: open_set.remove(edge)
            elif edge in seen:return [idx]
            else:open_set.add(edge);seen.add(edge)
        if not open_set:
            parts.append((idx[start:i+1],seen));seen=set();start=i+1
    if open_set:return [idx]
    buckets=[]
    for tris,used in parts:
        for existing,group in buckets:
            if existing.isdisjoint(used):
                existing.update(used);group.append(tris);break
        else:buckets.append((used,[tris]))
    return [np.vstack(g) for _,g in buckets]

def bases(pos,idx):
    # Only repeated 4-vertex side, 3-vertex cap pairs. Never fill a design opening.
    if len(pos)%7 or len(idx)*7!=len(pos)*3:return None
    side=pos.reshape(-1,7,3)
    if not np.allclose(side[:,2],side[:,5]) or not np.allclose(side[:,3],side[:,6]):return None
    caps=[]
    for center in np.unique(side[:,4],axis=0):
        strip=side[np.all(side[:,4]==center,axis=1)]
        a,b=strip[:,0],strip[:,1]
        if len(a)<6 or not np.allclose(b,np.roll(a,-1,axis=0),atol=1e-6):return None
        if np.ptp(a[:,1])>1e-6 or center[1]<=a[0,1] or np.ptp(np.linalg.norm(a-a.mean(0),axis=1))>1e-5:return None
        for p,q in zip(a,b):
            tri=np.array([a.mean(0),p,q])
            if np.cross(tri[1]-tri[0],tri[2]-tri[0])[1]>0:tri=tri[[0,2,1]]
            caps.extend(tri)
    return np.array(caps)

def repair_surfaces(project,material,pos,idx):
    # Only replace the identified single sheets and missing bottom disks.
    thickness={
      ('fibonacci-spiral-dome','mat_floor_sheathing'):23/32*.0254,
      ('fibonacci-spiral-dome','mat_roof_sheathing'):7/16*.0254,
      ('fibonacci-spiral-dome','mat_oculus_glazing'):.025,
      ('ocotillo-24-hyperboloid','Bronze_Polycarb'):.016
    }.get((project,material))
    if not thickness and not(project=='rimshot-cantilever-observatory' and material in ('steel_galv','pbr_charcoal','brass_accent')):return None
    _,pick,inv=np.unique(np.round(pos.astype(float),5),axis=0,return_index=True,return_inverse=True)
    v=pos[pick].astype(float);t=inv.reshape(-1)[idx].copy()
    def normals(tr):
        a,b,c=tr.transpose(1,0,2)
        n=np.cross(b-a,c-a)
        return n/np.linalg.norm(n,axis=1)[:,None]
    if thickness:
        n=normals(v[t])
        side=(n[:,[0,2]]*v[t].mean(1)[:,[0,2]]).sum(1) if material=='Bronze_Polycarb' else n[:,1]
        t[side<0]=t[side<0][:,[0,2,1]]
    counts=Counter(edges(t.tolist()))
    boundary=[(a,b) for tri in t for a,b in zip(tri,np.roll(tri,-1)) if counts[tuple(sorted((a,b)))]==1]
    print(project,material,len(boundary))
    out=list(v[t])
    if thickness:
        n=normals(v[t])
        inner=v.copy()
        for i in range(len(v)):
            patch=n[(t==i).any(1)]
            inner[i]+=np.linalg.lstsq(patch,np.full(len(patch),-thickness),rcond=1e-5)[0]
        out.extend(inner[t[:,[0,2,1]]])
        for a,b in boundary:out.extend([[v[b],v[a],inner[a]],[v[b],inner[a],inner[b]]])
    else:
        nxt=dict(boundary)
        assert len(nxt)==len(boundary)
        while nxt:
            loop=[next(iter(nxt))]
            while (p:=nxt.pop(loop[-1]))!=loop[0]:loop.append(p)
            ring=v[loop];center=ring.mean(0)
            assert len(loop)>=6 and np.ptp(ring[:,1])<1e-5 and np.ptp(np.linalg.norm(ring-center,axis=1))<1e-5
            for p,q in zip(ring,np.roll(ring,-1,axis=0)):
                out.append([center,p,q] if np.cross(p-center,q-center)[1]<0 else [center,q,p])
    tri=np.array(out)
    return tri.reshape(-1,3),np.repeat(normals(tri),3,axis=0)

def prepare(source,target):
    doc,raw,prims=read_glb(source)
    buf=bytearray(raw)
    def append(arr,kind):
        arr=np.ascontiguousarray(arr,dtype='<u4' if kind=='index' else '<f4')
        buf.extend(bytes(-len(buf)%4))
        view={'buffer':0,'byteOffset':len(buf),'byteLength':arr.nbytes,'target':34963 if kind=='index' else 34962}
        buf.extend(arr.tobytes())
        acc=dict(bufferView=len(doc['bufferViews']),componentType=5125 if kind=='index' else 5126,
                 count=arr.size if kind=='index' else len(arr),type='SCALAR' if kind=='index' else 'VEC3')
        if kind=='position':acc.update(min=arr.min(0).tolist(),max=arr.max(0).tolist())
        doc['bufferViews'].append(view);doc['accessors'].append(acc)
        return len(doc['accessors'])-1
    world=load_transformed_primitives(source,center=False)
    shift=-float(min(x['positions'][:,1].min() for x in world))
    changed=False
    if abs(shift)>0.005:
        scene=doc['scenes'][doc.get('scene',0)]
        doc['nodes'].append(dict(name='Display datum',translation=[0,shift,0],children=scene['nodes'],extras={'sourceOriginY':shift,'layer':'datum'}))
        scene['nodes']=[len(doc['nodes'])-1];changed=True
    flat=[(m,p) for m in doc['meshes'] for p in m['primitives']]
    if len(flat)==len(prims):
        for (mesh,primitive),d,w in zip(flat,prims,world):
            pos,idx=d['positions'],d['indices']
            status=run_geometric_checks([w])['checks']['watertight_manifold']
            if status['pass']:continue
            fixed=repair_surfaces(source.parent.name,doc['materials'][primitive['material']]['name'],pos,idx)
            if fixed is not None:
                verts,norm=fixed
                primitive.update(attributes={'POSITION':append(verts,'position'),'NORMAL':append(norm,'normal')},indices=append(np.arange(len(verts)),'index'))
                changed=True
                continue
            cap=bases(pos,idx)
            if cap is not None and set(primitive['attributes'])=={'POSITION','NORMAL'}:
                newpos=np.vstack((pos,cap))
                newidx=np.vstack((idx,np.arange(len(pos),len(newpos)).reshape(-1,3)))
                newnorm=np.vstack((d['normals'],np.tile([0,-1,0],(len(cap),1))))
                trial={**d,'positions':newpos,'indices':newidx}
                if not run_geometric_checks([trial])['checks']['watertight_manifold']['pass']:continue
                primitive.update(attributes={'POSITION':append(newpos,'position'),'NORMAL':append(newnorm,'normal')},indices=append(newidx,'index'))
                changed=True
            elif status['non_manifold_edges']:
                groups=separate(w['positions'].astype(float),idx)
                if len(groups)>1:
                    start=mesh['primitives'].index(primitive)
                    mesh['primitives'][start:start+1]=[{**primitive,'indices':append(g,'index')} for g in groups]
                    changed=True
    if changed:
        doc['buffers'][0]['byteLength']=len(buf)
        header=json.dumps(doc,separators=(',',':')).encode()
        header+=b' '*(-len(header)%4)
        target.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(header)+len(buf),len(header),b'JSON')+header+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
        def bounds(p):
            v=np.vstack([x['positions'] for x in p]);return np.array([v.min(0),v.max(0)])
        np.testing.assert_allclose(bounds(load_transformed_primitives(target)),bounds(load_transformed_primitives(source)),atol=2e-6)
    else:shutil.copyfile(source,target)

if __name__=='__main__':
    for target in sorted((ROOT/'public').glob('*/*/model.glb')):
        source=ROOT/'model-sources'/target.parent.name/'model.glb'
        if not source.exists():
            source.parent.mkdir(parents=True,exist_ok=True)
            shutil.copyfile(target,source)
        prepare(source,target)

        meta=target.with_name('project.json')
        if meta.exists():
            import re
            updated=re.sub(r'("glb_bytes": )\d+',lambda m:m[1]+str(target.stat().st_size),meta.read_text())
            meta.write_text(re.sub(r'("glb_nodes": )\d+',lambda m:m[1]+str(len(read_glb(target)[0]["nodes"])),updated))
