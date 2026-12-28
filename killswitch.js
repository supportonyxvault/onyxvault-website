// killswitch.js - Fixed 2026-12-28: dropZone handler + Progress-Overlay fuer Kill-Signal
'use strict';

document.addEventListener('DOMContentLoaded', function() {
  const fileInput = document.getElementById('fileInput');
  const dropZone  = document.getElementById('dropZone');

  ['dragover','dragenter'].forEach(ev => dropZone.addEventListener(ev, e => { e.preventDefault(); dropZone.style.borderColor = 'var(--red)'; }));
  ['dragleave','drop'].forEach(ev => dropZone.addEventListener(ev, e => { e.preventDefault(); dropZone.style.borderColor = ''; }));
  dropZone.addEventListener('drop', e => { if (e.dataTransfer.files.length) processFile(e.dataTransfer.files[0]); });

  // FIX: dropZone click -> fileInput.click() (war broken)
  dropZone.addEventListener('click', function(ev) { fileInput.click(); });

  fileInput.addEventListener('change', e => { if (e.target.files.length) processFile(e.target.files[0]); });

  const triggerBtn = document.getElementById('auto_handler_1');
  if (triggerBtn) triggerBtn.addEventListener('click', function(ev) { triggerKillNow(); });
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
      OnyxUI.status('uploadStatus', 'Tresor identifiziert - bereit zum Ausloesen', 'ok');
      document.getElementById('displayAppId').textContent = res.appId;
      document.getElementById('killSection').style.display = 'block';
    } else {
      OnyxUI.status('uploadStatus', res.error, 'err');
      alert('Fehler: ' + res.error);
    }
  };
  img.onerror = () => { OnyxUI.status('uploadStatus', 'Bild konnte nicht geladen werden.', 'err'); };
  img.src = URL.createObjectURL(file);
}

async function triggerKillNow() {
  if (!Hermes.isReady()) {
    alert('Bitte zuerst Master-QR hochladen.');
    return;
  }
  if (!confirm('KILL SWITCH JETZT AUSLOESEN?\n\nDiese Aktion ist UNUMKEHRBAR!\nAlle ONYX-VAULT-Daten werden forensisch vernichtet.\n\nFortfahren?')) return;

  OnyxProgress.show('Kill-Signal wird gesendet', 'var(--red)');
  OnyxProgress.log('Signiere Kill-Event (Nostr Kind 30078 - GONE)...');
  OnyxProgress.set(5);
  const animInterval = OnyxProgress.animate(5, 85, 12000);
  OnyxProgress.log('Verbinde zu Nostr-Relays (nur .onion ueber Tor)...');
  try {
    const res = await Hermes.sendKillCommand();
    clearInterval(animInterval);
    if (res.ok) {
      OnyxProgress.set(100, 'An ' + res.relaysReached + '/' + res.relaysTotal + ' Relays publiziert!');
      OnyxProgress.log('Event-ID: ' + res.eventId.substring(0,16) + '...');
      OnyxProgress.log('Tresor wird bei naechster Verbindung vernichtet.');
      setTimeout(() => {
        OnyxProgress.hide();
        alert('KILL-SIGNAL GESENDET\n\n' + res.relaysReached + '/' + res.relaysTotal + ' Nostr-Relays erreicht\nEvent: ' + res.eventId.substring(0,16) + '...\n\nDein Tresor wird bei der naechsten Verbindung vernichtet.');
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