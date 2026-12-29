import assets from './catalog.js';
import { mountViewer } from './viewer.js';
const icons={
 bag:'<path d="M4 8h16l-1 13H5L4 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/>',
 pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
 left:'<path d="m15 6-6 6 6 6"/>',right:'<path d="m9 6 6 6-6 6"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
 rotate:'<path d="M20 8a9 9 0 1 0 1 8M20 3v5h-5"/>',
 eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 truck:'<path d="M2 5h13v12H2zM15 9h4l3 4v4h-7"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>'
};
const icon=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${icons[n]||''}</svg>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(n/100);
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
let cart=read('hut-cart',[]), profile=read('hut-profile',{}), delivery=read('hut-delivery',{mode:'Livraison',address:''});
let sceneState={},promo=read('hut-promo',false),heroViewer;
let filter='Toutes', slide=0, menuOpen=false, toastTimer, sceneCleanup=()=>{}, config={id:0,crust:1,size:'M',extras:[]}, editing=-1;
const crusts=['Hand Tossed','Original Pan®',"Thin ’N Crispy®"];
const extras=['Pepperoni','Champignons','Poivrons','Fromage'];
const persist=()=>{localStorage.setItem('hut-promo',JSON.stringify(promo));localStorage.setItem('hut-cart',JSON.stringify(cart));localStorage.setItem('hut-profile',JSON.stringify(profile));localStorage.setItem('hut-delivery',JSON.stringify(delivery))};
const itemPrice=o=>Math.round((assets[o.id].price+(o.size==='L'?350:o.size==='S'?-250:0)+(o.crust===1?100:0)+o.extras.length*100)*(promo&&o.id<3?.9:1));
const key=o=>[o.id,o.crust,o.size,[...o.extras].sort().join(',')].join('|');
const count=()=>cart.reduce((n,o)=>n+o.qty,0);
const subtotal=()=>cart.reduce((n,o)=>n+itemPrice(o)*o.qty,0);
const route=()=>location.hash.slice(1)||'/';
function toast(msg,link=false){let el=document.querySelector('#toast');el.innerHTML=esc(msg)+(link?' · <a href="#/panier">Voir le panier</a>':'');el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3500)}
function header(){
 let r=route();
 document.querySelector('#header').innerHTML=`<div class="wrap nav"><a class="brand" href="#/" aria-label="Pizza Hut, accueil"><img src="/assets/logo.svg" alt="Pizza Hut"></a>
 <nav class="navlinks" aria-label="Navigation principale">
 ${[['/','Accueil'],['/menu','Menu'],['/offres','Nos offres'],['/composer','Composer ma pizza']].map(([p,t])=>`<a class="navlink ${r===p?'active':''}" href="#${p}">${t}</a>`).join('')}</nav>
 <div class="navright"><button class="location" data-action="location" aria-label="Choisir la livraison ou le retrait">${icon('pin')}<span>${delivery.mode}</span></button>
 <a class="iconbtn" href="#/compte" aria-label="Espace client">${icon('user')}</a><a class="cartbtn" href="#/panier" aria-label="Panier, ${count()} articles">${icon('bag')}<span class="count">${count()}</span></a>
 <button class="iconbtn mobilemenu" data-action="mobile" aria-label="Ouvrir la navigation" aria-expanded="${menuOpen}">${icon('menu')}</button></div>
 ${menuOpen?`<nav class="menu-popup"><a href="#/">Accueil</a><a href="#/menu">Menu</a><a href="#/offres">Nos offres</a><a href="#/composer">Composer ma pizza</a><button class="choice" data-action="location">Livraison / retrait</button></nav>`:''}</div>`;
}
const slides=[
 {title:'LA PIZZA<br>QUI FAIT ENVIE.',desc:'Des recettes généreuses, une pâte dorée et du fromage fondant. Bienvenue chez Pizza Hut.',photo:'/assets/hero.jpg',tag:'Original Pan® · Pepperoni'},
 {title:'LES CLASSIQUES<br>DU HUT.',desc:'Pepperoni, fromage et garnitures généreuses. Retrouvez vos recettes préférées.',photo:assets[1].image,tag:'Supreme Pizza'},
 {title:'À VOUS DE<br>COMPOSER.',desc:'Choisissez votre pâte, votre taille et vos garnitures pour créer votre pizza.',photo:assets[0].image,tag:'Pepperoni Pizza'}
];
function hero(){let s=slides[slide];return `<section class="hero" aria-label="À la une">
 <img class="hero-photo" src="${s.photo}" alt="" fetchpriority="high">
 <div class="wrap hero-inner"><div class="eyebrow">L’esprit Pizza Hut</div><h1>${s.title}</h1><p>${s.desc}</p>
 <div class="actions"><a class="btn light" href="${slide===2?'#/composer':'#/menu'}">${slide===2?'Composer ma pizza':'Découvrir le menu'} ${icon('arrow')}</a><a class="btn ghost" href="${slide===2?'#/menu':'#/composer'}">${slide===2?'Voir le menu':'Composer ma pizza'}</a></div>
 <div class="hero-controls"><span class="slide-number">0${slide+1} / 03</span><div class="dots">${slides.map((_,i)=>`<button class="dot ${slide===i?'active':''}" data-action="slide" data-i="${i}" aria-label="Diapositive ${i+1}"></button>`).join('')}</div><div class="slide-arrows"><button data-action="prev" aria-label="Précédent">${icon('left')}</button><button data-action="next" aria-label="Suivant">${icon('right')}</button></div></div></div>
 <div class="hero-tag"><span>${s.tag}</span><button data-action="hero3d" aria-label="Explorer la pizza en 3D">${icon('eye')} Vue 3D</button></div></section>`}
const filters=['Toutes','Classiques','Carnivores','Végétariennes'];
function matches(a){return filter==='Toutes'||a.category===filter||(filter==='Classiques'&&a.classic)}
function cards(list){return `<div class="grid">${list.map(a=>`<article class="card"><a class="card-image" href="#/produit/${a.id}" aria-label="Découvrir ${esc(a.name)}"><img src="${a.image}" alt="${esc(a.name)}" loading="lazy">${a.badge?`<span class="badge">${a.badge}</span>`:''}</a>
 <div class="card-body"><h3><a href="#/produit/${a.id}">${esc(a.name)}</a></h3><p>${esc(a.desc)}</p><div class="card-bottom"><span class="price">${money(promo&&a.id<3?Math.round(a.price*.9):a.price)}</span><a class="add" href="#/produit/${a.id}" aria-label="Configurer ${esc(a.name)}">${icon('plus')}</a></div></div></article>`).join('')}</div>`}
function filterBar(){return `<div class="filters" aria-label="Catégories">${filters.map(f=>`<button class="chip ${f===filter?'active':''}" data-action="filter" data-value="${f}">${f==='Toutes'?'Toutes les pizzas':f}</button>`).join('')}</div>`}
function home(){return hero()+`<section class="section"><div class="wrap"><div class="section-head"><div><div class="kicker">Le menu</div><h2>Nos incontournables</h2><p>Les recettes cultes, généreusement garnies.</p></div><a class="textlink" href="#/menu">Voir tout le menu ${icon('arrow')}</a></div>
 ${filterBar()}<div id="cards">${cards(assets.filter(matches).slice(0,4))}</div></div></section>
 <section class="promo-strip"><div class="wrap"><div><h2>Une pizza à votre image</h2><p>Choisissez votre pâte et vos garnitures préférées.</p></div><a class="btn light" href="#/composer">Composer ma pizza ${icon('arrow')}</a></div></section>`}
function menu(){return `<section class="wrap page"><div class="kicker">À la carte</div><h1>Le menu</h1><p class="sub">Explorez les recettes Pizza Hut et choisissez votre prochaine pizza.</p><input class="input search" id="search" placeholder="Rechercher une pizza" aria-label="Rechercher une pizza">${filterBar()}<div id="cards">${cards(assets.filter(matches))}</div></section>`}
function chooseConfig(id,edit=-1){editing=edit;config=edit>=0?{...cart[edit],extras:[...cart[edit].extras]}:{id,crust:1,size:'M',extras:[]}}
function detail(id,builder=false){if(!builder&&(!assets[id]))return '<section class="wrap page"><h1>Pizza introuvable</h1><a class="btn" href="#/menu">Retour au menu</a></section>';
 if(editing<0||!builder)chooseConfig(builder?0:id);
 return detailMarkup(builder);
}
function detailMarkup(builder){let a=assets[config.id];return `<section class="wrap page"><div class="back"><a class="textlink" href="#/menu">${icon('left')} Retour au menu</a></div>
 <div class="split"><div><div class="scene"><img id="fallback" src="/assets/render-${a.variant}-${config.crust}.png" alt="Aperçu illustratif de la pizza"><canvas id="viewer" tabindex="0" aria-label="Pizza en 3D. Flèches pour tourner, espace pour incliner, R pour réinitialiser." hidden></canvas></div>
 <div class="scene-tools"><button data-action="zoomout" aria-label="Réduire le zoom">−</button><button data-action="zoomin" aria-label="Agrandir le zoom">+</button><button data-action="tilt">Changer l’angle</button><button data-action="reset">${icon('rotate')} Réinitialiser</button></div><p class="hint">Glissez pour tourner la pizza. Aperçu 3D illustratif.</p>
 <details><summary>Photo officielle du produit</summary><img style="width:100%;border-radius:14px;margin-top:10px" src="${a.image}" alt="${esc(a.name)}"></details></div>
 <div class="panel"><div class="kicker">${builder?'Configurateur':'Fiche produit'}</div><h1 style="font-size:clamp(32px,3.4vw,52px)">${builder?'Composez votre pizza':esc(a.name)}</h1><p class="sub">${esc(a.desc)}</p>
 ${builder?`<label class="field" for="base">Recette de départ</label><select id="base">${assets.map(p=>`<option value="${p.id}" ${p.id===config.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select>`:''}
 <label class="field">Pâte</label><div class="choices">${crusts.map((c,i)=>`<button class="choice ${config.crust===i?'selected':''}" data-action="crust" data-i="${i}">${c}</button>`).join('')}</div>
 <label class="field">Taille</label><div class="choices">${['S','M','L'].map((s,i)=>`<button class="choice ${config.size===s?'selected':''}" data-action="size" data-value="${s}">${['Petite','Moyenne','Grande'][i]}</button>`).join('')}</div>
 <label class="field">Suppléments</label><div class="choices">${extras.map(e=>`<button class="choice ${config.extras.includes(e)?'selected':''}" data-action="extra" data-value="${e}">${e} + 1 €</button>`).join('')}</div>
 <div class="total"><span>Prix estimé</span><span class="price">${money(itemPrice(config))}</span></div>
 <button class="btn" style="width:100%" data-action="add">${editing>=0?'Enregistrer les modifications':'Ajouter au panier'} ${icon('bag')}</button>
 <p class="hint">Prix et disponibilités de démonstration.</p></div></div></section>`;
}
function cartPage(){return `<section class="wrap page"><div class="kicker">Votre commande</div><h1>Mon panier</h1><p class="sub">${count()} article(s) sélectionné(s)</p>
 ${!cart.length?`<div class="panel empty">${icon('bag')}<h2>Votre panier est vide</h2><a class="btn" href="#/menu">Découvrir le menu</a></div>`:
 `<div class="split"><div class="panel">${cart.map((o,i)=>`<div class="cartrow"><img src="${o.preview||'/assets/render-'+assets[o.id].variant+'-'+o.crust+'.png'}" style="background:#f2dfc4;object-fit:contain" alt=""><div class="details"><strong>${esc(assets[o.id].name)}</strong><small>${crusts[o.crust]} · ${o.size} ${o.extras.length?'· '+esc(o.extras.join(', ')):''}</small><br><button class="linkbtn" data-action="edit" data-i="${i}">Modifier</button> · <button class="linkbtn" data-action="remove" data-i="${i}">Supprimer</button></div>
 <div class="qty"><button data-action="minus" data-i="${i}" aria-label="Réduire la quantité">−</button>${o.qty}<button data-action="more" data-i="${i}" aria-label="Augmenter la quantité">+</button></div><strong>${money(itemPrice(o)*o.qty)}</strong></div>`).join('')}</div>
 <aside class="panel"><h2>Récapitulatif</h2><div class="total"><span>Sous-total</span><span>${money(subtotal())}</span></div><div class="total"><span>Livraison</span><span>${money(fee())}</span></div><hr><div class="total"><span>Total</span><span>${money(subtotal()+fee())}</span></div><button class="btn" style="width:100%" data-action="location">${icon('pin')} ${esc(delivery.mode)} · Modifier</button><a class="btn" style="width:100%;margin-top:10px" href="#/commande">Valider la commande ${icon('arrow')}</a></aside></div>`}</section>`}
function fee(){return cart.length&&delivery.mode==='Livraison'?250:0}
function checkout(){return `<section class="wrap page"><div class="kicker">Finalisation</div><h1>Votre commande</h1><p class="notice">Simulation locale. Aucun paiement ni envoi réel ne sera effectué.</p>
 ${cart.length?`<div class="split" style="margin-top:20px"><form class="panel" id="checkout"><h2>Coordonnées</h2><label class="field">Nom</label><input class="input" name="name" required value="${esc(profile.name)}"><label class="field">E-mail</label><input class="input" name="email" type="email" required value="${esc(profile.email)}">
 <label class="field">Mode de réception</label><select name="mode" id="mode"><option ${delivery.mode==='Livraison'?'selected':''}>Livraison</option><option ${delivery.mode==='À emporter'?'selected':''}>À emporter</option></select>
 <label class="field">Adresse de livraison ou restaurant</label><input class="input" name="address" required value="${esc(delivery.address)}" placeholder="Adresse complète"><button class="btn" style="margin-top:20px;width:100%">Confirmer la simulation</button></form>
 <aside class="panel"><h2>Votre panier</h2>${cart.map(o=>`<div class="total"><span>${o.qty} × ${esc(assets[o.id].name)}</span><span>${money(itemPrice(o)*o.qty)}</span></div>`).join('')}<div class="total" id="checkout-total"><span>Total avec réception</span><span>${money(subtotal()+fee())}</span></div><a class="textlink" href="#/panier">Modifier le panier ${icon('arrow')}</a></aside></div>`:'<a class="btn" href="#/menu">Voir le menu</a>'}</section>`}
function account(){return `<section class="wrap page"><div class="kicker">Espace client</div><h1>Mon profil</h1><p class="sub">Enregistrez vos coordonnées sur cet appareil.</p><form class="panel" id="profile" style="max-width:520px"><label class="field">Nom</label><input class="input" name="name" required value="${esc(profile.name)}"><label class="field">E-mail</label><input class="input" type="email" name="email" required value="${esc(profile.email)}"><button class="btn" style="margin-top:18px">Enregistrer</button></form>
 ${profile.last?`<div class="panel" style="margin-top:18px"><h2>Dernière simulation</h2><p>${esc(profile.last)}</p></div>`:''}</section>`}
function offers(){return `<section class="wrap page"><div class="kicker">Promotions</div><h1>Nos offres</h1><p class="sub">Une sélection de recettes à découvrir.</p><div class="notice">Remise de démonstration, sans valeur commerciale.</div><div class="panel" style="margin:18px 0"><h2>−10 % sur trois classiques</h2><p>Pepperoni Pizza, Supreme Pizza et Cheese Pizza.</p><button class="btn" data-action="promo">${promo?'Désactiver la remise':'Activer la remise démo'}</button></div>${cards(assets.slice(0,3))}</section>`}
function render(){heroViewer?.dispose();heroViewer=null;sceneCleanup();sceneCleanup=()=>{};menuOpen=false;let r=route(),app=document.querySelector('#app');header();
 if(r==='/')app.innerHTML=home();
 else if(r==='/menu')app.innerHTML=menu();
 else if(r.startsWith('/produit/')){editing=-1;app.innerHTML=detail(Number(r.split('/')[2]));}
 else if(r==='/composer'){app.innerHTML=detail(0,true);}
 else if(r==='/panier')app.innerHTML=cartPage();
 else if(r==='/commande')app.innerHTML=checkout();
 else if(r==='/compte')app.innerHTML=account();
 else if(r==='/offres')app.innerHTML=offers();
 else if(r==='/confirmation')app.innerHTML=`<section class="wrap page"><div class="panel empty"><div class="kicker">Simulation terminée</div><h1>Commande simulée</h1><p class="sub">${esc(profile.last||'Aucune simulation enregistrée.')}</p><p>Aucune commande réelle n’a été envoyée.</p><a class="btn" href="#/menu">Retour au menu</a></div></section>`;
 else app.innerHTML='<section class="wrap page"><h1>Page introuvable</h1><a class="btn" href="#/">Accueil</a></section>';
 if(document.querySelector('#viewer'))initScene();
 window.scrollTo(0,0);
}
function refreshDetail(){sceneState=viewer?.getState()||{};let y=scrollY;sceneCleanup();document.querySelector('#app').innerHTML=detailMarkup(route()==='/composer');initScene();window.scrollTo(0,y)}
function locationModal(){menuOpen=false;header();document.querySelector('#overlay').innerHTML=`<div class="modal-bg"><form class="modal" id="location-form" role="dialog" aria-modal="true" aria-labelledby="location-title"><div class="modal-head"><h2 id="location-title">Réception</h2><button type="button" class="iconbtn" data-action="close" aria-label="Fermer">${icon('close')}</button></div><label class="field">Mode</label><select name="mode"><option ${delivery.mode==='Livraison'?'selected':''}>Livraison</option><option ${delivery.mode==='À emporter'?'selected':''}>À emporter</option></select><label class="field">Adresse ou restaurant</label><input class="input" name="address" value="${esc(delivery.address)}" placeholder="Votre adresse ou restaurant"><button class="btn">Confirmer</button></form></div>`;document.querySelector('#location-form select').focus()}
let viewer;
function initScene(){let canvas=document.querySelector('#viewer');if(!canvas)return;viewer=mountViewer(canvas,document.querySelector('#fallback'),assets[config.id].variant,config.crust,config.extras,sceneState);sceneState={};sceneCleanup=()=>viewer?.dispose()}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]');if(!b)return;let act=b.dataset.action,i=Number(b.dataset.i),v=b.dataset.value;
 if(act==='mobile'){menuOpen=!menuOpen;header();return}
 if(act==='hero3d'){let h=document.querySelector('.hero');if(heroViewer){heroViewer.dispose();heroViewer=null;h.querySelector('.hero-view')?.remove();b.innerHTML=icon('eye')+' Vue 3D';return}let layer=document.createElement('div');layer.className='hero-view scene';layer.innerHTML='<img src="/assets/render-0-1.png" alt="Aperçu illustratif"><canvas tabindex="0" aria-label="Pizza en 3D, utilisez les flèches pour tourner"></canvas>';h.prepend(layer);heroViewer=mountViewer(layer.querySelector('canvas'),layer.querySelector('img'),slide===1?1:0,1);b.innerHTML=icon('close')+' Fermer la 3D';return}
 if(act==='slide'||act==='prev'||act==='next'){heroViewer?.dispose();heroViewer=null;slide=act==='slide'?i:(slide+(act==='next'?1:2))%3;document.querySelector('.hero').outerHTML=hero();return}
 if(act==='filter'){filter=v;let f=document.querySelector('.filters');f.outerHTML=filterBar();let list=assets.filter(matches),q=document.querySelector('#search')?.value.toLowerCase()||'';document.querySelector('#cards').innerHTML=cards(list.filter(a=>a.name.toLowerCase().includes(q)).slice(0,route()==='/'?4:99));return}
 if(act==='promo'){promo=!promo;persist();document.querySelector('#app').innerHTML=offers();toast(promo?'Remise démo activée':'Remise désactivée');return}
 if(act==='location'){locationModal();return}
 if(act==='close'){document.querySelector('#overlay').innerHTML='';return}
 if(act==='crust'){if(config.id===7&&i!==1)config.id=0;config.crust=i;refreshDetail();return}
 if(act==='size'){config.size=v;refreshDetail();return}
 if(act==='extra'){config.extras=config.extras.includes(v)?config.extras.filter(x=>x!==v):[...config.extras,v];refreshDetail();return}
 if(act==='zoomin'||act==='zoomout'){viewer?.zoomBy(act==='zoomin'?.1:-.1);return}
 if(act==='tilt'){viewer?.toggle();return}
 if(act==='reset'){viewer?.reset();return}
 if(act==='add'){
  let o={id:config.id,crust:config.crust,size:config.size,extras:[...config.extras],qty:1};
  if(config.extras.length){try{o.preview=document.querySelector('#viewer').toDataURL('image/png')}catch{}}
  if(editing>=0){o.qty=cart[editing].qty;cart.splice(editing,1)}
  let same=cart.find(x=>key(x)===key(o));if(same)same.qty+=o.qty;else cart.push(o);
  let wasEdit=editing>=0;editing=-1;persist();header();toast(wasEdit?'Panier modifié':'Pizza ajoutée au panier',true);if(wasEdit)location.hash='#/panier';return;
 }
 if(act==='edit'){chooseConfig(cart[i].id,i);location.hash='#/composer';return}
 if(['remove','minus','more'].includes(act)){
  if(!cart[i])return;if(act==='remove')cart.splice(i,1);else if(act==='more')cart[i].qty++;else if(--cart[i].qty<=0)cart.splice(i,1);
  persist();header();document.querySelector('#app').innerHTML=cartPage();return;
 }
});
document.addEventListener('input',e=>{if(e.target.id==='search'){let q=e.target.value.toLowerCase();document.querySelector('#cards').innerHTML=cards(assets.filter(a=>matches(a)&&a.name.toLowerCase().includes(q)))}});
document.addEventListener('change',e=>{if(e.target.id==='mode'){let total=subtotal()+(e.target.value==='Livraison'?250:0);document.querySelector('#checkout-total').lastElementChild.textContent=money(total)}if(e.target.id==='base'){config.id=Number(e.target.value);if(config.id===7)config.crust=1;refreshDetail()}});
document.addEventListener('submit',e=>{
 let f=e.target;if(!['location-form','profile','checkout'].includes(f.id))return;e.preventDefault();let d=Object.fromEntries(new FormData(f));
 if(f.id==='location-form'){delivery={mode:d.mode,address:d.address};persist();document.querySelector('#overlay').innerHTML='';header();if(route()==='/panier')document.querySelector('#app').innerHTML=cartPage();toast('Mode de réception enregistré')}
 if(f.id==='profile'){profile={...profile,...d};persist();toast('Profil enregistré');header()}
 if(f.id==='checkout'){
  delivery={mode:d.mode,address:d.address};let total=subtotal()+fee();profile={...profile,name:d.name,email:d.email,last:new Date().toLocaleDateString('fr-FR')+' · '+cart.map(o=>o.qty+' × '+assets[o.id].name).join(', ')+' · '+delivery.mode+' · '+money(total)};
  cart=[];promo=false;persist();header();sceneCleanup();document.querySelector('#app').innerHTML=`<section class="wrap page"><div class="panel empty"><div class="kicker">Simulation terminée</div><h1>Merci, ${esc(d.name)} !</h1><p class="sub">Votre récapitulatif de ${money(total)} est enregistré sur cet appareil. Aucune commande réelle n’a été envoyée.</p><a class="btn" href="#/menu">Retour au menu</a></div></section>`;history.replaceState(null,'','#/confirmation');window.scrollTo(0,0);
 }
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){document.querySelector('#overlay').innerHTML='';if(menuOpen){menuOpen=false;header()}}});
window.addEventListener('hashchange',()=>{if(route()!=='/composer')editing=-1;render()});
document.querySelector('#footer').innerHTML='<div class="wrap"><strong>Pizza Hut · Menu interactif</strong><span>Prix indicatifs de démonstration · Disponibilité selon les restaurants</span><a href="#/compte">Espace client</a></div>';
render();

