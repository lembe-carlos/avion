
// ── Lecture des VRAIES données du gérant ──────────────────────
// Lit d'abord sm_marketplace_data (données réelles) 
// Fallback sur les données statiques si rien n'est configuré

function mktGetRealData(section, key) {
  try {
    var d = JSON.parse(localStorage.getItem('sm_marketplace_data') || '{}');
    var items = d[section] && d[section][key];
    if (items && items.length > 0) return items;
  } catch(e) {}
  return null; // Pas de données réelles → utiliser statiques
}

function mktGetRealProfil() {
  try {
    var d = JSON.parse(localStorage.getItem('sm_marketplace_data') || '{}');
    return d.profil || null;
  } catch(e) { return null; }
}

// Rendu d'une image: base64 ou URL picsum
function mktImg(item, fallbackUrl) {
  return item && item.img_base64 ? item.img_base64 : (item && item.img ? item.img : (fallbackUrl || 'https://picsum.photos/id/1/400/240'));
}

// Rendu contact réel
function mktTel(item) {
  return item.tel || item.telephone || item.whatsapp || '';
}

// 
//  SuperMarché CM — marketplace.js
//  Marketplace intégrée dans la boutique client
//  Sections : Énergie | Menuiserie | Restauration | Santé | BTP
// 

//  Panier Marketplace (unifié avec panier boutique) 
// Les items de la marketplace s'ajoutent au panier existant de boutique.js
// avec un champ "source" pour identifier l'origine

function mktAddPanier(item) {
  // item = { id, nom, prix, img, source, type, extra }
  var idx = panier.findIndex(function(x){ return x.id === item.id; });
  if (idx === -1) {
    panier.push({ id:item.id, nom:item.nom, prix:item.prix, img:item.img,
                  cat:item.source||'Marketplace', sm:'Marketplace', qte:1,
                  source:item.source, type:item.type, extra:item.extra||'' });
  } else {
    panier[idx].qte++;
  }
  updateCart();
  mktToast(' ' + item.nom + ' ajouté au panier !');
}

function mktToast(msg) {
  var t = document.createElement('div');
  t.style.cssText = 'position:fixed;bottom:90px;left:50%;transform:translateX(-50%);background:#007A3D;color:#fff;padding:10px 20px;border-radius:30px;font-size:13px;font-weight:700;z-index:9999;box-shadow:0 4px 16px rgba(0,0,0,.2);animation:fadeInUp .3s ease';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(function(){ t.style.opacity='0'; t.style.transition='opacity .4s'; setTimeout(function(){ t.remove(); }, 400); }, 2500);
}

// 
//  SECTION 1 — ÉNERGIE SOLAIRE
//  Catalogue produits + demande devis installation
// 

var MKT_ENERGIE_PRODUITS = [
  { id:'mke1',  nom:'Panneau solaire 100W',           prix:65000,   cat:'Solaire',  img:'https://picsum.photos/seed/mkt501/300/200', desc:'Monocristallin, haute efficacité, usage résidentiel', stock:15 },
  { id:'mke2',  nom:'Panneau solaire 200W',            prix:120000,  cat:'Solaire',  img:'https://picsum.photos/seed/mkt502/300/200', desc:'Idéal maison ou bureau, certifié CE', stock:10 },
  { id:'mke3',  nom:'Panneau solaire 300W',            prix:165000,  cat:'Solaire',  img:'https://picsum.photos/seed/mkt503/300/200', desc:'Puissance maximale pour grand usage', stock:8 },
  { id:'mke4',  nom:'Kit solaire complet 500W',        prix:350000,  cat:'Kit',      img:'https://picsum.photos/seed/mkt504/300/200', desc:'Panneaux + batterie + régulateur + câbles', stock:5 },
  { id:'mke5',  nom:'Kit solaire complet 1000W',       prix:650000,  cat:'Kit',      img:'https://picsum.photos/seed/mkt505/300/200', desc:'Solution complète maison, autonomie 24h', stock:3 },
  { id:'mke6',  nom:'Batterie 100Ah 12V',              prix:85000,   cat:'Batterie', img:'https://picsum.photos/seed/mkt506/300/200', desc:'Batterie gel, cycle profond, longue durée', stock:20 },
  { id:'mke7',  nom:'Batterie Lithium 200Ah',          prix:220000,  cat:'Batterie', img:'https://picsum.photos/seed/mkt507/300/200', desc:'Batterie lithium LiFePO4, 3000+ cycles', stock:7 },
  { id:'mke8',  nom:'Onduleur 1000W',                  prix:75000,   cat:'Onduleur', img:'https://picsum.photos/seed/mkt508/300/200', desc:'Onde sinusoïdale pure, protections intégrées', stock:12 },
  { id:'mke9',  nom:'Onduleur 2000W',                  prix:130000,  cat:'Onduleur', img:'https://picsum.photos/seed/mkt509/300/200', desc:'Pour climatiseurs et gros appareils', stock:6 },
  { id:'mke10', nom:'Groupe électrogène 3kW',          prix:280000,  cat:'Groupe',   img:'https://picsum.photos/seed/mkt510/300/200', desc:'Silencieux, démarrage électrique, réservoir 15L', stock:4 },
  { id:'mke11', nom:'Régulateur MPPT 30A',             prix:28000,   cat:'Accessoire',img:'https://picsum.photos/seed/mkt511/300/200', desc:'Régulateur solaire intelligent MPPT', stock:25 },
  { id:'mke12', nom:'Pack ampoules LED 10 pcs',        prix:8500,    cat:'LED',       img:'https://picsum.photos/seed/mkt512/300/200', desc:'LED 9W, équivalent 60W, économie 85%', stock:50 },
];

var MKT_DEVIS_ENERGIE = [];

function renderMktEnergie() {
  var el = document.getElementById('mkt-energie-content');
  if (!el) return;

  var catFiltre = (document.getElementById('mkt-energie-cat') || {}).value || '';
  var prods = (mktGetRealData('energie','produits')||MKT_ENERGIE_PRODUITS).filter(function(p){
    return !catFiltre || p.cat === catFiltre;
  });

  el.innerHTML = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px">'
    + prods.map(function(p) {
        return '<div style="background:#fff;border-radius:14px;overflow:hidden;border:1.5px solid #e5e7eb;transition:box-shadow .2s" onmouseover="this.style.boxShadow=\'0 4px 20px rgba(0,0,0,.1)\'" onmouseout="this.style.boxShadow=\'\'">'
          + '<img src="' + p.img + '" style="width:100%;height:160px;object-fit:cover" onerror="this.src=\'https://picsum.photos/300/160\'">'
          + '<div style="padding:14px">'
          + '<span style="background:#fef3c7;color:#b45309;font-size:11px;font-weight:700;padding:2px 8px;border-radius:20px">' + p.cat + '</span>'
          + '<div style="font-weight:800;font-size:14px;margin:8px 0 4px">' + p.nom + '</div>'
          + '<div style="font-size:12px;color:#666;margin-bottom:10px;min-height:30px">' + p.desc + '</div>'
          + '<div style="font-size:18px;font-weight:800;color:#007A3D;margin-bottom:10px">' + p.prix.toLocaleString('fr-FR') + ' FCFA</div>'
          + '<div style="display:flex;gap:8px">'
          + '<button onclick="mktAddPanier({id:\'' + p.id + '\',nom:\'' + p.nom.replace(/'/g,"\\'") + '\',prix:' + p.prix + ',img:\'' + p.img + '\',source:\'Énergie Solaire\',type:\'produit\'})" style="flex:1;background:#007A3D;color:#fff;border:none;padding:9px;border-radius:10px;font-size:12px;font-weight:700;cursor:pointer"> Ajouter</button>'
          + '<button onclick="ouvrirDevisEnergie(\'' + p.id + '\',\'' + p.nom.replace(/'/g,"\\'") + '\')" style="flex:1;background:#f0faf5;color:#007A3D;border:1.5px solid #007A3D;padding:9px;border-radius:10px;font-size:12px;font-weight:700;cursor:pointer"> Devis install.</button>'
          + '</div></div></div>';
      }).join('') + '</div>';
}

function ouvrirDevisEnergie(prodId, prodNom) {
  var m = document.getElementById('mkt-modal-devis');
  document.getElementById('mkt-devis-titre').textContent = 'Devis installation — ' + prodNom;
  document.getElementById('mkt-devis-produit').value = prodNom;
  document.getElementById('mkt-devis-type').value = 'energie';
  openMkt('mkt-modal-devis');
}

// 
//  SECTION 2 — MENUISERIE
//  Galerie réalisations + commander similaire
// 

var MKT_REALISATIONS = [
  { id:'mr1', titre:'Lit 2 places sculpté',         cat:'Chambres',  matiere:'Fraké', prix:180000, img:'https://picsum.photos/seed/mkt513/300/200', desc:'Lit king size avec tête de lit sculptée, finition vernis satiné', duree:'7-10j' },
  { id:'mr2', titre:'Salon 7 places tissu',         cat:'Salons',    matiere:'Sapelli',prix:420000,img:'https://picsum.photos/seed/mkt514/300/200', desc:'Canapé + 2 fauteuils + table basse, tissu décoratif', duree:'14-21j' },
  { id:'mr3', titre:'Cuisine équipée complète',     cat:'Cuisines',  matiere:'MDF',   prix:850000, img:'https://picsum.photos/seed/mkt515/300/200', desc:'Meubles hauts + bas + plan de travail + évier', duree:'21-30j' },
  { id:'mr4', titre:'Bureau directeur en bois',     cat:'Bureaux',   matiere:'Acajou',prix:320000, img:'https://picsum.photos/seed/mkt516/300/200', desc:'Bureau double face avec retour, tiroirs et caisson', duree:'10-14j' },
  { id:'mr5', titre:'Armoire 3 portes miroir',      cat:'Chambres',  matiere:'Iroko', prix:210000, img:'https://picsum.photos/seed/mkt517/300/200', desc:'Armoire penderie avec miroir central et étagères', duree:'7-10j' },
  { id:'mr6', titre:'Table à manger 8 couverts',    cat:'Salles à manger', matiere:'Wengé',prix:280000,img:'https://picsum.photos/seed/mkt518/300/200', desc:'Table massive avec 8 chaises assorties, bois véritable', duree:'14-21j' },
  { id:'mr7', titre:'Bibliothèque murale',          cat:'Bureaux',   matiere:'Pin',   prix:145000, img:'https://picsum.photos/seed/mkt519/300/200', desc:'Bibliothèque sur mesure, 5 étagères réglables', duree:'5-7j' },
  { id:'mr8', titre:'Porte d\'entrée sécurisée',   cat:'Portes',    matiere:'Fraké', prix:95000,  img:'https://picsum.photos/seed/mkt520/300/200', desc:'Porte blindée avec cadre acier, finition bois', duree:'3-5j' },
  { id:'mr9', titre:'Dressing sur mesure',          cat:'Chambres',  matiere:'MDF',   prix:380000, img:'https://picsum.photos/seed/mkt521/300/200', desc:'Dressing intégré avec coulissants et lumières LED', duree:'10-14j' },
];

function renderMktMenuiserie() {
  var el = document.getElementById('mkt-menuiserie-content');
  if (!el) return;

  var catFiltre = (document.getElementById('mkt-menu-cat') || {}).value || '';
  var reals = (mktGetRealData('menuiserie','realisations')||MKT_REALISATIONS).filter(function(r){
    return !catFiltre || r.cat === catFiltre;
  });

  el.innerHTML = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px">'
    + reals.map(function(r) {
        return '<div style="background:#fff;border-radius:14px;overflow:hidden;border:1.5px solid #e5e7eb;transition:box-shadow .2s" onmouseover="this.style.boxShadow=\'0 4px 20px rgba(0,0,0,.1)\'" onmouseout="this.style.boxShadow=\'\'">'
          + '<div style="position:relative">'
          + '<img src="' + r.img + '" style="width:100%;height:180px;object-fit:cover">'
          + '<span style="position:absolute;top:10px;left:10px;background:rgba(0,0,0,.6);color:#fff;font-size:11px;padding:3px 10px;border-radius:20px;font-weight:700">' + r.cat + '</span>'
          + '<span style="position:absolute;top:10px;right:10px;background:#007A3D;color:#fff;font-size:11px;padding:3px 10px;border-radius:20px;font-weight:700">' + r.matiere + '</span>'
          + '</div>'
          + '<div style="padding:14px">'
          + '<div style="font-weight:800;font-size:14px;margin-bottom:5px">' + r.titre + '</div>'
          + '<div style="font-size:12px;color:#666;margin-bottom:8px;min-height:30px">' + r.desc + '</div>'
          + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">'
          + '<div style="font-size:17px;font-weight:800;color:#007A3D">À partir de<br>' + r.prix.toLocaleString('fr-FR') + ' FCFA</div>'
          + '<div style="text-align:right;font-size:11px;color:#666">⏱ ' + r.duree + '</div>'
          + '</div>'
          + '<button onclick="ouvrirCommandeSimilaire(\'' + r.id + '\',\'' + r.titre.replace(/'/g,"\\'") + '\')" style="width:100%;background:#007A3D;color:#fff;border:none;padding:10px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer"> Commander similaire</button>'
          + '</div></div>';
      }).join('') + '</div>';
}

function ouvrirCommandeSimilaire(realId, realTitre) {
  var real = MKT_REALISATIONS.find(function(r){ return r.id === realId; });
  if (!real) return;
  document.getElementById('mkt-devis-titre').textContent = 'Commander similaire — ' + realTitre;
  document.getElementById('mkt-devis-produit').value = realTitre + ' (bois : ' + (real ? real.matiere : '') + ')';
  document.getElementById('mkt-devis-type').value = 'menuiserie';
  var extraDiv = document.getElementById('mkt-devis-extra');
  if (extraDiv) {
    extraDiv.innerHTML = '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Dimensions souhaitées</label>'
      + '<input type="text" id="mkt-dim" placeholder="Ex: L200 x H100 x P60 cm" style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px;box-sizing:border-box">'
      + '<label style="font-size:12px;font-weight:600;display:block;margin:8px 0 4px">Essence de bois préférée</label>'
      + '<select id="mkt-bois" style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px">'
      + '<option>Fraké</option><option>Sapelli</option><option>Acajou</option><option>Iroko</option><option>Wengé</option><option>MDF (économique)</option>'
      + '</select>';
  }
  openMkt('mkt-modal-devis');
}

// 
//  SECTION 3 — RESTAURATION
//  Restaurants + menus  panier unifié  commande
// 

var MKT_RESTO_ACTIF = null; // restaurant sélectionné

// Données restaurants enrichies pour marketplace
var MKT_RESTAURANTS = [
  { id:'r1', nom:'Maquis Chez Mama Africa',  type:'Maquis',     ville:'Douala',  quartier:'Bepanda',   tel:'+237 677 001 001', horaires:'07h-23h', livraison:true, delai:30, frais:500,  note:4.8, img:'https://picsum.photos/seed/mkt522/300/200', specialite:'Ndolé, Eru, Poulet DG', ouvert:true },
  { id:'r2', nom:'Fast Food Le Plateau',      type:'Fast Food',  ville:'Douala',  quartier:'Akwa',      tel:'+237 677 002 002', horaires:'08h-22h', livraison:true, delai:20, frais:500,  note:4.5, img:'https://picsum.photos/seed/mkt523/300/200', specialite:'Burgers, Tacos, Poulet grillé', ouvert:true },
  { id:'r3', nom:'Restaurant Chez Jeanne',    type:'Restaurant', ville:'Yaoundé', quartier:'Bastos',    tel:'+237 677 003 003', horaires:'11h-22h', livraison:true, delai:40, frais:1000, note:4.7, img:'https://picsum.photos/seed/mkt524/300/200', specialite:'Cuisine camerounaise raffinée', ouvert:true },
  { id:'r4', nom:'Boulangerie Pâtisserie CM', type:'Boulangerie',ville:'Douala',  quartier:'Bonapriso', tel:'+237 677 004 004', horaires:'06h-20h', livraison:true, delai:15, frais:300,  note:4.6, img:'https://picsum.photos/seed/mkt525/300/200', specialite:'Pains, viennoiseries, gâteaux', ouvert:true },
];

var MKT_MENUS = [
  { id:'mn1', resto:'r1', cat:'Plats',      nom:'Ndolé complet',        desc:'Ndolé bœuf + crevettes + miondo',      prix:2500,  temps:20, img:'https://picsum.photos/seed/mkt526/300/200', dispo:true },
  { id:'mn2', resto:'r1', cat:'Plats',      nom:'Eru + Water Fufu',     desc:'Eru fumé avec fufu de manioc',         prix:2000,  temps:15, img:'https://picsum.photos/seed/mkt527/300/200', dispo:true },
  { id:'mn3', resto:'r1', cat:'Plats',      nom:'Poulet DG',            desc:'Poulet braisé avec plantain frit',     prix:3500,  temps:25, img:'https://picsum.photos/seed/mkt528/300/200', dispo:true },
  { id:'mn4', resto:'r1', cat:'Boissons',   nom:'Jus naturel 1L',       desc:'Ananas, bissap ou gingembre frais',    prix:800,   temps:5,  img:'https://picsum.photos/seed/mkt529/300/200', dispo:true },
  { id:'mn5', resto:'r2', cat:'Burgers',    nom:'Burger Classic',       desc:'Boeuf + fromage + salade + sauce',     prix:2500,  temps:15, img:'https://picsum.photos/seed/mkt530/300/200', dispo:true },
  { id:'mn6', resto:'r2', cat:'Burgers',    nom:'Burger XXL',           desc:'Double boeuf + bacon + oeufs',         prix:3800,  temps:20, img:'https://picsum.photos/seed/mkt531/300/200', dispo:true },
  { id:'mn7', resto:'r2', cat:'Poulet',     nom:'Poulet grillé 1/2',   desc:'Accompagné de frites et salade',       prix:3000,  temps:25, img:'https://picsum.photos/seed/mkt532/300/200', dispo:true },
  { id:'mn8', resto:'r2', cat:'Boissons',   nom:'Coca Cola 35cl',       desc:'Boisson fraîche',                      prix:500,   temps:2,  img:'https://picsum.photos/seed/mkt533/300/200', dispo:true },
  { id:'mn9', resto:'r3', cat:'Entrées',    nom:'Salade de chèvre chaud',desc:'Chèvre grillé, roquette, tomates',   prix:2800,  temps:10, img:'https://picsum.photos/seed/mkt534/300/200', dispo:true },
  { id:'mn10',resto:'r3', cat:'Plats',      nom:'Thiéboudienne',        desc:'Riz au poisson sénégalais',            prix:3500,  temps:30, img:'https://picsum.photos/seed/mkt535/300/200', dispo:true },
  { id:'mn11',resto:'r4', cat:'Pains',      nom:'Baguette tradition',   desc:'Pain croustillant cuit le matin',      prix:200,   temps:5,  img:'https://picsum.photos/seed/mkt536/300/200', dispo:true },
  { id:'mn12',resto:'r4', nom:'Croissant beurre',       cat:'Viennoiseries',desc:'Pur beurre, feuilleté',           prix:350,   temps:3,  img:'https://picsum.photos/seed/mkt537/300/200', dispo:true },
  { id:'mn13',resto:'r4', cat:'Gâteaux',    nom:'Gâteau chocolat part', desc:'Fondant au chocolat belge',           prix:800,   temps:5,  img:'https://picsum.photos/seed/mkt538/300/200', dispo:true },
];

function renderMktRestaurants() {
  var el = document.getElementById('mkt-resto-liste');
  if (!el) return;

  var villeFiltre = (document.getElementById('mkt-resto-ville') || {}).value || '';
  var restos = (mktGetRealData('restauration','restaurants')||MKT_RESTAURANTS).filter(function(r){
    return !villeFiltre || r.ville === villeFiltre;
  });

  el.innerHTML = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px">'
    + restos.map(function(r) {
        return '<div onclick="ouvrirMenuResto(\'' + r.id + '\')" style="background:#fff;border-radius:14px;overflow:hidden;border:1.5px solid #e5e7eb;cursor:pointer;transition:all .2s" onmouseover="this.style.transform=\'translateY(-2px)\';this.style.boxShadow=\'0 6px 24px rgba(0,0,0,.12)\'" onmouseout="this.style.transform=\'\';this.style.boxShadow=\'\'">'
          + '<div style="position:relative">'
          + '<img src="' + r.img + '" style="width:100%;height:160px;object-fit:cover">'
          + '<div style="position:absolute;top:10px;right:10px;background:' + (r.ouvert?'#007A3D':'#CE1126') + ';color:#fff;font-size:11px;padding:3px 10px;border-radius:20px;font-weight:700">'
          + (r.ouvert?'Ouvert':'Fermé') + '</div>'
          + '</div>'
          + '<div style="padding:14px">'
          + '<div style="font-weight:800;font-size:15px;margin-bottom:3px">' + r.nom + '</div>'
          + '<div style="font-size:11px;color:#666;margin-bottom:6px"> ' + r.quartier + ', ' + r.ville + ' · ⏰ ' + r.horaires + '</div>'
          + '<div style="font-size:12px;color:#555;margin-bottom:8px;font-style:italic">' + r.specialite + '</div>'
          + '<div style="display:flex;justify-content:space-between;align-items:center">'
          + '<div style="font-size:12px;color:#007A3D;font-weight:700"> ' + r.note + ' ·  ' + (r.livraison?'Livraison '+r.frais.toLocaleString('fr-FR')+' F':'Sur place') + '</div>'
          + '<div style="font-size:11px;color:#666">⏱ ' + r.delai + ' min</div>'
          + '</div>'
          + '<button style="width:100%;margin-top:10px;background:#007A3D;color:#fff;border:none;padding:10px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer"> Voir le menu</button>'
          + '</div></div>';
      }).join('') + '</div>';
}

function ouvrirMenuResto(restoId) {
  MKT_RESTO_ACTIF = MKT_RESTAURANTS.find(function(r){ return r.id === restoId; });
  if (!MKT_RESTO_ACTIF) return;

  var el = document.getElementById('mkt-menu-modal');
  if (!el) return;

  document.getElementById('mkt-menu-nom').textContent = MKT_RESTO_ACTIF.nom;
  document.getElementById('mkt-menu-info').textContent = MKT_RESTO_ACTIF.quartier + ', ' + MKT_RESTO_ACTIF.ville + ' · ' + MKT_RESTO_ACTIF.horaires;

  var menus = MKT_MENUS.filter(function(m){ return m.resto === restoId; });
  var cats = [...new Set(menus.map(function(m){ return m.cat; }))];

  var html = cats.map(function(cat) {
    var catMenus = menus.filter(function(m){ return m.cat === cat; });
    return '<div style="margin-bottom:20px">'
      + '<div style="font-weight:800;font-size:13px;color:#007A3D;margin-bottom:10px;padding-bottom:6px;border-bottom:2px solid #f0faf5;text-transform:uppercase;letter-spacing:.5px">' + cat + '</div>'
      + '<div style="display:flex;flex-direction:column;gap:10px">'
      + catMenus.map(function(m) {
          return '<div style="display:flex;gap:12px;align-items:center;padding:10px;border:1px solid #f0f0f0;border-radius:10px;background:#fafafa">'
            + '<img src="' + m.img + '" style="width:72px;height:72px;border-radius:8px;object-fit:cover;flex-shrink:0">'
            + '<div style="flex:1">'
            + '<div style="font-weight:700;font-size:13px">' + m.nom + '</div>'
            + '<div style="font-size:11px;color:#666;margin:2px 0">' + m.desc + '</div>'
            + '<div style="font-size:11px;color:#999">⏱ ' + m.temps + ' min</div>'
            + '</div>'
            + '<div style="text-align:right;flex-shrink:0">'
            + '<div style="font-weight:800;color:#007A3D;font-size:15px">' + m.prix.toLocaleString('fr-FR') + ' F</div>'
            + '<button onclick="mktAddPanier({id:\'resto_' + m.id + '\',nom:\'' + m.nom.replace(/'/g,"\\'") + ' (' + MKT_RESTO_ACTIF.nom.replace(/'/g,"\\'") + ')\',prix:' + m.prix + ',img:\'' + m.img + '\',source:\'Restauration\',type:\'menu\',extra:\'' + MKT_RESTO_ACTIF.nom.replace(/'/g,"\\'") + '\'})" style="margin-top:6px;background:#007A3D;color:#fff;border:none;padding:6px 14px;border-radius:20px;font-size:12px;font-weight:700;cursor:pointer">+ Panier</button>'
            + '</div></div>';
        }).join('')
      + '</div></div>';
  }).join('');

  document.getElementById('mkt-menu-content').innerHTML = html;
  openMkt('mkt-menu-modal');
}

// 
//  SECTION 4 — SANTÉ
//  Médecins + RDV + téléconsultation + Pharmacie en ligne
// 

var MKT_MEDECINS = [
  { id:'md1', nom:'Dr. ESSOMBA Paul',     spec:'Médecine générale', ville:'Douala', quartier:'Akwa',    tel:'+237 677 101 001', horaires:'08h-17h', tarif:5000,  disponible:true, img:'https://picsum.photos/seed/mkt539/300/200', teleconsult:true },
  { id:'md2', nom:'Dr. NKOULOU Marie',   spec:'Pédiatrie',         ville:'Douala', quartier:'Bali',    tel:'+237 677 102 002', horaires:'09h-18h', tarif:8000,  disponible:true, img:'https://picsum.photos/seed/mkt540/300/200', teleconsult:true },
  { id:'md3', nom:'Dr. MBARGA Jean',     spec:'Gynécologie',       ville:'Yaoundé',quartier:'Bastos',  tel:'+237 677 103 003', horaires:'08h-16h', tarif:10000, disponible:true, img:'https://picsum.photos/seed/mkt541/300/200', teleconsult:false },
  { id:'md4', nom:'Dr. ATEBA Berthe',    spec:'Cardiologie',       ville:'Douala', quartier:'Bonanjo', tel:'+237 677 104 004', horaires:'09h-17h', tarif:12000, disponible:false,img:'https://picsum.photos/seed/mkt542/300/200', teleconsult:true },
  { id:'md5', nom:'Dr. TALLA Éric',      spec:'Ophtalmologie',     ville:'Yaoundé',quartier:'Centre',  tel:'+237 677 105 005', horaires:'08h-15h', tarif:9000,  disponible:true, img:'https://picsum.photos/seed/mkt543/300/200', teleconsult:false },
  { id:'md6', nom:'Dr. FOUDA Aline',     spec:'Dermatologie',      ville:'Douala', quartier:'Akwa',    tel:'+237 677 106 006', horaires:'10h-18h', tarif:8500,  disponible:true, img:'https://picsum.photos/seed/mkt544/300/200', teleconsult:true },
];

var MKT_PHARMA_PRODUITS = [
  { id:'ph1',  nom:'Paracétamol 500mg x16',       cat:'Médicaments',     prix:500,   stock:200, prescription:false, img:'https://picsum.photos/seed/mkt545/300/200' },
  { id:'ph2',  nom:'Amoxicilline 500mg x21',       cat:'Antibiotiques',   prix:3500,  stock:50,  prescription:true,  img:'https://picsum.photos/seed/mkt546/300/200' },
  { id:'ph3',  nom:'Coartem 80/480mg 24cp',        cat:'Antipaludéens',   prix:4200,  stock:80,  prescription:false, img:'https://picsum.photos/seed/mkt547/300/200' },
  { id:'ph4',  nom:'Thermomètre digital',          cat:'Matériel',        prix:3500,  stock:30,  prescription:false, img:'https://picsum.photos/seed/mkt548/300/200' },
  { id:'ph5',  nom:'Masques chirurgicaux x50',     cat:'Protection',      prix:2500,  stock:100, prescription:false, img:'https://picsum.photos/seed/mkt549/300/200' },
  { id:'ph6',  nom:'Vitamines C 1000mg x30',       cat:'Compléments',     prix:2800,  stock:60,  prescription:false, img:'https://picsum.photos/seed/mkt550/300/200' },
  { id:'ph7',  nom:'Zinc + Vitamine D x60',        cat:'Compléments',     prix:3200,  stock:45,  prescription:false, img:'https://picsum.photos/seed/mkt551/300/200' },
  { id:'ph8',  nom:'Gel hydroalcoolique 500ml',    cat:'Hygiène',         prix:1500,  stock:80,  prescription:false, img:'https://picsum.photos/seed/mkt552/300/200' },
  { id:'ph9',  nom:'Tension-mètre digital',        cat:'Matériel',        prix:12500, stock:15,  prescription:false, img:'https://picsum.photos/seed/mkt553/300/200' },
  { id:'ph10', nom:'Test de grossesse x2',         cat:'Diagnostic',      prix:2000,  stock:100, prescription:false, img:'https://picsum.photos/seed/mkt554/300/200' },
];

function renderMktSante() {
  var el = document.getElementById('mkt-sante-content');
  if (!el) return;

  var tab = (document.getElementById('mkt-sante-tab') || {}).value || 'medecins';

  if (tab === 'medecins') {
    el.innerHTML = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px">'
      + MKT_MEDECINS.map(function(m) {
          return '<div style="background:#fff;border-radius:14px;border:1.5px solid #e5e7eb;padding:16px;transition:box-shadow .2s" onmouseover="this.style.boxShadow=\'0 4px 20px rgba(0,0,0,.1)\'" onmouseout="this.style.boxShadow=\'\'">'
            + '<div style="display:flex;gap:12px;align-items:center;margin-bottom:12px">'
            + '<img src="' + m.img + '" style="width:60px;height:60px;border-radius:50%;object-fit:cover;border:3px solid #007A3D">'
            + '<div>'
            + '<div style="font-weight:800;font-size:14px">' + m.nom + '</div>'
            + '<div style="font-size:12px;color:#007A3D;font-weight:600">' + m.spec + '</div>'
            + '<div style="font-size:11px;color:#666"> ' + m.quartier + ', ' + m.ville + '</div>'
            + '</div></div>'
            + '<div style="display:flex;justify-content:space-between;font-size:12px;color:#666;margin-bottom:10px">'
            + '<span>⏰ ' + m.horaires + '</span>'
            + '<span style="font-weight:700;color:#007A3D">' + m.tarif.toLocaleString('fr-FR') + ' FCFA</span>'
            + '</div>'
            + '<div style="display:flex;gap:4px;margin-bottom:10px">'
            + '<span style="background:' + (m.disponible?'#dcfce7':'#fee2e2') + ';color:' + (m.disponible?'#007A3D':'#CE1126') + ';font-size:11px;padding:2px 8px;border-radius:20px;font-weight:700">'
            + (m.disponible?'Disponible':'Complet') + '</span>'
            + (m.teleconsult?'<span style="background:#dbeafe;color:#1d4ed8;font-size:11px;padding:2px 8px;border-radius:20px;font-weight:700"> Téléconsultation</span>':'')
            + '</div>'
            + '<div style="display:flex;gap:6px">'
            + '<button onclick="ouvrirRDVMedecin(\'' + m.id + '\',\'' + m.nom.replace(/'/g,"\\'") + '\')" style="flex:1;background:#007A3D;color:#fff;border:none;padding:8px;border-radius:10px;font-size:12px;font-weight:700;cursor:pointer;' + (m.disponible?'':'opacity:.5;') + '"> RDV</button>'
            + (m.teleconsult?'<button onclick="lancerTeleconsult(\'' + m.id + '\',\'' + m.nom.replace(/'/g,"\\'") + '\')" style="flex:1;background:#1d4ed8;color:#fff;border:none;padding:8px;border-radius:10px;font-size:12px;font-weight:700;cursor:pointer"> Téléconsult</button>':'')
            + '<a href="tel:' + m.tel + '" style="flex:1;background:#f0faf5;color:#007A3D;border:1.5px solid #007A3D;padding:8px;border-radius:10px;font-size:12px;font-weight:700;text-align:center;text-decoration:none"></a>'
            + '</div></div>';
        }).join('') + '</div>';
  } else {
    // Pharmacie en ligne
    el.innerHTML = '<div style="margin-bottom:12px;padding:10px;background:#fff3cd;border-radius:8px;font-size:12px;color:#856404"> Les médicaments sur ordonnance nécessitent une prescription valide. Livraison sous 24h.</div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px">'
      + MKT_PHARMA_PRODUITS.map(function(p) {
          return '<div style="background:#fff;border-radius:12px;overflow:hidden;border:1.5px solid #e5e7eb">'
            + '<img src="' + p.img + '" style="width:100%;height:130px;object-fit:cover">'
            + '<div style="padding:12px">'
            + '<span style="background:#f0faf5;color:#007A3D;font-size:10px;font-weight:700;padding:2px 6px;border-radius:20px">' + p.cat + '</span>'
            + (p.prescription?'<span style="background:#fee2e2;color:#CE1126;font-size:10px;font-weight:700;padding:2px 6px;border-radius:20px;margin-left:4px">Ordonnance</span>':'')
            + '<div style="font-weight:700;font-size:13px;margin:6px 0 4px">' + p.nom + '</div>'
            + '<div style="font-size:16px;font-weight:800;color:#007A3D;margin-bottom:8px">' + p.prix.toLocaleString('fr-FR') + ' FCFA</div>'
            + '<button onclick="' + (p.prescription?'alertOrdonnance()':'mktAddPanier({id:\'ph_' + p.id + '\',nom:\'' + p.nom.replace(/'/g,"\\'") + '\',prix:' + p.prix + ',img:\'' + p.img + '\',source:\'Pharmacie\',type:\'medicament\'})') + '" style="width:100%;background:' + (p.prescription?'#CE1126':'#007A3D') + ';color:#fff;border:none;padding:8px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer">'
            + (p.prescription?' Ordonnance requise':' Commander') + '</button>'
            + '</div></div>';
        }).join('') + '</div>';
  }
}

function alertOrdonnance() {
  mktToast(' Envoyez votre ordonnance par WhatsApp avant commande');
}

function ouvrirRDVMedecin(medId, medNom) {
  document.getElementById('mkt-devis-titre').textContent = ' Prendre RDV — ' + medNom;
  document.getElementById('mkt-devis-produit').value = 'Consultation avec ' + medNom;
  document.getElementById('mkt-devis-type').value = 'sante_rdv';
  var extra = document.getElementById('mkt-devis-extra');
  if (extra) {
    extra.innerHTML = '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Motif de la consultation</label>'
      + '<input type="text" id="mkt-motif" placeholder="Ex: Fièvre, Contrôle, Bilan..." style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px;box-sizing:border-box">'
      + '<label style="font-size:12px;font-weight:600;display:block;margin:8px 0 4px">Date souhaitée</label>'
      + '<input type="date" id="mkt-date-rdv" style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px">'
      + '<label style="font-size:12px;font-weight:600;display:block;margin:8px 0 4px">Créneau préféré</label>'
      + '<select id="mkt-creneau" style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px">'
      + '<option>Matin (08h-12h)</option><option>Après-midi (12h-17h)</option><option>Soir (17h-20h)</option>'
      + '</select>';
  }
  openMkt('mkt-modal-devis');
}

function lancerTeleconsult(medId, medNom) {
  var med = MKT_MEDECINS.find(function(m){ return m.id === medId; });
  if (!med) return;
  // Ouvrir Jitsi Meet avec un room dédié au médecin
  var room = 'supermarche-cm-' + medNom.replace(/\s+/g,'-').replace(/[^a-zA-Z0-9-]/g,'').toLowerCase();
  var url = 'https://meet.jit.si/' + room;
  window.open(url, '_blank');
  mktToast(' Téléconsultation avec ' + medNom + ' — Partagez ce lien avec le médecin');
}

// 
//  SECTION 5 — BTP
//  Catalogue matériaux + Artisans partenaires  devis
// 

var MKT_BTP_MATERIAUX = [
  { id:'bm1',  nom:'Ciment CPA 42.5 sac 50kg',    cat:'Gros œuvre',   prix:6500,   stock:500, unite:'sac',     img:'https://picsum.photos/seed/mkt555/300/200' },
  { id:'bm2',  nom:'Fer à béton ø12 barre 6m',    cat:'Ferraillage',  prix:4200,   stock:300, unite:'barre',   img:'https://picsum.photos/seed/mkt556/300/200' },
  { id:'bm3',  nom:'Brique rouge standard x1000', cat:'Maçonnerie',   prix:85000,  stock:50,  unite:'millier', img:'https://picsum.photos/seed/mkt557/300/200' },
  { id:'bm4',  nom:'Carrelage 60x60 m² (boîte)',  cat:'Carrelage',    prix:8500,   stock:200, unite:'m²',      img:'https://picsum.photos/seed/mkt558/300/200' },
  { id:'bm5',  nom:'Peinture Tollens 20L blanche', cat:'Peinture',    prix:28000,  stock:40,  unite:'bidon',   img:'https://picsum.photos/seed/mkt559/300/200' },
  { id:'bm6',  nom:'Tôles bac acier 3m',          cat:'Toiture',      prix:9500,   stock:150, unite:'pièce',   img:'https://picsum.photos/seed/mkt560/300/200' },
  { id:'bm7',  nom:'Tube PVC ø110 barre 3m',      cat:'Plomberie',    prix:3800,   stock:200, unite:'barre',   img:'https://picsum.photos/seed/mkt561/300/200' },
  { id:'bm8',  nom:'Câble électrique 2.5mm 100m', cat:'Électricité',  prix:35000,  stock:30,  unite:'rouleau', img:'https://picsum.photos/seed/mkt562/300/200' },
  { id:'bm9',  nom:'Sable concassé m³',           cat:'Gros œuvre',   prix:18000,  stock:99,  unite:'m³',      img:'https://picsum.photos/seed/mkt563/300/200' },
  { id:'bm10', nom:'Gravier 5/20 m³',             cat:'Gros œuvre',   prix:22000,  stock:80,  unite:'m³',      img:'https://picsum.photos/seed/mkt564/300/200' },
];

var MKT_ARTISANS = [
  { id:'a1', nom:'MBAYE Construction',   metier:'Maçon',      ville:'Douala', tel:'+237 677 201 001', tarif:'Sur devis', note:4.7, img:'https://picsum.photos/seed/mkt565/300/200', specialite:'Maçonnerie, fondations, finitions', chantiers:8 },
  { id:'a2', nom:'EKOTO Carrelage',      metier:'Carreleur',  ville:'Douala', tel:'+237 677 202 002', tarif:'5 000/m²',  note:4.8, img:'https://picsum.photos/seed/mkt566/300/200', specialite:'Carrelage sol & mur, pose mosaïque', chantiers:15 },
  { id:'a3', nom:'BIYA Peinture',        metier:'Peintre',    ville:'Yaoundé',tel:'+237 677 203 003', tarif:'3 000/m²',  note:4.6, img:'https://picsum.photos/seed/mkt567/300/200', specialite:'Peinture intérieure, décoration, enduit', chantiers:22 },
  { id:'a4', nom:'KAMGA Plomberie',      metier:'Plombier',   ville:'Douala', tel:'+237 677 204 004', tarif:'Sur devis', note:4.5, img:'https://picsum.photos/seed/mkt568/300/200', specialite:'Plomberie, chauffage, sanitaires', chantiers:11 },
  { id:'a5', nom:'NONO Électricité',     metier:'Électricien',ville:'Douala', tel:'+237 677 205 005', tarif:'Sur devis', note:4.9, img:'https://picsum.photos/seed/mkt569/300/200', specialite:'Installation électrique, domotique', chantiers:19 },
];

function renderMktBTP() {
  var el = document.getElementById('mkt-btp-content');
  if (!el) return;

  var tab = (document.getElementById('mkt-btp-tab') || {}).value || 'materiaux';

  if (tab === 'materiaux') {
    var catFiltre = (document.getElementById('mkt-btp-cat') || {}).value || '';
    var mats = (mktGetRealData('btp','produits')||MKT_BTP_MATERIAUX).filter(function(m){ return !catFiltre || m.cat === catFiltre; });

    el.innerHTML = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px">'
      + mats.map(function(m) {
          return '<div style="background:#fff;border-radius:12px;overflow:hidden;border:1.5px solid #e5e7eb">'
            + '<img src="' + m.img + '" style="width:100%;height:130px;object-fit:cover">'
            + '<div style="padding:12px">'
            + '<span style="background:#fef3c7;color:#b45309;font-size:10px;font-weight:700;padding:2px 6px;border-radius:20px">' + m.cat + '</span>'
            + '<div style="font-weight:700;font-size:13px;margin:6px 0 4px">' + m.nom + '</div>'
            + '<div style="font-size:16px;font-weight:800;color:#007A3D;margin-bottom:4px">' + m.prix.toLocaleString('fr-FR') + ' FCFA</div>'
            + '<div style="font-size:11px;color:#666;margin-bottom:8px">par ' + m.unite + ' · Stock: ' + m.stock + '</div>'
            + '<div style="display:flex;gap:6px">'
            + '<button onclick="mktAddPanier({id:\'btp_' + m.id + '\',nom:\'' + m.nom.replace(/'/g,"\\'") + '\',prix:' + m.prix + ',img:\'' + m.img + '\',source:\'BTP\',type:\'materiau\'})" style="flex:1;background:#007A3D;color:#fff;border:none;padding:7px;border-radius:8px;font-size:11px;font-weight:700;cursor:pointer"> Ajouter</button>'
            + '<button onclick="ouvrirDevisBTP(\'mat\',\'' + m.nom.replace(/'/g,"\\'") + '\')" style="flex:1;background:#f0faf5;color:#007A3D;border:1.5px solid #007A3D;padding:7px;border-radius:8px;font-size:11px;font-weight:700;cursor:pointer"> Devis</button>'
            + '</div></div></div>';
        }).join('') + '</div>';
  } else {
    // Artisans
    el.innerHTML = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px">'
      + MKT_ARTISANS.map(function(a) {
          return '<div style="background:#fff;border-radius:14px;border:1.5px solid #e5e7eb;padding:16px;transition:box-shadow .2s" onmouseover="this.style.boxShadow=\'0 4px 20px rgba(0,0,0,.1)\'" onmouseout="this.style.boxShadow=\'\'">'
            + '<div style="display:flex;gap:12px;align-items:center;margin-bottom:12px">'
            + '<img src="' + a.img + '" style="width:60px;height:60px;border-radius:50%;object-fit:cover;border:3px solid #007A3D">'
            + '<div>'
            + '<div style="font-weight:800;font-size:14px">' + a.nom + '</div>'
            + '<div style="font-size:12px;color:#007A3D;font-weight:600"> ' + a.metier + '</div>'
            + '<div style="font-size:11px;color:#666"> ' + a.ville + ' ·  ' + a.note + '</div>'
            + '</div></div>'
            + '<div style="font-size:12px;color:#555;margin-bottom:8px;font-style:italic">' + a.specialite + '</div>'
            + '<div style="display:flex;justify-content:space-between;font-size:12px;color:#666;margin-bottom:10px">'
            + '<span> ' + a.chantiers + ' chantiers réalisés</span>'
            + '<span style="font-weight:700;color:#007A3D">' + a.tarif + '</span>'
            + '</div>'
            + '<div style="display:flex;gap:6px">'
            + '<button onclick="ouvrirDevisBTP(\'artisan\',\'' + a.nom.replace(/'/g,"\\'") + ' — ' + a.metier + '\')" style="flex:2;background:#007A3D;color:#fff;border:none;padding:9px;border-radius:10px;font-size:12px;font-weight:700;cursor:pointer"> Demander un devis</button>'
            + '<a href="https://wa.me/' + a.tel.replace(/[\s+\-]/g,'') + '?text=Bonjour+' + encodeURIComponent(a.nom) + ',+je+souhaite+un+devis+pour+des+travaux." target="_blank" style="flex:1;background:#25D366;color:#fff;padding:9px;border-radius:10px;font-size:12px;font-weight:700;text-align:center;text-decoration:none">WhatsApp</a>'
            + '</div></div>';
        }).join('') + '</div>';
  }
}

function ouvrirDevisBTP(type, nom) {
  document.getElementById('mkt-devis-titre').textContent = (type === 'artisan' ? ' Devis — ' : ' Devis commande — ') + nom;
  document.getElementById('mkt-devis-produit').value = nom;
  document.getElementById('mkt-devis-type').value = 'btp_' + type;
  var extra = document.getElementById('mkt-devis-extra');
  if (extra) {
    extra.innerHTML = type === 'materiau'
      ? '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Quantité souhaitée</label>'
        + '<input type="number" id="mkt-qte" placeholder="Ex: 50 sacs" style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px;box-sizing:border-box">'
        + '<label style="font-size:12px;font-weight:600;display:block;margin:8px 0 4px">Adresse de livraison</label>'
        + '<input type="text" id="mkt-livraison" placeholder="Quartier, ville..." style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px;box-sizing:border-box">'
      : '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Description des travaux</label>'
        + '<textarea id="mkt-travaux" rows="3" placeholder="Ex: Peinture intérieure 3 chambres + salon, 120m²..." style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px;box-sizing:border-box;resize:vertical"></textarea>'
        + '<label style="font-size:12px;font-weight:600;display:block;margin:8px 0 4px">Date de début souhaitée</label>'
        + '<input type="date" id="mkt-debut" style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px">';
  }
  openMkt('mkt-modal-devis');
}

// 
//  FORMULAIRE DEVIS GÉNÉRIQUE (partagé par tous les modules)
// 

var MKT_DEVIS = [];
var mkt_seq = 1;

function soumettreDevisMkt() {
  var nom    = (document.getElementById('mkt-nom')    || {}).value || '';
  var tel    = (document.getElementById('mkt-tel')    || {}).value || '';
  var produit= (document.getElementById('mkt-devis-produit') || {}).value || '';
  var type   = (document.getElementById('mkt-devis-type') || {}).value || '';
  var message= (document.getElementById('mkt-message') || {}).value || '';

  if (!nom || !tel) { mktToast(' Nom et téléphone requis !'); return; }

  var devis = {
    id: 'MKT-' + String(mkt_seq++).padStart(4,'0'),
    nom: nom, tel: tel, produit: produit, type: type, message: message,
    date: new Date().toLocaleDateString('fr-FR')
  };
  MKT_DEVIS.push(devis);

  // Envoyer via WhatsApp au gérant/service concerné
  var texteWA = ' Demande de devis SuperMarché CM\n'
    + 'Réf: ' + devis.id + '\n'
    + 'Client: ' + nom + ' (' + tel + ')\n'
    + 'Service: ' + produit + '\n'
    + (message ? 'Détails: ' + message : '');

  // Ouvrir WhatsApp pour envoyer au service
  var waNum = '237677000000'; // numéro principal SuperMarché CM
  window.open('https://wa.me/' + waNum + '?text=' + encodeURIComponent(texteWA), '_blank');

  closeMkt('mkt-modal-devis');
  mktToast(' Devis ' + devis.id + ' envoyé ! Réponse sous 2h.');

  // Reset form
  ['mkt-nom','mkt-tel','mkt-message','mkt-devis-extra'].forEach(function(id){
    var el = document.getElementById(id);
    if (el) el.value !== undefined ? el.value = '' : el.innerHTML = '';
  });
}

// 
//  UTILITAIRES — Ouvrir/Fermer modals marketplace
// 

function openMkt(id) {
  var el = document.getElementById(id);
  if (el) { el.style.display = 'flex'; el.classList.add('active'); }
}
function closeMkt(id) {
  var el = document.getElementById(id);
  if (el) { el.style.display = 'none'; el.classList.remove('active'); }
}

// Initialiser la marketplace
function initMarketplace() {
  renderMktEnergie();
  renderMktEducation();
  renderMktImmobilier();
  renderMktCoiffure();
  renderMktLogistique();
  renderMktAgriculture();
  renderMktAutomobile();
  renderMktPressing();
  renderMktMenuiserie();
  renderMktRestaurants();
  renderMktSante();
  renderMktBTP();
  // Sections dynamiques Supabase — chargement async
  if (typeof chargerDonneesAutoMkt === 'function') {
    chargerDonneesAutoMkt().then(renderMktAutomobile);
  }
  if (typeof chargerDonneesPressingMkt === 'function') {
    chargerDonneesPressingMkt().then(renderMktPressing);
  }
}

function switchMktTab(tab) {
  // Recharger les donnees dynamiques Supabase si necessaire
  if (tab === 'automobile' && typeof renderMktAutomobile === 'function') {
    if (typeof chargerDonneesAutoMkt === 'function') chargerDonneesAutoMkt().then(renderMktAutomobile);
    else renderMktAutomobile();
  }
  if (tab === 'pressing' && typeof renderMktPressing === 'function') {
    if (typeof chargerDonneesPressingMkt === 'function') chargerDonneesPressingMkt().then(renderMktPressing);
    else renderMktPressing();
  }
  // Reinitialiser le sous-onglet Education au changement d'onglet principal
  if (tab !== 'education') {
    var eduTab = document.getElementById('mkt-edu-tab');
    if (eduTab) eduTab.value = 'fournitures';
  }
  document.querySelectorAll('.mkt-tab-btn').forEach(function(btn) {
    btn.classList.remove('active');
    btn.style.background = '';
    btn.style.color = '';
  });
  document.querySelectorAll('.mkt-section').forEach(function(s){ s.style.display = 'none'; });
  
  var activeBtn = document.getElementById('tab-' + tab);
  if (activeBtn) {
    activeBtn.classList.add('active');
    activeBtn.style.background = '#007A3D';
    activeBtn.style.color = '#fff';
  }
  
  var section = document.getElementById('mkt-' + tab);
  if (section) section.style.display = 'block';
}

// 
//  SECTION 6 — ÉDUCATION
//  Fournitures scolaires | Cours particuliers | Librairie
// 

//  Fournitures scolaires (enrichies) 
var MKT_FOURNITURES = [
  // Papeterie
  { id:'mke_ed1',  nom:'Cahier 200p Séyès',            cat:'Papeterie',  prix:900,   stock:500, img:'https://picsum.photos/seed/cahier1/300/200', desc:'Grands carreaux, couverture rigide, agrafé' },
  { id:'mke_ed2',  nom:'Cahier 100p petits carreaux',  cat:'Papeterie',  prix:600,   stock:600, img:'https://picsum.photos/seed/cahier2/300/200', desc:'Petits carreaux, idéal mathématiques' },
  { id:'mke_ed3',  nom:'Cahier brouillon 100p',        cat:'Papeterie',  prix:400,   stock:800, img:'https://picsum.photos/seed/cahier3/300/200', desc:'Papier recyclé, format standard' },
  { id:'mke_ed4',  nom:'Stylos bille Bic x10',         cat:'Papeterie',  prix:800,   stock:400, img:'https://picsum.photos/seed/stylo01/300/200', desc:'Bleu, noir, rouge — écriture fluide' },
  { id:'mke_ed5',  nom:'Crayons HB x12',               cat:'Papeterie',  prix:500,   stock:300, img:'https://picsum.photos/seed/crayon1/300/200', desc:'Crayons graphite HB, avec gomme intégrée' },
  { id:'mke_ed6',  nom:'Surligneurs x5 couleurs',      cat:'Papeterie',  prix:1200,  stock:200, img:'https://picsum.photos/seed/surlig1/300/200', desc:'Jaune, rose, vert, bleu, orange' },
  { id:'mke_ed7',  nom:'Règle + équerre + rapporteur', cat:'Papeterie',  prix:1200,  stock:200, img:'https://picsum.photos/seed/regle01/300/200', desc:'Set géométrie complet, plastique transparent' },
  { id:'mke_ed8',  nom:'Compas scolaire métal',        cat:'Papeterie',  prix:1500,  stock:150, img:'https://picsum.photos/seed/compas1/300/200', desc:'Compas avec crayon, rangement inclus' },
  { id:'mke_ed9',  nom:'Colle bâton x3',               cat:'Papeterie',  prix:700,   stock:300, img:'https://picsum.photos/seed/colle01/300/200', desc:'Glue stick repositionnable, séchage rapide' },
  { id:'mke_ed10', nom:'Feutres coloriage x20',        cat:'Papeterie',  prix:2500,  stock:120, img:'https://picsum.photos/seed/feutre1/300/200', desc:'Lavable, pointe fine, 20 couleurs vives' },
  // Matériel scolaire
  { id:'mke_ed11', nom:'Calculatrice scientifique',    cat:'Matériel',   prix:8500,  stock:50,  img:'https://picsum.photos/seed/calcul1/300/200', desc:'Casio FX-82, fonctions scientifiques complètes' },
  { id:'mke_ed12', nom:'Cartable scolaire grand',      cat:'Matériel',   prix:9500,  stock:40,  img:'https://picsum.photos/seed/cartab1/300/200', desc:'2 compartiments, rembourré dos, imperméable' },
  { id:'mke_ed13', nom:'Trousse scolaire double',      cat:'Matériel',   prix:2800,  stock:80,  img:'https://picsum.photos/seed/trouse1/300/200', desc:'Double compartiment, fermeture éclair solide' },
  { id:'mke_ed14', nom:'Taille-crayon métal double',   cat:'Matériel',   prix:400,   stock:400, img:'https://picsum.photos/seed/taille1/300/200', desc:'Double trou, réservoir à copeaux' },
  { id:'mke_ed15', nom:'Gomme blanche grande',         cat:'Matériel',   prix:250,   stock:500, img:'https://picsum.photos/seed/gomme01/300/200', desc:'Efface proprement sans traces' },
  // Uniformes
  { id:'mke_ed16', nom:'Uniforme primaire garçon',     cat:'Uniformes',  prix:8500,  stock:60,  img:'https://picsum.photos/seed/unifg01/300/200', desc:'Short kaki + chemise bleue, tailles 4-14 ans' },
  { id:'mke_ed17', nom:'Uniforme primaire fille',      cat:'Uniformes',  prix:8500,  stock:60,  img:'https://picsum.photos/seed/uniff01/300/200', desc:'Jupe kaki + chemisier blanc, tailles 4-14 ans' },
  { id:'mke_ed18', nom:'Uniforme lycée complet',       cat:'Uniformes',  prix:15000, stock:40,  img:'https://picsum.photos/seed/unifl01/300/200', desc:'Pantalon + chemise + cravate, lycée général' },
  // Imprimerie
  { id:'mke_ed19', nom:'Ramette papier A4 80g x500',   cat:'Imprimerie', prix:4500,  stock:100, img:'https://picsum.photos/seed/papier1/300/200', desc:'Format A4, 80g/m², blanc, 500 feuilles' },
  { id:'mke_ed20', nom:'Impression couleur A4',        cat:'Imprimerie', prix:200,   stock:9999,img:'https://picsum.photos/seed/print01/300/200', desc:'A l\'unite, qualite photo, remis en 24h' },
  { id:'mke_ed21', nom:'Plastification A4',            cat:'Imprimerie', prix:500,   stock:9999,img:'https://picsum.photos/seed/plast01/300/200', desc:'Pochette brillante, protection longue durée' },
  { id:'mke_ed22', nom:'Reliure spirale 50p',          cat:'Imprimerie', prix:1500,  stock:200, img:'https://picsum.photos/seed/relier1/300/200', desc:'Impression + reliure spirale, couverture incluse' },
];

//  Cours particuliers (enrichis) 
var MKT_COURS = [
  { id:'mkt_cp1', matiere:'Mathématiques',        icon:'', niveaux:'6e  Terminale',    tarif_heure:3000,  enseignant:'Prof. NGUEMO Eric',      ville:'Douala/Yaoundé',  tel:'+237 677 301 001', img:'https://picsum.photos/seed/cours01/300/180', dispo:true,  modes:['Domicile','En ligne'],   desc:'Algèbre, géométrie, analyse, probabilités' },
  { id:'mkt_cp2', matiere:'Physique-Chimie',      icon:'',  niveaux:'3e  Terminale',    tarif_heure:3500,  enseignant:'Prof. ATEBA Marie',       ville:'Douala',          tel:'+237 677 301 002', img:'https://picsum.photos/seed/cours02/300/180', dispo:true,  modes:['Domicile','En ligne'],   desc:'Mécanique, thermodynamique, chimie organique' },
  { id:'mkt_cp3', matiere:'Anglais',              icon:'', niveaux:'Tous niveaux',       tarif_heure:3000,  enseignant:'Mr. JAMES Blackstone',   ville:'Douala/Yaoundé',  tel:'+237 677 301 003', img:'https://picsum.photos/seed/cours03/300/180', dispo:true,  modes:['Domicile','En ligne','Groupe'], desc:'Conversation, grammaire, préparation IELTS/TOEFL' },
  { id:'mkt_cp4', matiere:'Français & Littérature',icon:'', niveaux:'Tous niveaux',       tarif_heure:2500,  enseignant:'Prof. ESSOMBA Claire',   ville:'Yaoundé',         tel:'+237 677 301 004', img:'https://picsum.photos/seed/cours04/300/180', dispo:true,  modes:['Domicile'],              desc:'Expression écrite, grammaire, analyse littéraire' },
  { id:'mkt_cp5', matiere:'Informatique & Coding', icon:'', niveaux:'Débutant  Avancé', tarif_heure:5000,  enseignant:'M. TCHAMBA Dev',         ville:'Douala',          tel:'+237 677 301 005', img:'https://picsum.photos/seed/cours05/300/180', dispo:true,  modes:['En ligne','Présentiel'], desc:'HTML/CSS, Python, bureautique Office, programmation' },
  { id:'mkt_cp6', matiere:'Comptabilité & Gestion', icon:'',niveaux:'BTS  Licence',     tarif_heure:5000,  enseignant:'Expert ONANA',           ville:'Douala/Yaoundé',  tel:'+237 677 301 006', img:'https://picsum.photos/seed/cours06/300/180', dispo:true,  modes:['Domicile','En ligne'],   desc:'Comptabilité générale, fiscalité, OHADA' },
  { id:'mkt_cp7', matiere:'SVT / Biologie',       icon:'', niveaux:'6e  Terminale',    tarif_heure:3000,  enseignant:'Prof. NKOULOU',          ville:'Yaoundé',         tel:'+237 677 301 007', img:'https://picsum.photos/seed/cours07/300/180', dispo:true,  modes:['Domicile'],              desc:'Anatomie, génétique, écologie, microbiologie' },
  { id:'mkt_cp8', matiere:'Histoire-Géographie',  icon:'', niveaux:'Collège  Lycée',   tarif_heure:2500,  enseignant:'Prof. MBARGA',           ville:'Douala/Yaoundé',  tel:'+237 677 301 008', img:'https://picsum.photos/seed/cours08/300/180', dispo:true,  modes:['Domicile'],              desc:'Histoire du Cameroun, géo politique, dissertation' },
  { id:'mkt_cp9', matiere:'Prépa Concours',       icon:'', niveaux:'BAC + Concours',    tarif_heure:6000,  enseignant:'Équipe pédagogique',     ville:'Douala/Yaoundé',  tel:'+237 677 301 009', img:'https://picsum.photos/seed/cours09/300/180', dispo:true,  modes:['Groupe','En ligne'],     desc:'ENS, ENAM, ENSP, médecine, polytechnique Cameroun' },
];

//  Librairie (livres scolaires + romans + BD) 
var MKT_LIVRES = [
  // Scolaires
  { id:'mkt_lv1',  nom:'Mathématiques Terminale C/D',      cat:'Scolaire', niveau:'Terminale', prix:6500,  stock:40,  img:'https://picsum.photos/seed/livre01/300/200', auteur:'Collection nationale', desc:'Programme officiel Cameroun, exercices corrigés' },
  { id:'mkt_lv2',  nom:'Physique-Chimie Terminale D',      cat:'Scolaire', niveau:'Terminale', prix:6000,  stock:35,  img:'https://picsum.photos/seed/livre02/300/200', auteur:'MEN Cameroun',         desc:'Cours complet + exercices BAC' },
  { id:'mkt_lv3',  nom:'Mathématiques 3e',                 cat:'Scolaire', niveau:'3e',        prix:5500,  stock:50,  img:'https://picsum.photos/seed/livre03/300/200', auteur:'Ed. Clé International',desc:'Tout le programme, BEPC inclus' },
  { id:'mkt_lv4',  nom:'Grammaire française complète',     cat:'Scolaire', niveau:'Tous',      prix:7500,  stock:25,  img:'https://picsum.photos/seed/livre04/300/200', auteur:'Bescherelle',          desc:'Règles, conjugaisons, exercices — Édition 2024' },
  { id:'mkt_lv5',  nom:'Dictionnaire Larousse 2024',       cat:'Scolaire', niveau:'Tous',      prix:12000, stock:30,  img:'https://picsum.photos/seed/livre05/300/200', auteur:'Larousse',             desc:'80 000 mots, encyclopédie, cartes' },
  { id:'mkt_lv6',  nom:'Atlas de géographie Cameroun',     cat:'Scolaire', niveau:'Tous',      prix:4500,  stock:20,  img:'https://picsum.photos/seed/livre06/300/200', auteur:'ORSTOM',               desc:'Cartes physiques, politiques, économiques' },
  { id:'mkt_lv7',  nom:'Histoire du Cameroun',             cat:'Scolaire', niveau:'Lycée',     prix:5000,  stock:30,  img:'https://picsum.photos/seed/livre07/300/200', auteur:'SOPECAM',              desc:'De la préhistoire à nos jours, programme officiel' },
  { id:'mkt_lv8',  nom:'SVT Terminale C',                  cat:'Scolaire', niveau:'Terminale', prix:6000,  stock:25,  img:'https://picsum.photos/seed/livre08/300/200', auteur:'Éd. CLE',              desc:'Génétique, reproduction, écologie' },
  // Romans africains
  { id:'mkt_lv9',  nom:'Une vie de boy — F. Oyono',        cat:'Roman',    niveau:'Adulte',    prix:3500,  stock:40,  img:'https://picsum.photos/seed/livre09/300/200', auteur:'Ferdinand Oyono',      desc:'Chef-d\'oeuvre de la litterature africaine francophone' },
  { id:'mkt_lv10', nom:'Le Vieux Nègre et la Médaille',    cat:'Roman',    niveau:'Adulte',    prix:3500,  stock:35,  img:'https://picsum.photos/seed/livre10/300/200', auteur:'Ferdinand Oyono',      desc:'Satire coloniale, Cameroun — au programme lycée' },
  { id:'mkt_lv11', nom:'Mission Terminée — Beti',          cat:'Roman',    niveau:'Adulte',    prix:3500,  stock:30,  img:'https://picsum.photos/seed/livre11/300/200', auteur:'Mongo Beti',           desc:'Roman classique camerounais, critique sociale' },
  { id:'mkt_lv12', nom:'Ville cruelle — Beti',             cat:'Roman',    niveau:'Adulte',    prix:3500,  stock:25,  img:'https://picsum.photos/seed/livre12/300/200', auteur:'Mongo Beti',           desc:'Premier roman de Mongo Beti, Douala coloniale' },
  // Romans internationaux
  { id:'mkt_lv13', nom:'Le Petit Prince',                  cat:'Roman',    niveau:'Enfant',    prix:3000,  stock:50,  img:'https://picsum.photos/seed/livre13/300/200', auteur:'Antoine de St-Exupéry',desc:'Conte philosophique intemporel, illustré' },
  { id:'mkt_lv14', nom:'Harry Potter T1 (FR)',             cat:'Roman',    niveau:'Enfant',    prix:4500,  stock:20,  img:'https://picsum.photos/seed/livre14/300/200', auteur:'J.K. Rowling',         desc:'L\'Ecole des Sorciers — edition poche' },
  // Développement personnel
  { id:'mkt_lv15', nom:'Père Riche Père Pauvre',           cat:'Développement', niveau:'Adulte',prix:6000, stock:30,  img:'https://picsum.photos/seed/livre15/300/200', auteur:'Robert Kiyosaki',      desc:'Education financière, investissement' },
  { id:'mkt_lv16', nom:'Les 7 habitudes (Covey)',          cat:'Développement', niveau:'Adulte',prix:5500, stock:20,  img:'https://picsum.photos/seed/livre16/300/200', auteur:'Stephen Covey',        desc:'Efficacité personnelle et professionnelle' },
  // BD & Jeunesse
  { id:'mkt_lv17', nom:'Tintin au Congo',                  cat:'BD/Jeunesse', niveau:'Enfant', prix:5000,  stock:15,  img:'https://picsum.photos/seed/livre17/300/200', auteur:'Hergé',                desc:'Aventures de Tintin en Afrique centrale' },
  { id:'mkt_lv18', nom:'Lucky Luke T1',                    cat:'BD/Jeunesse', niveau:'Enfant', prix:4500,  stock:20,  img:'https://picsum.photos/seed/livre18/300/200', auteur:'Morris',               desc:'Le Cow-boy solitaire, bande dessinée culte' },
];

//  Render Éducation 
function renderMktEducation() {
  var sousTab = (document.getElementById('mkt-edu-tab') || {}).value || 'fournitures';

  if (sousTab === 'fournitures') {
    renderMktFournitures();
  } else if (sousTab === 'cours') {
    renderMktCours();
  } else {
    renderMktLivres();
  }
}

//  Render Fournitures 
function renderMktFournitures() {
  var el = document.getElementById('mkt-edu-content');
  if (!el) return;

  var catF = (document.getElementById('mkt-edu-cat') || {}).value || '';
  var searchF = ((document.getElementById('mkt-edu-search') || {}).value || '').toLowerCase();
  var prods = MKT_FOURNITURES.filter(function(p) {
    return (!catF || p.cat === catF)
        && (!searchF || p.nom.toLowerCase().includes(searchF));
  });

  var html = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px">';
  prods.forEach(function(p) {
    var stockColor = p.stock < 20 ? '#CE1126' : p.stock < 100 ? '#f59e0b' : '#007A3D';
    var stockTxt   = p.stock === 9999 ? 'Illimité' : 'Stock: ' + p.stock;
    html += '<div style="background:#fff;border-radius:12px;overflow:hidden;border:1.5px solid #e5e7eb" onmouseover="mktHover(this,true)" onmouseout="mktHover(this,false)">';
    html += '<img src="' + p.img + '" style="width:100%;height:130px;object-fit:cover" onerror="imgFallback(this)">';
    html += '<div style="padding:11px">';
    html += '<span style="background:#dbeafe;color:#1d4ed8;font-size:10px;font-weight:700;padding:2px 7px;border-radius:20px">' + p.cat + '</span>';
    html += '<div style="font-weight:700;font-size:13px;margin:6px 0 3px;line-height:1.3">' + p.nom + '</div>';
    html += '<div style="font-size:11px;color:#666;margin-bottom:7px">' + p.desc + '</div>';
    html += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">';
    html += '<div style="font-size:17px;font-weight:800;color:#007A3D">' + p.prix.toLocaleString('fr-FR') + ' F</div>';
    html += '<div style="font-size:10px;color:' + stockColor + ';font-weight:600">' + stockTxt + '</div>';
    html += '</div>';
    html += '<button onclick="mktAddPanier({id:\'' + p.id + '\',nom:\'' + p.nom.replace(/'/g, '') + '\',prix:' + p.prix + ',img:\'' + p.img + '\',source:\'Education\',type:\'fourniture\'})" ';
    html += 'style="width:100%;background:#007A3D;color:#fff;border:none;padding:8px;border-radius:9px;font-size:12px;font-weight:700;cursor:pointer"> Ajouter au panier</button>';
    html += '</div></div>';
  });
  html += '</div>';
  el.innerHTML = html;
}

function renderMktCours() {
  var el = document.getElementById('mkt-edu-content');
  if (!el) return;

  var searchF = ((document.getElementById('mkt-edu-search') || {}).value || '').toLowerCase();
  var cours = MKT_COURS.filter(function(c) {
    return !searchF || c.matiere.toLowerCase().includes(searchF) || c.desc.toLowerCase().includes(searchF);
  });

  var html = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:14px">';
  cours.forEach(function(c) {
    var dispoBg  = c.dispo ? '#007A3D' : '#CE1126';
    var dispoTxt = c.dispo ? 'Disponible' : 'Complet';
    var waNum    = c.tel.replace(/[\s+\-]/g, '');
    var waTxt    = encodeURIComponent('Bonjour, cours de ' + c.matiere);

    html += '<div style="background:#fff;border-radius:14px;overflow:hidden;border:1.5px solid #e5e7eb" onmouseover="mktHover(this,true)" onmouseout="mktHover(this,false)">';
    html += '<div style="position:relative">';
    html += '<img src="' + c.img + '" style="width:100%;height:140px;object-fit:cover" onerror="imgFallback(this)">';
    html += '<div style="position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,.65) 0%,transparent 60%)">';
    html += '<div style="position:absolute;bottom:10px;left:12px">';
    html += '<div style="font-size:26px">' + c.icon + '</div>';
    html += '<div style="color:#fff;font-weight:800;font-size:16px">' + c.matiere + '</div>';
    html += '<div style="color:rgba(255,255,255,.8);font-size:11px">' + c.niveaux + '</div>';
    html += '</div>';
    html += '<div style="position:absolute;top:10px;right:10px;background:' + dispoBg + ';color:#fff;font-size:11px;padding:3px 10px;border-radius:20px;font-weight:700">' + dispoTxt + '</div>';
    html += '</div></div>';
    html += '<div style="padding:14px">';
    html += '<div style="font-size:12px;color:#555;margin-bottom:8px;line-height:1.5">' + c.desc + '</div>';
    html += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">';
    var modeIcons = {'Domicile':'','En ligne':'','Groupe':'','Présentiel':''};
    c.modes.forEach(function(m) {
      html += '<span style="background:#f0faf5;color:#007A3D;font-size:11px;padding:3px 9px;border-radius:20px;font-weight:600">' + (modeIcons[m]||'') + ' ' + m + '</span>';
    });
    html += '</div>';
    html += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">';
    html += '<div><div style="font-size:11px;color:#666"> ' + c.enseignant + '</div>';
    html += '<div style="font-size:11px;color:#666;margin-top:2px"> ' + c.ville + '</div></div>';
    html += '<div style="text-align:right"><div style="font-size:18px;font-weight:800;color:#007A3D">' + c.tarif_heure.toLocaleString('fr-FR') + ' F</div>';
    html += '<div style="font-size:10px;color:#999">par heure</div></div>';
    html += '</div>';
    html += '<div style="display:flex;gap:7px">';
    html += '<button onclick="ouvrirReservCours(\'' + c.id + '\',\'' + c.matiere.replace(/'/g,'').replace(/&/g,'et') + '\')" style="flex:2;background:#007A3D;color:#fff;border:none;padding:9px;border-radius:10px;font-size:12px;font-weight:700;cursor:pointer"> Réserver un cours</button>';
    html += '<a href="https://wa.me/' + waNum + '?text=' + waTxt + '" target="_blank" style="flex:1;background:#25D366;color:#fff;padding:9px;border-radius:10px;font-size:12px;font-weight:700;text-align:center;text-decoration:none">WhatsApp</a>';
    html += '</div></div></div>';
  });
  html += '</div>';
  el.innerHTML = html;
}

function renderMktLivres() {
  var el = document.getElementById('mkt-edu-content');
  if (!el) return;

  var catF    = (document.getElementById('mkt-edu-cat') || {}).value || '';
  var searchF = ((document.getElementById('mkt-edu-search') || {}).value || '').toLowerCase();
  var livres  = MKT_LIVRES.filter(function(l) {
    return (!catF || l.cat === catF)
        && (!searchF || l.nom.toLowerCase().includes(searchF) || l.auteur.toLowerCase().includes(searchF));
  });

  var catColors     = {'Scolaire':'#dbeafe','Roman':'#fce7f3','Développement':'#d1fae5','BD/Jeunesse':'#fef3c7'};
  var catTextColors = {'Scolaire':'#1d4ed8','Roman':'#be185d','Développement':'#007A3D','BD/Jeunesse':'#b45309'};

  var stats = '<div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap">';
  ['Scolaire','Roman','Développement','BD/Jeunesse'].forEach(function(cat) {
    var nb = MKT_LIVRES.filter(function(l){ return l.cat === cat; }).length;
    stats += '<button onclick="document.getElementById(\'mkt-edu-cat\').value=\'' + cat + '\';renderMktLivres()" ';
    stats += 'style="background:#fff;border:1.5px solid #e5e7eb;border-radius:10px;padding:7px 12px;font-size:12px;font-weight:700;color:#555;cursor:pointer">';
    stats += cat + ' <span style="color:#007A3D">(' + nb + ')</span></button>';
  });
  stats += '</div>';

  var html = stats + '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px">';
  livres.forEach(function(l) {
    var bg = catColors[l.cat] || '#f3f4f6';
    var tc = catTextColors[l.cat] || '#374151';
    html += '<div style="background:#fff;border-radius:12px;overflow:hidden;border:1.5px solid #e5e7eb" onmouseover="mktHover(this,true)" onmouseout="mktHover(this,false)">';
    html += '<img src="' + l.img + '" style="width:100%;height:140px;object-fit:cover" onerror="imgFallback(this)">';
    html += '<div style="padding:11px">';
    html += '<span style="background:' + bg + ';color:' + tc + ';font-size:10px;font-weight:700;padding:2px 7px;border-radius:20px">' + l.cat + '</span>';
    if (l.niveau) html += '<span style="background:#f3f4f6;color:#555;font-size:10px;padding:2px 7px;border-radius:20px;margin-left:4px">' + l.niveau + '</span>';
    html += '<div style="font-weight:700;font-size:13px;margin:6px 0 2px;line-height:1.3">' + l.nom + '</div>';
    html += '<div style="font-size:11px;color:#007A3D;font-weight:600;margin-bottom:3px"> ' + l.auteur + '</div>';
    html += '<div style="font-size:11px;color:#666;margin-bottom:8px;line-height:1.4">' + l.desc + '</div>';
    html += '<div style="font-size:17px;font-weight:800;color:#007A3D;margin-bottom:8px">' + l.prix.toLocaleString('fr-FR') + ' FCFA</div>';
    html += '<button onclick="mktAddPanier({id:\'' + l.id + '\',nom:\'' + l.nom.replace(/'/g,'').replace(/[()]/g,'') + '\',prix:' + l.prix + ',img:\'' + l.img + '\',source:\'Librairie\',type:\'livre\'})" ';
    html += 'style="width:100%;background:#007A3D;color:#fff;border:none;padding:8px;border-radius:9px;font-size:12px;font-weight:700;cursor:pointer"> Commander</button>';
    html += '</div></div>';
  });
  html += '</div>';
  el.innerHTML = html;
}

function ouvrirReservCours(coursId, matiere) {
  var cours = MKT_COURS.find(function(c){ return c.id === coursId; });
  document.getElementById('mkt-devis-titre').textContent = ' Réserver — Cours de ' + matiere;
  document.getElementById('mkt-devis-produit').value = 'Cours particulier : ' + matiere;
  document.getElementById('mkt-devis-type').value = 'cours_particulier';

  var extra = document.getElementById('mkt-devis-extra');
  if (extra && cours) {
    extra.innerHTML = ''
      + '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Niveau scolaire</label>'
      + '<select id="mkt-niveau" style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px;margin-bottom:10px">'
      + '<option>Primaire (CE1-CM2)</option>'
      + '<option>Collège (6e-3e)</option>'
      + '<option>Lycée (2nde-Tle)</option>'
      + '<option>Université / Grandes Écoles</option>'
      + '</select>'
      + '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Mode de cours souhaité</label>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">'
      + cours.modes.map(function(m) {
          return '<label style="display:flex;align-items:center;gap:5px;font-size:12px;cursor:pointer">'
            + '<input type="radio" name="mkt-mode" value="' + m + '"> ' + m + '</label>';
        }).join('')
      + '</div>'
      + '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Disponibilités</label>'
      + '<select id="mkt-dispo" style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px">'
      + '<option>Semaine — Matin (08h-12h)</option>'
      + '<option>Semaine — Après-midi (12h-17h)</option>'
      + '<option>Semaine — Soir (17h-20h)</option>'
      + '<option>Weekend — Matin</option>'
      + '<option>Weekend — Après-midi</option>'
      + '</select>';
  }
  openMkt('mkt-modal-devis');
}

function mktHover(el, on) {
  el.style.boxShadow = on ? '0 4px 20px rgba(0,0,0,.1)' : '';
  if (on) el.style.transform = 'translateY(-1px)';
  else el.style.transform = '';
}

// 
//  SECTION 7 — IMMOBILIER
//  Annonces immobilières + Agents immobiliers
// 

var MKT_BIENS_IMMO = [
  { id:'mki1',  type:'Location', cat:'Appartement', titre:'Appart F3 meublé Akwa',        ville:'Douala',   quartier:'Akwa',      superficie:80,  chambres:2, prix:150000, periode:'mois', statut:'disponible', img:'https://picsum.photos/seed/immo01/400/240', tel:'+237 691 001 001', agent:'Jean-Pierre MBARGA', desc:'Eau, électricité, gardien inclus. Climatisé.' },
  { id:'mki2',  type:'Location', cat:'Maison',      titre:'Villa 4 ch. Bonapriso',         ville:'Douala',   quartier:'Bonapriso', superficie:200, chambres:4, prix:400000, periode:'mois', statut:'disponible', img:'https://picsum.photos/seed/immo02/400/240', tel:'+237 691 001 001', agent:'Jean-Pierre MBARGA', desc:'Piscine, garage double, sécurité 24h.' },
  { id:'mki3',  type:'Location', cat:'Bureau',      titre:'Bureau 50m² Bonanjo',           ville:'Douala',   quartier:'Bonanjo',   superficie:50,  chambres:0, prix:200000, periode:'mois', statut:'loue',       img:'https://picsum.photos/seed/immo03/400/240', tel:'+237 691 002 002', agent:'Sylvie FOTSO',       desc:'Climatisé, fibre optique, parking.' },
  { id:'mki4',  type:'Vente',    cat:'Terrain',     titre:'Terrain 500m² Logbessou',       ville:'Douala',   quartier:'Logbessou', superficie:500, chambres:0, prix:15000000,periode:'',     statut:'disponible', img:'https://picsum.photos/seed/immo04/400/240', tel:'+237 691 001 001', agent:'Jean-Pierre MBARGA', desc:'Titre foncier disponible, viabilisé, angle de rue.' },
  { id:'mki5',  type:'Vente',    cat:'Maison',      titre:'Maison F4 Makepe',              ville:'Douala',   quartier:'Makepe',    superficie:150, chambres:4, prix:35000000,periode:'',     statut:'disponible', img:'https://picsum.photos/seed/immo05/400/240', tel:'+237 691 003 003', agent:'Patrick NKENG',      desc:'Cuisine équipée, jardin 200m², eau permanente.' },
  { id:'mki6',  type:'Hotel',    cat:'Hôtel',       titre:'Hôtel Le Wouri',                ville:'Douala',   quartier:'Bonanjo',   superficie:0,   chambres:45,prix:35000,  periode:'nuit', statut:'disponible', img:'https://picsum.photos/seed/immo06/400/240', tel:'+237 691 003 003', agent:'Patrick NKENG',      desc:'Restaurant, piscine, wifi gratuit, salle conf.' },
  { id:'mki7',  type:'Location', cat:'Appartement', titre:'Studio meublé Bastos',          ville:'Yaoundé',  quartier:'Bastos',    superficie:35,  chambres:1, prix:80000,  periode:'mois', statut:'disponible', img:'https://picsum.photos/seed/immo07/400/240', tel:'+237 691 002 002', agent:'Sylvie FOTSO',       desc:'Proche ambassades, climatisé, gardienné.' },
  { id:'mki8',  type:'Vente',    cat:'Villa',       titre:'Villa standing Mfandena',       ville:'Yaoundé',  quartier:'Mfandena',  superficie:280, chambres:5, prix:75000000,periode:'',     statut:'disponible', img:'https://picsum.photos/seed/immo08/400/240', tel:'+237 691 002 002', agent:'Sylvie FOTSO',       desc:'Piscine, cuisine équipée, double garage, gardien.' },
  { id:'mki9',  type:'Location', cat:'Appartement', titre:'Appart F3 Centre Bafoussam',    ville:'Bafoussam',quartier:'Centre',    superficie:90,  chambres:2, prix:80000,  periode:'mois', statut:'disponible', img:'https://picsum.photos/seed/immo09/400/240', tel:'+237 691 004 004', agent:'Marie-Claire TCHAMBA',desc:'Proche marché, eau chaude, parking.' },
  { id:'mki10', type:'Hotel',    cat:'Resort',      titre:'Resort Les Sables Kribi',       ville:'Kribi',    quartier:'Plage',     superficie:0,   chambres:20,prix:55000,  periode:'nuit', statut:'disponible', img:'https://picsum.photos/seed/immo10/400/240', tel:'+237 691 003 003', agent:'Patrick NKENG',      desc:'Vue mer, bungalows sur la plage, restaurant.' },
  { id:'mki11', type:'Vente',    cat:'Terrain',     titre:'Terrain 300m² Nkolbisson',      ville:'Yaoundé',  quartier:'Nkolbisson',superficie:300, chambres:0, prix:9000000,periode:'',     statut:'disponible', img:'https://picsum.photos/seed/immo11/400/240', tel:'+237 691 002 002', agent:'Sylvie FOTSO',       desc:'Zone résidentielle calme, titre foncier.' },
  { id:'mki12', type:'Location', cat:'Maison',      titre:'Villa 3 ch. Garoua Plateau',    ville:'Garoua',   quartier:'Plateau',   superficie:130, chambres:3, prix:100000, periode:'mois', statut:'disponible', img:'https://picsum.photos/seed/immo12/400/240', tel:'+237 691 005 005', agent:'Ibrahim BOUKAR',     desc:'Jardin clôturé, eau permanente, quartier calme.' },
];

var MKT_AGENTS_IMMO = [
  { id:'agi1', nom:'Jean-Pierre MBARGA',   tel:'+237 691 001 001', email:'jp.mbarga@immo.cm',  ville:'Douala',    commission:5, ventes:8,  photo:'https://picsum.photos/seed/agnt01/120/120', specialite:'Location & Vente Douala', note:4.8 },
  { id:'agi2', nom:'Sylvie FOTSO',         tel:'+237 691 002 002', email:'s.fotso@immo.cm',    ville:'Yaoundé',   commission:5, ventes:12, photo:'https://picsum.photos/seed/agnt02/120/120', specialite:'Immobilier haut standing', note:4.9 },
  { id:'agi3', nom:'Patrick NKENG',        tel:'+237 691 003 003', email:'p.nkeng@immo.cm',    ville:'Douala',    commission:4, ventes:6,  photo:'https://picsum.photos/seed/agnt03/120/120', specialite:'Hôtels & Tourisme', note:4.7 },
  { id:'agi4', nom:'Marie-Claire TCHAMBA', tel:'+237 691 004 004', email:'mc.tchamba@immo.cm', ville:'Bafoussam', commission:4, ventes:4,  photo:'https://picsum.photos/seed/agnt04/120/120', specialite:'Ouest & Grand Nord', note:4.6 },
  { id:'agi5', nom:'Ibrahim BOUKAR',       tel:'+237 691 005 005', email:'i.boukar@immo.cm',   ville:'Garoua',    commission:3, ventes:3,  photo:'https://picsum.photos/seed/agnt05/120/120', specialite:'Grand Nord Cameroun', note:4.5 },
];

function renderMktImmobilier() {
  var el = document.getElementById('mkt-immo-content');
  if (!el) return;
  var tab = (document.getElementById('mkt-immo-tab') || {}).value || 'annonces';
  if (tab === 'annonces') renderMktAnnonces();
  else renderMktAgentsImmo();
}

function renderMktAnnonces() {
  var el = document.getElementById('mkt-immo-content');
  if (!el) return;
  var typeF  = (document.getElementById('mkt-immo-type')  || {}).value || '';
  var villeF = (document.getElementById('mkt-immo-ville') || {}).value || '';
  var realBiens = mktGetRealData('immobilier','biens');
  var biens  = (realBiens || MKT_BIENS_IMMO).filter(function(b) {
    return (!typeF  || b.type  === typeF)
        && (!villeF || b.ville === villeF);
  });

  var typeColors = { Location:'#dbeafe', Vente:'#dcfce7', Hotel:'#fef3c7' };
  var statutColors = { disponible:'#007A3D', loue:'#f59e0b', vendu:'#CE1126' };
  var statutLabels = { disponible:'Disponible', loue:'Loué', vendu:'Vendu' };

  var html = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px">';
  biens.forEach(function(b) {
    var prixAff = b.periode ? b.prix.toLocaleString('fr-FR') + ' FCFA/' + b.periode : b.prix.toLocaleString('fr-FR') + ' FCFA';
    var tc = typeColors[b.type] || '#f0faf5';
    var sc = statutColors[b.statut] || '#007A3D';
    var sl = statutLabels[b.statut] || b.statut;
    html += '<div style="background:#fff;border-radius:14px;overflow:hidden;border:1.5px solid #e5e7eb" onmouseover="mktHover(this,true)" onmouseout="mktHover(this,false)">';
    html += '<div style="position:relative">';
    html += '<img src="' + b.img + '" style="width:100%;height:170px;object-fit:cover" onerror="imgFallback(this)">';
    html += '<div style="position:absolute;top:10px;left:10px;display:flex;gap:6px">';
    html += '<span style="background:' + tc + ';font-size:11px;font-weight:700;padding:3px 10px;border-radius:20px">' + b.type + ' · ' + b.cat + '</span>';
    html += '<span style="background:' + sc + ';color:#fff;font-size:11px;font-weight:700;padding:3px 10px;border-radius:20px">' + sl + '</span>';
    html += '</div></div>';
    html += '<div style="padding:14px">';
    html += '<div style="font-weight:800;font-size:14px;margin-bottom:4px">' + b.titre + '</div>';
    html += '<div style="font-size:12px;color:#555;margin-bottom:4px"> ' + b.quartier + ', <strong>' + b.ville + '</strong></div>';
    html += '<div style="display:flex;gap:10px;font-size:11px;color:#666;margin-bottom:6px">';
    if (b.superficie > 0) html += '<span> ' + b.superficie + ' m²</span>';
    if (b.chambres > 0)   html += '<span> ' + b.chambres + ' ch.</span>';
    html += '</div>';
    html += '<div style="font-size:12px;color:#777;font-style:italic;margin-bottom:8px">' + b.desc + '</div>';
    html += '<div style="font-size:19px;font-weight:800;color:#007A3D;margin-bottom:10px">' + prixAff + '</div>';
    html += '<div style="font-size:11px;color:#666;margin-bottom:10px"> Agent: <strong>' + b.agent + '</strong></div>';
    html += '<div style="display:flex;gap:7px">';
    html += '<a href="tel:' + b.tel + '" style="flex:1;background:#007A3D;color:#fff;padding:9px;border-radius:10px;text-decoration:none;font-size:12px;font-weight:700;text-align:center"> Appeler</a>';
    html += '<a href="https://wa.me/' + b.tel.replace(/[\s+\-]/g,'') + '?text=' + encodeURIComponent('Bonjour, je suis intéressé par: ' + b.titre) + '" target="_blank" style="flex:1;background:#25D366;color:#fff;padding:9px;border-radius:10px;text-decoration:none;font-size:12px;font-weight:700;text-align:center">WhatsApp</a>';
    html += '<button onclick="ouvrirDevisImmo(\'' + b.id + '\',\'' + b.titre.replace(/'/g,'') + '\')" style="flex:1;background:#f0faf5;color:#007A3D;border:1.5px solid #007A3D;padding:9px;border-radius:10px;font-size:12px;font-weight:700;cursor:pointer"> Contact</button>';
    html += '</div></div></div>';
  });
  html += '</div>';
  el.innerHTML = html;
}

function renderMktAgentsImmo() {
  var el = document.getElementById('mkt-immo-content');
  if (!el) return;
  var realAgents = mktGetRealData('immobilier','agents');
  var AGENTS_SOURCE = realAgents || MKT_AGENTS_IMMO;
  var html = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px">';
  AGENTS_SOURCE.forEach(function(a) {
    var biens_a = MKT_BIENS_IMMO.filter(function(b){ return b.agent === a.nom; }).length;
    html += '<div style="background:#fff;border-radius:14px;border:1.5px solid #e5e7eb;padding:18px;text-align:center" onmouseover="mktHover(this,true)" onmouseout="mktHover(this,false)">';
    html += '<img src="' + a.photo + '" style="width:70px;height:70px;border-radius:50%;object-fit:cover;border:3px solid #007A3D;margin:0 auto 10px" onerror="imgFallback(this)">';
    html += '<div style="font-weight:800;font-size:15px">' + a.nom + '</div>';
    html += '<div style="font-size:12px;color:#007A3D;font-weight:600;margin:3px 0">' + a.specialite + '</div>';
    html += '<div style="font-size:11px;color:#666;margin-bottom:10px"> ' + a.ville + ' ·  ' + a.note + '</div>';
    html += '<div style="display:flex;justify-content:center;gap:16px;margin-bottom:12px">';
    html += '<div><div style="font-weight:800;color:#007A3D;font-size:18px">' + biens_a + '</div><div style="font-size:11px;color:#999">Biens</div></div>';
    html += '<div><div style="font-weight:800;color:#007A3D;font-size:18px">' + a.commission + '%</div><div style="font-size:11px;color:#999">Commission</div></div>';
    html += '<div><div style="font-weight:800;color:#007A3D;font-size:18px">' + a.ventes + '</div><div style="font-size:11px;color:#999">Ventes</div></div>';
    html += '</div>';
    html += '<div style="display:flex;gap:7px">';
    html += '<a href="tel:' + a.tel + '" style="flex:1;background:#007A3D;color:#fff;padding:9px;border-radius:10px;text-decoration:none;font-size:12px;font-weight:700;text-align:center"> Appeler</a>';
    html += '<a href="https://wa.me/' + a.tel.replace(/[\s+\-]/g,'') + '" target="_blank" style="flex:1;background:#25D366;color:#fff;padding:9px;border-radius:10px;text-decoration:none;font-size:12px;font-weight:700;text-align:center">WhatsApp</a>';
    html += '</div></div>';
  });
  html += '</div>';
  el.innerHTML = html;
}

function ouvrirDevisImmo(bienId, bienTitre) {
  document.getElementById('mkt-devis-titre').textContent = 'Contact — ' + bienTitre;
  document.getElementById('mkt-devis-produit').value = bienTitre;
  document.getElementById('mkt-devis-type').value = 'immobilier';
  var extra = document.getElementById('mkt-devis-extra');
  if (extra) {
    extra.innerHTML = '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Disponibilité visite</label>'
      + '<select id="mkt-visite" style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px">'
      + '<option>Semaine matin</option><option>Semaine après-midi</option><option>Weekend</option><option>Selon disponibilité</option>'
      + '</select>';
  }
  openMkt('mkt-modal-devis');
}

// 
//  SECTION 8 — COIFFURE
//  Services + Galerie photos + Réservation
// 

var MKT_COIFFURE_SERVICES = [
  // FEMME
  { id:'mkcf1',  genre:'femme', nom:'Tresses classiques',        cat:'Tressage',  duree:120, prix:3500,  img:'https://picsum.photos/seed/coif01/400/240', desc:'Tresses africaines traditionnelles, toutes longueurs', galerie:['https://picsum.photos/seed/cfg001/300/300','https://picsum.photos/seed/cfg002/300/300','https://picsum.photos/seed/cfg003/300/300'] },
  { id:'mkcf2',  genre:'femme', nom:'Tresses collées',           cat:'Tressage',  duree:180, prix:5000,  img:'https://picsum.photos/seed/coif02/400/240', desc:'Tresses plates, box braids, durée 2-3 mois', galerie:['https://picsum.photos/seed/cfg004/300/300','https://picsum.photos/seed/cfg005/300/300'] },
  { id:'mkcf3',  genre:'femme', nom:'Tissage simple',            cat:'Tissage',   duree:90,  prix:8000,  img:'https://picsum.photos/seed/coif03/400/240', desc:'Tissage naturel sur cornrows, look élégant', galerie:['https://picsum.photos/seed/cfg006/300/300','https://picsum.photos/seed/cfg007/300/300'] },
  { id:'mkcf4',  genre:'femme', nom:'Tissage avec frontal',      cat:'Tissage',   duree:120, prix:15000, img:'https://picsum.photos/seed/coif04/400/240', desc:'Frontal lace, look naturel et volumeux', galerie:['https://picsum.photos/seed/cfg008/300/300','https://picsum.photos/seed/cfg009/300/300'] },
  { id:'mkcf5',  genre:'femme', nom:'Défrisage complet',         cat:'Défrisage', duree:90,  prix:6000,  img:'https://picsum.photos/seed/coif05/400/240', desc:'Lissage permanent, soin hydratant inclus', galerie:['https://picsum.photos/seed/cfg010/300/300'] },
  { id:'mkcf6',  genre:'femme', nom:'Coloration cheveux',        cat:'Couleur',   duree:120, prix:12000, img:'https://picsum.photos/seed/coif06/400/240', desc:'Coloration complète, mèches, balayage', galerie:['https://picsum.photos/seed/cfg011/300/300','https://picsum.photos/seed/cfg012/300/300'] },
  { id:'mkcf7',  genre:'femme', nom:'Soin kératine',             cat:'Soin',      duree:150, prix:18000, img:'https://picsum.photos/seed/coif07/400/240', desc:'Lissage brésilien, brillance et discipline', galerie:['https://picsum.photos/seed/cfg013/300/300'] },
  { id:'mkcf8',  genre:'femme', nom:'Coupe + brushing',          cat:'Coupe',     duree:60,  prix:4500,  img:'https://picsum.photos/seed/coif08/400/240', desc:'Coupe personnalisée + brushing volume', galerie:['https://picsum.photos/seed/cfg014/300/300'] },
  { id:'mkcf9',  genre:'femme', nom:'Forfait mariage',           cat:'Forfait',   duree:240, prix:45000, img:'https://picsum.photos/seed/coif09/400/240', desc:'Coiffure mariée + maquillage + manucure', galerie:['https://picsum.photos/seed/cfg015/300/300','https://picsum.photos/seed/cfg016/300/300'] },
  { id:'mkcf10', genre:'femme', nom:'Locks installation',        cat:'Locks',     duree:300, prix:25000, img:'https://picsum.photos/seed/coif10/400/240', desc:'Pose de dreadlocks ou locks naturelles', galerie:['https://picsum.photos/seed/cfg017/300/300'] },
  // HOMME
  { id:'mkcf11', genre:'homme', nom:'Coupe simple',              cat:'Coupe',     duree:30,  prix:1500,  img:'https://picsum.photos/seed/coif11/400/240', desc:'Coupe + finitions propres, look net', galerie:['https://picsum.photos/seed/cfg018/300/300'] },
  { id:'mkcf12', genre:'homme', nom:'Coupe + barbe',             cat:'Coupe',     duree:45,  prix:2500,  img:'https://picsum.photos/seed/coif12/400/240', desc:'Coupe + taille de barbe soignée', galerie:['https://picsum.photos/seed/cfg019/300/300'] },
  { id:'mkcf13', genre:'homme', nom:'Rasage tête + barbe',       cat:'Rasage',    duree:45,  prix:2000,  img:'https://picsum.photos/seed/coif13/400/240', desc:'Rasage à la lame, finition à la cire', galerie:['https://picsum.photos/seed/cfg020/300/300'] },
  { id:'mkcf14', genre:'homme', nom:'Dreadlocks installation',   cat:'Locks',     duree:180, prix:20000, img:'https://picsum.photos/seed/coif14/400/240', desc:'Pose complète de dreadlocks naturels', galerie:['https://picsum.photos/seed/cfg021/300/300'] },
  { id:'mkcf15', genre:'homme', nom:'Entretien dreadlocks',      cat:'Locks',     duree:90,  prix:8000,  img:'https://picsum.photos/seed/coif15/400/240', desc:'Resserrage, soin, repalming', galerie:['https://picsum.photos/seed/cfg022/300/300'] },
  { id:'mkcf16', genre:'femme', nom:'Manucure + pédicure',       cat:'Ongles',    duree:90,  prix:5000,  img:'https://picsum.photos/seed/coif16/400/240', desc:'Pose gel, french, nail art inclus', galerie:['https://picsum.photos/seed/cfg023/300/300'] },
  { id:'mkcf17', genre:'femme', nom:'Abonnement mensuel femme',  cat:'Abonnement',duree:0,   prix:25000, img:'https://picsum.photos/seed/coif17/400/240', desc:'4 entretiens/mois, priorité RDV, -20% produits', galerie:[] },
  { id:'mkcf18', genre:'homme', nom:'Abonnement mensuel homme',  cat:'Abonnement',duree:0,   prix:12000, img:'https://picsum.photos/seed/coif18/400/240', desc:'4 coupes/mois, priorité RDV, -15% produits', galerie:[] },
];

var MKT_GALERIE_COIFFURE = [
  { img:'https://picsum.photos/seed/gcoif01/400/400', label:'Tresses collées', cat:'Tressage' },
  { img:'https://picsum.photos/seed/gcoif02/400/400', label:'Box braids', cat:'Tressage' },
  { img:'https://picsum.photos/seed/gcoif03/400/400', label:'Tissage frontal', cat:'Tissage' },
  { img:'https://picsum.photos/seed/gcoif04/400/400', label:'Coloration ombré', cat:'Couleur' },
  { img:'https://picsum.photos/seed/gcoif05/400/400', label:'Dreadlocks', cat:'Locks' },
  { img:'https://picsum.photos/seed/gcoif06/400/400', label:'Coupe homme fade', cat:'Coupe' },
  { img:'https://picsum.photos/seed/gcoif07/400/400', label:'Soin kératine', cat:'Soin' },
  { img:'https://picsum.photos/seed/gcoif08/400/400', label:'Coiffure mariage', cat:'Forfait' },
  { img:'https://picsum.photos/seed/gcoif09/400/400', label:'Manucure gel', cat:'Ongles' },
  { img:'https://picsum.photos/seed/gcoif10/400/400', label:'Tresses africaines', cat:'Tressage' },
  { img:'https://picsum.photos/seed/gcoif11/400/400', label:'Rasage barbe', cat:'Rasage' },
  { img:'https://picsum.photos/seed/gcoif12/400/400', label:'Brushing volume', cat:'Coupe' },
];

function renderMktCoiffure() {
  var el = document.getElementById('mkt-coif-content');
  if (!el) return;
  var tab = (document.getElementById('mkt-coif-tab') || {}).value || 'services';
  if (tab === 'services') renderMktCoifServices();
  else renderMktCoifGalerie();
}

function renderMktCoifServices() {
  var el = document.getElementById('mkt-coif-content');
  if (!el) return;
  var genreF = (document.getElementById('mkt-coif-genre') || {}).value || '';
  var catF   = (document.getElementById('mkt-coif-cat') || {}).value || '';
  // Lire les vraies données du gérant en priorité
  var realServices = mktGetRealData('coiffure','services');
  var SOURCE = realServices || MKT_COIFFURE_SERVICES;
  var svcs   = SOURCE.filter(function(s) {
    return (!genreF || s.genre === genreF) && (!catF || s.cat === catF);
  });

  var catColors = {'Tressage':'#fce7f3','Tissage':'#e0e7ff','Défrisage':'#d1fae5','Couleur':'#fef3c7','Soin':'#dbeafe','Coupe':'#f3f4f6','Locks':'#ede9fe','Forfait':'#fee2e2','Ongles':'#fdf2f8','Abonnement':'#d1fae5','Rasage':'#f9fafb'};
  var catTC = {'Tressage':'#be185d','Tissage':'#3730a3','Défrisage':'#007A3D','Couleur':'#b45309','Soin':'#1d4ed8','Coupe':'#374151','Locks':'#5b21b6','Forfait':'#991b1b','Ongles':'#86198f','Abonnement':'#065f46','Rasage':'#374151'};

  var html = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px">';
  svcs.forEach(function(s) {
    var dureeStr = s.duree > 0 ? '⏱ ' + s.duree + ' min' : ' Mensuel';
    var bg = catColors[s.cat] || '#f9fafb';
    var tc = catTC[s.cat] || '#374151';
    html += '<div style="background:#fff;border-radius:14px;overflow:hidden;border:1.5px solid #e5e7eb" onmouseover="mktHover(this,true)" onmouseout="mktHover(this,false)">';
    html += '<div style="position:relative">';
    html += '<img src="' + s.img + '" style="width:100%;height:160px;object-fit:cover" onerror="imgFallback(this)">';
    html += '<span style="position:absolute;top:10px;left:10px;background:' + bg + ';color:' + tc + ';font-size:11px;font-weight:700;padding:3px 10px;border-radius:20px">' + s.cat + '</span>';
    html += '<span style="position:absolute;top:10px;right:10px;background:' + (s.genre === 'femme' ? '#fce7f3' : '#dbeafe') + ';color:' + (s.genre === 'femme' ? '#be185d' : '#1d4ed8') + ';font-size:11px;font-weight:700;padding:3px 10px;border-radius:20px">' + (s.genre === 'femme' ? ' Femme' : ' Homme') + '</span>';
    html += '</div>';
    html += '<div style="padding:13px">';
    html += '<div style="font-weight:800;font-size:14px;margin-bottom:4px">' + s.nom + '</div>';
    html += '<div style="font-size:12px;color:#555;margin-bottom:8px">' + s.desc + '</div>';
    html += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">';
    html += '<div style="font-size:19px;font-weight:800;color:#007A3D">' + s.prix.toLocaleString('fr-FR') + ' F</div>';
    html += '<div style="font-size:11px;color:#666">' + dureeStr + '</div>';
    html += '</div>';
    if (s.galerie && s.galerie.length > 0) {
      html += '<div style="display:flex;gap:4px;margin-bottom:10px">';
      s.galerie.slice(0,3).forEach(function(gimg) {
        html += '<img src="' + gimg + '" style="width:48px;height:48px;border-radius:6px;object-fit:cover;cursor:pointer" onerror="imgFallback(this)" onclick="agrandirPhoto(this.src,\'' + s.nom + '\')" title="Voir photo">';
      });
      if (s.galerie.length > 3) html += '<div style="width:48px;height:48px;border-radius:6px;background:#f0faf5;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#007A3D;cursor:pointer" onclick="renderMktCoifGalerie()">+' + (s.galerie.length-3) + '</div>';
      html += '</div>';
    }
    html += '<button onclick="ouvrirRdvCoiffure(\'' + s.id + '\',\'' + s.nom.replace(/'/g,'') + '\')" style="width:100%;background:#007A3D;color:#fff;border:none;padding:10px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer"> Réserver ce service</button>';
    html += '</div></div>';
  });
  html += '</div>';
  el.innerHTML = html;
}

function renderMktCoifGalerie() {
  var el = document.getElementById('mkt-coif-content');
  if (!el) return;
  var catF = (document.getElementById('mkt-coif-cat') || {}).value || '';
  var photos = MKT_GALERIE_COIFFURE.filter(function(g){ return !catF || g.cat === catF; });
  var html = '<div style="margin-bottom:12px;font-size:13px;color:#666"> ' + photos.length + ' réalisations dans notre galerie — cliquez pour agrandir</div>';
  html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px">';
  photos.forEach(function(g) {
    html += '<div style="border-radius:12px;overflow:hidden;cursor:pointer;aspect-ratio:1;position:relative" onclick="agrandirPhoto(\'' + g.img + '\',\'' + g.label + '\')">';
    html += '<img src="' + g.img + '" style="width:100%;height:100%;object-fit:cover;transition:transform .3s" onmouseover="this.style.transform=\'scale(1.05)\'" onmouseout="this.style.transform=\'\'" onerror="imgFallback(this)">';
    html += '<div style="position:absolute;bottom:0;left:0;right:0;background:linear-gradient(transparent,rgba(0,0,0,.6));padding:8px;color:#fff;font-size:11px;font-weight:600">' + g.label + '</div>';
    html += '</div>';
  });
  html += '</div>';
  el.innerHTML = html;
}

function agrandirPhoto(src, label) {
  var m = document.getElementById('mkt-photo-modal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'mkt-photo-modal';
    m.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(0,0,0,.9);z-index:5000;justify-content:center;align-items:center;flex-direction:column;cursor:pointer';
    m.onclick = function(){ this.style.display='none'; };
    m.innerHTML = '<img id="mkt-photo-grande" style="max-width:90vw;max-height:80vh;border-radius:12px;object-fit:contain"><div id="mkt-photo-label" style="color:#fff;font-size:14px;font-weight:600;margin-top:12px;text-align:center"></div><div style="color:rgba(255,255,255,.6);font-size:12px;margin-top:6px">Cliquer pour fermer</div>';
    document.body.appendChild(m);
  }
  document.getElementById('mkt-photo-grande').src = src;
  document.getElementById('mkt-photo-label').textContent = label || '';
  m.style.display = 'flex';
}

function ouvrirRdvCoiffure(svcId, svcNom) {
  document.getElementById('mkt-devis-titre').textContent = ' Réserver — ' + svcNom;
  document.getElementById('mkt-devis-produit').value = svcNom;
  document.getElementById('mkt-devis-type').value = 'coiffure_rdv';
  var extra = document.getElementById('mkt-devis-extra');
  if (extra) {
    extra.innerHTML = '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Date souhaitée</label>'
      + '<input type="date" id="mkt-rdv-date" style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px;margin-bottom:8px">'
      + '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Créneau</label>'
      + '<select id="mkt-rdv-creneau" style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px">'
      + '<option>Matin (08h-12h)</option><option>Après-midi (12h-17h)</option><option>Soir (17h-19h)</option>'
      + '</select>';
  }
  openMkt('mkt-modal-devis');
}

// 
//  SECTION 9 — LOGISTIQUE
//  Tarifs colis intervilles + Flotte de véhicules
// 

var MKT_TARIFS_COLIS = [
  { id:'mlc1', trajet:'Douala  Yaoundé',   distance:'250 km', delai:'4-6h',   prix_kg:500, prix_min:2500, vehicule:'Fourgon', img:'https://picsum.photos/seed/colis01/300/180', dispo:true },
  { id:'mlc2', trajet:'Douala  Bafoussam', distance:'270 km', delai:'3-4h',   prix_kg:600, prix_min:2500, vehicule:'Fourgon', img:'https://picsum.photos/seed/colis02/300/180', dispo:true },
  { id:'mlc3', trajet:'Yaoundé  Douala',   distance:'250 km', delai:'4-6h',   prix_kg:500, prix_min:2500, vehicule:'Fourgon', img:'https://picsum.photos/seed/colis03/300/180', dispo:true },
  { id:'mlc4', trajet:'Douala  Garoua',    distance:'700 km', delai:'12-14h', prix_kg:800, prix_min:5000, vehicule:'Camion',  img:'https://picsum.photos/seed/colis04/300/180', dispo:true },
  { id:'mlc5', trajet:'Douala  Kribi',     distance:'150 km', delai:'2-3h',   prix_kg:400, prix_min:2000, vehicule:'Pick-up', img:'https://picsum.photos/seed/colis05/300/180', dispo:true },
  { id:'mlc6', trajet:'Douala  Bertoua',   distance:'480 km', delai:'8-10h',  prix_kg:700, prix_min:4000, vehicule:'Fourgon', img:'https://picsum.photos/seed/colis06/300/180', dispo:true },
  { id:'mlc7', trajet:'Yaoundé  Ngaoundéré',distance:'400 km',delai:'7-9h',  prix_kg:650, prix_min:3500, vehicule:'Fourgon', img:'https://picsum.photos/seed/colis07/300/180', dispo:true },
  { id:'mlc8', trajet:'Express urbain Douala',distance:'<30 km',delai:'1-2h',  prix_kg:300, prix_min:1500, vehicule:'Moto',    img:'https://picsum.photos/seed/colis08/300/180', dispo:true },
];

var MKT_FLOTTE_VEHICULES = [
  { id:'mfv1', nom:'Moto Express',      type:'Moto',         capacite:'5 kg / 1 colis',    prix_heure:1500, prix_jour:8000,   conducteur:true, img:'https://picsum.photos/seed/veh001/400/240', desc:'Livraison rapide en ville, idéal petits colis et documents', zones:'Douala intra-muros, Yaoundé intra-muros', dispo:true },
  { id:'mfv2', nom:'Tricycle Cargo',    type:'Tricycle',     capacite:'200 kg / 2 m³',     prix_heure:3000, prix_jour:15000,  conducteur:true, img:'https://picsum.photos/seed/veh002/400/240', desc:'Marchandises lourdes en zone urbaine, accessible partout', zones:'Douala, Yaoundé', dispo:true },
  { id:'mfv3', nom:'Pick-up Utilitaire',type:'Pick-up',      capacite:'500 kg / 3 m³',     prix_heure:5000, prix_jour:25000,  conducteur:true, img:'https://picsum.photos/seed/veh003/400/240', desc:'Mobilier, matériaux, marchandises volumineuses', zones:'Nationale', dispo:true },
  { id:'mfv4', nom:'Fourgon 8m³',       type:'Fourgon',      capacite:'1 500 kg / 8 m³',   prix_heure:8000, prix_jour:40000,  conducteur:true, img:'https://picsum.photos/seed/veh004/400/240', desc:'Transport inter-villes, déménagement, courses GMS', zones:'Nationale + voisins', dispo:true },
  { id:'mfv5', nom:'Camion 20 tonnes',  type:'Camion',       capacite:'20 000 kg / 60 m³', prix_heure:null, prix_jour:120000, conducteur:true, img:'https://picsum.photos/seed/veh005/400/240', desc:'Gros volumes, matériaux BTP, containers', zones:'Cameroun + CEMAC', dispo:true },
  { id:'mfv6', nom:'Camionnette frigo', type:'Frigo',        capacite:'800 kg / 5 m³',     prix_heure:7000, prix_jour:35000,  conducteur:true, img:'https://picsum.photos/seed/veh006/400/240', desc:'Transport produits frais, médicaments, chaîne du froid', zones:'Nationale', dispo:false },
];

function renderMktLogistique() {
  var el = document.getElementById('mkt-log-content');
  if (!el) return;
  var tab = (document.getElementById('mkt-log-tab') || {}).value || 'tarifs';
  if (tab === 'tarifs') renderMktTarifsColis();
  else renderMktFlotteVehicules();
}

function renderMktTarifsColis() {
  var el = document.getElementById('mkt-log-content');
  if (!el) return;

  var header = '<div style="background:linear-gradient(135deg,#007A3D,#005a2d);color:#fff;border-radius:12px;padding:14px;margin-bottom:16px">'
    + '<div style="font-size:13px;font-weight:700;margin-bottom:4px"> Calculateur de prix</div>'
    + '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">'
    + '<input type="number" id="mkt-poids-colis" placeholder="Poids en kg" min="0.1" step="0.1" oninput="calculerPrixColis()" style="flex:1;min-width:120px;padding:8px;border:none;border-radius:8px;font-size:13px">'
    + '<select id="mkt-trajet-calc" onchange="calculerPrixColis()" style="flex:2;min-width:160px;padding:8px;border:none;border-radius:8px;font-size:13px">'
    + '<option value="">Choisir un trajet...</option>'
    + MKT_TARIFS_COLIS.map(function(t){ return '<option value="' + t.prix_kg + '_' + t.prix_min + '">' + t.trajet + '</option>'; }).join('')
    + '</select>'
    + '<div id="mkt-prix-calc" style="font-size:18px;font-weight:800;color:#FCD116;min-width:120px;text-align:right">— FCFA</div>'
    + '</div></div>';

  var html = header + '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px">';
  MKT_TARIFS_COLIS.forEach(function(t) {
    html += '<div style="background:#fff;border-radius:12px;overflow:hidden;border:1.5px solid #e5e7eb" onmouseover="mktHover(this,true)" onmouseout="mktHover(this,false)">';
    html += '<img src="' + t.img + '" style="width:100%;height:120px;object-fit:cover" onerror="imgFallback(this)">';
    html += '<div style="padding:12px">';
    html += '<div style="font-weight:800;font-size:14px;margin-bottom:4px">' + t.trajet + '</div>';
    html += '<div style="display:flex;gap:12px;font-size:12px;color:#555;margin-bottom:8px">';
    html += '<span> ' + t.distance + '</span><span>⏱ ' + t.delai + '</span><span> ' + t.vehicule + '</span>';
    html += '</div>';
    html += '<div style="display:flex;justify-content:space-between;margin-bottom:10px">';
    html += '<div><div style="font-size:11px;color:#666">Prix / kg</div><div style="font-size:17px;font-weight:800;color:#007A3D">' + t.prix_kg.toLocaleString('fr-FR') + ' F</div></div>';
    html += '<div style="text-align:right"><div style="font-size:11px;color:#666">Minimum</div><div style="font-size:17px;font-weight:800;color:#007A3D">' + t.prix_min.toLocaleString('fr-FR') + ' F</div></div>';
    html += '</div>';
    html += '<button onclick="ouvrirDevisLog(\'' + t.trajet.replace(/'/g,'') + '\')" style="width:100%;background:#007A3D;color:#fff;border:none;padding:9px;border-radius:9px;font-size:12px;font-weight:700;cursor:pointer"> Commander cette livraison</button>';
    html += '</div></div>';
  });
  html += '</div>';
  el.innerHTML = html;
}

function calculerPrixColis() {
  var poids  = parseFloat((document.getElementById('mkt-poids-colis') || {}).value) || 0;
  var trajet = (document.getElementById('mkt-trajet-calc') || {}).value || '';
  var el     = document.getElementById('mkt-prix-calc');
  if (!el) return;
  if (!poids || !trajet) { el.textContent = '— FCFA'; return; }
  var parts  = trajet.split('_');
  var pkHour = parseFloat(parts[0]) || 0;
  var min    = parseFloat(parts[1]) || 0;
  var prix   = Math.max(poids * pkHour, min);
  el.textContent = prix.toLocaleString('fr-FR') + ' FCFA';
}

function renderMktFlotteVehicules() {
  var el = document.getElementById('mkt-log-content');
  if (!el) return;
  var html = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px">';
  MKT_FLOTTE_VEHICULES.forEach(function(v) {
    var dispo = v.dispo;
    html += '<div style="background:#fff;border-radius:14px;overflow:hidden;border:1.5px solid #e5e7eb" onmouseover="mktHover(this,true)" onmouseout="mktHover(this,false)">';
    html += '<div style="position:relative"><img src="' + v.img + '" style="width:100%;height:170px;object-fit:cover" onerror="imgFallback(this)">';
    html += '<span style="position:absolute;top:10px;right:10px;background:' + (dispo?'#007A3D':'#CE1126') + ';color:#fff;font-size:11px;font-weight:700;padding:3px 10px;border-radius:20px">' + (dispo?'Disponible':'Indisponible') + '</span>';
    html += '<span style="position:absolute;top:10px;left:10px;background:rgba(0,0,0,.65);color:#fff;font-size:11px;font-weight:700;padding:3px 10px;border-radius:20px">' + v.type + '</span>';
    html += '</div>';
    html += '<div style="padding:14px">';
    html += '<div style="font-weight:800;font-size:15px;margin-bottom:3px">' + v.nom + '</div>';
    html += '<div style="font-size:12px;color:#007A3D;font-weight:600;margin-bottom:6px"> ' + v.capacite + '</div>';
    html += '<div style="font-size:12px;color:#555;margin-bottom:8px;line-height:1.5">' + v.desc + '</div>';
    html += '<div style="font-size:11px;color:#666;margin-bottom:10px"> ' + v.zones + '</div>';
    html += '<div style="display:flex;gap:12px;margin-bottom:12px">';
    if (v.prix_heure) html += '<div><div style="font-size:11px;color:#666">Par heure</div><div style="font-size:16px;font-weight:800;color:#007A3D">' + v.prix_heure.toLocaleString('fr-FR') + ' F</div></div>';
    html += '<div><div style="font-size:11px;color:#666">Par jour</div><div style="font-size:16px;font-weight:800;color:#007A3D">' + v.prix_jour.toLocaleString('fr-FR') + ' F</div></div>';
    html += '</div>';
    html += '<button onclick="ouvrirDevisLog(\'' + v.nom.replace(/'/g,'') + '\')" ' + (dispo ? '' : 'disabled ') + 'style="width:100%;background:' + (dispo?'#007A3D':'#9ca3af') + ';color:#fff;border:none;padding:10px;border-radius:10px;font-size:13px;font-weight:700;cursor:' + (dispo?'pointer':'default') + '"> ' + (dispo ? 'Réserver ce véhicule' : 'Indisponible') + '</button>';
    html += '</div></div>';
  });
  html += '</div>';
  el.innerHTML = html;
}

function ouvrirDevisLog(info) {
  document.getElementById('mkt-devis-titre').textContent = ' Réservation — ' + info;
  document.getElementById('mkt-devis-produit').value = info;
  document.getElementById('mkt-devis-type').value = 'logistique';
  var extra = document.getElementById('mkt-devis-extra');
  if (extra) {
    extra.innerHTML = '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Date de collecte</label>'
      + '<input type="date" id="mkt-log-date" style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px;margin-bottom:8px">'
      + '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Adresse de collecte</label>'
      + '<input type="text" id="mkt-log-adresse" placeholder="Quartier, ville..." style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px;margin-bottom:8px">'
      + '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Poids estimé (kg)</label>'
      + '<input type="number" id="mkt-log-poids" placeholder="Ex: 15" style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px">';
  }
  openMkt('mkt-modal-devis');
}

// 
//  SECTION 10 — AGRICULTURE
//  Catalogue + Commander + Calendrier cultural
// 

var MKT_AGRI = [
  { id:'mga1',  nom:'Semences maïs hybride 5kg',        cat:'Semences',  prix:8500,  stock:50,  img:'https://picsum.photos/seed/agri01/300/200', unite:'sac',   desc:'Rendement 8-10T/ha, adapté zone équatoriale' },
  { id:'mga2',  nom:'Semences tomate cerises 100g',      cat:'Semences',  prix:5000,  stock:30,  img:'https://picsum.photos/seed/agri02/300/200', unite:'sachet',desc:'Variété résistante aux maladies, fort rendement' },
  { id:'mga3',  nom:'Semences plantain 10 plants',       cat:'Semences',  prix:15000, stock:20,  img:'https://picsum.photos/seed/agri03/300/200', unite:'lot',   desc:'Plants sélectionnés, première récolte 9 mois' },
  { id:'mga4',  nom:'Semences piment fort 50g',          cat:'Semences',  prix:3500,  stock:40,  img:'https://picsum.photos/seed/agri04/300/200', unite:'sachet',desc:'Piment camerounais authentique, fort piquant' },
  { id:'mga5',  nom:'Engrais NPK 20-10-10 50kg',         cat:'Engrais',   prix:25000, stock:100, img:'https://picsum.photos/seed/agri05/300/200', unite:'sac',   desc:'Céréales et légumes, application de fond' },
  { id:'mga6',  nom:'Urée 46% azote 50kg',               cat:'Engrais',   prix:22000, stock:80,  img:'https://picsum.photos/seed/agri06/300/200', unite:'sac',   desc:'Engrais azoté puissant pour redresser la culture' },
  { id:'mga7',  nom:'Compost organique certifié 20kg',   cat:'Engrais',   prix:5000,  stock:200, img:'https://picsum.photos/seed/agri07/300/200', unite:'sac',   desc:'Agriculture biologique, améliore le sol' },
  { id:'mga8',  nom:'Herbicide Glyphosate 1L',           cat:'Pesticides',prix:8500,  stock:60,  img:'https://picsum.photos/seed/agri08/300/200', unite:'bouteille',desc:'Désherbant total, systémique, efficacité 3 mois' },
  { id:'mga9',  nom:'Insecticide Lambda-cyh. 1L',        cat:'Pesticides',prix:6500,  stock:40,  img:'https://picsum.photos/seed/agri09/300/200', unite:'bouteille',desc:'Anti-insectes polyvalent, légumes et céréales' },
  { id:'mga10', nom:'Fongicide Mancozèbe 500g',          cat:'Pesticides',prix:4500,  stock:50,  img:'https://picsum.photos/seed/agri10/300/200', unite:'sachet',desc:'Prévention maladies fongiques, tomate et cacao' },
  { id:'mga11', nom:'Pulvérisateur dorsal 16L',          cat:'Outillage', prix:18000, stock:25,  img:'https://picsum.photos/seed/agri11/300/200', unite:'pièce', desc:'Traitement phytosanitaire, sangle ajustable' },
  { id:'mga12', nom:'Houe rotative acier trempé',        cat:'Outillage', prix:8500,  stock:30,  img:'https://picsum.photos/seed/agri12/300/200', unite:'pièce', desc:'Binage et désherbage rapide, manche bois' },
  { id:'mga13', nom:'Arrosoir 10L galvanisé',            cat:'Outillage', prix:5500,  stock:40,  img:'https://picsum.photos/seed/agri13/300/200', unite:'pièce', desc:'Arrosage précis, pomme amovible' },
  { id:'mga14', nom:'Aliment poulet de chair 50kg',      cat:'Elevage',   prix:18000, stock:100, img:'https://picsum.photos/seed/agri14/300/200', unite:'sac',   desc:'Croissance rapide, 6 semaines abattage' },
  { id:'mga15', nom:'Aliment pondeuses 50kg',            cat:'Elevage',   prix:17000, stock:80,  img:'https://picsum.photos/seed/agri15/300/200', unite:'sac',   desc:'Production optimale, 280 oeufs/an' },
  { id:'mga16', nom:'Poulets chair 1 mois (lot 10)',     cat:'Animaux',   prix:25000, stock:20,  img:'https://picsum.photos/seed/agri16/300/200', unite:'lot',   desc:'Prêts à l\'engraissement, vaccinés Newcastle' },
  { id:'mga17', nom:'Poussin d\'un jour x25',            cat:'Animaux',   prix:25000, stock:10,  img:'https://picsum.photos/seed/agri17/300/200', unite:'lot',   desc:'Souche chair améliorée, livraison 24h' },
  { id:'mga18', nom:'Insecticide bio Neem 1L',           cat:'Pesticides',prix:5500,  stock:45,  img:'https://picsum.photos/seed/agri18/300/200', unite:'bouteille',desc:'Biopesticide naturel, maraîchage bio' },
  { id:'mga19', nom:'Test rapide sol pH + NPK',          cat:'Analyse',   prix:8500,  stock:30,  img:'https://picsum.photos/seed/agri19/300/200', unite:'kit',   desc:'Diagnostic rapide, 40 tests inclus' },
  { id:'mga20', nom:'Filet anti-insectes 10x5m',         cat:'Protection',prix:12000, stock:25,  img:'https://picsum.photos/seed/agri20/300/200', unite:'rouleau',desc:'Maraîchage protégé, maille 40 mesh' },
];

var MKT_CALENDRIER = [
  { culture:'Maïs',          emoji:'', saison1:[3,7],  saison2:[8,11], region:'Toutes régions',        conseil:'Espacer 75x25cm. Engrais NPK au semis, urée en couverture à 45j.' },
  { culture:'Plantain',      emoji:'', saison1:[3,5],  saison2:[9,11], region:'Sud, Littoral, Ouest',  conseil:'Planter les rejets sains. Paillez abondamment.' },
  { culture:'Tomate',        emoji:'', saison1:[10,1], saison2:[3,6],  region:'Ouest, Adamaoua',       conseil:'Tuteurage indispensable. Irrigation régulière. Anti-mildiou.' },
  { culture:'Manioc',        emoji:'', saison1:[3,12], saison2:null,   region:'Toutes régions',        conseil:'Culture possible toute l\'année. Sols bien drainés.' },
  { culture:'Arachide',      emoji:'', saison1:[3,7],  saison2:[8,11], region:'Centre, Sud, Est',      conseil:'Sol léger et drainé. Inoculer avec rhizobium.' },
  { culture:'Cacao',         emoji:'', saison1:[5,7],  saison2:[9,11], region:'Centre, Sud, SW',       conseil:'Sous ombrage. Fertilisation organique. Taille sanitaire.' },
  { culture:'Café Robusta',  emoji:'', saison1:[4,6],  saison2:[9,11], region:'Littoral, SW, NW',      conseil:'Sol acide. Taille après récolte. Paillage du sol.' },
  { culture:'Piment',        emoji:'', saison1:[3,6],  saison2:[9,12], region:'Toutes régions',        conseil:'Arrosage modéré. Anti-pucerons préventif.' },
  { culture:'Igname',        emoji:'', saison1:[2,5],  saison2:null,   region:'Nord, Adamaoua',        conseil:'Billons 30cm. Semence 300g. Éviter l\'humidité excessive.' },
  { culture:'Haricot',       emoji:'', saison1:[3,6],  saison2:[9,11], region:'Ouest, Adamaoua',       conseil:'Sol bien préparé. Inoculant rhizobium recommandé.' },
];

var MOIS_NOMS = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];

function renderMktAgriculture() {
  var el = document.getElementById('mkt-agri-content');
  if (!el) return;
  var tab = (document.getElementById('mkt-agri-tab') || {}).value || 'catalogue';
  if (tab === 'catalogue') renderMktCatalogueAgri();
  else renderMktCalendrierAgri();
}

function renderMktCatalogueAgri() {
  var el = document.getElementById('mkt-agri-content');
  if (!el) return;
  var catF    = (document.getElementById('mkt-agri-cat') || {}).value || '';
  var searchF = ((document.getElementById('mkt-agri-search') || {}).value || '').toLowerCase();
  var realAgri = mktGetRealData('agriculture','produits');
  var prods   = (realAgri || MKT_AGRI).filter(function(p) {
    return (!catF || p.cat === catF) && (!searchF || p.nom.toLowerCase().includes(searchF));
  });

  var catColors = {'Semences':'#d1fae5','Engrais':'#fef3c7','Pesticides':'#fee2e2','Outillage':'#dbeafe','Elevage':'#ede9fe','Animaux':'#fce7f3','Analyse':'#f3f4f6','Protection':'#d1fae5'};
  var catTC     = {'Semences':'#065f46','Engrais':'#b45309','Pesticides':'#991b1b','Outillage':'#1d4ed8','Elevage':'#5b21b6','Animaux':'#be185d','Analyse':'#374151','Protection':'#065f46'};

  var html = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px">';
  prods.forEach(function(p) {
    var bg = catColors[p.cat] || '#f9fafb';
    var tc = catTC[p.cat] || '#374151';
    var stockBadge = p.stock < 15 ? '<span style="background:#fee2e2;color:#CE1126;font-size:10px;font-weight:700;padding:2px 6px;border-radius:10px;margin-left:6px">Stock limité</span>' : '';
    html += '<div style="background:#fff;border-radius:12px;overflow:hidden;border:1.5px solid #e5e7eb" onmouseover="mktHover(this,true)" onmouseout="mktHover(this,false)">';
    html += '<img src="' + p.img + '" style="width:100%;height:140px;object-fit:cover" onerror="imgFallback(this)">';
    html += '<div style="padding:11px">';
    html += '<div style="display:flex;align-items:center;margin-bottom:6px">';
    html += '<span style="background:' + bg + ';color:' + tc + ';font-size:10px;font-weight:700;padding:2px 7px;border-radius:20px">' + p.cat + '</span>' + stockBadge;
    html += '</div>';
    html += '<div style="font-weight:700;font-size:13px;margin-bottom:3px;line-height:1.3">' + p.nom + '</div>';
    html += '<div style="font-size:11px;color:#666;margin-bottom:8px;line-height:1.4">' + p.desc + '</div>';
    html += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">';
    html += '<div style="font-size:17px;font-weight:800;color:#007A3D">' + p.prix.toLocaleString('fr-FR') + ' F</div>';
    html += '<div style="font-size:11px;color:#666">/ ' + p.unite + '</div>';
    html += '</div>';
    html += '<button onclick="mktAddPanier({id:\'' + p.id + '\',nom:\'' + p.nom.replace(/'/g,'').replace(/\n/g,'') + '\',prix:' + p.prix + ',img:\'' + p.img + '\',source:\'Agriculture\',type:\'agri\'})" ';
    html += 'style="width:100%;background:#007A3D;color:#fff;border:none;padding:8px;border-radius:9px;font-size:12px;font-weight:700;cursor:pointer"> Commander</button>';
    html += '</div></div>';
  });
  html += '</div>';
  el.innerHTML = html;
}

function renderMktCalendrierAgri() {
  var el = document.getElementById('mkt-agri-content');
  if (!el) return;
  var moisCourant = new Date().getMonth() + 1;

  var html = '<div style="margin-bottom:16px;padding:12px;background:#f0faf5;border-radius:10px;font-size:13px;color:#007A3D;font-weight:600">';
  html += ' Mois en cours : <strong>' + MOIS_NOMS[moisCourant-1] + '</strong> — Cultures recommandées affichées en vert</div>';
  html += '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb">';
  html += '<thead><tr style="background:#007A3D;color:#fff">';
  html += '<th style="padding:10px 14px;text-align:left;font-size:13px;font-weight:700;white-space:nowrap">Culture</th>';
  MOIS_NOMS.forEach(function(m, i) {
    var isCurrent = (i+1) === moisCourant;
    html += '<th style="padding:8px 6px;font-size:11px;font-weight:700;text-align:center;min-width:40px;' + (isCurrent?'background:#FCD116;color:#007A3D;':'') + '">' + m + '</th>';
  });
  html += '<th style="padding:10px 14px;text-align:left;font-size:12px">Conseil</th>';
  html += '</tr></thead><tbody>';

  MKT_CALENDRIER.forEach(function(c, idx) {
    var rowBg = idx % 2 === 0 ? '#fff' : '#f9fafb';
    var s1 = c.saison1 || [];
    var s2 = c.saison2 || [];
    html += '<tr style="background:' + rowBg + '">';
    html += '<td style="padding:10px 14px;font-weight:700;font-size:13px;white-space:nowrap">' + c.emoji + ' ' + c.culture + '</td>';
    for (var m = 1; m <= 12; m++) {
      var inS1 = s1.length && (s1[0] <= s1[1] ? m >= s1[0] && m <= s1[1] : m >= s1[0] || m <= s1[1]);
      var inS2 = s2 && s2.length && (s2[0] <= s2[1] ? m >= s2[0] && m <= s2[1] : m >= s2[0] || m <= s2[1]);
      var active = inS1 || inS2;
      var isCurrent = m === moisCourant;
      var cellBg = active ? '#007A3D' : (isCurrent ? '#fff9c4' : 'transparent');
      var cellTxt = active ? '#fff' : '#e5e7eb';
      html += '<td style="text-align:center;padding:8px 4px;border-left:1px solid #f0f0f0;' + (isCurrent ? 'border-left:2px solid #FCD116;' : '') + '">';
      html += '<div style="width:28px;height:28px;border-radius:50%;background:' + cellBg + ';margin:0 auto;display:flex;align-items:center;justify-content:center;font-size:14px">';
      html += active ? '' : '';
      html += '</div></td>';
    }
    html += '<td style="padding:10px 14px;font-size:11px;color:#555;max-width:220px;line-height:1.5">' + c.conseil + '</td>';
    html += '</tr>';
  });
  html += '</tbody></table></div>';
  html += '<div style="margin-top:12px;display:flex;align-items:center;gap:12px;font-size:12px;color:#666">';
  html += '<div style="display:flex;align-items:center;gap:5px"><div style="width:20px;height:20px;border-radius:50%;background:#007A3D"></div>Période de plantation</div>';
  html += '<div style="display:flex;align-items:center;gap:5px"><div style="width:20px;height:20px;border-radius:50%;background:#fff9c4;border:1px solid #e5e7eb"></div>Mois en cours</div>';
  html += '</div>';
  el.innerHTML = html;
}


// 
//  DYNAMICITE — Chargement depuis localStorage (memes sources
//  que l'espace gerant). Toute modification gerant = visible
//  immediatement dans la marketplace.
// 

function mktLire(cle, fallback) {
  try {
    var d = JSON.parse(localStorage.getItem(cle) || 'null');
    return d || fallback;
  } catch(e) { return fallback; }
}

// Rechargement automatique quand le gerant modifie les donnees
window.addEventListener('storage', function(e) {
  var keysMap = {
    'sm_coif_services':       function() { if (document.getElementById('mkt-coiffure') && document.getElementById('mkt-coiffure').style.display !== 'none') renderMktCoiffure(); },
    'sm_restaurants':         function() { renderMktRestaurants(); },
    'sm_auto':                function() { renderMktAutomobile(); },
    'sm_auto_v2':             function() { renderMktAutomobile(); },
    'sm_pressing':            function() { renderMktPressing(); },
    'sm_energie':             function() { renderMktEnergie(); },
    'sm_agri':                function() { renderMktAgriculture(); },
    'sm_immo':                function() { renderMktImmobilier(); },
    'sm_logistique':          function() { renderMktLogistique(); },
    'sm_btp':                 function() { renderMktBTP(); },
    'sm_education':           function() { renderMktEducation(); },
    'sm_sante':               function() { renderMktSante(); },
  };
  if (e.key && keysMap[e.key]) {
    try { keysMap[e.key](); } catch(err) {}
  }
});

// 
//  SECTION AUTOMOBILE — RDV Mecanicien + Pieces
// 

// Donnees de base (enrichies depuis localStorage si gerant a modifie)
var MKT_AUTO_SERVICES_BASE = [
  { id:'a1',  nom:'Vidange huile moteur',              duree:60,  prix:15000, cat:'Entretien', img:'https://picsum.photos/id/145/300/180',  desc:'Vidange + filtre huile + verification niveaux' },
  { id:'a2',  nom:'Changement filtres air+huile',      duree:45,  prix:8000,  cat:'Entretien', img:'https://picsum.photos/id/145/300/180',  desc:'Remplacement filtres + controle courroies' },
  { id:'a3',  nom:'Remplacement plaquettes frein',     duree:90,  prix:25000, cat:'Freinage',  img:'https://picsum.photos/id/96/300/180',   desc:'Plaquettes avant ou arriere + reglage etrier' },
  { id:'a4',  nom:'Courroie de distribution',          duree:180, prix:60000, cat:'Moteur',    img:'https://picsum.photos/id/450/300/180',  desc:'Remplacement courroie + galets + pompe eau' },
  { id:'a5',  nom:'Diagnostic electronique complet',   duree:60,  prix:10000, cat:'Diagnostic',img:'https://picsum.photos/id/242/300/180',  desc:'Lecture codes defaut, rapport complet fourni' },
  { id:'a6',  nom:'Remplacement bougies x4',           duree:60,  prix:12000, cat:'Moteur',    img:'https://picsum.photos/id/145/300/180',  desc:'Bougies + nettoyage tete de cylindre' },
  { id:'a7',  nom:'Controle climatisation + recharge', duree:45,  prix:8000,  cat:'Confort',   img:'https://picsum.photos/id/270/300/180',  desc:'Test fuite + recharge gaz si necessaire' },
  { id:'a8',  nom:'Lavage auto complet exterieur',     duree:60,  prix:5000,  cat:'Lavage',    img:'https://picsum.photos/id/133/300/180',  desc:'Carrosserie + vitres + jantes + sechage' },
  { id:'a9',  nom:'Lavage moteur + desengrassage',     duree:45,  prix:8000,  cat:'Lavage',    img:'https://picsum.photos/id/133/300/180',  desc:'Nettoyage complet compartiment moteur' },
  { id:'a10', nom:'Changement pneus x4 + equilibrage', duree:60, prix:20000, cat:'Pneus',     img:'https://picsum.photos/id/210/300/180',  desc:'Demontage + montage + equilibrage dynamique' },
  { id:'a11', nom:'Reparation crevaison',              duree:30,  prix:3000,  cat:'Pneus',     img:'https://picsum.photos/id/210/300/180',  desc:'Colmatage professionnel ou patch interieur' },
  { id:'a12', nom:'Batterie — pose + fourniture',      duree:30,  prix:45000, cat:'Electrique',img:'https://picsum.photos/id/242/300/180',  desc:'Batterie 60Ah garantie 1 an + test alternateur' },
];

var MKT_AUTO_PIECES_BASE = [
  { id:'ap1',  nom:'Filtre a huile universel',    cat:'Filtres',     prix:2500,  stock:30,  img:'https://picsum.photos/id/145/300/180',  unite:'piece', desc:'Compatible la plupart vehicules japonais et europeens' },
  { id:'ap2',  nom:'Filtre a air universel',       cat:'Filtres',     prix:3500,  stock:25,  img:'https://picsum.photos/id/145/300/180',  unite:'piece', desc:'Filtre papier haute filtration' },
  { id:'ap3',  nom:'Huile moteur Total 5W40 5L',   cat:'Lubrifiants', prix:18000, stock:20,  img:'https://picsum.photos/id/145/300/180',  unite:'bidon', desc:'Synthese totale, norme ACEA A3/B4' },
  { id:'ap4',  nom:'Liquide de frein DOT4 500ml',  cat:'Lubrifiants', prix:4500,  stock:40,  img:'https://picsum.photos/id/96/300/180',   unite:'flacon',desc:'Point ebullition 230°C, toutes marques' },
  { id:'ap5',  nom:'Liquide refroidissement 1L',   cat:'Lubrifiants', prix:3500,  stock:35,  img:'https://picsum.photos/id/145/300/180',  unite:'flacon',desc:'Concentre -35°C, protection antigel' },
  { id:'ap6',  nom:'Plaquettes de frein avant',    cat:'Freinage',    prix:12000, stock:15,  img:'https://picsum.photos/id/96/300/180',   unite:'jeu',   desc:'Kit 4 plaquettes, ceramique longue duree' },
  { id:'ap7',  nom:'Disque de frein avant',        cat:'Freinage',    prix:25000, stock:8,   img:'https://picsum.photos/id/96/300/180',   unite:'piece', desc:'Disque ventile, tolerances OEM respectees' },
  { id:'ap8',  nom:'Bougies NGK x4',               cat:'Allumage',    prix:8000,  stock:20,  img:'https://picsum.photos/id/242/300/180',  unite:'jeu',   desc:'Bougies iridium, duree 60 000km' },
  { id:'ap9',  nom:'Batterie 60Ah',                cat:'Electrique',  prix:55000, stock:5,   img:'https://picsum.photos/id/242/300/180',  unite:'piece', desc:'Garantie 1 an, demarrage puissant 540A' },
  { id:'ap10', nom:'Alternateur reconditionne',    cat:'Electrique',  prix:85000, stock:3,   img:'https://picsum.photos/id/242/300/180',  unite:'piece', desc:'Reconditionne garanti 6 mois, sortie 90A' },
  { id:'ap11', nom:'Amortisseur avant (unite)',    cat:'Suspension',  prix:35000, stock:6,   img:'https://picsum.photos/id/270/300/180',  unite:'piece', desc:'Amortisseur a gaz, confort ameliore' },
  { id:'ap12', nom:'Rotule de direction',          cat:'Suspension',  prix:15000, stock:10,  img:'https://picsum.photos/id/270/300/180',  unite:'piece', desc:'Rotule complete avec graisseur integre' },
  { id:'ap13', nom:'Tapis de sol universels x4',   cat:'Accessoires', prix:8500,  stock:20,  img:'https://picsum.photos/id/133/300/180',  unite:'jeu',   desc:'Caoutchouc epais, lavables, anti-derapant' },
  { id:'ap14', nom:'Housse siege universelle',     cat:'Accessoires', prix:12000, stock:15,  img:'https://picsum.photos/id/270/300/180',  unite:'jeu',   desc:'Tissu respirant, compatible airbag lateral' },
  { id:'ap15', nom:'Deodorisant habitacle',        cat:'Accessoires', prix:2500,  stock:50,  img:'https://picsum.photos/id/133/300/180',  unite:'piece', desc:'Diffuseur longue duree 60 jours' },
  { id:'ap16', nom:'Courroie poly-V',              cat:'Moteur',      prix:8500,  stock:12,  img:'https://picsum.photos/id/450/300/180',  unite:'piece', desc:'Courroie accessoires, multi-references' },
  { id:'ap17', nom:'Kit embrayage complet',        cat:'Moteur',      prix:75000, stock:4,   img:'https://picsum.photos/id/450/300/180',  unite:'kit',   desc:'Disque + plateau + butee, garanti 6 mois' },
  { id:'ap18', nom:'Balais essuie-glace x2',       cat:'Accessoires', prix:4500,  stock:30,  img:'https://picsum.photos/id/133/300/180',  unite:'paire', desc:'Silicone, vision parfaite pluie torrentielle' },
];

var MKT_GARAGES = [
  { id:'g1', nom:'Garage MBARGA Motors',     specialite:'Mecanique generale', ville:'Douala', quartier:'Akwa',      tel:'+237 677 401 001', horaires:'07h-18h', note:4.8, img:'https://picsum.photos/id/450/400/220', certifie:true, desc:'30 ans experience, diagnostics electroniques, pieces originales' },
  { id:'g2', nom:'Centre Auto Yaounde',      specialite:'Carrosserie + peinture', ville:'Yaoundé',quartier:'Biyem-Assi', tel:'+237 677 401 002', horaires:'08h-17h', note:4.6, img:'https://picsum.photos/id/1082/400/220', certifie:true,  desc:'Specialiste carrosserie, redressage, peinture metallisee' },
  { id:'g3', nom:'Express Auto Service',     specialite:'Vidange + entretien rapide', ville:'Douala', quartier:'Makepe',    tel:'+237 677 401 003', horaires:'07h-20h', note:4.7, img:'https://picsum.photos/id/270/400/220',  certifie:false, desc:'Service rapide sans RDV, 30 min garantis pour vidange' },
  { id:'g4', nom:'Electro Auto Solutions',   specialite:'Electricite automobile', ville:'Douala', quartier:'Bonaberi',  tel:'+237 677 401 004', horaires:'08h-18h', note:4.9, img:'https://picsum.photos/id/242/400/220',  certifie:true,  desc:'Diagnostic, systemes Start-Stop, alternateurs, ABS, airbags' },
];

function renderMktAutomobile() {
  var el = document.getElementById('mkt-auto-content');
  if (!el) return;
  var tab = (document.getElementById('mkt-auto-tab') || {}).value || 'services';

  // Lire donnees dynamiques depuis localStorage (memes que l'espace gerant)
  var autoData = mktLire('sm_auto', {});
  var autoDataV2 = mktLire('sm_auto_v2', {});

  // Fusionner les pieces sauvegardees par le gerant avec les donnees de base
  var piecesGerant = mktLire('sm_auto_pieces', null);
  var pieces = piecesGerant ? piecesGerant : MKT_AUTO_PIECES_BASE;

  if (tab === 'services')    renderMktAutoServices(autoData);
  else if (tab === 'pieces') renderMktAutoPieces(pieces);
  else                       renderMktGarages();
}

function renderMktAutoServices(autoData) {
  var el = document.getElementById('mkt-auto-content');
  if (!el) return;

  var catF    = (document.getElementById('mkt-auto-cat')    || {}).value || '';
  var searchF = ((document.getElementById('mkt-auto-search')|| {}).value || '').toLowerCase();

  var services = MKT_AUTO_SERVICES_BASE.filter(function(s) {
    return (!catF || s.cat === catF)
        && (!searchF || s.nom.toLowerCase().includes(searchF));
  });

  var catBg = {
    'Entretien':'#d1fae5','Freinage':'#fee2e2','Moteur':'#fef3c7','Diagnostic':'#dbeafe',
    'Confort':'#ede9fe','Lavage':'#f0fdfa','Pneus':'#f9fafb','Electrique':'#fef9c3'
  };
  var catTc = {
    'Entretien':'#065f46','Freinage':'#991b1b','Moteur':'#b45309','Diagnostic':'#1d4ed8',
    'Confort':'#5b21b6','Lavage':'#0f766e','Pneus':'#374151','Electrique':'#854d0e'
  };

  // Banniere RDV urgent
  var html = '<div style="background:linear-gradient(135deg,#1a1a2e,#16213e);color:#fff;border-radius:12px;padding:14px 18px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">'
    + '<div><div style="font-size:14px;font-weight:700">Besoin d\'une reparation urgente ?</div><div style="font-size:12px;opacity:.75;margin-top:3px">Disponible 7j/7 de 07h a 20h — Deplacement possible</div></div>'
    + '<button onclick="ouvrirRdvAuto(\'Urgence\',\'\')" style="background:#CE1126;color:#fff;border:none;padding:10px 18px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer">RDV Urgent</button>'
    + '</div>';

  html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px">';
  services.forEach(function(s) {
    var bg = catBg[s.cat] || '#f9fafb';
    var tc = catTc[s.cat] || '#374151';
    html += '<div style="background:#fff;border-radius:14px;overflow:hidden;border:1.5px solid #e5e7eb" onmouseover="mktHover(this,true)" onmouseout="mktHover(this,false)">';
    html += '<img src="' + s.img + '" style="width:100%;height:150px;object-fit:cover" onerror="imgFallback(this)">';
    html += '<div style="padding:13px">';
    html += '<span style="background:' + bg + ';color:' + tc + ';font-size:10px;font-weight:700;padding:2px 8px;border-radius:20px">' + s.cat + '</span>';
    html += '<div style="font-weight:800;font-size:14px;margin:7px 0 3px">' + s.nom + '</div>';
    html += '<div style="font-size:11px;color:#555;margin-bottom:8px;line-height:1.4">' + s.desc + '</div>';
    html += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">';
    html += '<div style="font-size:18px;font-weight:800;color:#007A3D">' + s.prix.toLocaleString('fr-FR') + ' FCFA</div>';
    html += '<div style="font-size:11px;color:#666;background:#f3f4f6;padding:4px 8px;border-radius:8px">~' + s.duree + ' min</div>';
    html += '</div>';
    html += '<button onclick="ouvrirRdvAuto(\'' + s.id + '\',\'' + s.nom.replace(/'/g,'') + '\')" style="width:100%;background:#007A3D;color:#fff;border:none;padding:10px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer">Prendre RDV</button>';
    html += '</div></div>';
  });
  html += '</div>';
  el.innerHTML = html;
}

function renderMktAutoPieces(pieces) {
  var el = document.getElementById('mkt-auto-content');
  if (!el) return;
  var catF    = (document.getElementById('mkt-auto-cat')    || {}).value || '';
  var searchF = ((document.getElementById('mkt-auto-search')|| {}).value || '').toLowerCase();

  var filtered = pieces.filter(function(p) {
    return (!catF || p.cat === catF)
        && (!searchF || p.nom.toLowerCase().includes(searchF));
  });

  var html = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px">';
  filtered.forEach(function(p) {
    var stockOk = p.stock > 0;
    html += '<div style="background:#fff;border-radius:12px;overflow:hidden;border:1.5px solid #e5e7eb" onmouseover="mktHover(this,true)" onmouseout="mktHover(this,false)">';
    html += '<img src="' + (p.img || 'https://picsum.photos/id/145/300/180') + '" style="width:100%;height:130px;object-fit:cover" onerror="imgFallback(this)">';
    html += '<div style="padding:11px">';
    html += '<span style="background:#f3f4f6;color:#374151;font-size:10px;font-weight:700;padding:2px 7px;border-radius:20px">' + p.cat + '</span>';
    if (!stockOk) html += '<span style="background:#fee2e2;color:#CE1126;font-size:10px;font-weight:700;padding:2px 7px;border-radius:20px;margin-left:4px">Rupture</span>';
    html += '<div style="font-weight:700;font-size:13px;margin:6px 0 3px;line-height:1.3">' + p.nom + '</div>';
    html += '<div style="font-size:11px;color:#666;margin-bottom:8px">' + (p.desc || '') + '</div>';
    html += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">';
    html += '<div style="font-size:17px;font-weight:800;color:#007A3D">' + p.prix.toLocaleString('fr-FR') + ' F</div>';
    html += '<div style="font-size:11px;color:#666">/' + (p.unite || 'piece') + '</div>';
    html += '</div>';
    html += '<button onclick="mktAddPanier({id:\'auto_' + p.id + '\',nom:\'' + p.nom.replace(/'/g,'') + '\',prix:' + p.prix + ',img:\'' + (p.img || '') + '\',source:\'Automobile\',type:\'piece\'})" '
          + (stockOk ? '' : 'disabled ');
    html += 'style="width:100%;background:' + (stockOk?'#007A3D':'#9ca3af') + ';color:#fff;border:none;padding:8px;border-radius:9px;font-size:12px;font-weight:700;cursor:' + (stockOk?'pointer':'default') + '">Commander</button>';
    html += '</div></div>';
  });
  html += '</div>';
  el.innerHTML = html;
}

function renderMktGarages() {
  var el = document.getElementById('mkt-auto-content');
  if (!el) return;
  var html = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px">';
  MKT_GARAGES.forEach(function(g) {
    html += '<div style="background:#fff;border-radius:14px;overflow:hidden;border:1.5px solid #e5e7eb" onmouseover="mktHover(this,true)" onmouseout="mktHover(this,false)">';
    html += '<div style="position:relative"><img src="' + g.img + '" style="width:100%;height:170px;object-fit:cover" onerror="imgFallback(this)">';
    if (g.certifie) html += '<span style="position:absolute;top:10px;right:10px;background:#007A3D;color:#fff;font-size:11px;font-weight:700;padding:3px 10px;border-radius:20px">Certifie</span>';
    html += '</div>';
    html += '<div style="padding:14px">';
    html += '<div style="font-weight:800;font-size:15px;margin-bottom:3px">' + g.nom + '</div>';
    html += '<div style="font-size:12px;color:#007A3D;font-weight:600;margin-bottom:4px">' + g.specialite + '</div>';
    html += '<div style="font-size:11px;color:#666;margin-bottom:4px">Adresse: ' + g.quartier + ', ' + g.ville + '</div>';
    html += '<div style="font-size:11px;color:#666;margin-bottom:6px">Horaires: ' + g.horaires + ' — Note: ' + g.note + '/5</div>';
    html += '<div style="font-size:12px;color:#555;margin-bottom:10px;line-height:1.5">' + g.desc + '</div>';
    html += '<div style="display:flex;gap:7px">';
    html += '<a href="tel:' + g.tel + '" style="flex:1;background:#007A3D;color:#fff;padding:9px;border-radius:10px;text-decoration:none;font-size:12px;font-weight:700;text-align:center">Appeler</a>';
    html += '<a href="https://wa.me/' + g.tel.replace(/[\s+\-]/g,'') + '" target="_blank" style="flex:1;background:#25D366;color:#fff;padding:9px;border-radius:10px;text-decoration:none;font-size:12px;font-weight:700;text-align:center">WhatsApp</a>';
    html += '<button onclick="ouvrirRdvAuto(\'' + g.id + '\',\'' + g.nom.replace(/'/g,'') + '\')" style="flex:1;background:#f0faf5;color:#007A3D;border:1.5px solid #007A3D;padding:9px;border-radius:10px;font-size:12px;font-weight:700;cursor:pointer">RDV</button>';
    html += '</div></div></div>';
  });
  html += '</div>';
  el.innerHTML = html;
}

function ouvrirRdvAuto(svcId, svcNom) {
  document.getElementById('mkt-devis-titre').textContent = 'RDV Mecanicien — ' + (svcNom || 'Service automobile');
  document.getElementById('mkt-devis-produit').value = svcNom || svcId;
  document.getElementById('mkt-devis-type').value = 'rdv_auto';
  var extra = document.getElementById('mkt-devis-extra');
  if (extra) {
    extra.innerHTML = '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Marque et modele du vehicule</label>'
      + '<input type="text" id="mkt-vehicule" placeholder="Ex: Toyota Corolla 2018" style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px;margin-bottom:8px">'
      + '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Date souhaitee</label>'
      + '<input type="date" id="mkt-auto-date" style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px;margin-bottom:8px">'
      + '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Description du probleme</label>'
      + '<textarea id="mkt-auto-prob" rows="2" placeholder="Decrivez le probleme ou le service souhaite..." style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px;box-sizing:border-box;resize:vertical"></textarea>';
  }
  openMkt('mkt-modal-devis');
}

// 
//  SECTION PRESSING — Tarifs + Nouveau depot + Points de depot
// 

var MKT_PRESSING_TARIFS_BASE = [
  { id:'p1',  nom:'Chemise / Blouse',           prix_piece:500,  prix_kilo:0,    img:'https://picsum.photos/id/322/300/180',  delai:'24h', desc:'Lavage, sechage et repassage professionnel' },
  { id:'p2',  nom:'Pantalon / Jupe',            prix_piece:700,  prix_kilo:0,    img:'https://picsum.photos/id/315/300/180',  delai:'24h', desc:'Repassage pli marque, coutures soignees' },
  { id:'p3',  nom:'Costume complet 2 pieces',   prix_piece:2500, prix_kilo:0,    img:'https://picsum.photos/id/319/300/180',  delai:'48h', desc:'Nettoyage a sec, remise en forme, protection' },
  { id:'p4',  nom:'Robe simple',                prix_piece:1000, prix_kilo:0,    img:'https://picsum.photos/id/325/300/180',  delai:'24h', desc:'Lavage delicat, sechage a plat si necessaire' },
  { id:'p5',  nom:'Robe de soiree',             prix_piece:3500, prix_kilo:0,    img:'https://picsum.photos/id/325/300/180',  delai:'48h', desc:'Traitement special, protection tissu fragile' },
  { id:'p6',  nom:'Pagne (2 yards)',            prix_piece:800,  prix_kilo:0,    img:'https://picsum.photos/id/315/300/180',  delai:'24h', desc:'Lavage programme delicat, sechage ombre' },
  { id:'p7',  nom:'Manteau / Veste',            prix_piece:2000, prix_kilo:0,    img:'https://picsum.photos/id/322/300/180',  delai:'48h', desc:'Nettoyage a sec, protection anti-humidite' },
  { id:'p8',  nom:'Linge de maison',            prix_piece:0,    prix_kilo:600,  img:'https://picsum.photos/id/342/300/180',  delai:'48h', desc:'Draps, serviettes, taies — tarif au kilo' },
  { id:'p9',  nom:'Nettoyage a sec',            prix_piece:0,    prix_kilo:1500, img:'https://picsum.photos/id/319/300/180',  delai:'72h', desc:'Solvants premium, traitement taches garanties' },
  { id:'p10', nom:'Couverture / Drap',          prix_piece:1500, prix_kilo:0,    img:'https://picsum.photos/id/342/300/180',  delai:'48h', desc:'Lavage grande capacite, sechage complet' },
  { id:'p11', nom:'Uniforme scolaire',          prix_piece:600,  prix_kilo:0,    img:'https://picsum.photos/id/322/300/180',  delai:'24h', desc:'Lavage + repassage + protection anti-tache' },
  { id:'p12', nom:'Chaussures en cuir',         prix_piece:2500, prix_kilo:0,    img:'https://picsum.photos/id/319/300/180',  delai:'48h', desc:'Nettoyage profond, cirage, protection' },
  { id:'p13', nom:'Tapis / Moquette (m2)',      prix_piece:0,    prix_kilo:800,  img:'https://picsum.photos/id/342/300/180',  delai:'72h', desc:'Lavage haute pression, sechage rapide' },
  { id:'p14', nom:'Abonnement mensuel',         prix_piece:15000,prix_kilo:0,    img:'https://picsum.photos/id/322/300/180',  delai:'24h', desc:'20 pieces/mois, collecte a domicile 2x/semaine' },
];

var MKT_POINTS_DEPOT = [
  { id:'dep1', nom:'SuperMarche CM — Akwa',        ville:'Douala',  quartier:'Akwa',       tel:'+237 677 501 001', horaires:'07h-20h', img:'https://picsum.photos/id/218/400/220', dispo:true, desc:'Depot principal, collecte tous les jours' },
  { id:'dep2', nom:'Pressing Chez Mama — Bepanda', ville:'Douala',  quartier:'Bepanda',    tel:'+237 677 501 002', horaires:'07h-19h', img:'https://picsum.photos/id/218/400/220', dispo:true, desc:'Partenaire certifie, specialiste pagnes et wax' },
  { id:'dep3', nom:'Clean Express — Makepe',       ville:'Douala',  quartier:'Makepe',     tel:'+237 677 501 003', horaires:'08h-20h', img:'https://picsum.photos/id/218/400/220', dispo:true, desc:'Ouvert dimanche, service rapide 24h' },
  { id:'dep4', nom:'Top Pressing — Bastos',        ville:'Yaoundé', quartier:'Bastos',     tel:'+237 677 501 004', horaires:'08h-18h', img:'https://picsum.photos/id/218/400/220', dispo:true, desc:'Zone diplomatique, costumes et tenues de gala' },
  { id:'dep5', nom:'Etoile Pressing — Omnisports', ville:'Yaoundé', quartier:'Omnisports', tel:'+237 677 501 005', horaires:'07h-19h', img:'https://picsum.photos/id/218/400/220', dispo:true, desc:'Livraison a domicile disponible, -10% abonnes' },
];

function renderMktPressing() {
  var el = document.getElementById('mkt-press-content');
  if (!el) return;
  var tab = (document.getElementById('mkt-press-tab') || {}).value || 'tarifs';

  // Dynamicite : lire les commandes et tarifs depuis localStorage gerant
  var pressingData = mktLire('sm_pressing', { commandes:[], seq:1 });
  var tarifs = MKT_PRESSING_TARIFS_BASE; // Base + eventuellement modifie par gerant

  if (tab === 'tarifs')   renderMktPressingTarifs(tarifs);
  else if (tab === 'depot') renderMktNouveauDepot();
  else                    renderMktPointsDepot();
}

function renderMktPressingTarifs(tarifs) {
  var el = document.getElementById('mkt-press-content');
  if (!el) return;
  var searchF = ((document.getElementById('mkt-press-search') || {}).value || '').toLowerCase();
  var filtered = tarifs.filter(function(t) {
    return !searchF || t.nom.toLowerCase().includes(searchF);
  });

  // Bandeau info
  var html = '<div style="background:#f0faf5;border:1px solid #d1fae5;border-radius:10px;padding:12px 14px;margin-bottom:14px;font-size:13px;color:#065f46">'
    + '<strong>Delai de traitement :</strong> 24h pour entretien courant — 48-72h pour nettoyage a sec. '
    + 'Livraison a domicile disponible sur Douala et Yaounde.'
    + '</div>';

  html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px">';
  filtered.forEach(function(t) {
    var prixAff = t.prix_piece > 0 ? t.prix_piece.toLocaleString('fr-FR') + ' F/piece' : t.prix_kilo.toLocaleString('fr-FR') + ' F/kg';
    html += '<div style="background:#fff;border-radius:12px;overflow:hidden;border:1.5px solid #e5e7eb" onmouseover="mktHover(this,true)" onmouseout="mktHover(this,false)">';
    html += '<img src="' + t.img + '" style="width:100%;height:130px;object-fit:cover" onerror="imgFallback(this)">';
    html += '<div style="padding:12px">';
    html += '<div style="font-weight:700;font-size:14px;margin-bottom:3px">' + t.nom + '</div>';
    html += '<div style="font-size:11px;color:#555;margin-bottom:7px;line-height:1.4">' + t.desc + '</div>';
    html += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">';
    html += '<div style="font-size:18px;font-weight:800;color:#007A3D">' + prixAff + '</div>';
    html += '<div style="font-size:11px;color:#666;background:#f0faf5;padding:3px 8px;border-radius:8px">Delai: ' + t.delai + '</div>';
    html += '</div>';
    html += '<button onclick="ouvrirDepotPressing(\'' + t.id + '\',\'' + t.nom.replace(/'/g,'') + '\')" style="width:100%;background:#007A3D;color:#fff;border:none;padding:8px;border-radius:9px;font-size:12px;font-weight:700;cursor:pointer">Deposer ce vetement</button>';
    html += '</div></div>';
  });
  html += '</div>';
  el.innerHTML = html;
}

function renderMktNouveauDepot() {
  var el = document.getElementById('mkt-press-content');
  if (!el) return;

  var html = '<div style="max-width:500px;margin:0 auto">';
  html += '<div style="background:#f0faf5;border:1px solid #d1fae5;border-radius:10px;padding:14px;margin-bottom:16px;font-size:13px;color:#065f46">';
  html += '<strong>Comment deposer votre linge ?</strong><br>'
    + '1. Remplissez ce formulaire<br>2. Choisissez le point de depot le plus proche<br>'
    + '3. Deplacez-vous avec vos vetements<br>4. Recevez un SMS de confirmation avec votre numero de suivi';
  html += '</div>';

  html += '<div class="mkt-field"><label>Votre nom complet *</label><input type="text" id="dep-nom" placeholder="Nom et prenom" style="width:100%;padding:10px;border:1.5px solid #d1d5db;border-radius:10px;font-size:13px;box-sizing:border-box"></div>';
  html += '<div class="mkt-field"><label>Telephone *</label><input type="tel" id="dep-tel" placeholder="+237 6XX XX XX XX" style="width:100%;padding:10px;border:1.5px solid #d1d5db;border-radius:10px;font-size:13px;box-sizing:border-box"></div>';
  html += '<div class="mkt-field"><label>Point de depot *</label><select id="dep-point" style="width:100%;padding:10px;border:1.5px solid #d1d5db;border-radius:10px;font-size:13px">';
  MKT_POINTS_DEPOT.forEach(function(d) {
    html += '<option value="' + d.nom + '">' + d.nom + ' — ' + d.horaires + '</option>';
  });
  html += '</select></div>';
  html += '<div class="mkt-field"><label>Articles (liste)</label><textarea id="dep-articles" rows="4" placeholder="Ex: 2 chemises, 1 pantalon, 1 costume..." style="width:100%;padding:10px;border:1.5px solid #d1d5db;border-radius:10px;font-size:13px;box-sizing:border-box;resize:vertical"></textarea></div>';
  html += '<div class="mkt-field"><label>Service souhaite</label><select id="dep-service" style="width:100%;padding:10px;border:1.5px solid #d1d5db;border-radius:10px;font-size:13px">';
  html += '<option>Lavage + repassage standard</option><option>Nettoyage a sec</option><option>Blanchisserie (linge de maison)</option><option>Service express 24h</option>';
  html += '</select></div>';
  html += '<button onclick="soumettreDepotPressing()" style="width:100%;background:#007A3D;color:#fff;border:none;padding:14px;border-radius:12px;font-size:15px;font-weight:700;cursor:pointer;margin-top:8px">Confirmer le depot</button>';
  html += '</div>';
  el.innerHTML = html;
}

function renderMktPointsDepot() {
  var el = document.getElementById('mkt-press-content');
  if (!el) return;
  var html = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:14px">';
  MKT_POINTS_DEPOT.forEach(function(d) {
    html += '<div style="background:#fff;border-radius:14px;overflow:hidden;border:1.5px solid #e5e7eb" onmouseover="mktHover(this,true)" onmouseout="mktHover(this,false)">';
    html += '<img src="' + d.img + '" style="width:100%;height:150px;object-fit:cover" onerror="imgFallback(this)">';
    html += '<div style="padding:13px">';
    html += '<div style="font-weight:800;font-size:14px;margin-bottom:3px">' + d.nom + '</div>';
    html += '<div style="font-size:12px;color:#555;margin-bottom:4px">Adresse: ' + d.quartier + ', ' + d.ville + '</div>';
    html += '<div style="font-size:12px;color:#555;margin-bottom:4px">Horaires: ' + d.horaires + '</div>';
    html += '<div style="font-size:12px;color:#555;margin-bottom:10px;line-height:1.5">' + d.desc + '</div>';
    html += '<div style="display:flex;gap:7px">';
    html += '<a href="tel:' + d.tel + '" style="flex:1;background:#007A3D;color:#fff;padding:9px;border-radius:10px;text-decoration:none;font-size:12px;font-weight:700;text-align:center">Appeler</a>';
    html += '<button onclick="document.getElementById(\'mkt-press-tab\').value=\'depot\';renderMktPressing()" style="flex:1;background:#f0faf5;color:#007A3D;border:1.5px solid #007A3D;padding:9px;border-radius:10px;font-size:12px;font-weight:700;cursor:pointer">Deposer ici</button>';
    html += '</div></div></div>';
  });
  html += '</div>';
  el.innerHTML = html;
}

function soumettreDepotPressing() {
  var nom     = (document.getElementById('dep-nom')      || {}).value || '';
  var tel     = (document.getElementById('dep-tel')      || {}).value || '';
  var point   = (document.getElementById('dep-point')    || {}).value || '';
  var articles= (document.getElementById('dep-articles') || {}).value || '';
  var service = (document.getElementById('dep-service')  || {}).value || '';
  if (!nom || !tel) { mktToast('Nom et telephone requis'); return; }

  var waMsg = 'Nouveau depot pressing\nClient: ' + nom + ' (' + tel + ')\nPoint: ' + point
    + '\nArticles: ' + articles + '\nService: ' + service;
  window.open('https://wa.me/237677000000?text=' + encodeURIComponent(waMsg), '_blank');
  mktToast('Depot confirme ! Dirigez-vous vers le point choisi.');

  // Reinitialiser
  ['dep-nom','dep-tel','dep-articles'].forEach(function(id){ var e=document.getElementById(id); if(e) e.value=''; });
}

function ouvrirDepotPressing(tarId, tarNom) {
  document.getElementById('mkt-devis-titre').textContent = 'Deposer — ' + tarNom;
  document.getElementById('mkt-devis-produit').value = tarNom;
  document.getElementById('mkt-devis-type').value = 'pressing_depot';
  var extra = document.getElementById('mkt-devis-extra');
  if (extra) {
    extra.innerHTML = '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Quantite</label>'
      + '<input type="number" id="mkt-qte-press" value="1" min="1" style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px;margin-bottom:8px">'
      + '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Point de depot</label>'
      + '<select id="mkt-depot-point" style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px">'
      + MKT_POINTS_DEPOT.map(function(d){ return '<option>' + d.nom + ' (' + d.ville + ')</option>'; }).join('')
      + '</select>';
  }
  openMkt('mkt-modal-devis');
}

// Mettre a jour initMarketplace avec auto + pressing
var _oldInit = initMarketplace;
initMarketplace = function() {
  _oldInit();
  renderMktAutomobile();
  renderMktPressing();
};


// ===============================================================
//  SECTION AUTOMOBILE — RDV Mécanicien + Pièces & Accessoires
//  Données DYNAMIQUES: lit localStorage sm_coif_services, sm_auto
// ===============================================================

// Images thématiques réelles (picsum IDs stables et thématiques)
var IMG = {
  auto:     'https://picsum.photos/id/111/400/240',
  mecano:   'https://picsum.photos/id/237/400/240',
  pneu:     'https://picsum.photos/id/116/400/240',
  voiture:  'https://picsum.photos/id/133/400/240',
  piece:    'https://picsum.photos/id/159/400/240',
  pressing: 'https://picsum.photos/id/279/400/240',
  linge:    'https://picsum.photos/id/355/400/240',
  costume:  'https://picsum.photos/id/91/400/240',
  immo:     'https://picsum.photos/id/164/400/240',
  villa:    'https://picsum.photos/id/186/400/240',
  appart:   'https://picsum.photos/id/271/400/240',
  bureau:   'https://picsum.photos/id/260/400/240',
  terrain:  'https://picsum.photos/id/155/400/240',
  hotel:    'https://picsum.photos/id/225/400/240',
  coiffure: 'https://picsum.photos/id/325/400/240',
  salon:    'https://picsum.photos/id/342/400/240',
  camion:   'https://picsum.photos/id/431/400/240',
  moto:     'https://picsum.photos/id/206/400/240',
  agri:     'https://picsum.photos/id/139/400/240',
  plante:   'https://picsum.photos/id/145/400/240',
  sante:    'https://picsum.photos/id/452/400/240',
  educ:     'https://picsum.photos/id/20/400/240',
  btp:      'https://picsum.photos/id/175/400/240',
  energie:  'https://picsum.photos/id/149/400/240',
  cuisine:  'https://picsum.photos/id/292/400/240',
  defaut:   'https://picsum.photos/id/1/400/240',
};

// Fallback image handler
function imgErr(el) { el.onerror=null; el.src=IMG.defaut; }

// ── Lecture dynamique localStorage ────────────────────────────
function lsRead(key, defaut) {
  try { return JSON.parse(localStorage.getItem(key) || 'null') || defaut; }
  catch(e) { return defaut; }
}

// Services auto depuis localStorage (gérant) ou données statiques
function getAutoServices() {
  var saved = lsRead('sm_coif_services_auto', null);
  if (saved && saved.length > 0) return saved;
  // Données de base (écrasées par le gérant)
  return [
    { id:'a1',  nom:'Vidange huile moteur',              duree:60,  prix:15000, cat:'Entretien',  img:IMG.auto    },
    { id:'a2',  nom:'Changement filtres (air + huile)',  duree:45,  prix:8000,  cat:'Entretien',  img:IMG.piece   },
    { id:'a3',  nom:'Remplacement plaquettes de frein',  duree:90,  prix:25000, cat:'Freinage',   img:IMG.auto    },
    { id:'a4',  nom:'Remplacement courroie distribution',duree:180, prix:60000, cat:'Moteur',     img:IMG.mecano  },
    { id:'a5',  nom:'Diagnostic electronique complet',   duree:60,  prix:10000, cat:'Diagnostic', img:IMG.voiture },
    { id:'a6',  nom:'Remplacement bougies x4',           duree:60,  prix:12000, cat:'Moteur',     img:IMG.piece   },
    { id:'a7',  nom:'Controle et recharge climatisation',duree:45,  prix:8000,  cat:'Confort',    img:IMG.auto    },
    { id:'a8',  nom:'Lavage auto complet exterieur',     duree:60,  prix:5000,  cat:'Lavage',     img:IMG.voiture },
    { id:'a9',  nom:'Lavage moteur haute pression',      duree:45,  prix:8000,  cat:'Lavage',     img:IMG.mecano  },
    { id:'a10', nom:'Changement pneus x4 avec equilibrage',duree:60,prix:20000, cat:'Pneus',     img:IMG.pneu    },
    { id:'a11', nom:'Reparation crevaison sur place',    duree:30,  prix:3000,  cat:'Pneus',      img:IMG.pneu    },
    { id:'a12', nom:'Batterie — fourniture et pose',     duree:30,  prix:45000, cat:'Electrique', img:IMG.piece   },
  ];
}

function getAutoPieces() {
  var saved = lsRead('sm_auto_pieces_mkt', null);
  if (saved && saved.length > 0) return saved;
  return [
    { id:'ap1',  nom:'Filtre a huile universel',     cat:'Filtres',     prix:2500,  stock:30, img:'https://picsum.photos/id/159/300/200', unite:'piece'  },
    { id:'ap2',  nom:'Filtre a air universel',        cat:'Filtres',     prix:3500,  stock:25, img:'https://picsum.photos/id/159/300/200', unite:'piece'  },
    { id:'ap3',  nom:'Huile moteur Total 5W40 5L',    cat:'Lubrifiants', prix:18000, stock:20, img:'https://picsum.photos/id/159/300/200', unite:'bidon'  },
    { id:'ap4',  nom:'Liquide de frein DOT4 500ml',   cat:'Lubrifiants', prix:4500,  stock:40, img:'https://picsum.photos/id/159/300/200', unite:'bouteille'},
    { id:'ap5',  nom:'Liquide refroidissement 1L',    cat:'Lubrifiants', prix:3500,  stock:35, img:'https://picsum.photos/id/159/300/200', unite:'bouteille'},
    { id:'ap6',  nom:'Plaquettes de frein avant',     cat:'Freinage',    prix:12000, stock:15, img:'https://picsum.photos/id/116/300/200', unite:'paire'  },
    { id:'ap7',  nom:'Disque de frein avant',         cat:'Freinage',    prix:25000, stock:8,  img:'https://picsum.photos/id/116/300/200', unite:'unite'  },
    { id:'ap8',  nom:'Bougie NGK x4',                 cat:'Allumage',    prix:8000,  stock:20, img:'https://picsum.photos/id/159/300/200', unite:'jeu'    },
    { id:'ap9',  nom:'Batterie 60Ah',                 cat:'Electrique',  prix:55000, stock:5,  img:'https://picsum.photos/id/159/300/200', unite:'piece'  },
    { id:'ap10', nom:'Alternateur reconditionne',     cat:'Electrique',  prix:85000, stock:3,  img:'https://picsum.photos/id/159/300/200', unite:'piece'  },
    { id:'ap11', nom:'Amortisseur avant',             cat:'Suspension',  prix:35000, stock:6,  img:'https://picsum.photos/id/159/300/200', unite:'piece'  },
    { id:'ap12', nom:'Rotule de direction',           cat:'Suspension',  prix:15000, stock:10, img:'https://picsum.photos/id/159/300/200', unite:'piece'  },
    { id:'ap13', nom:'Tapis de sol universels x4',   cat:'Accessoires', prix:8500,  stock:20, img:'https://picsum.photos/id/111/300/200', unite:'jeu'    },
    { id:'ap14', nom:'Housse siege universelle',      cat:'Accessoires', prix:12000, stock:15, img:'https://picsum.photos/id/111/300/200', unite:'piece'  },
    { id:'ap15', nom:'Pneu 185/65R14',               cat:'Pneus',       prix:35000, stock:8,  img:'https://picsum.photos/id/116/300/200', unite:'piece'  },
    { id:'ap16', nom:'Pneu 195/65R15',               cat:'Pneus',       prix:42000, stock:6,  img:'https://picsum.photos/id/116/300/200', unite:'piece'  },
    { id:'ap17', nom:'Câble chargeur USB voiture',   cat:'Accessoires', prix:3500,  stock:30, img:'https://picsum.photos/id/111/300/200', unite:'piece'  },
    { id:'ap18', nom:'Parfum interieur voiture x3',  cat:'Accessoires', prix:2500,  stock:50, img:'https://picsum.photos/id/111/300/200', unite:'lot'    },
  ];
}

function renderMktAutomobile() {
  var el = document.getElementById('mkt-auto-content');
  if (!el) return;
  var tab = (document.getElementById('mkt-auto-tab') || {}).value || 'rdv';
  if (tab === 'rdv') renderMktAutoRDV();
  else renderMktAutoPieces();
}

function renderMktAutoRDV() {
  var el = document.getElementById('mkt-auto-content');
  if (!el) return;
  var catF = (document.getElementById('mkt-auto-cat') || {}).value || '';
  var realAutoSvcs = mktGetRealData('automobile','services');
  var svcs = (realAutoSvcs || getAutoServices()).filter(function(s){ return !catF || s.cat === catF; });
  var cats = [...new Set(getAutoServices().map(function(s){ return s.cat; }))];

  // Mettre à jour le select categories
  var catSel = document.getElementById('mkt-auto-cat');
  if (catSel && catSel.children.length <= 1) {
    cats.forEach(function(c) {
      var opt = document.createElement('option'); opt.value=c; opt.textContent=c; catSel.appendChild(opt);
    });
  }

  var html = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px">';
  svcs.forEach(function(s) {
    var imgUrl = s.img || IMG.auto;
    var dureeStr = s.duree + ' min';
    html += '<div style="background:#fff;border-radius:12px;overflow:hidden;border:1.5px solid #e5e7eb" onmouseover="mktHover(this,true)" onmouseout="mktHover(this,false)">';
    html += '<img src="' + imgUrl + '" style="width:100%;height:150px;object-fit:cover" onerror="imgErr(this)">';
    html += '<div style="padding:13px">';
    html += '<span style="background:#f3f4f6;color:#374151;font-size:11px;font-weight:700;padding:2px 8px;border-radius:20px">' + s.cat + '</span>';
    html += '<div style="font-weight:700;font-size:14px;margin:7px 0 4px;line-height:1.3">' + s.nom + '</div>';
    html += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">';
    html += '<div style="font-size:18px;font-weight:800;color:#007A3D">' + s.prix.toLocaleString('fr-FR') + ' FCFA</div>';
    html += '<div style="font-size:11px;color:#666">Duree: ' + dureeStr + '</div>';
    html += '</div>';
    html += '<button onclick="ouvrirRdvAuto(\'' + s.id + '\',\'' + s.nom.replace(/'/g,'').replace(/\n/g,'') + '\')" style="width:100%;background:#007A3D;color:#fff;border:none;padding:10px;border-radius:9px;font-size:13px;font-weight:700;cursor:pointer">Prendre RDV</button>';
    html += '</div></div>';
  });
  html += '</div>';
  el.innerHTML = html;
}

function renderMktAutoPieces() {
  var el = document.getElementById('mkt-auto-content');
  if (!el) return;
  var catF    = (document.getElementById('mkt-auto-cat') || {}).value || '';
  var searchF = ((document.getElementById('mkt-auto-search') || {}).value || '').toLowerCase();
  var realPieces = mktGetRealData('automobile','pieces');
  var pieces  = (realPieces || getAutoPieces()).filter(function(p) {
    return (!catF || p.cat === catF) && (!searchF || p.nom.toLowerCase().includes(searchF));
  });

  var html = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px">';
  pieces.forEach(function(p) {
    var stockColor = p.stock < 5 ? '#CE1126' : p.stock < 15 ? '#f59e0b' : '#007A3D';
    html += '<div style="background:#fff;border-radius:12px;overflow:hidden;border:1.5px solid #e5e7eb" onmouseover="mktHover(this,true)" onmouseout="mktHover(this,false)">';
    html += '<img src="' + (p.img||IMG.piece) + '" style="width:100%;height:130px;object-fit:cover" onerror="imgErr(this)">';
    html += '<div style="padding:11px">';
    html += '<span style="background:#f3f4f6;color:#374151;font-size:10px;font-weight:700;padding:2px 7px;border-radius:20px">' + p.cat + '</span>';
    html += '<div style="font-weight:700;font-size:13px;margin:6px 0 3px;line-height:1.3">' + p.nom + '</div>';
    html += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">';
    html += '<div style="font-size:17px;font-weight:800;color:#007A3D">' + p.prix.toLocaleString('fr-FR') + ' F</div>';
    html += '<div style="font-size:10px;color:' + stockColor + ';font-weight:600">Stock: ' + p.stock + '</div>';
    html += '</div>';
    html += '<button onclick="mktAddPanier({id:\'auto_' + p.id + '\',nom:\'' + p.nom.replace(/'/g,'') + '\',prix:' + p.prix + ',img:\'' + (p.img||IMG.piece) + '\',source:\'Automobile\',type:\'piece\'})" ';
    html += 'style="width:100%;background:#007A3D;color:#fff;border:none;padding:8px;border-radius:9px;font-size:12px;font-weight:700;cursor:pointer">Ajouter au panier</button>';
    html += '</div></div>';
  });
  html += '</div>';
  el.innerHTML = html;
}

function ouvrirRdvAuto(svcId, svcNom) {
  document.getElementById('mkt-devis-titre').textContent = 'Prendre RDV - ' + svcNom;
  document.getElementById('mkt-devis-produit').value = svcNom;
  document.getElementById('mkt-devis-type').value = 'rdv_auto';
  var extra = document.getElementById('mkt-devis-extra');
  if (extra) {
    extra.innerHTML = '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Marque et modele du vehicule</label>'
      + '<input type="text" id="mkt-vehicule" placeholder="Ex: Toyota Corolla 2018" style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px;box-sizing:border-box;margin-bottom:8px">'
      + '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Date souhaitee</label>'
      + '<input type="date" id="mkt-auto-date" style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px;margin-bottom:8px">'
      + '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Creneau</label>'
      + '<select id="mkt-auto-creneau" style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px">'
      + '<option>Matin (08h-12h)</option><option>Apres-midi (12h-17h)</option>'
      + '</select>';
  }
  openMkt('mkt-modal-devis');
}

// ===============================================================
//  SECTION PRESSING — Tarifs + Depot de linge
//  Données DYNAMIQUES: lit localStorage sm_pressing_tarifs_mkt
// ===============================================================

function getPressingTarifs() {
  var saved = lsRead('sm_pressing_tarifs_mkt', null);
  if (saved && saved.length > 0) return saved;
  return [
    { id:'p1',  nom:'Chemise / Blouse',          prix_piece:500,  prix_kilo:0,    img:'https://picsum.photos/id/355/300/200', cat:'Habillement' },
    { id:'p2',  nom:'Pantalon / Jupe',           prix_piece:700,  prix_kilo:0,    img:'https://picsum.photos/id/355/300/200', cat:'Habillement' },
    { id:'p3',  nom:'Costume complet 2 pieces',  prix_piece:2500, prix_kilo:0,    img:'https://picsum.photos/id/91/300/200',  cat:'Habillement' },
    { id:'p4',  nom:'Robe simple',               prix_piece:1000, prix_kilo:0,    img:'https://picsum.photos/id/355/300/200', cat:'Habillement' },
    { id:'p5',  nom:'Robe de soiree',            prix_piece:3500, prix_kilo:0,    img:'https://picsum.photos/id/355/300/200', cat:'Habillement' },
    { id:'p6',  nom:'Pagne (2 yards)',           prix_piece:800,  prix_kilo:0,    img:'https://picsum.photos/id/279/300/200', cat:'Habillement' },
    { id:'p7',  nom:'Manteau / Veste',           prix_piece:2000, prix_kilo:0,    img:'https://picsum.photos/id/91/300/200',  cat:'Habillement' },
    { id:'p8',  nom:'Linge de maison (kg)',      prix_piece:0,    prix_kilo:600,  img:'https://picsum.photos/id/279/300/200', cat:'Linge maison' },
    { id:'p9',  nom:'Nettoyage a sec (kg)',      prix_piece:0,    prix_kilo:1500, img:'https://picsum.photos/id/279/300/200', cat:'Sec' },
    { id:'p10', nom:'Couverture / Drap',         prix_piece:1500, prix_kilo:0,    img:'https://picsum.photos/id/279/300/200', cat:'Linge maison' },
    { id:'p11', nom:'Veste traditionnelle',      prix_piece:1800, prix_kilo:0,    img:'https://picsum.photos/id/91/300/200',  cat:'Habillement' },
    { id:'p12', nom:'Uniforme scolaire (piece)', prix_piece:600,  prix_kilo:0,    img:'https://picsum.photos/id/355/300/200', cat:'Habillement' },
  ];
}

// Depots pressing depuis localStorage
function getPressingDepots() {
  var saved = lsRead('sm_pressing_depots', null);
  if (saved && saved.length > 0) return saved;
  return [
    { id:'dep1', nom:'Depot Akwa',      adresse:'Rue du Gouvernement, Akwa, Douala',     tel:'+237 677 500 001', horaires:'07h-20h', livraison:true,  delai:'48h', img:'https://picsum.photos/id/279/400/200' },
    { id:'dep2', nom:'Depot Bonanjo',   adresse:'Avenue de Gaulle, Bonanjo, Douala',     tel:'+237 677 500 002', horaires:'08h-19h', livraison:true,  delai:'48h', img:'https://picsum.photos/id/279/400/200' },
    { id:'dep3', nom:'Depot Bastos',    adresse:'Quartier Bastos, Yaounde',              tel:'+237 677 500 003', horaires:'07h-20h', livraison:false, delai:'72h', img:'https://picsum.photos/id/279/400/200' },
    { id:'dep4', nom:'Depot Mvan',      adresse:'Carrefour Mvan, Yaounde',               tel:'+237 677 500 004', horaires:'08h-19h', livraison:true,  delai:'48h', img:'https://picsum.photos/id/279/400/200' },
  ];
}

function renderMktPressing() {
  var el = document.getElementById('mkt-press-content');
  if (!el) return;
  var tab = (document.getElementById('mkt-press-tab') || {}).value || 'tarifs';
  if (tab === 'tarifs') renderMktPressingTarifs();
  else renderMktPressingDepots();
}

function renderMktPressingTarifs() {
  var el = document.getElementById('mkt-press-content');
  if (!el) return;
  var catF = (document.getElementById('mkt-press-cat') || {}).value || '';
  var realTarifs = mktGetRealData('pressing','tarifs');
  var tarifs = (realTarifs || getPressingTarifs()).filter(function(t){ return !catF || t.cat === catF; });

  var html = '<div style="background:#f9fafb;border:1.5px solid #e5e7eb;border-radius:12px;padding:14px;margin-bottom:16px">'
    + '<div style="font-size:13px;font-weight:700;margin-bottom:12px">Calculateur de devis</div>'
    + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">'
    + '<select id="mkt-press-item" onchange="calcPress()" style="flex:2;min-width:180px;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px">'
    + '<option value="">Choisir un article...</option>'
    + tarifs.map(function(t){ return '<option value="' + t.prix_piece + '_' + t.prix_kilo + '">' + t.nom + '</option>'; }).join('')
    + '</select>'
    + '<input type="number" id="mkt-press-qte" placeholder="Qte / Poids (kg)" min="1" step="0.5" oninput="calcPress()" style="flex:1;min-width:120px;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px">'
    + '<div id="mkt-press-result" style="font-size:18px;font-weight:800;color:#007A3D;min-width:130px;text-align:right">— FCFA</div>'
    + '</div></div>';

  html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px">';
  tarifs.forEach(function(t) {
    var prixAff = t.prix_piece > 0 ? t.prix_piece.toLocaleString('fr-FR') + ' F/piece' : t.prix_kilo.toLocaleString('fr-FR') + ' F/kg';
    html += '<div style="background:#fff;border-radius:12px;overflow:hidden;border:1.5px solid #e5e7eb" onmouseover="mktHover(this,true)" onmouseout="mktHover(this,false)">';
    html += '<img src="' + (t.img||IMG.pressing) + '" style="width:100%;height:130px;object-fit:cover" onerror="imgErr(this)">';
    html += '<div style="padding:12px">';
    html += '<span style="background:#e0e7ff;color:#3730a3;font-size:10px;font-weight:700;padding:2px 7px;border-radius:20px">' + (t.cat||'Pressing') + '</span>';
    html += '<div style="font-weight:700;font-size:14px;margin:7px 0 6px">' + t.nom + '</div>';
    html += '<div style="font-size:18px;font-weight:800;color:#007A3D;margin-bottom:10px">' + prixAff + '</div>';
    html += '<button onclick="ouvrirDepotPressing(\'' + t.nom.replace(/'/g,'') + '\')" style="width:100%;background:#007A3D;color:#fff;border:none;padding:9px;border-radius:9px;font-size:12px;font-weight:700;cursor:pointer">Deposer cet article</button>';
    html += '</div></div>';
  });
  html += '</div>';
  el.innerHTML = html;
}

function calcPress() {
  var sel    = (document.getElementById('mkt-press-item') || {}).value || '';
  var qte    = parseFloat((document.getElementById('mkt-press-qte') || {}).value) || 0;
  var el     = document.getElementById('mkt-press-result');
  if (!el) return;
  if (!sel || !qte) { el.textContent = '— FCFA'; return; }
  var parts  = sel.split('_');
  var pp     = parseFloat(parts[0]) || 0;
  var pk     = parseFloat(parts[1]) || 0;
  var prix   = pp > 0 ? pp * qte : pk * qte;
  el.textContent = prix.toLocaleString('fr-FR') + ' FCFA';
}

function renderMktPressingDepots() {
  var el = document.getElementById('mkt-press-content');
  if (!el) return;
  var realDepots = mktGetRealData('pressing','depots');
  var depots = realDepots || getPressingDepots();
  var html = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px">';
  depots.forEach(function(d) {
    html += '<div style="background:#fff;border-radius:14px;overflow:hidden;border:1.5px solid #e5e7eb" onmouseover="mktHover(this,true)" onmouseout="mktHover(this,false)">';
    html += '<img src="' + (d.img||IMG.pressing) + '" style="width:100%;height:150px;object-fit:cover" onerror="imgErr(this)">';
    html += '<div style="padding:14px">';
    html += '<div style="font-weight:800;font-size:15px;margin-bottom:5px">' + d.nom + '</div>';
    html += '<div style="font-size:12px;color:#555;margin-bottom:4px">Adresse: ' + d.adresse + '</div>';
    html += '<div style="font-size:12px;color:#555;margin-bottom:4px">Horaires: ' + d.horaires + '</div>';
    html += '<div style="font-size:12px;margin-bottom:10px">';
    html += '<span style="background:' + (d.livraison?'#dcfce7':'#fee2e2') + ';color:' + (d.livraison?'#007A3D':'#CE1126') + ';font-size:11px;font-weight:700;padding:2px 8px;border-radius:20px">' + (d.livraison?'Livraison disponible':'Sur place uniquement') + '</span>';
    html += ' <span style="font-size:11px;color:#666">Delai: ' + d.delai + '</span>';
    html += '</div>';
    html += '<div style="display:flex;gap:7px">';
    html += '<a href="tel:' + d.tel + '" style="flex:1;background:#007A3D;color:#fff;padding:9px;border-radius:10px;text-decoration:none;font-size:12px;font-weight:700;text-align:center">Appeler</a>';
    html += '<a href="https://wa.me/' + d.tel.replace(/[\s+\-]/g,'') + '" target="_blank" style="flex:1;background:#25D366;color:#fff;padding:9px;border-radius:10px;text-decoration:none;font-size:12px;font-weight:700;text-align:center">WhatsApp</a>';
    html += '<button onclick="ouvrirDepotPressing(\'\',\'' + d.id + '\')" style="flex:1;background:#f0faf5;color:#007A3D;border:1.5px solid #007A3D;padding:9px;border-radius:10px;font-size:12px;font-weight:700;cursor:pointer">Deposer</button>';
    html += '</div></div></div>';
  });
  html += '</div>';
  el.innerHTML = html;
}

function ouvrirDepotPressing(articleNom, depotId) {
  var depots = getPressingDepots();
  document.getElementById('mkt-devis-titre').textContent = 'Nouveau depot de linge';
  document.getElementById('mkt-devis-produit').value = articleNom || 'Depot pressing';
  document.getElementById('mkt-devis-type').value = 'pressing_depot';
  var extra = document.getElementById('mkt-devis-extra');
  if (extra) {
    extra.innerHTML = '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Choisir le depot</label>'
      + '<select id="mkt-depot-id" style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px;margin-bottom:8px">'
      + depots.map(function(d){ return '<option value="' + d.id + '" ' + (depotId===d.id?'selected':'') + '>' + d.nom + ' — ' + d.adresse.split(',')[0] + '</option>'; }).join('')
      + '</select>'
      + '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Description des articles</label>'
      + '<textarea id="mkt-press-articles" rows="3" placeholder="Ex: 5 chemises, 2 pantalons, 1 costume..." style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px;box-sizing:border-box;resize:vertical"></textarea>'
      + '<label style="font-size:12px;font-weight:600;display:block;margin:8px 0 4px">Date de depot souhaitee</label>'
      + '<input type="date" id="mkt-press-date" style="width:100%;padding:9px;border:1.5px solid #d1d5db;border-radius:8px;font-size:13px">';
  }
  openMkt('mkt-modal-devis');
}

// ===============================================================
//  PONT DYNAMIQUE — Synchronisation Gerant → Marketplace
//  Ecoute localStorage pour mettre a jour la marketplace en temps reel
// ===============================================================

// Cles localStorage que le gerant utilise pour chaque module
var MKT_SYNC_KEYS = {
  'sm_mkt_data_updated': function(){ if(typeof initMarketplace==='function') initMarketplace(); },
  'sm_marketplace_data': function(){ if(typeof initMarketplace==='function') initMarketplace(); },
  'sm_coif_services':    function(){ if(document.getElementById('mkt-coiffure')) renderMktCoiffure(); },
  'sm_pressing':         function(){ if(document.getElementById('mkt-pressing')) renderMktPressing(); },
  'sm_auto':             function(){ if(document.getElementById('mkt-auto-content')) renderMktAutomobile(); },
  'sm_immo':             function(){ if(document.getElementById('mkt-immo-content')) renderMktImmobilier(); },
  'sm_energie_prods':    function(){ if(document.getElementById('mkt-energie-content')) renderMktEnergie(); },
  'sm_agri':             function(){ if(document.getElementById('mkt-agri-content')) renderMktAgriculture(); },
  'sm_log':              function(){ if(document.getElementById('mkt-log-content')) renderMktLogistique(); },
  'sm_sante_prods':      function(){ if(document.getElementById('mkt-sante-content')) renderMktSante(); },
  'sm_btp_prods':        function(){ if(document.getElementById('mkt-btp-content')) renderMktBTP(); },
  'sm_edu_prods':        function(){ if(document.getElementById('mkt-edu-content')) renderMktEducation(); },
};

// Ecouter les changements localStorage du gerant
window.addEventListener('storage', function(e) {
  if (e.key && MKT_SYNC_KEYS[e.key]) {
    // Petite pause pour laisser le write se finaliser
    setTimeout(MKT_SYNC_KEYS[e.key], 200);
  }
});

// Fonction de rafraichissement manuel complet (appelee apres ouverture marketplace)
function refreshMarketplace() {
  var tabActif = document.querySelector('.mkt-tab-btn.active');
  if (!tabActif) return;
  var tabId = tabActif.id.replace('tab-','');
  switchMktTab(tabId);
}
