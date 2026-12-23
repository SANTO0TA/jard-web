if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
// Replaces the Android file saver with the iOS Share Sheet.
window.Android = {
  save(name, b64) {
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const file = new File([bytes], name, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const download = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
    };
    if (navigator.canShare && navigator.canShare({ files: [file] }))
      navigator.share({ files: [file] }).catch(e => { if (e.name !== 'AbortError') download(); });
    else download();
  }
};
