const { auth, db } = window.fb;

auth.onAuthStateChanged(async user=>{
  if(!user) return location.href='index.html';
  const doc = await db.collection('users').doc(user.uid).get();
  if(!doc.exists || !doc.data().isAdmin) { alert('Admin access required'); return location.href='index.html'; }
  loadUsers();
});

async function loadUsers(){
  const ul = document.getElementById('usersList'); ul.innerHTML='';
  const snapshot = await db.collection('users').orderBy('createdAt','desc').get();
  snapshot.forEach(doc=>{
    const u = doc.data();
    const li = document.createElement('li');
    li.innerHTML = `<div><strong>${escapeHtml(u.displayName||'')}</strong> (${escapeHtml(u.email||'')})<div class="small">${u.isAdmin? 'Admin':''} ${u.active? 'Active':'Deactivated'}</div></div>
      <div><button class="deact">Toggle Active</button> <button class="delete">Mark Delete</button></div>`;
    li.querySelector('.deact').addEventListener('click', async ()=>{
      await db.collection('users').doc(doc.id).update({ active: !(u.active) });
      loadUsers();
    });
    li.querySelector('.delete').addEventListener('click', async ()=>{
      // mark for deletion — recommended to run a server-side Cloud Function to remove from Auth
      if(!confirm('Mark user for deletion? This flags them for admin review.')) return;
      await db.collection('users').doc(doc.id).update({ markedForDelete:true });
      loadUsers();
    });
    ul.appendChild(li);
  });
}

function escapeHtml(s){return String(s||'').replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]))}
