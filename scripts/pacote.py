"""Cria um pacote de modelos para o itch.io e para GitHub Releases."""
from pathlib import Path
import json, zipfile
root=Path(__file__).resolve().parents[1]
catalog=json.loads((root/'models/catalogo.json').read_text(encoding='utf8'))
with zipfile.ZipFile(root/'fauna-ameacada-brasil-glb.zip','w',zipfile.ZIP_DEFLATED) as pack:
    for name in ['LICENSE','CITATION.cff','models/catalogo.json','animated/index.json','README.pt-BR.md','README.md','README.es.md','dados/especies.json']:
        pack.write(root/name,name)
    for key in catalog:
        for folder in ['models','animated']:
            path=f'{folder}/{key}.glb'
            pack.write(root/path,path)
    for file in (root/'docs').glob('*.png'):
        pack.write(file,'docs/'+file.name)
    for file in ['playground/README.md','playground/AUDITORIA.md','runtime/biomes.js']:
        pack.write(root/file,file)
