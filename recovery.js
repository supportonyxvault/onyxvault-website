// recovery.js - Fixed 2026-12-28: dropZone handler + Progress-Overlay fuer Nostr-Versand
'use strict';

document.addEventListener('DOMContentLoaded', function() {
  const fileInput = document.getElementById('fileInput');
  const dropZone  = document.getElementById('dropZone');

  // Drag-Drop Styling
  ['dragover','dragenter'].forEach(ev => dropZone.addEventListener(ev, e => { e.preventDefault(); dropZone.style.borderColor = 'var(--teal)'; }));
  ['dragleave','drop'].forEach(ev => dropZone.addEventListener(ev, e => { e.preventDefault(); dropZone.style.borderColor = ''; }));
  dropZone.addEventListener('drop', e => { if (e.dataTransfer.files.length) processFile(e.dataTransfer.files[0]); });

  // FIX: dropZone click -> fileInput.click() (war broken)
  dropZone.addEventListener('click', function(ev) { fileInput.click(); });

  // File select
  fileInput.addEventListener('change', e => { if (e.target.files.length) processFile(e.target.files[0]); });

  // Send button handler
  const sendBtn = document.getElementById('auto_handler_1');
  if (sendBtn) sendBtn.addEventListener('click', function(ev) { sendRecoveryNow(); });
});

async function processFile(file) {
  OnyxUI.status('uploadStatus', 'Lese ' + file.name + '...', 'info');
  const img = new Image();
  img.onload = async () => {
    OnyxUI.status('uploadStatus', 'Scanne QR-Code...', 'info');
    const canvas = document.createElement('canvas');
    canvas.width = img.width; canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(imgData.data, imgData.width, imgData.height);
    if (!code) {
      OnyxUI.status('uploadStatus', 'Kein QR-Code im Bild erkannt.', 'err');
      alert('Kein QR-Code im Bild erkannt.');
      return;
    }
    OnyxUI.status('uploadStatus', 'Pruefe Master-QR...', 'info');
    const res = await Hermes.saveIdentity(code.data);
    if (res.ok) {
      OnyxUI.status('uploadStatus', 'Tresor identifiziert - bereit zum Senden', 'ok');
      document.getElementById('displayAppId').textContent = res.appId;
      document.getElementById('actionSection').style.display = 'block';
    } else {
      OnyxUI.status('uploadStatus', res.error, 'err');
      alert('Fehler: ' + res.error);
    }
  };
  img.onerror = () => { OnyxUI.status('uploadStatus', 'Bild konnte nicht geladen werden.', 'err'); };
  img.src = URL.createObjectURL(file);
}

async function sendRecoveryNow() {
  if (!Hermes.isReady()) {
    alert('Bitte zuerst Master-QR hochladen.');
    return;
  }
  OnyxProgress.show('Recovery-Signal wird gesendet', 'var(--teal)');
  OnyxProgress.log('Signiere Recovery-Event (Nostr Kind 30081)...');
  OnyxProgress.set(5);
  // Fake-animate up to 85% over 12s while Promise.all resolves in background
  const animInterval = OnyxProgress.animate(5, 85, 12000);
  OnyxProgress.log('Verbinde zu Nostr-Relays (nur .onion ueber Tor)...');
  try {
    const res = await Hermes.sendRecoveryCommand();
    clearInterval(animInterval);
    if (res.ok) {
      OnyxProgress.set(100, 'Fertig! An ' + res.relaysReached + '/' + res.relaysTotal + ' Relays publiziert.');
      OnyxProgress.log('Event-ID: ' + res.eventId.substring(0,16) + '...');
      OnyxProgress.log('Deine App entsperrt sich beim naechsten Online-Gehen.');
      setTimeout(() => {
        OnyxProgress.hide();
        alert('RECOVERY-SIGNAL GESENDET\n\n' + res.relaysReached + '/' + res.relaysTotal + ' Nostr-Relays erreicht\nEvent: ' + res.eventId.substring(0,16) + '...\n\nDeine App entsperrt sich beim naechsten Online-Gehen.');
      }, 2000);
    } else {
      OnyxProgress.set(0, 'Fehler: ' + (res.error || 'unbekannt'));
      setTimeout(() => {
        OnyxProgress.hide();
        alert('Nostr-Versand fehlgeschlagen: ' + (res.error || 'unbekannt'));
      }, 2000);
    }
  } catch (err) {
    clearInterval(animInterval);
    OnyxProgress.hide();
    alert('Fehler: ' + err.message);
  }
}