const { auth, db, storage } = window.fb;

auth.onAuthStateChanged(async user=>{
  if(!user) { location.href='index.html'; return; }
  // load profile
  const doc = await db.collection('users').doc(user.uid).get();
  const data = doc.exists ? doc.data() : {};
  document.getElementById('displayName').value = data.displayName || user.displayName || '';
  document.getElementById('pageTitle').value = data.pageTitle || (user.displayName||'My Links');
  document.getElementById('profilePhoto').src = data.photoUrl || '';
  // load links
  loadLinks(user.uid);
});

document.getElementById('logoutBtn').addEventListener('click',()=>{logout().then(()=>location.href='index.html')});

// Profile save
document.getElementById('profileForm').addEventListener('submit',async (e)=>{
  e.preventDefault();
  const user = auth.currentUser; if(!user) return location.href='index.html';
  const displayName = document.getElementById('displayName').value.trim();
  const pageTitle = document.getElementById('pageTitle').value.trim();
  const photoFile = document.getElementById('photoFile').files[0];
  let photoUrl = null;
  if(photoFile){
    const ref = storage.ref().child(`profilePhotos/${user.uid}/${photoFile.name}`);
    await ref.put(photoFile);
    photoUrl = await ref.getDownloadURL();
  }
  await updateProfileData(user.uid,{displayName,pageTitle,photoUrl});
  alert('Profile saved');
  location.reload();
});

// 2FA buttons
document.getElementById('sendOtp').addEventListener('click',async ()=>{
  const phone = document.getElementById('phoneNumber').value.trim();
  try{ await sendPhoneOtp(phone); alert('OTP sent'); }
  catch(e){ alert('Failed to send OTP: '+e.message); }
});
document.getElementById('verifyOtp').addEventListener('click',async ()=>{
  const code=document.getElementById('otpCode').value.trim();
  try{ await verifyOtp(code); alert('Phone verified. 2FA enabled.'); }
  catch(e){ alert('OTP verify failed: '+e.message); }
});

// Links CRUD and drag-drop
async function loadLinks(uid){
  const container = document.getElementById('linksList'); container.innerHTML='';
  const snapshot = await db.collection('users').doc(uid).collection('links').orderBy('order','asc').get();
  snapshot.forEach(doc=>{
    const card = renderLinkItem(doc.id, doc.data());
    container.appendChild(card);
  });
  enableDrag(container);
}

document.getElementById('addLinkForm').addEventListener('submit',async (e)=>{
  e.preventDefault();
  const user = auth.currentUser; if(!user) return;
  const title = document.getElementById('linkTitle').value.trim();
  const url = document.getElementById('linkUrl').value.trim();
  const linksCol = db.collection('users').doc(user.uid).collection('links');
  const snapshot = await linksCol.orderBy('order','desc').limit(1).get();
  const maxOrder = snapshot.empty ? 0 : (snapshot.docs[0].data().order || 0) + 1;
  const data = { title, url, order: maxOrder, clicks:0, createdAt: firebase.firestore.FieldValue.serverTimestamp() };
  await linksCol.add(data);
  document.getElementById('addLinkForm').reset();
  loadLinks(user.uid);
});

function renderLinkItem(id, data){
  const card = document.createElement('div');
  card.className = 'listing-card';
  card.draggable = true;
  card.dataset.id = id;
  const imageUrl = data.imageUrl || 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22400%22 height=%22160%22%3E%3Crect fill=%22%23e5e7eb%22 width=%22400%22 height=%22160%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 font-family=%22Arial%22 font-size=%2216%22 fill=%22%239ca3af%22%3ENo image%3C/text%3E%3C/svg%3E';
  card.innerHTML = `
    <div class="media" style="background-image:url('${escapeHtml(imageUrl)}')">${data.imageUrl?'':'<span class="badge">Available</span>'}</div>
    <div class="body">
      <h4>${escapeHtml(data.title)}</h4>
      <div class="muted small">${escapeHtml(data.description || 'No description')}</div>
      <div style="margin-top:10px;display:flex;gap:12px">
        <div class="small">📦 ${data.quantity || 0} ${escapeHtml(data.unit || 'pcs')}</div>
        <div class="small">📍 Location TBD</div>
      </div>
    </div>
    <div class="listing-cta">
      <button class="btn-green view-btn">View Details</button>
      <div style="margin-top:8px;display:flex;gap:8px">
        <button class="edit-btn" style="flex:1;background:#f3f5f7;color:#0b1220;border:none;padding:8px;border-radius:8px">Edit</button>
        <button class="del-btn" style="flex:1;background:#f3f5f7;color:#0b1220;border:none;padding:8px;border-radius:8px">Delete</button>
      </div>
    </div>
  `;
  card.querySelector('.del-btn').addEventListener('click', async (e)=>{
    e.stopPropagation();
    const user = auth.currentUser; if(!user) return;
    await db.collection('users').doc(user.uid).collection('links').doc(id).delete();
    loadLinks(user.uid);
  });
  card.querySelector('.edit-btn').addEventListener('click', async (e)=>{
    e.stopPropagation();
    const newTitle = prompt('New title', data.title); if(!newTitle) return;
    const user = auth.currentUser; if(!user) return;
    await db.collection('users').doc(user.uid).collection('links').doc(id).update({title:newTitle});
    loadLinks(user.uid);
  });
  card.querySelector('.view-btn').addEventListener('click', (e)=>{ e.stopPropagation(); console.log('View details:', id); });
  return card;
}

function enableDrag(container){
  let dragSrc = null;
  container.querySelectorAll('.listing-card').forEach(card=>{
    card.addEventListener('dragstart', (e)=>{ dragSrc = card; card.style.opacity='0.6'; e.dataTransfer.effectAllowed='move'; });
    card.addEventListener('dragend', ()=>{ card.style.opacity='1'; });
    card.addEventListener('dragover', (e)=>{ e.preventDefault(); e.dataTransfer.dropEffect='move'; });
    card.addEventListener('drop', async (e)=>{
      e.preventDefault(); if(!dragSrc || dragSrc===card) return;
      container.insertBefore(dragSrc, card);
      // update orders
      const items = Array.from(container.children);
      const user = auth.currentUser; if(!user) return;
      const batch = db.batch();
      items.forEach((item,idx)=>{
        const ref = db.collection('users').doc(user.uid).collection('links').doc(item.dataset.id);
        batch.update(ref,{order:idx});
      });
      await batch.commit();
    });
  });
}

function escapeHtml(s){return String(s||'').replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]))}
