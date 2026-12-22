"""Monta a coleção completa ou dois downloads independentes para o itch.io."""
import argparse
import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = json.loads((ROOT / 'models/catalogo.json').read_text(encoding='utf8'))
PREFIX = 'fauna-ameacada-brasil'


def package(name, folders):
    files = ['LICENSE', 'CITATION.cff', 'models/catalogo.json', 'dados/especies.json']
    if 'animated' in folders:
        files.append('animated/index.json')
    if len(folders) == 2:
        files += ['README.pt-BR.md', 'README.md', 'README.es.md', 'playground/README.md',
                  'playground/AUDITORIA.md', 'runtime/biomes.js']
        files += sorted(p.relative_to(ROOT).as_posix() for p in (ROOT / 'docs').glob('*.png'))
    files += [f'{folder}/{key}.glb' for key in CATALOG for folder in folders]
    path = ROOT / f'{PREFIX}-{name}.zip'
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as pack:
        for file in files:
            pack.write(ROOT / file, file)
        if len(folders) == 1:
            pack.writestr('LEIA-ME.txt', (
                f'Fauna Ameaçada Brasil · {len(CATALOG)} GLBs em {folders[0]}/\n'
                'Kayque Rotondo · CC0 1.0\n'
                'Use tamanho_real_m em models/catalogo.json para aplicar a escala em metros.\n'
                'Use tamanho_real_m from models/catalogo.json to scale each GLB in metres.\n'
                'https://kayquer.github.io/fauna-ameacada-brasil/\n'
            ))
    with zipfile.ZipFile(path) as archive:
        error = archive.testzip()
        if error:
            raise ValueError(f'Falha na verificação de {error}')
    print(path.name, path.stat().st_size, 'bytes')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--split', action='store_true', help='separar animados e estáticos')
    if parser.parse_args().split:
        package('animados', ['animated'])
        package('estaticos', ['models'])
    else:
        package('glb', ['models', 'animated'])
