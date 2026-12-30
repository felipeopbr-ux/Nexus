document.addEventListener('keydown', (e) => {
  if (e.target.id === 'nvEmail' && e.key === 'Enter') {
    e.preventDefault();
    document.getElementById('nvPass').focus();
  }
});
