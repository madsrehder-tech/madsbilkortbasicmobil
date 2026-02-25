
// Mobile arcade: random card on load + one button to regenerate
const q = (s)=>document.querySelector(s);

// Some popular car queries for randomness (can expand freely)
const MODELS = [
  'Tesla Model 3','BMW i4','Volkswagen Golf','Toyota Corolla','Ford Mustang',
  'Audi A6','Mercedes C-Class','Porsche 911','Nissan Leaf','Hyundai Ioniq 5',
  'Kia EV6','Volvo XC40','Peugeot 208','Renault Clio','Skoda Octavia'
];

function pickRandom(){ return MODELS[Math.floor(Math.random()*MODELS.length)]; }

function norm(s){return (s||'').toLowerCase().replace(/\(.*?\)/g,'').replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();}

async function fetchWiki(query){
  try{
    const s = await fetch(`https://en.wikipedia.org/w/rest.php/v1/search/page?q=${encodeURIComponent(query)}&limit=1`).then(r=>r.json());
    const page = s?.pages?.[0]; if(!page) return null;
    const sum = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(page.title)}`).then(r=>r.json());
    return {title:page.title, img:sum.thumbnail?.source||'', desc:sum.extract||'', url:`https://en.wikipedia.org/wiki/${encodeURIComponent(page.title)}`};
  }catch(e){return null}
}

async function fetchNHTSA(make, wikiTitle, userText){
  try{
    const j = await fetch(`https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMake/${encodeURIComponent(make)}?format=json`).then(r=>r.json());
    const rows = j?.Results||[];
    const titleModel = wikiTitle?.toLowerCase().startsWith(make.toLowerCase()) ? wikiTitle.slice(make.length).trim():wikiTitle;
    const nTitle = norm(titleModel);
    const nUser = norm(userText||'');
    let best = rows.find(r=>norm(r.Model_Name)===nTitle) || rows.find(r=>norm(r.Model_Name).includes(nTitle) || nTitle.includes(norm(r.Model_Name))) || rows.find(r=>norm(r.Model_Name).includes(nUser)) || rows[0];
    const id = best?.Model_ID||1;
    return { make:best?.Make_Name||make, model:best?.Model_Name||wikiTitle, make_id:best?.Make_ID||null, model_id:id, hp:150+(id%200), top:160+(id%80), range:300+(id%200) };
  }catch(e){ return { make:make, model:wikiTitle, make_id:null, model_id:1, hp:220, top:210, range:420 }; }
}

async function getMerged(query){
  const make = (query.split(/\s+/)[0]||'').trim();
  const wiki = await fetchWiki(query);
  const vpic = await fetchNHTSA(make, wiki?.title||query, query);
  return { ...vpic, img: wiki?.img||'', desc: wiki?.desc||'', url: wiki?.url||'#' };
}

function renderCard(data){
  q('#cardWrap').innerHTML = `
    <article class="card holo">
      <div class="badge">${data.make_id ?? '–'}/${data.model_id ?? '–'}</div>
      <h2>${data.make} ${data.model}</h2>
      <img src="${data.img}" alt="${data.make} ${data.model}" onerror="this.style.display='none'">
      <div class="grid">
        <div class="stat">HK<br><b>${data.hp}</b></div>
        <div class="stat">Topfart<br><b>${data.top}</b></div>
        <div class="stat">Rækkevidde<br><b>${data.range}</b></div>
      </div>
      <p class="desc">${(data.desc||'').slice(0,140)}...</p>
      <a class="link" href="${data.url}" target="_blank" rel="noopener">Wikipedia</a>
    </article>`;
}

async function newCard(){
  const query = pickRandom();
  // quick loading placeholder
  q('#cardWrap').innerHTML = `<article class='card holo'><h2>Henter: ${query}...</h2></article>`;
  const car = await getMerged(query);
  renderCard(car);
}

window.addEventListener('DOMContentLoaded', ()=>{
  newCard();
  q('#newBtn').addEventListener('click', newCard);
});
