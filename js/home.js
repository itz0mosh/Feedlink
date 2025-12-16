// Home page JS: render feed posts and provide client-side search
const SAMPLE_POSTS = [
  {id:1, title:'Fresh vegetables', user:'GreenFarm', avatar:'https://i.pravatar.cc/100?img=12', image:'https://picsum.photos/800/600?random=11', caption:'Boxes of mixed vegetables available for pickup near downtown.'},
  {id:2, title:'Surplus bakery', user:'BakerJoe', avatar:'https://i.pravatar.cc/100?img=5', image:'https://picsum.photos/800/600?random=22', caption:'Assorted day-old bread and pastries, free to collect.'},
  {id:3, title:'Fruit haul', user:'OrchardCo', avatar:'https://i.pravatar.cc/100?img=8', image:'https://picsum.photos/800/600?random=33', caption:'Apples and pears, about 20kg total.'},
  {id:4, title:'Canned goods', user:'PantryShare', avatar:'https://i.pravatar.cc/100?img=3', image:'https://picsum.photos/800/600?random=44', caption:'Various non-perishables available for donation.'},
];

function renderPosts(posts){
  const container = document.getElementById('feed');
  if(!container) return;
  container.innerHTML = '';
  posts.forEach(p => {
    const card = document.createElement('article');
    card.className = 'post-card';

    const media = document.createElement('div');
    media.className = 'post-media';
    media.style.backgroundImage = `url(${p.image})`;

    const body = document.createElement('div');
    body.className = 'post-body';

    const meta = document.createElement('div');
    meta.className = 'post-meta';
    const avatar = document.createElement('img'); avatar.className='post-avatar'; avatar.src = p.avatar; avatar.alt = p.user;
    const title = document.createElement('div'); title.className='post-title'; title.innerText = p.title + ' · ' + p.user;
    meta.appendChild(avatar); meta.appendChild(title);

    const caption = document.createElement('div'); caption.className='post-caption'; caption.innerText = p.caption;

    const actions = document.createElement('div'); actions.className='post-actions';
    const btnLike = document.createElement('button'); btnLike.innerText='♡';
    const btnShare = document.createElement('button'); btnShare.innerText='Share';
    actions.appendChild(btnLike); actions.appendChild(btnShare);

    body.appendChild(meta);
    body.appendChild(caption);
    body.appendChild(actions);

    card.appendChild(media);
    card.appendChild(body);
    container.appendChild(card);
  });
}

function applySearch(query){
  query = (query||'').toLowerCase().trim();
  if(!query){ renderPosts(SAMPLE_POSTS); return; }
  const filtered = SAMPLE_POSTS.filter(p => (p.title+p.user+p.caption).toLowerCase().includes(query));
  renderPosts(filtered);
}

document.addEventListener('DOMContentLoaded', ()=>{
  renderPosts(SAMPLE_POSTS);
  const search = document.getElementById('homeSearch');
  if(!search) return;
  let t = null;
  search.addEventListener('input', (e)=>{
    clearTimeout(t);
    t = setTimeout(()=> applySearch(e.target.value), 180);
  });
});