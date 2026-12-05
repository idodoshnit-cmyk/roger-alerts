const CAT_INT={restaurant:'F',cafe:'F',fast_food:'F',bakery:'F',confectionery:'F',ice_cream:'F',clothes:'C',bags:'C',shoes:'C',crafts:'C',home:'C',jewelry:'T',optician:'T',telecom:'T',services:'T',bank:'T',tobacco:'T',
  cosmetics:'B',beauty:'B',pharmacy:'B',health_shop:'B'};
const CAT_TINT={restaurant:'#ffe0bc',cafe:'#ffdcb4',fast_food:'#ffe2bf',bakery:'#ffdcae',confectionery:'#ffe6c8',ice_cream:'#fff2d8',clothes:'#fff8f0',bags:'#fff4e8',shoes:'#fff4e8',crafts:'#f6eaff',home:'#fff6ec',jewelry:'#fff6e0',
  optician:'#eef4ff',telecom:'#eef2fa',services:'#f6f6f2',bank:'#e8eef8',tobacco:'#fff3e0',cosmetics:'#fff6f6',beauty:'#fff4f4',pharmacy:'#eefaf2',health_shop:'#f0faf0'};

/* ============================== BUILDINGS (OSM way id → design) ==============================
   units[edge] = [[s0, s1, shopKey, opts], …]: metres along the OSM edge from its first vertex (edge i runs ps[i] → ps[i+1]).
   Shop centres = MAP.pois t·L (OSM node / verified address) for tier-A shops; tier-B census listings are packed in house-number order next to
   their geocode (census posErr 12-23 m). front = edges that get full street facades. Heights: buildings_spec.json (Urban Atlas class + levels).
   Roof shapes / colours: Ktimatologio orthophoto c.2007-10 (docs/research/img/lm/levidou/ortho_levidou_REFONLY.jpg). */
const DES={
  // Levidou 5 — 3-storey 1980s block, 50.8 m along Levidou (e4), stone-clad shop base, individual balconies with iron rails, flat roof with solar heaters.
  // South end (e3) faces the lane to the junction, north end (e5) faces Panagitsas.
  w1075952139:{style:'poly',lv:3,gfH:4.2,fh:3.05,wall:'#efe2c9',gfMat:'stone',front:[4,3,5],rail:'iron',railCol:'#26282a',indiv:1,dep:0,shut:'#7d5a3c',frame:'#e6e2d8',
    awn:['#c9b48a','#55604f',null,null],solar:4,planters:1,
    units:{4:[[0.3,5.3,'amvintage'],[5.5,8.4,'rococo'],[8.6,11.6,'lapin'],[11.8,14.4,'nana'],[14.6,22.6,'pharm5'],[22.8,27.0,'apivita'],[27.2,31.0,'moschoutis'],
        [31.4,33.8,'lobby',{no:'5',plates:['Dna Centers']}],[34.1,39.4,'tolet'],[39.7,45.1,'closed'],[45.43,50.5,'portobello']],
      3:[[1.0,14.4,'win']],5:[[1.2,17.3,'win']]}},
  // the neoclassical villa behind Levidou 5 (inferred: buildings_spec neo_villa — ochre plaster, rusticated plinth, quoins, green shutters, tiled hip roof (ortho))
  w1075952218:{style:'neo',lv:2,gfH:4.4,fh:4.1,wall:'#dcb987',trim:'#f4efe4',pil:'#cdbfa8',roof:'hip',roofCol:'#b0574a',roofIns:3.0,roofRise:1.4,cornice:0.45,front:[4,5,6,3],
    shutters:'#4f6b55',quoins:1,winW:1.05,raised:0.4,noPil:1},
  // Levidou 10 — 3-storey block set back 6 m behind a café forecourt (Amos, Mikel), continuous slab balconies, aluminium rails
  w1076768354:{style:'poly',lv:3,gfH:4.2,fh:3.05,wall:'#e7cfae',gfMat:'stone',front:[0,1],rail:'alu',dep:1.3,shut:'#d6cfbf',frame:'#e6e4de',awn:['#c9b48a',null,'#d8ccb2'],solar:2,
    units:{0:[[0.3,5.3,'amos'],[5.57,10.0,'mikel']],1:[[1.6,3.9,'lobby',{no:'10',plates:[]}],[4.6,14.2,'win']]}},
  // Levidou 8 — SEPHORA: 1960-80 polykatoikia (Urban Atlas 14.1 m → GF + 2 + set-back top floor), marble slab edges, iron rails, awnings per balcony
  w1076768355:{style:'poly',lv:4,gfH:4.3,fh:3.0,wall:'#f2ede1',gfMat:'marble',front:[3],rail:'iron',railCol:'#2a2c2d',dep:1.3,setTop:1.6,shut:'#d6cfbf',frame:'#e6e4de',awn:['#d8ccb2','#3d5f6a',null],solar:2,
    units:{3:[[0.1,7.95,'sephora']]}},
  // Kolokotroni 2 — corner block Levidou / Kolokotroni: 4 storeys (buildings_spec levels 4, 18.6 m incl. roof) under a big tiled hip roof (ortho), continuous balconies
  w1076768353:{style:'poly',lv:4,gfH:4.2,fh:3.0,wall:'#e8dfcc',gfMat:'marble',front:[1,11,0,8,10],rail:'alu',dep:1.2,shut:'#d6cfbf',frame:'#e6e4de',awn:['#3d5f6a','#d8ccb2',null],
    roof:'hipTile',roofCol:'#b8643e',roofIns:5.5,roofRise:2.6,
    units:{1:[[0.4,3.6,'tolet'],[3.9,9.1,'beautyworld'],[9.4,12.0,'closed']],11:[[0.5,3.1,'lobby',{no:'2',plates:[]}],[3.4,7.3,'tolet']],0:[[0.3,3.6,'win']],
      8:[[0.52,6.8,'georgantas'],[7.69,12.69,'anemos']],10:[[0.33,4.28,'panaidis']]}},
  // Charis Kazakos — octagonal 2-storey pavilion (OSM: 8 sides of 5.5 m) on the corner Levidou / Kolokotroni; flat roof with a central lantern (ortho)
  w1077109788:{style:'neo',lv:2,gfH:4.5,fh:4.0,wall:'#e9d2a6',trim:'#f6f0e2',pil:'#e2cfa8',roof:'flat',balus:1,cornice:0.45,front:[0,1,2,3,4,5,6,7],quoins:0,winW:1.0,lantern:1,
    shutters:'#4f6b55',units:{1:[[0.35,5.15,'kazakosW']],2:[[0.35,5.05,'kazakos',{sec:1}]],3:[[0.35,5.15,'kazakosW']],4:[[0.35,5.15,'kazakos']],5:[[0.35,5.05,'tolet']]}},
  // Panagitsa chapel — small single-nave Orthodox chapel, whitewashed, tiled gable roof (ortho), apse to the east, bell-cote on the west gable
  w1076250038:{style:'chapel',wall:'#f3efe4',roofCol:'#a9543f',eave:4.4,ridge:6.5},
  // b322 — 2-storey tiled house end-on to Levidou (ortho: tiled hip roof), brown shutters
  w1076250040:{style:'house',lv:2,gfH:3.1,fh:3.0,wall:'#e8d6b6',trim:'#f4efe4',shut:'#6b4a32',roofCol:'#8f5442'}};
const AT=[[115,-2],[96,-3],[144,15],[147,6],[156,-6],[171,-42.6],[124,-51],[130,-63.7]];
