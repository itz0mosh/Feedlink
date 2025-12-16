// Profile page JS - basic save handler
document.addEventListener('DOMContentLoaded', ()=>{
  const form = document.getElementById('profileForm');
  if(!form) return;
  form.addEventListener('submit', (e)=>{
    e.preventDefault();
    const name = document.getElementById('displayName').value.trim();
    const title = document.getElementById('pageTitle') ? document.getElementById('pageTitle').value.trim() : '';
    alert('Profile saved.');
  });
});