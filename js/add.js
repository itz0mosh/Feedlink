// Add item page JS - basic form handling
document.addEventListener('DOMContentLoaded', ()=>{
  const form = document.getElementById('addItemForm');
  if(!form) return;
  form.addEventListener('submit', (e)=>{
    e.preventDefault();
    const title = document.getElementById('itemTitle').value.trim();
    const url = document.getElementById('itemUrl').value.trim();
    const desc = document.getElementById('itemDesc').value.trim();
    // Placeholder: show simple confirmation
    alert('Added: '+title);
    form.reset();
  });
});