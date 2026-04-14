// ═══════════════════════════════════════════════════════════════════
//  SuperMarché CM — marketplace-data.js
//  SYSTÈME COMPLET : Profil gérant + Vraies données marketplace
//  Upload photo, vrais services, vrais contacts, vraies images
// ═══════════════════════════════════════════════════════════════════

// ── Clé maîtresse de stockage ────────────────────────────────────
var MKT_DATA_KEY = 'sm_marketplace_data';

// ── Structure complète des données réelles ────────────────────────
// sm_marketplace_data = {
//   profil: { nom, prenom, tel, whatsapp, email, photo_base64, etablissement, ville, adresse, horaires },
//   coiffure:    { services:[{id,nom,prix,duree,cat,img_base64,desc}], galerie:[{img_base64,label}] },
//   automobile:  { services:[{id,nom,prix,duree,cat,img_base64,desc}], pieces:[{...}], garage:{nom,adresse,tel} },
//   pressing:    { tarifs:[{id,nom,prix_piece,prix_kilo,img_base64}], depots:[{nom,adresse,tel,horaires,livraison}] },
//   energie:     { produits:[{id,nom,prix,cat,img_base64,desc,stock}] },
//   sante:       { medecins:[{id,nom,spec,tel,tarif,horaires,img_base64}], pharmacie:[{...}] },
//   btp:         { produits:[{...}], artisans:[{id,nom,metier,tel,img_base64,tarif}] },
//   agriculture: { produits:[{...}] },
//   logistique:  { tarifs:[{...}], vehicules:[{...}] },
//   immobilier:  { biens:[{...}], agents:[{id,nom,tel,email,photo_base64,specialite}] },
//   restauration:{ restaurants:[{...}], menus:[{...}] },
//   menuiserie:  { realisations:[{...}] },
//   education:   { fournitures:[{...}], cours:[{...}], livres:[{...}] }
// }

function mktDataLoad() {
  try { return JSON.parse(localStorage.getItem(MKT_DATA_KEY) || '{}'); }
  catch(e) { return {}; }
}

function mktDataSave(data) {
  try {
    localStorage.setItem(MKT_DATA_KEY, JSON.stringify(data));
    // Notifier la marketplace (cross-tab)
    localStorage.setItem('sm_mkt_data_updated', Date.now().toString());
    setTimeout(function() { localStorage.removeItem('sm_mkt_data_updated'); }, 500);
    return true;
  } catch(e) {
    if (e.name === 'QuotaExceededError') {
      toast('Stockage plein — compressez vos images avant upload', 'error');
    }
    return false;
  }
}

function mktDataGet(section) {
  var d = mktDataLoad();
  return d[section] || {};
}

function mktDataSet(section, value) {
  var d = mktDataLoad();
  d[section] = value;
  return mktDataSave(d);
}

// ══════════════════════════════════════════════════════════════════
//  UPLOAD IMAGE — Convertit en base64 compact
// ══════════════════════════════════════════════════════════════════
function uploadImage(inputId, callback, maxW, maxH, quality) {
  maxW = maxW || 600; maxH = maxH || 600; quality = quality || 0.75;
  var input = document.getElementById(inputId);
  if (!input || !input.files || !input.files[0]) { callback(null); return; }
  var file = input.files[0];
  var reader = new FileReader();
  reader.onload = function(e) {
    var img = new Image();
    img.onload = function() {
      var canvas = document.createElement('canvas');
      var ratio = Math.min(maxW / img.width, maxH / img.height, 1);
      canvas.width  = Math.round(img.width  * ratio);
      canvas.height = Math.round(img.height * ratio);
      var ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      var b64 = canvas.toDataURL('image/jpeg', quality);
      callback(b64);
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

// Prévisualiser une image avant upload
function previewImage(inputId, previewId) {
  var input = document.getElementById(inputId);
  var preview = document.getElementById(previewId);
  if (!input || !preview || !input.files || !input.files[0]) return;
  var reader = new FileReader();
  reader.onload = function(e) { preview.src = e.target.result; preview.style.display = 'block'; };
  reader.readAsDataURL(input.files[0]);
}

// ══════════════════════════════════════════════════════════════════
//  PAGE "MON PROFIL MARKETPLACE" dans l'espace gérant
//  Accessible via goPage('marketplace-profil')
// ══════════════════════════════════════════════════════════════════
function initPageMarketplaceProfil() {
  var z = document.getElementById('mkt-profil-content');
  if (!z) return;
  var d = mktDataGet('profil');
  var user = (typeof currentUser !== 'undefined' && currentUser) ? currentUser : {};

  z.innerHTML = [
    '<div class="cd" style="margin-bottom:16px">',
      '<div class="ch"><div class="ct">Photo de profil</div></div>',
      '<div style="padding:16px;display:flex;gap:20px;align-items:flex-start;flex-wrap:wrap">',
        '<div style="text-align:center">',
          '<img id="prev-photo-profil" src="' + (d.photo_base64 || 'https://picsum.photos/id/1/120/120') + '"',
          ' style="width:120px;height:120px;border-radius:50%;object-fit:cover;border:3px solid #007A3D;display:block;margin:0 auto 10px">',
          '<label style="background:#007A3D;color:#fff;padding:8px 14px;border-radius:20px;font-size:12px;font-weight:700;cursor:pointer;display:inline-block">',
            'Choisir une photo',
            '<input type="file" id="inp-photo-profil" accept="image/*" style="display:none" onchange="previewImage(\'inp-photo-profil\',\'prev-photo-profil\')">',
          '</label>',
        '</div>',
        '<div style="flex:1;min-width:220px">',
          '<div style="font-size:12px;color:#666;margin-bottom:12px">Cette photo apparaitra dans votre profil public sur la Marketplace pour que les clients vous reconnaissent.</div>',
          '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Votre nom complet</label>',
          '<input type="text" id="mpr-nom" value="' + (d.nom || ((user.prenom||'') + ' ' + (user.nom||'')).trim()) + '" placeholder="Nom Prenom" style="width:100%;padding:9px;border:1.5px solid var(--br);border-radius:8px;font-size:13px;box-sizing:border-box;margin-bottom:10px">',
          '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Telephone (MTN/Orange)</label>',
          '<input type="tel" id="mpr-tel" value="' + (d.tel || user.tel || '') + '" placeholder="+237 6XX XX XX XX" style="width:100%;padding:9px;border:1.5px solid var(--br);border-radius:8px;font-size:13px;box-sizing:border-box;margin-bottom:10px">',
          '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">WhatsApp (si different)</label>',
          '<input type="tel" id="mpr-whatsapp" value="' + (d.whatsapp || d.tel || user.tel || '') + '" placeholder="+237 6XX XX XX XX" style="width:100%;padding:9px;border:1.5px solid var(--br);border-radius:8px;font-size:13px;box-sizing:border-box">',
        '</div>',
      '</div>',
    '</div>',
    '<div class="cd" style="margin-bottom:16px">',
      '<div class="ch"><div class="ct">Informations de votre etablissement</div></div>',
      '<div style="padding:16px;display:grid;grid-template-columns:1fr 1fr;gap:12px">',
        '<div>',
          '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Nom de l etablissement</label>',
          '<input type="text" id="mpr-etab" value="' + (d.etablissement || user.sm || '') + '" placeholder="Ex: Salon Prestige CM" style="width:100%;padding:9px;border:1.5px solid var(--br);border-radius:8px;font-size:13px;box-sizing:border-box">',
        '</div>',
        '<div>',
          '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Ville</label>',
          '<select id="mpr-ville" style="width:100%;padding:9px;border:1.5px solid var(--br);border-radius:8px;font-size:13px">',
            ['Douala','Yaounde','Bafoussam','Garoua','Maroua','Ngaoundere','Bertoua','Kribi','Limbe','Buea','Kumba'].map(function(v){
              return '<option value="' + v + '" ' + (d.ville===v?'selected':'') + '>' + v + '</option>';
            }).join(''),
          '</select>',
        '</div>',
        '<div style="grid-column:1/-1">',
          '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Adresse complete</label>',
          '<input type="text" id="mpr-adresse" value="' + (d.adresse || '') + '" placeholder="Quartier, rue, point de repere..." style="width:100%;padding:9px;border:1.5px solid var(--br);border-radius:8px;font-size:13px;box-sizing:border-box">',
        '</div>',
        '<div>',
          '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Horaires d ouverture</label>',
          '<input type="text" id="mpr-horaires" value="' + (d.horaires || '') + '" placeholder="Ex: Lun-Sam 08h-20h" style="width:100%;padding:9px;border:1.5px solid var(--br);border-radius:8px;font-size:13px;box-sizing:border-box">',
        '</div>',
        '<div>',
          '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Email professionnel</label>',
          '<input type="email" id="mpr-email" value="' + (d.email || user.email || '') + '" placeholder="contact@monservice.cm" style="width:100%;padding:9px;border:1.5px solid var(--br);border-radius:8px;font-size:13px;box-sizing:border-box">',
        '</div>',
        '<div style="grid-column:1/-1">',
          '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Description de votre activite (visible sur la Marketplace)</label>',
          '<textarea id="mpr-desc" rows="3" placeholder="Decrivez votre service, votre expertise, ce qui vous distingue..." style="width:100%;padding:9px;border:1.5px solid var(--br);border-radius:8px;font-size:13px;box-sizing:border-box;resize:vertical">' + (d.desc || '') + '</textarea>',
        '</div>',
      '</div>',
    '</div>',
    '<button onclick="sauvegarderProfilMarketplace()" style="width:100%;background:#007A3D;color:#fff;border:none;padding:14px;border-radius:12px;font-size:15px;font-weight:700;cursor:pointer">Enregistrer le profil public</button>',
  ].join('');
}

function sauvegarderProfilMarketplace() {
  var btn = document.querySelector('[onclick="sauvegarderProfilMarketplace()"]');
  if (btn) { btn.textContent = 'Enregistrement...'; btn.disabled = true; }

  var data = {
    nom:          (document.getElementById('mpr-nom')      ||{}).value || '',
    tel:          (document.getElementById('mpr-tel')      ||{}).value || '',
    whatsapp:     (document.getElementById('mpr-whatsapp') ||{}).value || '',
    etablissement:(document.getElementById('mpr-etab')     ||{}).value || '',
    ville:        (document.getElementById('mpr-ville')    ||{}).value || '',
    adresse:      (document.getElementById('mpr-adresse')  ||{}).value || '',
    horaires:     (document.getElementById('mpr-horaires') ||{}).value || '',
    email:        (document.getElementById('mpr-email')    ||{}).value || '',
    desc:         (document.getElementById('mpr-desc')     ||{}).value || '',
    photo_base64: (document.getElementById('prev-photo-profil')||{}).src || '',
  };

  // Upload photo si nouvelle photo choisie
  var inp = document.getElementById('inp-photo-profil');
  if (inp && inp.files && inp.files[0]) {
    uploadImage('inp-photo-profil', function(b64) {
      if (b64) data.photo_base64 = b64;
      var ok = mktDataSet('profil', data);
      if (btn) { btn.textContent = 'Enregistrer le profil public'; btn.disabled = false; }
      toast(ok ? 'Profil public mis a jour !' : 'Erreur de sauvegarde', ok ? 'success' : 'error');
    }, 300, 300, 0.80);
  } else {
    var ok = mktDataSet('profil', data);
    if (btn) { btn.textContent = 'Enregistrer le profil public'; btn.disabled = false; }
    toast(ok ? 'Profil public mis a jour !' : 'Erreur de sauvegarde', ok ? 'success' : 'error');
  }
}

// ══════════════════════════════════════════════════════════════════
//  GESTIONNAIRE UNIVERSEL DE SERVICES
//  Une seule interface pour ajouter/modifier/supprimer dans tous les modules
// ══════════════════════════════════════════════════════════════════

var MKT_MODULE_ACTIF = null;

var MKT_MODULES_CONFIG = {
  coiffure: {
    label: 'Salon de Coiffure',
    sectionKey: 'coiffure',
    itemsKey: 'services',
    fields: [
      { id:'svc-nom',    label:'Nom du service',     type:'text',   placeholder:'Ex: Tresses collees', required:true },
      { id:'svc-cat',    label:'Categorie',          type:'select', options:['Tressage','Tissage','Defrisage','Couleur','Soin','Coupe','Locks','Ongles','Forfait','Abonnement'], required:true },
      { id:'svc-genre',  label:'Pour qui',           type:'select', options:['femme','homme','tous'] },
      { id:'svc-prix',   label:'Prix (FCFA)',         type:'number', placeholder:'3500', required:true },
      { id:'svc-duree',  label:'Duree (min)',         type:'number', placeholder:'120' },
      { id:'svc-tel',    label:'Telephone contact',  type:'tel',    placeholder:'+237 6XX XX XX XX' },
      { id:'svc-desc',   label:'Description',        type:'text',   placeholder:'Decrivez le service...' },
      { id:'svc-img',    label:'Photo du service',   type:'image',  previewId:'prev-svc-img' },
    ]
  },
  automobile: {
    label: 'Garage Automobile',
    sectionKey: 'automobile',
    itemsKey: 'services',
    fields: [
      { id:'svc-nom',   label:'Nom du service',    type:'text',   placeholder:'Ex: Vidange moteur', required:true },
      { id:'svc-cat',   label:'Categorie',         type:'select', options:['Entretien','Freinage','Moteur','Diagnostic','Lavage','Pneus','Electrique','Carrosserie'], required:true },
      { id:'svc-prix',  label:'Prix (FCFA)',        type:'number', placeholder:'15000', required:true },
      { id:'svc-duree', label:'Duree estimee (min)',type:'number', placeholder:'60' },
      { id:'svc-tel',   label:'Telephone garage',  type:'tel',    placeholder:'+237 6XX XX XX XX' },
      { id:'svc-desc',  label:'Description',       type:'text',   placeholder:'Details du service...' },
      { id:'svc-img',   label:'Photo',             type:'image',  previewId:'prev-svc-img' },
    ]
  },
  automobile_pieces: {
    label: 'Pieces & Accessoires Auto',
    sectionKey: 'automobile',
    itemsKey: 'pieces',
    fields: [
      { id:'svc-nom',   label:'Nom de la piece',   type:'text',   placeholder:'Ex: Filtre a huile', required:true },
      { id:'svc-cat',   label:'Categorie',         type:'select', options:['Filtres','Lubrifiants','Freinage','Allumage','Electrique','Suspension','Pneus','Accessoires'], required:true },
      { id:'svc-prix',  label:'Prix (FCFA)',        type:'number', placeholder:'5000', required:true },
      { id:'svc-stock', label:'Stock disponible',  type:'number', placeholder:'20' },
      { id:'svc-tel',   label:'Telephone',         type:'tel',    placeholder:'+237 6XX XX XX XX' },
      { id:'svc-desc',  label:'Description',       type:'text',   placeholder:'Reference, marque...' },
      { id:'svc-img',   label:'Photo de la piece', type:'image',  previewId:'prev-svc-img' },
    ]
  },
  pressing: {
    label: 'Pressing & Blanchisserie',
    sectionKey: 'pressing',
    itemsKey: 'tarifs',
    fields: [
      { id:'svc-nom',   label:'Article',           type:'text',   placeholder:'Ex: Chemise homme', required:true },
      { id:'svc-cat',   label:'Categorie',         type:'select', options:['Habillement','Linge maison','Nettoyage sec','Teinture','Broderie'] },
      { id:'svc-prix1', label:'Prix par piece (FCFA)', type:'number', placeholder:'500' },
      { id:'svc-prix2', label:'Prix par kilo (FCFA)', type:'number', placeholder:'0' },
      { id:'svc-tel',   label:'Telephone',         type:'tel',    placeholder:'+237 6XX XX XX XX' },
      { id:'svc-img',   label:'Photo',             type:'image',  previewId:'prev-svc-img' },
    ]
  },
  pressing_depot: {
    label: 'Point de Depot Pressing',
    sectionKey: 'pressing',
    itemsKey: 'depots',
    fields: [
      { id:'svc-nom',      label:'Nom du depot',      type:'text', placeholder:'Ex: Depot Akwa', required:true },
      { id:'svc-adresse',  label:'Adresse complete',  type:'text', placeholder:'Quartier, rue, repere...', required:true },
      { id:'svc-tel',      label:'Telephone',         type:'tel',  placeholder:'+237 6XX XX XX XX', required:true },
      { id:'svc-horaires', label:'Horaires',          type:'text', placeholder:'Ex: Lun-Sam 07h-20h' },
      { id:'svc-livraison',label:'Livraison a domicile', type:'select', options:['Oui','Non'] },
      { id:'svc-delai',    label:'Delai de traitement', type:'text', placeholder:'Ex: 48h' },
      { id:'svc-img',      label:'Photo du depot',    type:'image', previewId:'prev-svc-img' },
    ]
  },
  energie: {
    label: 'Energie Solaire',
    sectionKey: 'energie',
    itemsKey: 'produits',
    fields: [
      { id:'svc-nom',   label:'Nom du produit',    type:'text',   placeholder:'Ex: Panneau solaire 200W', required:true },
      { id:'svc-cat',   label:'Categorie',         type:'select', options:['Solaire','Kit','Batterie','Onduleur','Groupe','Accessoire','LED'] },
      { id:'svc-prix',  label:'Prix (FCFA)',        type:'number', placeholder:'120000', required:true },
      { id:'svc-stock', label:'Stock',             type:'number', placeholder:'10' },
      { id:'svc-tel',   label:'Telephone contact', type:'tel',    placeholder:'+237 6XX XX XX XX' },
      { id:'svc-desc',  label:'Description',       type:'text',   placeholder:'Specifications techniques...' },
      { id:'svc-img',   label:'Photo du produit',  type:'image',  previewId:'prev-svc-img' },
    ]
  },
  sante_medecin: {
    label: 'Medecin',
    sectionKey: 'sante',
    itemsKey: 'medecins',
    fields: [
      { id:'svc-nom',       label:'Nom du medecin',    type:'text',   placeholder:'Dr. NOM Prenom', required:true },
      { id:'svc-cat',       label:'Specialite',        type:'select', options:['Medecine generale','Pediatrie','Gynecologie','Cardiologie','Ophtalmologie','Dermatologie','Orthopedie','ORL','Psychiatrie','Dentiste'], required:true },
      { id:'svc-tel',       label:'Telephone',         type:'tel',    placeholder:'+237 6XX XX XX XX', required:true },
      { id:'svc-prix',      label:'Tarif consultation (FCFA)', type:'number', placeholder:'5000' },
      { id:'svc-horaires',  label:'Horaires',          type:'text',   placeholder:'Lun-Ven 08h-17h' },
      { id:'svc-adresse',   label:'Adresse cabinet',   type:'text',   placeholder:'Quartier, ville' },
      { id:'svc-teleconsult',label:'Teleconsultation', type:'select', options:['Oui','Non'] },
      { id:'svc-img',       label:'Photo du medecin',  type:'image',  previewId:'prev-svc-img' },
    ]
  },
  sante_pharmacie: {
    label: 'Produit Pharmacie',
    sectionKey: 'sante',
    itemsKey: 'pharmacie',
    fields: [
      { id:'svc-nom',  label:'Nom du produit',        type:'text',   placeholder:'Ex: Paracetamol 500mg', required:true },
      { id:'svc-cat',  label:'Categorie',             type:'select', options:['Medicaments','Antibiotiques','Antipaludeens','Materiel','Protection','Complements','Hygiene','Diagnostic'] },
      { id:'svc-prix', label:'Prix (FCFA)',            type:'number', placeholder:'500', required:true },
      { id:'svc-stock',label:'Stock',                 type:'number', placeholder:'100' },
      { id:'svc-ordonnance', label:'Sur ordonnance', type:'select', options:['Non','Oui'] },
      { id:'svc-tel',  label:'Telephone pharmacie',   type:'tel',    placeholder:'+237 6XX XX XX XX' },
      { id:'svc-img',  label:'Photo du produit',      type:'image',  previewId:'prev-svc-img' },
    ]
  },
  btp_materiau: {
    label: 'Materiau BTP',
    sectionKey: 'btp',
    itemsKey: 'produits',
    fields: [
      { id:'svc-nom',   label:'Nom du materiau',     type:'text',   placeholder:'Ex: Ciment CPA 50kg', required:true },
      { id:'svc-cat',   label:'Categorie',           type:'select', options:['Gros oeuvre','Ferraillage','Maconnerie','Carrelage','Peinture','Toiture','Plomberie','Electricite'] },
      { id:'svc-prix',  label:'Prix unitaire (FCFA)',type:'number', placeholder:'6500', required:true },
      { id:'svc-stock', label:'Stock disponible',    type:'number', placeholder:'200' },
      { id:'svc-unite', label:'Unite de vente',      type:'text',   placeholder:'sac / m2 / barre...' },
      { id:'svc-tel',   label:'Telephone',           type:'tel',    placeholder:'+237 6XX XX XX XX' },
      { id:'svc-img',   label:'Photo',               type:'image',  previewId:'prev-svc-img' },
    ]
  },
  btp_artisan: {
    label: 'Artisan BTP',
    sectionKey: 'btp',
    itemsKey: 'artisans',
    fields: [
      { id:'svc-nom',     label:'Nom / Entreprise',   type:'text', placeholder:'Ex: MBAYE Construction', required:true },
      { id:'svc-cat',     label:'Metier',             type:'select', options:['Macon','Carreleur','Peintre','Plombier','Electricien','Menuisier','Charpentier','Couvreur'], required:true },
      { id:'svc-tel',     label:'Telephone',          type:'tel',  placeholder:'+237 6XX XX XX XX', required:true },
      { id:'svc-ville',   label:'Ville',              type:'select', options:['Douala','Yaounde','Bafoussam','Garoua','Kribi','Limbe'] },
      { id:'svc-tarif',   label:'Tarif indicatif',    type:'text', placeholder:'Ex: Sur devis / 5000 F/m2' },
      { id:'svc-specialite', label:'Specialite',      type:'text', placeholder:'Ex: Maconnerie, fondations' },
      { id:'svc-img',     label:'Photo',              type:'image', previewId:'prev-svc-img' },
    ]
  },
  agriculture: {
    label: 'Produit Agricole',
    sectionKey: 'agriculture',
    itemsKey: 'produits',
    fields: [
      { id:'svc-nom',   label:'Nom du produit',    type:'text',   placeholder:'Ex: Semences mais 5kg', required:true },
      { id:'svc-cat',   label:'Categorie',         type:'select', options:['Semences','Engrais','Pesticides','Outillage','Elevage','Animaux','Protection','Analyse'] },
      { id:'svc-prix',  label:'Prix (FCFA)',        type:'number', placeholder:'8500', required:true },
      { id:'svc-stock', label:'Stock',             type:'number', placeholder:'50' },
      { id:'svc-unite', label:'Unite',             type:'text',   placeholder:'sac / sachet / piece...' },
      { id:'svc-tel',   label:'Telephone',         type:'tel',    placeholder:'+237 6XX XX XX XX' },
      { id:'svc-desc',  label:'Description',       type:'text',   placeholder:'Caracteristiques...' },
      { id:'svc-img',   label:'Photo du produit',  type:'image',  previewId:'prev-svc-img' },
    ]
  },
  immobilier_bien: {
    label: 'Bien Immobilier',
    sectionKey: 'immobilier',
    itemsKey: 'biens',
    fields: [
      { id:'svc-nom',      label:'Titre de l annonce',  type:'text',   placeholder:'Ex: Appart F3 meuble Akwa', required:true },
      { id:'svc-cat',      label:'Type de bien',        type:'select', options:['Appartement','Maison','Villa','Bureau','Terrain','Hotel','Resort'] },
      { id:'svc-type',     label:'Type de transaction', type:'select', options:['Location','Vente','Hotel'] },
      { id:'svc-prix',     label:'Prix (FCFA)',          type:'number', placeholder:'150000', required:true },
      { id:'svc-periode',  label:'Periode (si location)',type:'select', options:['mois','nuit',''] },
      { id:'svc-superficie',label:'Superficie (m2)',    type:'number', placeholder:'80' },
      { id:'svc-chambres', label:'Nombre de chambres',  type:'number', placeholder:'2' },
      { id:'svc-adresse',  label:'Quartier / Adresse',  type:'text',   placeholder:'Quartier Akwa, Douala' },
      { id:'svc-tel',      label:'Telephone contact',   type:'tel',    placeholder:'+237 6XX XX XX XX', required:true },
      { id:'svc-desc',     label:'Description',         type:'text',   placeholder:'Equipements, avantages...' },
      { id:'svc-img',      label:'Photo principale',    type:'image',  previewId:'prev-svc-img' },
    ]
  },
  immobilier_agent: {
    label: 'Agent Immobilier',
    sectionKey: 'immobilier',
    itemsKey: 'agents',
    fields: [
      { id:'svc-nom',       label:'Nom complet',        type:'text', placeholder:'Ex: Jean-Pierre MBARGA', required:true },
      { id:'svc-tel',       label:'Telephone',          type:'tel',  placeholder:'+237 6XX XX XX XX', required:true },
      { id:'svc-email',     label:'Email',              type:'text', placeholder:'agent@immo.cm' },
      { id:'svc-ville',     label:'Ville principale',   type:'select', options:['Douala','Yaounde','Bafoussam','Garoua','Kribi'] },
      { id:'svc-specialite',label:'Specialite',         type:'text', placeholder:'Ex: Location & Vente Douala' },
      { id:'svc-commission',label:'Commission (%)',      type:'number', placeholder:'5' },
      { id:'svc-img',       label:'Photo de profil',    type:'image', previewId:'prev-svc-img' },
    ]
  },
  logistique_tarif: {
    label: 'Tarif Colis',
    sectionKey: 'logistique',
    itemsKey: 'tarifs',
    fields: [
      { id:'svc-nom',    label:'Trajet',              type:'text',   placeholder:'Ex: Douala - Yaounde', required:true },
      { id:'svc-prix',   label:'Prix par kg (FCFA)', type:'number', placeholder:'500', required:true },
      { id:'svc-prix2',  label:'Tarif minimum (FCFA)',type:'number', placeholder:'2500' },
      { id:'svc-delai',  label:'Delai de livraison', type:'text',   placeholder:'Ex: 4-6h' },
      { id:'svc-distance',label:'Distance (km)',      type:'text',   placeholder:'250 km' },
      { id:'svc-tel',    label:'Telephone',           type:'tel',    placeholder:'+237 6XX XX XX XX', required:true },
      { id:'svc-img',    label:'Photo',               type:'image',  previewId:'prev-svc-img' },
    ]
  },
  restauration: {
    label: 'Restaurant',
    sectionKey: 'restauration',
    itemsKey: 'restaurants',
    fields: [
      { id:'svc-nom',       label:'Nom du restaurant', type:'text',   placeholder:'Ex: Maquis Chez Mama', required:true },
      { id:'svc-cat',       label:'Type',              type:'select', options:['Maquis','Fast Food','Restaurant','Boulangerie','Snack','Bar'] },
      { id:'svc-tel',       label:'Telephone',         type:'tel',    placeholder:'+237 6XX XX XX XX', required:true },
      { id:'svc-adresse',   label:'Quartier / Ville',  type:'text',   placeholder:'Bepanda, Douala' },
      { id:'svc-horaires',  label:'Horaires',          type:'text',   placeholder:'07h-23h' },
      { id:'svc-specialite',label:'Specialites',       type:'text',   placeholder:'Ndole, Poulet DG...' },
      { id:'svc-livraison', label:'Livraison disponible', type:'select', options:['Oui','Non'] },
      { id:'svc-frais',     label:'Frais livraison (FCFA)', type:'number', placeholder:'500' },
      { id:'svc-img',       label:'Photo du restaurant', type:'image', previewId:'prev-svc-img' },
    ]
  },
  menuiserie: {
    label: 'Realisation Menuiserie',
    sectionKey: 'menuiserie',
    itemsKey: 'realisations',
    fields: [
      { id:'svc-nom',    label:'Titre de la realisation', type:'text',   placeholder:'Ex: Lit 2 places sculpte', required:true },
      { id:'svc-cat',    label:'Categorie',               type:'select', options:['Chambres','Salons','Cuisines','Bureaux','Portes','Salles a manger','Dressing','Divers'] },
      { id:'svc-matiere',label:'Matiere principale',      type:'select', options:['Frake','Sapelli','Acajou','Iroko','Wenge','Frene','MDF','Pin'] },
      { id:'svc-prix',   label:'Prix indicatif (FCFA)',   type:'number', placeholder:'180000' },
      { id:'svc-duree',  label:'Delai de fabrication',    type:'text',   placeholder:'Ex: 7-10 jours' },
      { id:'svc-tel',    label:'Telephone contact',       type:'tel',    placeholder:'+237 6XX XX XX XX', required:true },
      { id:'svc-desc',   label:'Description',             type:'text',   placeholder:'Dimensions, finitions...' },
      { id:'svc-img',    label:'Photo de la realisation', type:'image',  previewId:'prev-svc-img' },
    ]
  },
  education_cours: {
    label: 'Cours Particulier',
    sectionKey: 'education',
    itemsKey: 'cours',
    fields: [
      { id:'svc-nom',       label:'Matiere',             type:'text',   placeholder:'Ex: Mathematiques', required:true },
      { id:'svc-enseignant',label:'Nom du professeur',   type:'text',   placeholder:'Prof. NOM Prenom' },
      { id:'svc-tel',       label:'Telephone',           type:'tel',    placeholder:'+237 6XX XX XX XX', required:true },
      { id:'svc-prix',      label:'Tarif / heure (FCFA)',type:'number', placeholder:'3000', required:true },
      { id:'svc-niveaux',   label:'Niveaux couverts',    type:'text',   placeholder:'Ex: 6e - Terminale' },
      { id:'svc-modes',     label:'Mode (separer par ,)',type:'text',   placeholder:'Domicile, En ligne' },
      { id:'svc-desc',      label:'Description',         type:'text',   placeholder:'Points abordes, methode...' },
      { id:'svc-img',       label:'Photo',               type:'image',  previewId:'prev-svc-img' },
    ]
  },
};

// ══════════════════════════════════════════════════════════════════
//  FORMULAIRE D'AJOUT UNIVERSEL
// ══════════════════════════════════════════════════════════════════
function ouvrirFormulaireAjout(moduleId) {
  var config = MKT_MODULES_CONFIG[moduleId];
  if (!config) { toast('Module inconnu: ' + moduleId, 'error'); return; }
  MKT_MODULE_ACTIF = moduleId;

  var modal = document.getElementById('m-mkt-data-ajout');
  if (!modal) return;

  document.getElementById('mkt-data-titre').textContent = 'Ajouter : ' + config.label;
  document.getElementById('mkt-data-module').value = moduleId;

  var formEl = document.getElementById('mkt-data-form');
  formEl.innerHTML = config.fields.map(function(f) {
    var html = '<div style="margin-bottom:12px">';
    html += '<label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">' + f.label + (f.required?' *':'') + '</label>';
    if (f.type === 'select') {
      html += '<select id="' + f.id + '" style="width:100%;padding:9px;border:1.5px solid var(--br);border-radius:8px;font-size:13px">';
      html += f.options.map(function(o){ return '<option value="' + o + '">' + o + '</option>'; }).join('');
      html += '</select>';
    } else if (f.type === 'image') {
      html += '<div style="display:flex;gap:12px;align-items:center">';
      html += '<img id="' + f.previewId + '" src="" style="width:70px;height:70px;border-radius:8px;object-fit:cover;border:1.5px solid var(--br);display:none">';
      html += '<label style="background:#f0faf5;color:#007A3D;border:1.5px solid #007A3D;padding:8px 14px;border-radius:20px;font-size:12px;font-weight:700;cursor:pointer">';
      html += 'Choisir une image';
      html += '<input type="file" id="' + f.id + '" accept="image/*" style="display:none" onchange="previewImage(\'' + f.id + '\',\'' + f.previewId + '\')">';
      html += '</label>';
      html += '<div style="font-size:11px;color:#999">JPG, PNG — Max 2MB</div>';
      html += '</div>';
    } else {
      html += '<input type="' + (f.type==='text'?'text':f.type) + '" id="' + f.id + '" placeholder="' + (f.placeholder||'') + '"';
      html += ' style="width:100%;padding:9px;border:1.5px solid var(--br);border-radius:8px;font-size:13px;box-sizing:border-box">';
    }
    html += '</div>';
    return html;
  }).join('');

  openM('m-mkt-data-ajout');
}

function sauvegarderItemMarketplace() {
  var moduleId = (document.getElementById('mkt-data-module')||{}).value;
  var config   = MKT_MODULES_CONFIG[moduleId];
  if (!config) return;

  // Valider les champs requis
  var missing = [];
  config.fields.filter(function(f){ return f.required; }).forEach(function(f) {
    if (f.type === 'image') return;
    var el = document.getElementById(f.id);
    if (!el || !el.value.trim()) missing.push(f.label);
  });
  if (missing.length > 0) { toast('Champs requis: ' + missing.join(', '), 'warning'); return; }

  // Construire l'item
  var item = { id: moduleId + '_' + Date.now() };
  config.fields.forEach(function(f) {
    if (f.type === 'image') return;
    var el = document.getElementById(f.id);
    var val = el ? el.value.trim() : '';
    // Mapper les ids des champs aux propriétés de l'item
    var prop = f.id.replace('svc-','');
    if (prop === 'prix1') prop = 'prix_piece';
    if (prop === 'prix2') { prop = 'prix_kilo'; }
    if (prop === 'cat') {
      // Certains modules utilisent cat, d'autres spec, metier, type...
      if (moduleId === 'sante_medecin') prop = 'spec';
      else if (moduleId === 'btp_artisan') prop = 'metier';
    }
    item[prop] = val;
    if (f.type === 'number') item[prop] = parseFloat(val) || 0;
  });

  // Photo à uploader
  var imgField = config.fields.find(function(f){ return f.type === 'image'; });
  if (imgField) {
    var inp = document.getElementById(imgField.id);
    if (inp && inp.files && inp.files[0]) {
      uploadImage(imgField.id, function(b64) {
        item.img_base64 = b64;
        _saveItemToStorage(config, item);
      }, 600, 400, 0.75);
      return; // Attendre l'upload
    }
  }
  _saveItemToStorage(config, item);
}

function _saveItemToStorage(config, item) {
  var section = mktDataGet(config.sectionKey) || {};
  if (!section[config.itemsKey]) section[config.itemsKey] = [];
  section[config.itemsKey].push(item);
  var ok = mktDataSet(config.sectionKey, section);
  if (ok) {
    closeM('m-mkt-data-ajout');
    toast('Ajoute avec succes dans la Marketplace !', 'success');
    renderListeItemsModule(config.sectionKey, config.itemsKey);
  } else {
    toast('Erreur de sauvegarde', 'error');
  }
}

// Supprimer un item
function supprimerItemMarketplace(sectionKey, itemsKey, itemId) {
  if (!confirm('Supprimer cet element de la Marketplace ?')) return;
  var section = mktDataGet(sectionKey) || {};
  if (!section[itemsKey]) return;
  section[itemsKey] = section[itemsKey].filter(function(i){ return i.id !== itemId; });
  mktDataSet(sectionKey, section);
  renderListeItemsModule(sectionKey, itemsKey);
  toast('Element supprime', 'success');
}

// ══════════════════════════════════════════════════════════════════
//  PAGE GESTION MARKETPLACE dans l'espace gérant
//  Affiche les données réelles par module + bouton "Ajouter"
// ══════════════════════════════════════════════════════════════════
function initPageGestionMarketplace() {
  var z = document.getElementById('gestion-mkt-content');
  if (!z) return;

  var modules = [
    { id:'coiffure',          label:'Salon de Coiffure',    svc:'coiffure',    key:'services',     btnId:'coiffure',          btnLabel:'Ajouter un service' },
    { id:'automobile',        label:'Garage — Services',    svc:'automobile',  key:'services',     btnId:'automobile',        btnLabel:'Ajouter un service' },
    { id:'automobile-pieces', label:'Garage — Pieces',      svc:'automobile',  key:'pieces',       btnId:'automobile_pieces', btnLabel:'Ajouter une piece' },
    { id:'pressing',          label:'Pressing — Tarifs',    svc:'pressing',    key:'tarifs',       btnId:'pressing',          btnLabel:'Ajouter un tarif' },
    { id:'pressing-depot',    label:'Pressing — Depots',    svc:'pressing',    key:'depots',       btnId:'pressing_depot',    btnLabel:'Ajouter un depot' },
    { id:'energie',           label:'Energie Solaire',      svc:'energie',     key:'produits',     btnId:'energie',           btnLabel:'Ajouter un produit' },
    { id:'sante-medecin',     label:'Sante — Medecins',     svc:'sante',       key:'medecins',     btnId:'sante_medecin',     btnLabel:'Ajouter un medecin' },
    { id:'sante-pharma',      label:'Sante — Pharmacie',    svc:'sante',       key:'pharmacie',    btnId:'sante_pharmacie',   btnLabel:'Ajouter un produit' },
    { id:'btp-mat',           label:'BTP — Materiaux',      svc:'btp',         key:'produits',     btnId:'btp_materiau',      btnLabel:'Ajouter un materiau' },
    { id:'btp-art',           label:'BTP — Artisans',       svc:'btp',         key:'artisans',     btnId:'btp_artisan',       btnLabel:'Ajouter un artisan' },
    { id:'agriculture',       label:'Agriculture',          svc:'agriculture', key:'produits',     btnId:'agriculture',       btnLabel:'Ajouter un produit' },
    { id:'immobilier-bien',   label:'Immobilier — Biens',   svc:'immobilier',  key:'biens',        btnId:'immobilier_bien',   btnLabel:'Ajouter un bien' },
    { id:'immobilier-agent',  label:'Immobilier — Agents',  svc:'immobilier',  key:'agents',       btnId:'immobilier_agent',  btnLabel:'Ajouter un agent' },
    { id:'logistique',        label:'Logistique — Tarifs',  svc:'logistique',  key:'tarifs',       btnId:'logistique_tarif',  btnLabel:'Ajouter un tarif' },
    { id:'restauration',      label:'Restauration',         svc:'restauration',key:'restaurants',  btnId:'restauration',      btnLabel:'Ajouter un restaurant' },
    { id:'menuiserie',        label:'Menuiserie',           svc:'menuiserie',  key:'realisations', btnId:'menuiserie',        btnLabel:'Ajouter une realisation' },
    { id:'education-cours',   label:'Education — Cours',    svc:'education',   key:'cours',        btnId:'education_cours',   btnLabel:'Ajouter un cours' },
  ];

  z.innerHTML = modules.map(function(m) {
    var items = (mktDataGet(m.svc)[m.key] || []);
    return '<div class="cd" style="margin-bottom:14px" id="gm-block-' + m.id + '">'
      + '<div class="ch">'
      + '<div class="ct">' + m.label + ' <span style="background:#007A3D;color:#fff;font-size:11px;padding:2px 8px;border-radius:20px;margin-left:6px">' + items.length + '</span></div>'
      + '<button onclick="ouvrirFormulaireAjout(\'' + m.btnId + '\')" class="btn bp bsm">' + m.btnLabel + '</button>'
      + '</div>'
      + '<div id="gm-list-' + m.id + '" style="padding:12px">'
      + _renderMiniListe(items, m.svc, m.key)
      + '</div>'
      + '</div>';
  }).join('');
}

function _renderMiniListe(items, svc, key) {
  if (!items || items.length === 0) {
    return '<div style="text-align:center;color:#999;font-size:13px;padding:16px">Aucun element — Cliquez sur Ajouter pour commencer</div>';
  }
  return '<div style="display:flex;flex-direction:column;gap:8px">'
    + items.map(function(item) {
        var imgSrc = item.img_base64 || item.img || item.photo_base64 || '';
        var nom = item.nom || item.titre || item.trajet || item.nom_resto || 'Element';
        var prix = item.prix ? item.prix.toLocaleString('fr-FR') + ' FCFA' : (item.prix_piece ? item.prix_piece.toLocaleString('fr-FR') + ' F/pce' : '');
        var tel = item.tel || item.telephone || '';
        return '<div style="display:flex;align-items:center;gap:10px;padding:8px;background:#f9fafb;border-radius:8px">'
          + (imgSrc ? '<img src="' + imgSrc + '" style="width:48px;height:48px;border-radius:6px;object-fit:cover;flex-shrink:0">' : '<div style="width:48px;height:48px;border-radius:6px;background:#e5e7eb;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0">+</div>')
          + '<div style="flex:1;min-width:0">'
          + '<div style="font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + nom + '</div>'
          + '<div style="font-size:11px;color:#666">' + (prix ? prix + (tel ? ' · ' : '') : '') + tel + '</div>'
          + '</div>'
          + '<button onclick="supprimerItemMarketplace(\'' + svc + '\',\'' + key + '\',\'' + item.id + '\')" style="background:#fee2e2;color:#CE1126;border:none;padding:6px 10px;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;flex-shrink:0">Suppr.</button>'
          + '</div>';
      }).join('')
    + '</div>';
}

function renderListeItemsModule(svcKey, itemsKey) {
  // Trouver le bon bloc à rafraîchir
  var items = (mktDataGet(svcKey)[itemsKey] || []);
  // Chercher dans tous les blocs
  var allBlocks = document.querySelectorAll('[id^="gm-list-"]');
  // Mettre à jour en réinitialisant la page
  if (typeof initPageGestionMarketplace === 'function') initPageGestionMarketplace();
}
