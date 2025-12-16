// Requests page JS - placeholder to populate list
document.addEventListener('DOMContentLoaded', ()=>{
  const list = document.getElementById('requestsList');
  if(!list) return;
  // Example placeholder
  list.innerHTML = '<li class="small muted">No requests yet.</li>';
});