let rz;
window.addEventListener('resize', () => {
  clearTimeout(rz);
  rz = setTimeout(() => {
    const t = $('tab-accounts');
    if (t && !t.classList.contains('hidden')) {
      for (const id of ['acLine', 'acDonut']) $(id)?._redraw?.();
    }
  }, 200);
});
