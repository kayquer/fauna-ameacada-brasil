// Conjuntos explícitos para não ativar malhas sem revisão no catálogo.
// Cada perfil define o revestimento, a rugosidade e a orientação e cor da íris.
const profiles=new Map()
function group(kind,coat,roughness,angle,iris,ids){
  for(const id of ids) profiles.set(id,{kind,coat,roughness,angle,iris})
}
export const profileFor=id=>profiles.get(id)

group('felino','pelo',0.92,0.98,0xc59f47,[
  'gato_maracaja','gato_do_mato_grande','gato_do_mato_guttulus',
  'gato_do_mato_tigrinus','gato_mourisco','gato_palheiro',
  'onca_parda'
])
group('canideo','pelo',0.88,0.86,0x955126,[
  'lobo_guara','cachorro_vinagre','cachorro_do_mato_de_orelhas_curtas',
  'raposa_do_campo'
])
group('cetaceo','cetaceo',0.31,0.18,0x483c2c,[
  'baleia_azul','baleia_franca_austral','baleia_fin',
  'boto_cinza','boto_vermelho','toninha',
  'cachalote'
])
group('papagaio','pena',0.83,0.36,0xe6a148,[
  'arara_azul_de_lear','ararajuba','ararinha_azul',
  'jandaia_amarela','papagaio_charao','papagaio_de_peito_roxo',
  'apuim_de_cauda_amarela','maitaca_de_barriga_azul','cara_suja',
  'tiriba_grande','tiriba_de_orelha_branca'
])
group('rapina','pena',0.81,0.84,0xd8b645,[
  'aguia_cinzenta','gaviao_real','gaviao_cinza',
  'uiracu_falso','murucututu'
])
group('passaro','pena',0.86,0.36,0x633b22,[
  'soldadinho_do_araripe','pintor_verdadeiro','cardeal_amarelo',
  'bicudo','beija_flor_de_gravata_vermelha','beija_flor_de_costas_violetas'
])
group('marinha','pena',0.68,0.31,0x593d24,[
  'albatroz_gigante','albatroz_real'
])
group('quelonio','escama',0.42,0.35,0x9a5e36,[
  'tartaruga_cabecuda','tartaruga_de_couro','tartaruga_de_pente',
  'tartaruga_oliva','cagado_de_hogei'
])
group('lagarto','lagarto',0.49,0.33,0xb7a247,[
  'iguaninha_azul','iguaninha_dumerilii','gecko_do_campo',
  'calango_hygomi','lagartixa_pintada'
])
group('serpente','lagarto',0.43,0.56,0xd8a14c,[
  'jiboia_amarela','jararaca_das_alcatrazes','jiboinha_grapiuna',
  'falsa_coral_quirogai'
])
group('perereca','pele',0.27,0.45,0xe7b53f,[
  'perereca_de_bromelia','perereca_de_capacete','perereca_do_vulcao',
  'perereca_faivovichi','perereca_gyrinaethes','perereca_macaco_granulosa'
])
group('ra','pele',0.37,0.47,0xd89532,[
  'ra_das_pedras','ra_faustoi','razinha_caete',
  'sapinho_admiravel_da_barriga_vermelha','sapinho_manicure','sapinho_pernix'
])
group('tubarao','cetaceo',0.28,0.29,0x4e5255,[
  'tubarao_baleia','tubarao_branco','tubarao_frade',
  'tubarao_lixa','tubarao_martelo_grande','tubarao_martelo_recortado',
  'tubarao_raposa','tubarao_touro'
])
group('raia','cetaceo',0.34,0.47,0x664e2f,[
  'raia_manta_birostris','raia_chita','raia_jamanta_tarapacana'
])
group('peixe','peixe',0.28,0.33,0xc5af61,[
  'peixe_papagaio_azul_brasileiro','peixe_papagaio_banana','bodiao_fogueira',
  'donzela_azul','garoupa_verdadeira','pargo_verdadeiro',
  'atum_azul'
])
group('crustaceo','quitina',0.41,0.61,0x733d1d,[
  'egla_manuinflata','egla_rossiana','guaiamum',
  'caranguejo_amarelo'
])
group('borboleta','asa',0.59,0.53,0x38291d,[
  'morfo_menelaus','morfo_epistrophus','asa_de_vidro',
  'borboleta_azul','borboleta_da_praia','rabo_de_andorinha_bunichus',
  'mariposa_esfinge','borboleta_suprema'
])
group('sirenio','cetaceo',0.48,0.36,0x522e18,[
  'peixe_boi_marinho','peixe_boi_da_amazonia'
])

// O quarto nível de subdivisão vai para a maior peça que cabe no orçamento.
// Os dois olhos são reconstruídos, por isso sua contagem original é descontada.
export function focusMesh(scene,source){
  if(!profileFor(scene.userData.entry?.id)) return
  let count=4*31*48
  const candidates=[]
  scene.traverse(mesh=>{
    if(!mesh.isMesh) return
    const {geometry,material}=source(mesh)
    if(material.name==='olho') return
    const n=geometry.index.count/3
    count+=64*n
    if(!/madeira/.test(material.name)) candidates.push({mesh,n})
  })
  if(count>=42000) return
  return candidates.sort((a,b)=>b.n-a.n).find(({n})=>count+192*n<=74000)?.mesh
}
