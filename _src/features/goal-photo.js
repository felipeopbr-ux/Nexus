let piggyPhotoDraft = '',
  piggyPhotoBusy = false,
  piggyPhotoToken = 0;
function paintPiggyPhoto() {
  const img = document.getElementById('piggyPhotoPreview');
  img.hidden = !piggyPhotoDraft;
  if (piggyPhotoDraft) img.src = piggyPhotoDraft;
  else img.removeAttribute('src');
}
function resetPiggyPhoto(id) {
  piggyPhotoToken++;
  piggyPhotoBusy = false;
  const p = appState.piggybanks.find((x) => x.id === id);
  piggyPhotoDraft = p?.coverImage || '';
  document.getElementById('piggyPhotoStatus').textContent = '';
  paintPiggyPhoto();
}
document.getElementById('piggyPhotoRemove').onclick = () => {
  piggyPhotoToken++;
  piggyPhotoBusy = false;
  piggyPhotoDraft = '';
  document.getElementById('piggyPhoto').value = '';
  document.getElementById('piggyPhotoStatus').textContent = 'Imagem removida ao salvar.';
  paintPiggyPhoto();
};
document.getElementById('piggyPhoto').onchange = async function () {
  const f = this.files[0];
  if (!f) return;
  const token = ++piggyPhotoToken;
  const status = document.getElementById('piggyPhotoStatus');
  piggyPhotoBusy = true;
  status.textContent = 'Preparando imagem…';
  let url;
  try {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type) || f.size > 15000000) throw Error();
    url = URL.createObjectURL(f);
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElement('canvas');
    const scale = Math.min(1, 960 / Math.max(img.width, img.height));
    c.width = Math.max(1, Math.round(img.width * scale));
    c.height = Math.max(1, Math.round(img.height * scale));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    if (token !== piggyPhotoToken) return;
    piggyPhotoDraft = c.toDataURL('image/jpeg', 0.76);
    paintPiggyPhoto();
    status.textContent = 'Imagem pronta. Salve o cofrinho.';
  } catch (e) {
    if (token === piggyPhotoToken)
      status.textContent = 'Não foi possível abrir a imagem. Use JPG, PNG ou WebP até 15 MB.';
  } finally {
    if (url) URL.revokeObjectURL(url);
    if (token === piggyPhotoToken) piggyPhotoBusy = false;
  }
};
