
/* ============================== SHOP CATALOGUE ==============================
   n: real name as surveyed (matches MAP.pois / census), sign/sub: sign text, cat → interior picture, bg/fg/st: sign colours + type style,
   frame: shopfront frame colour, door l|c|r, awn {c,t}, terr {t tables, ch chair colour, umb umbrella colour, planter},
   tier: census tier (A confirmed, B one fresh listing — drawn, marked unverified in levidou.md), no: house number (for appended POIs).
   Chain colours = their usual livery as plain text; independent shops' colours are inferred (no open-licence photo of this block). */
const SH={
  amvintage:{n:'American Vintage',sign:'AMERICAN VINTAGE',cat:'clothes',bg:'#ffffff',fg:'#111111',st:'caps',frame:'#1b1b1b',door:'l',tier:'A'},
  rococo:{n:'ROCOCO UOMO',sign:'ROCOCO',sub:'UOMO',cat:'clothes',bg:'#141414',fg:'#cbb07a',st:'didot',frame:'#141414',tier:'B',no:'5'},
  lapin:{n:'Lapin House',sign:'LAPIN HOUSE',cat:'clothes',bg:'#ffffff',fg:'#1f2f5a',st:'caps',frame:'#e8e6e0',door:'r',tier:'B',no:'5'},
  nana:{n:'ΝΑΝΑ',sign:'ΝΑΝΑ',sub:'ΚΟΣΜΗΜΑΤΑ',cat:'jewelry',bg:'#1e1a17',fg:'#d6b46a',st:'serif',frame:'#2b2622',tier:'B',no:'5'},
  pharm5:{n:'Φαρμακείο Μαλιωτάκης',sign:'ΦΑΡΜΑΚΕΙΟ',sub:'ΜΑΛΙΩΤΑΚΗΣ',cat:'pharmacy',bg:'#ffffff',fg:'#13824a',st:'sans',rule:'#13824a',frame:'#13824a',cross:1,door:'c',tier:'A'},
  apivita:{n:'Apivita',sign:'APIVITA',cat:'cosmetics',bg:'#f7f5ef',fg:'#1a1a1a',st:'caps',rule:'#f2b705',frame:'#e8e6e0',tier:'B',no:'5'},
  moschoutis:{n:'Moschoutis',sign:'MOSCHOUTIS',cat:'shoes',bg:'#1a1a1a',fg:'#ffffff',st:'caps',frame:'#1a1a1a',door:'r',tier:'B',no:'5'},
  portobello:{n:"Portobello's",cat:'clothes',bg:'#14243a',fg:'#f3ead7',st:'serif',frame:'#14243a',door:'c',tier:'A'},
  amos:{n:'Amos Café bistro',sign:'amos',sub:'CAFÉ · BISTRO',cat:'cafe',bg:'#3b2a20',fg:'#f3e3c3',st:'script',frame:'#2a1f18',door:'r',awn:{c:'#e9e1d0',t:'straight'},terr:{t:4,ch:'#b8a07a',umb:'#efe7d6',planter:1},tier:'A'},
  mikel:{n:'Mikel Coffee Company',sign:'MIKEL',sub:'COFFEE COMPANY',cat:'cafe',bg:'#111111',fg:'#ffffff',st:'caps',frame:'#111111',door:'l',terr:{t:3,ch:'#2b2b2b',umb:'#1e1e1e'},tier:'A'},
  sephora:{n:'SEPHORA',sign:'SEPHORA',cat:'cosmetics',bg:'#000000',fg:'#ffffff',st:'caps',frame:'#0b0b0b',door:'c',stripes:1,tier:'A'},
  beautyworld:{n:'Beautyworld',sign:'BEAUTYWORLD',cat:'beauty',bg:'#f6e9ec',fg:'#7a2e44',st:'caps',frame:'#e8e6e0',tier:'B',no:'10'},
  georgantas:{n:'Γεωργαντάς',sign:'ΓΕΩΡΓΑΝΤΑΣ',sub:'ΚΟΣΜΗΜΑΤΑ',cat:'jewelry',bg:'#2b2118',fg:'#e8c77d',st:'serif',frame:'#2b2118',door:'c',tier:'A'},
  anemos:{n:'Anemos',sign:'ANEMOS',sub:'HOME',cat:'home',bg:'#ece7df',fg:'#3a3a3a',st:'didot',frame:'#3a3a3a',door:'r',tier:'A'},
  panaidis:{n:'Panaidis',sign:'PANAIDIS',sub:'OPTICS',cat:'optician',bg:'#ffffff',fg:'#1c3f6e',st:'caps',frame:'#1c3f6e',door:'l',tier:'A'},
  kazakos:{n:'Χάρις Καζάκος',sign:'ΧΑΡΙΣ ΚΑΖΑΚΟΣ',cat:'shoes',bg:'#141414',fg:'#f2eee6',st:'serif',frame:'#141414',door:'c',tier:'A'},
  kazakosW:{n:'Χάρις Καζάκος',noSign:1,showOf:'kazakos',cat:'shoes',frame:'#141414'},
  tolet:{n:'',noSign:1},lobby:{n:'',noSign:1},closed:{n:'',noSign:1},wall:{n:'',noSign:1},win:{n:'',noSign:1}};
