/* DJ MAX : pop-ups, rappels, compte à rebours */
(()=>{
/* ===================== À MODIFIER ===================== */
// heure : "20:00" par exemple. Tant qu'elle est vide, pas de rappels H-7, H-3, H-1.
const EVENTS=[
 {date:"2026-12-12",heure:"",nom:"Marché de Noël de Miribel-Lanchâtre",lieu:"Miribel-Lanchâtre"},
 {date:"2026-12-18",heure:"",nom:"Soirée Noël",lieu:""},
 {date:"2026-12-31",heure:"",nom:"Soirée du jour de l'an",lieu:"",affiche:"affiche.jpg"}
];
const BOUTIQUE={actif:true,id:"collection-2027",url:"https://693850231e2a5.site123.me/",fin:"2027-03-31"};
/* ====================================================== */

const q=new URLSearchParams(location.search);
// Test : ?popup=reset réaffiche tout ; ?test=2026-12-31T13:00 simule une date
const decalage=q.get('test')?new Date(q.get('test'))-Date.now():0;
const now=()=>new Date(Date.now()+(decalage||0));
const lire=k=>{try{return localStorage.getItem(k)}catch{return null}};
const noter=k=>{try{localStorage.setItem(k,'1')}catch{}};
if(q.get('popup')==='reset')try{Object.keys(localStorage).filter(k=>k.startsWith('djmax:')).forEach(k=>localStorage.removeItem(k))}catch{}
const vus=new Set();
const vu=k=>vus.has(k)||lire('djmax:'+k)==='1';
const marquer=k=>{vus.add(k);noter('djmax:'+k)};

const debut=e=>new Date(e.date+'T'+(e.heure||'00:00'));
const minuit=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
function etat(e){
 const n=now(),s=debut(e),jours=Math.round((minuit(s)-minuit(n))/864e5),h=(s-n)/36e5;
 const fini=e.heure?h<=-8:jours<0;
 if(fini)return{fini};
 if(e.heure&&h<=0)return{cle:'direct',badge:'EN DIRECT',texte:"La soirée a commencé !",s};
 for(const x of [1,3,7]) if(e.heure&&h<=x)return{cle:'H'+x,badge:'H-'+Math.ceil(h),texte:'Ça commence très bientôt !',s};
 if(jours===0)return{cle:'J0',badge:'JOUR J',texte:"C'est aujourd'hui !",s};
 for(const x of [1,3,7]) if(jours<=x)return{cle:'J'+x,badge:'J-'+jours,texte:jours===1?"C'est demain !":'Plus que '+jours+' jours !',s};
 return{s,badge:'J-'+jours};
}
const prochain=()=>EVENTS.filter(e=>!etat(e).fini).sort((a,b)=>debut(a)-debut(b))[0];
const joli=e=>debut(e).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})+(e.heure?' à '+e.heure.replace(':','h'):'');

/* Ajout à l'agenda : le téléphone rappelle même si le site est fermé */
function agenda(e){
 const j=d=>d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0');
 const s=debut(e),demain=new Date(s.getFullYear(),s.getMonth(),s.getDate()+1);
 const alarme=t=>['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+e.nom,'TRIGGER:'+t,'END:VALARM'];
 const txt=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//DJ MAX//FR','BEGIN:VEVENT','UID:'+e.date+'@djmax38.com',
  'DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),
  ...(e.heure?['DTSTART:'+j(s)+'T'+e.heure.replace(':','')+'00','DURATION:PT6H']:['DTSTART;VALUE=DATE:'+j(s),'DTEND;VALUE=DATE:'+j(demain)]),
  'SUMMARY:'+e.nom+' - DJ MAX',...(e.lieu?['LOCATION:'+e.lieu]:[]),
  ...alarme('-P1D'),...(e.heure?alarme('-PT7H'):[]),'END:VEVENT','END:VCALENDAR'].join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/calendar'}));a.download='djmax-'+e.date+'.ics';a.click();
}

const creer=(tag,cls,txt,parent)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt)x.textContent=txt;if(parent)parent.appendChild(x);return x};

/* Pop-ups : un seul à la fois */
function popup({type,badge,titre,texte,image,actions}){
 const d=creer('dialog','pop '+type,'',document.body);
 const boite=creer('div','pop-in','',d);
 const x=creer('button','pop-x','✕',boite);x.setAttribute('aria-label','Fermer');x.onclick=()=>d.close();
 if(image){const i=creer('img','pop-img','',boite);i.src=image;i.alt='Affiche : '+titre}
 creer('div','pop-badge',badge,boite);
 creer('h2','',titre,boite).id='pop-titre';d.setAttribute('aria-labelledby','pop-titre');
 creer('p','',texte,boite);
 const r=creer('div','pop-actions','',boite);
 actions.forEach(([label,fn,href],i)=>{const b=creer(href?'a':'button','btn'+(i?' alt':''),label,r);if(href){b.href=href;if(href.startsWith('http')){b.target='_blank';b.rel='noopener'}}else b.type='button';b.onclick=()=>{if(fn)fn();d.close()}});
 d.addEventListener('click',ev=>{if(ev.target===d)d.close()});
 d.addEventListener('close',()=>{d.remove();setTimeout(suivant,900)});
 d.showModal();
}
function suivant(){
 if(document.querySelector('dialog[open]')||document.hidden||!window.HTMLDialogElement)return;
 if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))return; // ne coupe pas un devis en cours
 if(BOUTIQUE.actif&&now()<=new Date(BOUTIQUE.fin+'T23:59')&&!vu(BOUTIQUE.id)){
  marquer(BOUTIQUE.id);
  return popup({type:'boutique',badge:'NOUVEAU DROP',titre:'Collection 2027',texte:"Elle vient de sortir sur la boutique DJ MAX.",actions:[['Découvrir la collection ↗',null,BOUTIQUE.url],['Plus tard']]});
 }
 const e=prochain();if(!e)return;const s=etat(e),cle=e.date+':'+s.cle;
 if(!s.cle||vu(cle))return;
 marquer(cle);
 popup({type:'rappel',badge:s.badge,titre:e.nom,texte:s.texte+' '+joli(e)+'.',image:e.affiche,
  actions:[['Voir le programme',null,'evenements.html'],['🔔 Ajouter à mon agenda',()=>agenda(e)]]});
}

/* Décor de scène : structure alu, lyres, PAR LED, boule à facettes, piste */
const hote=document.querySelector('header#top')||document.querySelector('main');
if(hote){
 const sc=creer('div','scene','');sc.setAttribute('aria-hidden','true');hote.prepend(sc);hote.classList.add('avec-scene');
 creer('div','truss','',sc);
 ['#ff2fb3','#00b6ff','#ffd600','#7ed957','#ff8a1f','#a45bff'].forEach((c,i)=>{
  const l=creer('div','lyre','',sc);l.style.cssText='--c:'+c+';left:'+(6+i*17.6)+'%;--d:'+(-i*1.3)+'s;--a:'+(i<3?1:-1);
  creer('i','pied','',l);const t=creer('div','tete','',l);creer('i','faisceau','',t);creer('i','corps','',t);
 });
 creer('div','boule','',sc);creer('div','fumee','',sc);creer('div','piste-led','',sc);
 const par=creer('div','par','',sc);for(let i=0;i<14;i++)creer('i','',' ',par).style.animationDelay=(-i*.35)+'s';
 ['g','d'].forEach(x=>{const h=creer('div','enceintes '+x,'',sc);creer('i','','',h);creer('i','','',h)});
}

/* Photos en grand */
document.querySelectorAll('.galerie img').forEach(img=>{
 img.tabIndex=0;img.setAttribute('role','button');
 const ouvrir=()=>{const d=creer('dialog','vue','',document.body);const x=creer('button','pop-x','✕',d);x.setAttribute('aria-label','Fermer');const g=creer('img','','',d);g.src=img.src;g.alt=img.alt;d.onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal()};
 img.onclick=ouvrir;img.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();ouvrir()}};
});
const e=prochain();

const hero=document.querySelector('header#top');
if(hero&&e){
 const box=creer('a','rebours');box.href='evenements.html';
 creer('small','','Prochaine date : '+e.nom,box);
 const ligne=creer('div','','',box);
 document.getElementById('eq').before(box);
 const maj=()=>{
  const reste=debut(e)-now();
  if(reste<=0){ligne.textContent=etat(e).fini?'Terminé':"C'est le grand soir !";return}
  const v=[[Math.floor(reste/864e5),'jours'],[Math.floor(reste/36e5)%24,'heures'],[Math.floor(reste/6e4)%60,'min'],[Math.floor(reste/1e3)%60,'sec']];
  ligne.replaceChildren(...v.map(([n,u])=>{const c=creer('span');creer('b','',String(n).padStart(2,'0'),c);creer('i','',u,c);return c}));
 };
 maj();setInterval(maj,1000);
}
// L'annonce du 31 disparaît une fois la soirée passée
const annonce=document.getElementById('annonce'),nye=EVENTS.find(x=>x.date==='2026-12-31');
if(annonce&&etat(nye).fini)annonce.hidden=true;

// Page évènements : badge J-x, passés rangés en bas
const cartes=[...document.querySelectorAll('article.event')];
let titre;
cartes.forEach(c=>{
 const ev=EVENTS.find(x=>x.date===c.dataset.date);if(!ev)return;
 const s=etat(ev),row=document.querySelector('main>.row');
 if(s.fini){
  if(!titre){titre=creer('h2','passes','Déjà passés');row.before(titre)}
  c.classList.add('fini');row.before(c);return;
 }
 creer('span','badge',s.badge,c.children[1]);
 const b=creer('button','btn alt','🔔 Me le rappeler',c.children[1]);b.type='button';b.onclick=()=>agenda(ev);
});

document.addEventListener('pointermove',ev=>{const c=ev.target.closest?.('.card');if(!c)return;const r=c.getBoundingClientRect();c.style.setProperty('--x',ev.clientX-r.left+'px');c.style.setProperty('--y',ev.clientY-r.top+'px')});

setTimeout(suivant,document.getElementById('intro')?3000:900); // après l'intro
setInterval(suivant,30000); // un rappel peut arriver pendant la visite
})();
