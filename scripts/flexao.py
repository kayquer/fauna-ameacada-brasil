"""Aplica flexão aos GLBs originais do kit, sem modificar a posição dos pés."""
import json, math, struct
from pathlib import Path

def flex(path):
    raw=path.read_bytes()
    size=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+size])
    data=bytearray(raw[28+size:])
    nodes=doc['nodes']
    body=next(i for i,n in enumerate(nodes) if n['name']=='rig_corpo')
    mesh=doc['meshes'][nodes[body]['mesh']]
    if mesh.get('weights'):
        return
    shoulders=next(n['translation'] for n in nodes if n['name']=='rig_frente1')
    hips=next(n['translation'] for n in nodes if n['name']=='rig_tras1')
    def add(rows,kind):
        start=len(data)
        for row in rows:
            data.extend(struct.pack('<'+'f'*len(row),*row))
        doc['bufferViews'].append(dict(buffer=0,byteOffset=start,byteLength=len(data)-start))
        doc['accessors'].append(dict(bufferView=len(doc['bufferViews'])-1,componentType=5126,
           type=kind,count=len(rows),min=list(map(min,zip(*rows))),max=list(map(max,zip(*rows)))))
        return len(doc['accessors'])-1
    mesh['weights']=[0]*3
    for prim in mesh['primitives']:
        acc=doc['accessors'][prim['attributes']['POSITION']]
        view=doc['bufferViews'][acc['bufferView']]
        targets=[[],[],[]]
        for i in range(acc['count']):
            offset=view.get('byteOffset',0)+acc.get('byteOffset',0)+i*view.get('byteStride',12)
            x,y,z=struct.unpack_from('<fff',data,offset)
            u=(z+nodes[body]['translation'][2]-shoulders[2])/(hips[2]-shoulders[2])
            # Ombros e quadris alternam. A onda se propaga até a ponta da cauda.
            tail=max(0,min(1,(u-1)/1.2))
            phase=math.pi*max(0,min(1,u))+tail*2
            amplitude=(.007+.055*tail**2)*min(1,max(0,y/.06))
            targets[0].append((amplitude*math.cos(phase),0,0))
            targets[1].append((-amplitude*math.sin(phase),0,0))
            targets[2].append((0,.005*min(1,max(0,y/.08)),0))
        prim['targets']=[dict(POSITION=add(t,'VEC3')) for t in targets]
    for clip in doc['animations']:
        source=clip['samplers'][0]['input']
        steps=doc['accessors'][source]['count']-1
        scale=1 if clip['name']=='Caminhar' else .18
        weights=[]
        for i in range(steps+1):
            t=math.tau*(i%steps)/steps
            weights.extend((scale*v,) for v in (math.sin(t),math.cos(t),math.sin(t*2)))
        clip['channels'].append(dict(sampler=len(clip['samplers']),target=dict(node=body,path='weights')))
        clip['samplers'].append(dict(input=source,output=add(weights,'SCALAR'),interpolation='LINEAR'))
    doc['buffers'][0]['byteLength']=len(data)
    header=json.dumps(doc,separators=(',',':')).encode()
    header+=b' '*(-len(header)%4)
    path.write_bytes(struct.pack('<4sIIII',b'glTF',2,28+len(header)+len(data),len(header),0x4e4f534a)
                     +header+struct.pack('<I4s',len(data),b'BIN\0')+data)

if __name__=='__main__':
    catalog=json.loads(Path('models/catalogo.json').read_text(encoding='utf8'))
    for key,entry in catalog.items():
        if key.startswith(('mamiferos/gato_', 'mamiferos/cachorro_', 'mamiferos/lobo_', 'mamiferos/raposa_', 'mamiferos/onca_parda')):
            flex(Path('animated',key+'.glb'))
