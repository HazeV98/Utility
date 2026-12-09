// =====================================================================================
// MESSAGGI - interfaccia moderna Utility (chat private)
// =====================================================================================
const TIMER = [
    { valore: 0, etichetta: 'Mai', dettaglio: 'I messaggi restano disponibili' },
    { valore: 86400, etichetta: '24 ore', dettaglio: 'Si eliminano 24 ore dopo l’invio' },
    { valore: 604800, etichetta: '7 giorni', dettaglio: 'Si eliminano dopo una settimana' },
    { valore: 2592000, etichetta: '30 giorni', dettaglio: 'Si eliminano dopo un mese' },
    { valore: 7776000, etichetta: '90 giorni', dettaglio: 'Si eliminano dopo tre mesi' }
];
let stato = null;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dataOra = v => { const d = new Date(v); return isNaN(d) ? '' : d.toLocaleString('it-IT',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}); };
const ora = v => { const d = new Date(v); return isNaN(d) ? '' : d.toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'}); };

export async function avviaMotoreMessaggi(db, auth) {
    if (!auth?.currentUser) return;
    stato?.stop?.();
    const overlay = creaOverlay();
    const host = overlay.querySelector('#modal-messaggi-main');
    const s = { auth, host, overlay, conversazioni: [], attiva: null, messaggi: [], utenti: [], polling: null, ricercaTimer: null, busy: false, archiviate: false, chiudi: null };
    stato = s;
    const token = async () => { if (!auth.currentUser) throw new Error('Sessione scaduta'); return auth.currentUser.getIdToken(); };
    const api = async (path, opts = {}) => {
        const t = await token();
        const headers = { Authorization: 'Bearer ' + t, ...(opts.body && !(opts.body instanceof FormData) ? {'Content-Type':'application/json'} : {}), ...(opts.headers || {}) };
        const r = await fetch((window.URL_BACKEND || '') + '/api/messaggi' + path, { ...opts, headers });
        let j = {}; try { j = await r.json(); } catch (_) {}
        if (!r.ok) throw new Error(j.errore || `Errore server (${r.status})`);
        return j;
    };
    s.api = api;
    const chiudi = () => { if (s.chiuso) return; s.chiuso = true; s.stop(); document.removeEventListener('keydown', onEsc); document.body.style.overflow = s.overflowPrecedente || ''; overlay.remove(); if (stato === s) stato = null; };
    s.chiudi = chiudi;
    s.stop = () => { clearInterval(s.polling); clearTimeout(s.ricercaTimer); };
    const onEsc = e => { if (e.key === 'Escape') { const dialog = host.querySelector('.msg-dialog-backdrop:not([hidden])'); if (dialog) dialog.remove(); else chiudi(); } };
    document.addEventListener('keydown', onEsc);
    s.overflowPrecedente = document.body.style.overflow; document.body.style.overflow = 'hidden';

    host.innerHTML = `
    <style>
      #modal-messaggi-main{--msg-accent:var(--primary,#3978d6);--msg-panel:var(--surface,#fff);--msg-bg:var(--background,#f4f6fa);--msg-border:var(--border-color,#e4e8ef);--msg-text:var(--text-main,#202938);--msg-muted:color-mix(in srgb,var(--msg-text) 58%,transparent);width:min(1120px,calc(100vw - 32px));height:min(790px,calc(100dvh - 48px));max-height:calc(100dvh - 48px);min-height:0;position:relative;color:var(--msg-text);font-family:inherit;}
      #modal-messaggi-main *{box-sizing:border-box} #modal-messaggi-main .msg-shell{height:100%;width:100%;display:flex;overflow:hidden;border:1px solid var(--msg-border);border-radius:22px;background:var(--msg-panel);box-shadow:0 28px 90px #0004;}
      #modal-messaggi-main .msg-side{width:360px;flex:0 0 360px;display:flex;flex-direction:column;min-width:0;background:var(--msg-panel);border-right:1px solid var(--msg-border)}
      #modal-messaggi-main .msg-side-head{padding:22px 20px 14px;display:flex;align-items:center;justify-content:space-between;gap:12px}
      #modal-messaggi-main .msg-brand{display:flex;align-items:center;gap:11px}.msg-brand-icon{width:42px;height:42px;border-radius:14px;display:grid;place-items:center;background:color-mix(in srgb,var(--msg-accent) 14%,transparent);color:var(--msg-accent);font-size:21px}
      #modal-messaggi-main .msg-title{font-size:22px;font-weight:850;letter-spacing:-.6px;line-height:1.1} #modal-messaggi-main .msg-subtitle{font-size:12px;color:var(--msg-muted);margin-top:4px}
      #modal-messaggi-main .msg-close{width:36px;height:36px;border:0;border-radius:11px;background:var(--msg-bg);color:var(--msg-muted);font-size:19px;cursor:pointer;display:grid;place-items:center;transition:.18s}
      #modal-messaggi-main .msg-close:hover{background:#e84e5a;color:white}
      #modal-messaggi-main .msg-search-wrap{padding:4px 16px 14px;position:relative} #modal-messaggi-main .msg-search-icon{position:absolute;left:30px;top:17px;color:var(--msg-muted);pointer-events:none}
      #modal-messaggi-main .msg-search{width:100%;height:44px;border:1px solid var(--msg-border);border-radius:13px;background:var(--msg-bg);padding:0 14px 0 40px;color:var(--msg-text);font:inherit;font-size:13px;outline:none;transition:.2s}
      #modal-messaggi-main .msg-search:focus{border-color:var(--msg-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--msg-accent) 15%,transparent);background:var(--msg-panel)}
      #modal-messaggi-main .msg-tabs{display:flex;gap:6px;padding:0 16px 12px;border-bottom:1px solid var(--msg-border)} #modal-messaggi-main .msg-tab{border:0;background:transparent;color:var(--msg-muted);padding:8px 12px;border-radius:10px;font:inherit;font-size:12px;font-weight:700;cursor:pointer}
      #modal-messaggi-main .msg-tab.active{background:color-mix(in srgb,var(--msg-accent) 13%,transparent);color:var(--msg-accent)}
      #modal-messaggi-main .msg-list{overflow:auto;flex:1;padding:7px 8px 12px;overscroll-behavior:contain} #modal-messaggi-main .msg-empty{margin:auto;text-align:center;color:var(--msg-muted);padding:28px 22px;font-size:13px;line-height:1.5}
      #modal-messaggi-main .msg-swipe{position:relative;overflow:hidden;border-radius:14px;margin:3px 0;touch-action:pan-y} #modal-messaggi-main .msg-swipe-actions{position:absolute;right:0;top:0;bottom:0;display:flex;align-items:stretch;width:152px;background:var(--msg-bg)}
      #modal-messaggi-main .msg-swipe-actions button{flex:1;border:0;color:white;font-size:11px;font-weight:750;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;cursor:pointer}
      #modal-messaggi-main .msg-swipe-actions .archive{background:#65758b} #modal-messaggi-main .msg-swipe-actions .delete{background:#d94c58}
      #modal-messaggi-main .msg-contact{position:relative;z-index:1;display:flex;gap:11px;align-items:center;padding:12px 10px;background:var(--msg-panel);cursor:pointer;border:1px solid transparent;transition:transform .2s ease,background .15s}
      #modal-messaggi-main .msg-contact:hover{background:var(--msg-bg)} #modal-messaggi-main .msg-contact.active{background:color-mix(in srgb,var(--msg-accent) 9%,var(--msg-panel));border-color:color-mix(in srgb,var(--msg-accent) 20%,transparent)}
      #modal-messaggi-main .msg-avatar{width:46px;height:46px;border-radius:16px;flex:0 0 46px;display:grid;place-items:center;background:linear-gradient(145deg,color-mix(in srgb,var(--msg-accent) 85%,white),color-mix(in srgb,var(--msg-accent) 65%,#263d6a));color:#fff;font-size:14px;font-weight:850;letter-spacing:.3px}
      #modal-messaggi-main .msg-contact-main{min-width:0;flex:1} #modal-messaggi-main .msg-contact-top{display:flex;align-items:center;justify-content:space-between;gap:8px} #modal-messaggi-main .msg-contact-name{font-size:13px;font-weight:780;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      #modal-messaggi-main .msg-preview{font-size:11px;color:var(--msg-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:5px} #modal-messaggi-main .msg-date{font-size:10px;color:var(--msg-muted);white-space:nowrap}
      #modal-messaggi-main .msg-count{min-width:19px;height:19px;border-radius:20px;padding:0 6px;background:var(--msg-accent);color:#fff;display:grid;place-items:center;font-size:10px;font-weight:800}
      #modal-messaggi-main .msg-results{max-height:240px;overflow:auto;border-bottom:1px solid var(--msg-border)} #modal-messaggi-main .msg-results:empty{display:none} #modal-messaggi-main .msg-result-label{padding:10px 18px 4px;color:var(--msg-muted);font-size:10px;text-transform:uppercase;letter-spacing:.8px;font-weight:800}
      #modal-messaggi-main .msg-main{display:flex;flex:1;min-width:0;flex-direction:column;background:var(--msg-bg)} #modal-messaggi-main .msg-welcome{margin:auto;text-align:center;max-width:340px;padding:30px;color:var(--msg-muted)}
      #modal-messaggi-main .msg-welcome-icon{width:76px;height:76px;margin:0 auto 18px;border-radius:25px;background:color-mix(in srgb,var(--msg-accent) 12%,transparent);color:var(--msg-accent);display:grid;place-items:center;font-size:34px}
      #modal-messaggi-main .msg-chathead{padding:14px 20px;min-height:76px;border-bottom:1px solid var(--msg-border);display:flex;align-items:center;gap:12px;background:var(--msg-panel)}
      #modal-messaggi-main .msg-chat-title{font-weight:820;font-size:14px} #modal-messaggi-main .msg-chat-presence{font-size:11px;color:var(--msg-muted);margin-top:3px}
      #modal-messaggi-main .msg-icon-btn{width:36px;height:36px;border:1px solid var(--msg-border);border-radius:11px;background:var(--msg-panel);color:var(--msg-muted);cursor:pointer;font-size:16px;display:grid;place-items:center}
      #modal-messaggi-main .msg-icon-btn:hover{color:var(--msg-accent);border-color:var(--msg-accent)} #modal-messaggi-main .msg-chatbody{flex:1;overflow:auto;padding:22px 24px;display:flex;flex-direction:column;gap:9px;overscroll-behavior:contain}
      #modal-messaggi-main .msg-day{align-self:center;background:var(--msg-panel);color:var(--msg-muted);font-size:10px;padding:6px 11px;border-radius:20px;margin:6px 0 10px}
      #modal-messaggi-main .msg-bubble{max-width:min(76%,580px);padding:11px 13px;border-radius:17px 17px 17px 5px;background:var(--msg-panel);border:1px solid var(--msg-border);overflow-wrap:anywhere;box-shadow:0 2px 8px #1c2a3a08;font-size:13px;line-height:1.48}
      #modal-messaggi-main .msg-bubble.mine{align-self:flex-end;background:color-mix(in srgb,var(--msg-accent) 12%,var(--msg-panel));border-color:color-mix(in srgb,var(--msg-accent) 22%,var(--msg-border));border-radius:17px 17px 5px 17px}
      #modal-messaggi-main .msg-bubble.system{align-self:center;max-width:90%;font-size:11px;color:var(--msg-muted);background:color-mix(in srgb,var(--msg-panel) 75%,var(--msg-bg));border:0;border-radius:20px;text-align:center}
      #modal-messaggi-main .msg-time{font-size:9px;color:var(--msg-muted);text-align:right;margin-top:5px} #modal-messaggi-main .msg-attach{max-width:100%;max-height:320px;border-radius:11px;display:block} #modal-messaggi-main video.msg-attach{width:min(430px,100%)}
      #modal-messaggi-main .msg-file{display:flex;align-items:center;gap:10px;padding:11px;border-radius:11px;background:var(--msg-bg);text-decoration:none;color:inherit;font-size:12px}
      #modal-messaggi-main .msg-compose{padding:14px 18px;display:flex;gap:9px;align-items:flex-end;background:var(--msg-panel);border-top:1px solid var(--msg-border)}
      #modal-messaggi-main .msg-compose textarea{flex:1;resize:none;min-height:44px;max-height:130px;border:1px solid var(--msg-border);border-radius:14px;padding:12px 14px;background:var(--msg-bg);color:var(--msg-text);font:inherit;font-size:13px;outline:none}
      #modal-messaggi-main .msg-compose textarea:focus{border-color:var(--msg-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--msg-accent) 12%,transparent)}
      #modal-messaggi-main .msg-send{height:44px;min-width:78px;border:0;border-radius:13px;background:var(--msg-accent);color:white;font-weight:800;font-size:12px;cursor:pointer;box-shadow:0 4px 12px color-mix(in srgb,var(--msg-accent) 25%,transparent)}
      #modal-messaggi-main .msg-send:disabled{opacity:.55;cursor:wait} #modal-messaggi-main .msg-attach-btn{height:44px;width:44px;border:1px solid var(--msg-border);border-radius:13px;background:var(--msg-panel);color:var(--msg-muted);font-size:20px;cursor:pointer}
      #modal-messaggi-main .msg-dialog-backdrop{position:absolute;inset:0;z-index:20;background:#10182788;display:grid;place-items:center;padding:16px;border-radius:22px;backdrop-filter:blur(4px)}
      #modal-messaggi-main .msg-dialog{width:min(410px,100%);background:var(--msg-panel);color:var(--msg-text);border:1px solid var(--msg-border);border-radius:20px;padding:22px;box-shadow:0 22px 70px #0004}
      #modal-messaggi-main .msg-dialog-head{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;margin-bottom:8px} #modal-messaggi-main .msg-dialog-title{font-size:17px;font-weight:850}
      #modal-messaggi-main .msg-dialog-desc{font-size:12px;color:var(--msg-muted);line-height:1.5;margin:6px 0 16px}
      #modal-messaggi-main .msg-timer-option{width:100%;display:flex;align-items:center;gap:12px;text-align:left;padding:11px 10px;border:1px solid var(--msg-border);border-radius:12px;background:var(--msg-panel);color:inherit;margin:7px 0;cursor:pointer}
      #modal-messaggi-main .msg-timer-option.selected{border-color:var(--msg-accent);background:color-mix(in srgb,var(--msg-accent) 9%,var(--msg-panel))} #modal-messaggi-main .msg-radio{width:18px;height:18px;border:1.5px solid var(--msg-muted);border-radius:50%;display:grid;place-items:center;flex:0 0 18px}
      #modal-messaggi-main .msg-timer-option.selected .msg-radio{border-color:var(--msg-accent)} #modal-messaggi-main .msg-timer-option.selected .msg-radio:after{content:'';width:9px;height:9px;border-radius:50%;background:var(--msg-accent)}
      #modal-messaggi-main .msg-timer-name{font-size:13px;font-weight:780} #modal-messaggi-main .msg-timer-detail{font-size:10px;color:var(--msg-muted);margin-top:3px}
      #modal-messaggi-main .msg-dialog-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:17px} #modal-messaggi-main .msg-dialog-btn{padding:10px 14px;border:1px solid var(--msg-border);border-radius:11px;background:var(--msg-bg);color:inherit;font:inherit;font-size:12px;font-weight:750;cursor:pointer}
      #modal-messaggi-main .msg-dialog-btn.primary{background:var(--msg-accent);border-color:var(--msg-accent);color:white}
      @media(max-width:720px){#modal-messaggi-main{width:100vw;height:100dvh;max-height:100dvh}#modal-messaggi-main .msg-shell{border-radius:0;border:0}#modal-messaggi-main .msg-side{width:100%;flex-basis:100%;border:0}#modal-messaggi-main .msg-main{display:none}#modal-messaggi-main .msg-shell.chat-open .msg-side{display:none}#modal-messaggi-main .msg-shell.chat-open .msg-main{display:flex}#modal-messaggi-main .msg-chathead{padding:12px 14px;min-height:68px}#modal-messaggi-main .msg-chatbody{padding:16px 13px}#modal-messaggi-main .msg-bubble{max-width:88%}#modal-messaggi-main .msg-compose{padding:10px}#modal-messaggi-main .msg-send{min-width:60px}#modal-messaggi-main .msg-dialog-backdrop{border-radius:0}}
      @media(prefers-reduced-motion:reduce){#modal-messaggi-main *{transition:none!important;scroll-behavior:auto!important}}
    </style>
    <div class="msg-shell" id="msg-shell">
      <aside class="msg-side">
        <div class="msg-side-head"><div class="msg-brand"><div class="msg-brand-icon">✉</div><div><div class="msg-title">Messaggi</div><div class="msg-subtitle">La tua messaggistica Utility</div></div></div><button class="msg-close" id="msg-close" title="Chiudi" aria-label="Chiudi">×</button></div>
        <div class="msg-search-wrap"><span class="msg-search-icon">⌕</span><input class="msg-search" id="msg-search" placeholder="Cerca chat o un collega…" autocomplete="off"></div>
        <div class="msg-tabs"><button class="msg-tab active" data-tab="chat">Conversazioni</button><button class="msg-tab" data-tab="archivio">Archiviate</button></div>
        <div class="msg-results" id="msg-results"></div><div class="msg-list" id="msg-list"><div class="msg-empty">Caricamento conversazioni…</div></div>
      </aside>
      <section class="msg-main"><div class="msg-welcome"><div class="msg-welcome-icon">✉</div><div style="font-size:18px;font-weight:850;color:var(--msg-text);margin-bottom:7px">Tutto parte da qui</div><div>Seleziona una conversazione oppure cerca un collega dalla barra qui a sinistra per iniziare a scrivere.</div></div></section>
    </div>`;
    const shell = host.querySelector('#msg-shell'), list = host.querySelector('#msg-list'), results = host.querySelector('#msg-results'), main = host.querySelector('.msg-main'), search = host.querySelector('#msg-search');
    host.querySelector('#msg-close').onclick = chiudi;
    const nomeUtente = u => u?.nome || 'Collega';
    const avatar = nome => esc((nome || '?').trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase());
    const formatUltimo = c => c.ultimo?.creato ? dataOra(c.ultimo.creato) : '';

    const caricaConversazioni = async () => {
        const r = await api('/conversazioni' + (s.archiviate ? '?archiviate=1' : ''));
        s.conversazioni = r.conversazioni || [];
        const filtro = search.value.trim().toLocaleLowerCase('it');
        const arr = s.conversazioni.filter(c => !filtro || `${c.nome} ${c.ultimo?.testo || ''}`.toLocaleLowerCase('it').includes(filtro));
        list.innerHTML = arr.length ? arr.map(c => `<div class="msg-swipe" data-swipe="${esc(c.id)}"><div class="msg-swipe-actions"><button class="archive" data-action="archive" data-id="${esc(c.id)}"><span>▣</span>${s.archiviate?'Ripristina':'Archivia'}</button><button class="delete" data-action="delete" data-id="${esc(c.id)}"><span>⌫</span>Elimina</button></div><div class="msg-contact ${s.attiva===c.id?'active':''}" data-id="${esc(c.id)}"><div class="msg-avatar">${avatar(c.nome)}</div><div class="msg-contact-main"><div class="msg-contact-top"><div class="msg-contact-name">${esc(c.nome)}</div><div class="msg-date">${formatUltimo(c)}</div></div><div class="msg-preview">${esc(c.ultimo?.testo || 'Nessun messaggio')}</div></div>${c.non_letti?`<span class="msg-count">${c.non_letti}</span>`:''}</div></div>`).join('') : `<div class="msg-empty">${s.archiviate?'Non hai conversazioni archiviate.':'Nessuna conversazione ancora.'}<br><span style="font-size:11px">Cerca un collega qui sopra per iniziare una chat.</span></div>`;
        bindSwipe();
    };
    const htmlAllegato = a => {
        const url = esc((window.URL_BACKEND || '') + a.url);
        if (a.mime.startsWith('image/')) return `<a href="${url}" target="_blank" rel="noopener"><img class="msg-attach" src="${url}" loading="lazy" alt="${esc(a.nome_originale)}"></a>`;
        if (a.mime.startsWith('video/')) return `<video class="msg-attach" controls preload="metadata"><source src="${url}" type="${esc(a.mime)}"></video>`;
        return `<div style="width:min(420px,100%)"><iframe src="${url}" title="Anteprima ${esc(a.nome_originale)}" style="width:100%;height:250px;border:1px solid var(--msg-border);border-radius:10px;background:white"></iframe><a class="msg-file" href="${url}?download=1" target="_blank" rel="noopener"><span style="font-size:22px">▤</span><span style="min-width:0;overflow-wrap:anywhere">${esc(a.nome_originale)}<small style="display:block;color:var(--msg-muted);margin-top:3px">PDF · ${Math.max(1,Math.round(a.dimensione/1024))} KB · Scarica</small></span></a></div>`;
    };
    const renderChat = async id => {
        s.attiva = id; shell.classList.add('chat-open');
        const c = s.conversazioni.find(x=>x.id===id); if (!c) return;
        main.innerHTML = `<div class="msg-chathead"><button class="msg-icon-btn" id="msg-back" aria-label="Torna alle conversazioni" title="Indietro" style="display:none">‹</button><div class="msg-avatar">${avatar(c.nome)}</div><div style="min-width:0;flex:1"><div class="msg-chat-title">${esc(c.nome)}</div><div class="msg-chat-presence">Conversazione privata</div></div><button class="msg-icon-btn" id="msg-settings" title="Impostazioni chat" aria-label="Impostazioni chat">⚙</button></div><div class="msg-chatbody" id="msg-chatbody"><div class="msg-empty">Caricamento…</div></div><div class="msg-compose"><button class="msg-attach-btn" id="msg-file" title="Allega foto, video o PDF" aria-label="Allega">＋</button><input id="msg-file-input" type="file" accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm,application/pdf" hidden><textarea id="msg-text" placeholder="Scrivi un messaggio…" rows="1"></textarea><button class="msg-send" id="msg-send">Invia</button></div>`;
        const back = main.querySelector('#msg-back'); back.style.display = matchMedia('(max-width:720px)').matches ? 'grid' : 'none'; back.onclick = () => { shell.classList.remove('chat-open'); s.attiva = null; };
        await caricaMessaggi(true);
        main.querySelector('#msg-send').onclick = inviaTesto;
        main.querySelector('#msg-text').addEventListener('keydown', e => { if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();inviaTesto();} });
        main.querySelector('#msg-file').onclick = () => main.querySelector('#msg-file-input').click();
        main.querySelector('#msg-file-input').onchange = inviaFile;
        main.querySelector('#msg-settings').onclick = impostazioni;
    };
    const caricaMessaggi = async segna => {
        if (!s.attiva) return;
        const id = s.attiva;
        const r = await api(`/conversazioni/${encodeURIComponent(id)}/messaggi?limite=100`); if (s.attiva !== id) return;
        s.messaggi = r.messaggi || [];
        const body = main.querySelector('#msg-chatbody'); if (!body) return;
        body.innerHTML = s.messaggi.length ? s.messaggi.map(m => {
            if(m.tipo==='sistema') return `<div class="msg-bubble system">${esc(m.testo)}<div class="msg-time">${dataOra(m.creato)}</div></div>`;
            const mio = m.mittente_uid === auth.currentUser.uid;
            return `<div class="msg-bubble ${mio?'mine':''}">${m.tipo==='file'&&m.allegato?htmlAllegato(m.allegato):esc(m.testo).replace(/\n/g,'<br>')}<div class="msg-time">${ora(m.creato)}${mio?(m.stato==='letto'?' · ✓✓':' · ✓'):''}</div></div>`;
        }).join('') : '<div class="msg-empty">È l’inizio della conversazione 👋<br>Invia il primo messaggio.</div>';
        if (segna && s.messaggi.length) { await api(`/conversazioni/${encodeURIComponent(id)}/letto`, {method:'POST',body:JSON.stringify({ultimo_id:s.messaggi[s.messaggi.length-1].id})}); window.controllaMessaggi?.(); }
        body.scrollTop = body.scrollHeight;
    };
    const inviaTesto = async () => {
        const input = main.querySelector('#msg-text'), testo = input?.value.trim(); if(!testo || s.busy) return;
        s.busy = true; const btn = main.querySelector('#msg-send'); if(btn) btn.disabled = true;
        try { await api(`/conversazioni/${encodeURIComponent(s.attiva)}/messaggi`,{method:'POST',body:JSON.stringify({testo})}); input.value=''; await caricaMessaggi(false); await caricaConversazioni(); }
        catch(e){ alert(e.message); } finally { s.busy=false; if(main.querySelector('#msg-send')) main.querySelector('#msg-send').disabled=false; input?.focus(); }
    };
    const inviaFile = async ev => {
        const file = ev.target.files?.[0]; if(!file) return;
        if(file.size > 100*1024*1024){ alert('Il file supera il limite di 100 MB'); ev.target.value=''; return; }
        const fd = new FormData(); fd.append('file',file);
        const btn = main.querySelector('#msg-file'); if(btn) btn.disabled = true;
        try { await api(`/conversazioni/${encodeURIComponent(s.attiva)}/allegati`,{method:'POST',body:fd}); await caricaMessaggi(false); await caricaConversazioni(); }
        catch(e){ alert(e.message); } finally { ev.target.value=''; if(btn) btn.disabled=false; }
    };
    const impostazioni = () => {
        const c = s.conversazioni.find(x=>x.id===s.attiva); if(!c) return;
        const backdrop = document.createElement('div'); backdrop.className='msg-dialog-backdrop';
        let selezionato = c.timer_sec || 0;
        const disegna = () => { backdrop.innerHTML = `<div class="msg-dialog" role="dialog" aria-modal="true" aria-labelledby="msg-timer-title"><div class="msg-dialog-head"><div><div class="msg-dialog-title" id="msg-timer-title">Messaggi effimeri</div><div class="msg-dialog-desc">Scegli dopo quanto tempo eliminare automaticamente i messaggi di questa chat. L’impostazione vale per entrambi i partecipanti e parte dall’invio.</div></div><button class="msg-close" data-close aria-label="Chiudi">×</button></div>${TIMER.map(t=>`<button class="msg-timer-option ${selezionato===t.valore?'selected':''}" data-timer="${t.valore}"><span class="msg-radio"></span><span><span class="msg-timer-name">${t.etichetta}</span><span class="msg-timer-detail">${t.dettaglio}</span></span></button>`).join('')}<div class="msg-dialog-actions"><button class="msg-dialog-btn" data-close>Annulla</button><button class="msg-dialog-btn primary" data-save>Salva impostazione</button></div></div>`; };
        disegna(); host.append(backdrop);
        backdrop.addEventListener('click',e=>{ if(e.target===backdrop || e.target.closest('[data-close]')) backdrop.remove(); const opt=e.target.closest('[data-timer]'); if(opt){selezionato=Number(opt.dataset.timer);disegna();} });
        backdrop.addEventListener('click',async e=>{ if(!e.target.closest('[data-save]')) return; const b=backdrop.querySelector('[data-save]'); b.disabled=true;b.textContent='Salvataggio…'; try{await api(`/conversazioni/${encodeURIComponent(s.attiva)}/timer`,{method:'PUT',body:JSON.stringify({secondi:selezionato})});backdrop.remove();await caricaConversazioni();await caricaMessaggi(false);}catch(err){alert(err.message);b.disabled=false;b.textContent='Salva impostazione';} });
    };
    const cercaUtenti = async termine => {
        if(termine.trim().length<2){results.innerHTML='';return;}
        try { const r=await api('/utenti?q='+encodeURIComponent(termine)); s.utenti=r.utenti||[];
            results.innerHTML=s.utenti.length?`<div class="msg-result-label">Colleghi</div>`+s.utenti.map(u=>`<div class="msg-contact" data-user="${esc(u.uid)}"><div class="msg-avatar">${avatar(u.nome)}</div><div class="msg-contact-main"><div class="msg-contact-name">${esc(u.nome)}</div><div class="msg-preview">${esc(u.matricola?'Matricola '+u.matricola:'Tocca per aprire una chat')}</div></div><span style="color:var(--msg-accent);font-size:18px">＋</span></div>`).join(''):'<div class="msg-empty">Nessun collega trovato nella rubrica locale</div>';
        } catch(e){results.innerHTML=`<div class="msg-empty">${esc(e.message)}</div>`;}
    };
    search.addEventListener('input',e=>{
        clearTimeout(s.ricercaTimer); const term=e.target.value;
        s.ricercaTimer=setTimeout(()=>{if(term.trim().length>=2)cercaUtenti(term);else{results.innerHTML='';caricaConversazioni().catch(console.warn);}},260);
    });
    host.querySelectorAll('[data-tab]').forEach(b=>b.onclick=async()=>{s.archiviate=b.dataset.tab==='archivio';host.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===b));await caricaConversazioni();});
    host.addEventListener('click',async e=>{
        const action=e.target.closest('[data-action]');
        if(action){e.stopPropagation();const id=action.dataset.id;
            if(action.dataset.action==='archive'){
                try{await api(`/conversazioni/${encodeURIComponent(id)}/archivio`,{method:'PUT',body:JSON.stringify({archiviata:!s.archiviate})});if(s.attiva===id){s.attiva=null;shell.classList.remove('chat-open');main.innerHTML='<div class="msg-welcome"><div class="msg-welcome-icon">✉</div><div style="font-weight:850">Conversazione aggiornata</div></div>';}await caricaConversazioni();}catch(err){alert(err.message);}
            } else if(confirm('Eliminare questa conversazione dalla tua lista? L’altro partecipante continuerà a vedere la propria cronologia.')){
                try{await api(`/conversazioni/${encodeURIComponent(id)}`,{method:'DELETE'});if(s.attiva===id){s.attiva=null;shell.classList.remove('chat-open');main.innerHTML='<div class="msg-welcome"><div class="msg-welcome-icon">✉</div><div style="font-weight:850">Conversazione eliminata dalla tua lista</div></div>';}await caricaConversazioni();}catch(err){alert(err.message);}
            }return;
        }
        const user=e.target.closest('[data-user]');
        if(user){try{const r=await api('/conversazioni',{method:'POST',body:JSON.stringify({uid:user.dataset.user})});results.innerHTML='';search.value='';s.archiviate=false;host.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x.dataset.tab==='chat'));await caricaConversazioni();await renderChat(r.id);}catch(err){alert(err.message);}return;}
        const chat=e.target.closest('.msg-contact[data-id]'); if(chat) renderChat(chat.dataset.id);
    });
    function bindSwipe(){
        list.querySelectorAll('.msg-swipe').forEach(row=>{
            const card=row.querySelector('.msg-contact');let startX=0,startY=0,dx=0,tracking=false,swiped=false;
            card.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;startX=e.clientX;startY=e.clientY;dx=0;tracking=true;card.setPointerCapture?.(e.pointerId);});
            card.addEventListener('pointermove',e=>{if(!tracking)return;const x=e.clientX-startX,y=e.clientY-startY;if(Math.abs(y)>Math.abs(x)+4)return;dx=Math.max(-152,Math.min(0,x));if(dx<0)card.style.transform=`translateX(${dx}px)`;});
            const end=()=>{if(!tracking)return;tracking=false;const reveal=dx<-65;card.style.transform=reveal?'translateX(-152px)':'';if(reveal){swiped=true;setTimeout(()=>{swiped=false;},450);}};
            card.addEventListener('click',e=>{if(swiped){e.preventDefault();e.stopPropagation();swiped=false;}},true);
            card.addEventListener('pointerup',end);card.addEventListener('pointercancel',end);
        });
    }
    overlay.addEventListener('click',e=>{if(e.target===overlay)chiudi();});
    await caricaConversazioni();
    s.polling=setInterval(async()=>{if(document.hidden||s.chiuso)return;try{await caricaConversazioni();if(s.attiva)await caricaMessaggi(true);}catch(e){console.warn('Messaggi: aggiornamento:',e.message);}},12000);
}

function creaOverlay(){
    const overlay=document.createElement('div'); overlay.className='msg-overlay';
    overlay.style.cssText='position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(8,15,28,.62);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);';
    const host=document.createElement('div');host.id='modal-messaggi-main';overlay.append(host);document.body.append(overlay);return overlay;
}
