const { db } = window.fb;

async function loadPublicFeed(){
  const params = new URLSearchParams(location.search);
  const uid = params.get('uid');
  if(!uid){ document.getElementById('publicTitle').innerText='No user specified'; return; }
  const userDoc = await db.collection('users').doc(uid).get();
  if(!userDoc.exists){ document.getElementById('publicTitle').innerText='User not found'; return; }
  const data = userDoc.data();
  document.getElementById('publicTitle').innerText = data.pageTitle || (data.displayName + "'s links");
  if(data.photoUrl) document.getElementById('publicPhoto').src = data.photoUrl;
  // increment visits
  db.collection('users').doc(uid).update({ visits: firebase.firestore.FieldValue.increment(1) });

  const container = document.getElementById('linksContainer');
  const snapshot = await db.collection('users').doc(uid).collection('links').orderBy('order','asc').get();
  snapshot.forEach(doc=>{
    const link = doc.data();
    const card = document.createElement('div');
    card.className='listing-card';
    const imageUrl = link.imageUrl || 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22400%22 height=%22160%22%3E%3Crect fill=%22%23e5e7eb%22 width=%22400%22 height=%22160%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 font-family=%22Arial%22 font-size=%2216%22 fill=%22%239ca3af%22%3ENo image%3C/text%3E%3C/svg%3E';
    card.innerHTML = `
      <div class="media" style="background-image:url('${escapeHtml(imageUrl)}');position:relative"><span class="badge" style="position:absolute;top:10px;right:10px">Available</span></div>
      <div class="body">
        <h4>${escapeHtml(link.title)}</h4>
        <div class="muted small">${escapeHtml(link.description || 'No description')}</div>
        <div style="margin-top:10px;display:flex;gap:12px;font-size:0.9rem">
          <div>📦 ${link.quantity || 0} ${escapeHtml(link.unit || 'pcs')}</div>
          <div>📍 Location TBD</div>
        </div>
      </div>
      <div class="listing-cta">
        <a href="${escapeHtml(link.url)}" target="_blank" class="btn-green" style="display:block;text-align:center;text-decoration:none;color:#fff;padding:10px;border-radius:10px">View Details</a>
      </div>
    `;
    card.addEventListener('click', ()=>{
      db.collection('users').doc(uid).collection('links').doc(doc.id).update({ clicks: firebase.firestore.FieldValue.increment(1) });
    });
    container.appendChild(card);
  });
}

function escapeHtml(s){return String(s||'').replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]))}

loadPublicFeed();
