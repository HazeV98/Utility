// =====================================================================================
// MESSAGGI - modulo frontend Utility (chat private)
// Avvio tramite ModuliLazyLoader: avviaMotoreMessaggi(db, auth, currentUserData, isAdmin)
// =====================================================================================
const TIMER = [{ valore: 0, etichetta: 'Mai' }, { valore: 86400, etichetta: '24 ore' }, { valore: 604800, etichetta: '7 giorni' }, { valore: 2592000, etichetta: '30 giorni' }, { valore: 7776000, etichetta: '90 giorni' }];
let stato = null;
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dataOra = (v) => { const d = new Date(v); return isNaN(d) ? '' : d.toLocaleString('it-IT', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' }); };
const ora = (v) => { const d = new Date(v); return isNaN(d) ? '' : d.toLocaleTimeString('it-IT', { hour:'2-digit', minute:'2-digit' }); };

export async function avviaMotoreMessaggi(db, auth) {
    if (!auth?.currentUser) return;
    const host = document.getElementById('modal-messaggi-main') || creaHost();
    stato?.stop?.();
    const s = { auth, host, conversazioni: [], attiva: null, messaggi: [], utenti: [], polling: null, ricercaTimer: null, busy: false };
    stato = s;
    const token = async () => { if (!auth.currentUser) throw new Error('Sessione scaduta'); return auth.currentUser.getIdToken(); };
    const api = async (path, opts = {}) => {
        const t = await token();
        const headers = { Authorization: 'Bearer ' + t, ...(opts.body && !(opts.body instanceof FormData) ? { 'Content-Type':'application/json' } : {}), ...(opts.headers || {}) };
        const r = await fetch((window.URL_BACKEND || '') + '/api/messaggi' + path, { ...opts, headers });
        let j = {}; try { j = await r.json(); } catch (_) {}
        if (!r.ok) throw new Error(j.errore || `Errore server (${r.status})`);
        return j;
    };
    s.api = api;
    s.stop = () => { clearInterval(s.polling); clearTimeout(s.ricercaTimer); };
    host.innerHTML = `
      <style>
      #modal-messaggi-main .msg-shell{display:flex;height:min(82vh,850px);min-height:520px;background:var(--surface,#fff);color:var(--text-main);border-radius:16px;overflow:hidden;border:1px solid var(--border-color)}
      #modal-messaggi-main .msg-side{width:330px;max-width:38%;border-right:1px solid var(--border-color);display:flex;flex-direction:column;min-width:0;background:var(--surface)}
      #modal-messaggi-main .msg-head{padding:16px;border-bottom:1px solid var(--border-color);display:flex;align-items:center;justify-content:space-between;gap:8px}
      #modal-messaggi-main .msg-title{font-size:20px;font-weight:800} #modal-messaggi-main .msg-search{margin:12px;padding:11px 13px;border-radius:12px;border:1px solid var(--border-color);background:var(--background,var(--surface));color:inherit;width:calc(100% - 24px);box-sizing:border-box}
      #modal-messaggi-main .msg-list{overflow:auto;flex:1} #modal-messaggi-main .msg-contact{padding:13px 15px;display:flex;gap:11px;align-items:center;cursor:pointer;border-bottom:1px solid var(--border-color)}
      #modal-messaggi-main .msg-contact:hover,#modal-messaggi-main .msg-contact.active{background:var(--surface-hover)}
      #modal-messaggi-main .msg-avatar{width:42px;height:42px;border-radius:50%;background:var(--primary);color:white;display:grid;place-items:center;font-weight:800;flex-shrink:0}
      #modal-messaggi-main .msg-contact-main{min-width:0;flex:1} #modal-messaggi-main .msg-contact-name{font-weight:750;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} #modal-messaggi-main .msg-preview{font-size:12px;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:4px}
      #modal-messaggi-main .msg-count{background:var(--primary);color:#fff;border-radius:20px;padding:2px 7px;font-size:11px;font-weight:800}
      #modal-messaggi-main .msg-main{display:flex;flex:1;min-width:0;flex-direction:column;background:var(--background,var(--surface))}
      #modal-messaggi-main .msg-chathead{padding:13px 16px;border-bottom:1px solid var(--border-color);display:flex;align-items:center;gap:10px;background:var(--surface)}
      #modal-messaggi-main .msg-chatbody{flex:1;overflow:auto;padding:18px;display:flex;flex-direction:column;gap:9px}
      #modal-messaggi-main .msg-bubble{max-width:min(76%,560px);padding:10px 12px;border-radius:15px;background:var(--surface);border:1px solid var(--border-color);overflow-wrap:anywhere;box-shadow:0 1px 2px #0000000d}
      #modal-messaggi-main .msg-bubble.mine{align-self:flex-end;background:color-mix(in srgb,var(--primary) 13%,var(--surface));border-color:color-mix(in srgb,var(--primary) 35%,var(--border-color))}
      #modal-messaggi-main .msg-bubble.system{align-self:center;max-width:90%;font-size:12px;opacity:.75;background:var(--surface-hover);text-align:center}
      #modal-messaggi-main .msg-time{font-size:10px;opacity:.55;text-align:right;margin-top:5px}
      #modal-messaggi-main .msg-compose{padding:12px;display:flex;gap:8px;align-items:flex-end;background:var(--surface);border-top:1px solid var(--border-color)}
      #modal-messaggi-main .msg-compose textarea{flex:1;resize:none;min-height:42px;max-height:120px;border:1px solid var(--border-color);border-radius:13px;padding:10px;background:var(--background);color:inherit;font:inherit;box-sizing:border-box}
      #modal-messaggi-main .msg-btn{border:0;border-radius:11px;padding:10px 13px;background:var(--primary);color:white;font-weight:750;cursor:pointer} #modal-messaggi-main .msg-btn.secondary{background:var(--surface-hover);color:var(--text-main);border:1px solid var(--border-color)}
      #modal-messaggi-main .msg-empty{margin:auto;text-align:center;opacity:.6;padding:25px} #modal-messaggi-main .msg-results{max-height:220px;overflow:auto;border-bottom:1px solid var(--border-color)}
      #modal-messaggi-main .msg-results:empty{display:none} #modal-messaggi-main .msg-attach{max-width:100%;max-height:300px;border-radius:9px;display:block} #modal-messaggi-main video.msg-attach{width:min(420px,100%)}
      #modal-messaggi-main .msg-file{display:flex;align-items:center;gap:9px;padding:8px;border-radius:9px;background:var(--surface-hover);text-decoration:none;color:inherit}
      #modal-messaggi-main .msg-tools{margin-left:auto;display:flex;gap:6px} #modal-messaggi-main .msg-tools button{font-size:12px}
      @media(max-width:650px){#modal-messaggi-main .msg-shell{height:calc(100dvh - 100px);min-height:420px;border-radius:12px}#modal-messaggi-main .msg-side{width:100%;max-width:none;border:0}#modal-messaggi-main .msg-main{display:none}#modal-messaggi-main .msg-shell.chat-open .msg-side{display:none}#modal-messaggi-main .msg-shell.chat-open .msg-main{display:flex}#modal-messaggi-main .msg-bubble{max-width:88%}}
      </style>
      <div class="msg-shell" id="msg-shell">
       <aside class="msg-side"><div class="msg-head"><div class="msg-title">Messaggi</div><button class="msg-btn" id="msg-new">＋ Nuova chat</button></div>
        <input class="msg-search" id="msg-search" placeholder="Cerca conversazioni o colleghi…" autocomplete="off"><div class="msg-results" id="msg-results"></div><div class="msg-list" id="msg-list"><div class="msg-empty">Caricamento…</div></div></aside>
       <section class="msg-main"><div class="msg-empty">Seleziona una conversazione oppure avviane una nuova</div></section>
      </div>`;
    const shell = host.querySelector('#msg-shell');
    const list = host.querySelector('#msg-list');
    const results = host.querySelector('#msg-results');
    const main = host.querySelector('.msg-main');
    const nomeUtente = (u) => u?.nome || 'Collega';
    const avatar = (nome) => esc((nome || '?').trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase());
    const caricaConversazioni = async () => {
        const r = await api('/conversazioni'); s.conversazioni = r.conversazioni || [];
        list.innerHTML = s.conversazioni.length ? s.conversazioni.map(c => `<div class="msg-contact ${s.attiva===c.id?'active':''}" data-id="${esc(c.id)}"><div class="msg-avatar">${avatar(c.nome)}</div><div class="msg-contact-main"><div class="msg-contact-name">${esc(c.nome)}</div><div class="msg-preview">${esc(c.ultimo?.testo || 'Nessun messaggio')}</div></div>${c.non_letti?`<span class="msg-count">${c.non_letti}</span>`:''}</div>`).join('') : '<div class="msg-empty">Nessuna conversazione.<br>Premi “Nuova chat” per iniziare.</div>';
    };
    const htmlAllegato = (a) => {
        const url = esc((window.URL_BACKEND || '') + a.url);
        if (a.mime.startsWith('image/')) return `<a href="${url}" target="_blank"><img class="msg-attach" src="${url}" loading="lazy" alt="${esc(a.nome_originale)}"></a>`;
        if (a.mime.startsWith('video/')) return `<video class="msg-attach" controls preload="metadata"><source src="${url}" type="${esc(a.mime)}"></video>`;
        return `<div style="width:min(420px,100%)"><iframe src="${url}" title="Anteprima ${esc(a.nome_originale)}" style="width:100%;height:260px;border:1px solid var(--border-color);border-radius:8px;background:white"></iframe><a class="msg-file" href="${url}?download=1" target="_blank"><span>📄</span><span>${esc(a.nome_originale)}<small style="display:block;opacity:.6">PDF · ${Math.max(1,Math.round(a.dimensione/1024))} KB · Scarica</small></span></a></div>`;
    };
    const renderChat = async (id, aggiorna = true) => {
        s.attiva = id; shell.classList.add('chat-open');
        const c = s.conversazioni.find(x=>x.id===id);
        if (!c) return;
        main.innerHTML = `<div class="msg-chathead"><button class="msg-btn secondary" id="msg-back" style="display:none">‹</button><div class="msg-avatar">${avatar(c.nome)}</div><div style="font-weight:800">${esc(c.nome)}</div><div class="msg-tools"><button class="msg-btn secondary" id="msg-settings">⚙</button></div></div><div class="msg-chatbody" id="msg-chatbody"><div class="msg-empty">Caricamento…</div></div><div class="msg-compose"><button class="msg-btn secondary" id="msg-file" title="Allega foto, video o PDF">＋</button><input id="msg-file-input" type="file" accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm,application/pdf" hidden><textarea id="msg-text" placeholder="Scrivi un messaggio…" rows="1"></textarea><button class="msg-btn" id="msg-send">Invia</button></div>`;
        main.querySelector('#msg-back').style.display = matchMedia('(max-width:650px)').matches ? '' : 'none';
        main.querySelector('#msg-back').onclick = () => shell.classList.remove('chat-open');
        await caricaMessaggi(aggiorna);
        main.querySelector('#msg-send').onclick = inviaTesto;
        main.querySelector('#msg-text').addEventListener('keydown', e => { if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();inviaTesto();} });
        main.querySelector('#msg-file').onclick = () => main.querySelector('#msg-file-input').click();
        main.querySelector('#msg-file-input').onchange = inviaFile;
        main.querySelector('#msg-settings').onclick = impostazioni;
    };
    const caricaMessaggi = async (segna = true) => {
        if (!s.attiva) return;
        const r = await api(`/conversazioni/${encodeURIComponent(s.attiva)}/messaggi?limite=100`);
        s.messaggi = r.messaggi || [];
        const body = main.querySelector('#msg-chatbody'); if (!body) return;
        body.innerHTML = s.messaggi.length ? s.messaggi.map(m => {
            if(m.tipo==='sistema') return `<div class="msg-bubble system">${esc(m.testo)}<div class="msg-time">${dataOra(m.creato)}</div></div>`;
            const mio = m.mittente_uid === auth.currentUser.uid;
            return `<div class="msg-bubble ${mio?'mine':''}">${m.tipo==='file'&&m.allegato?htmlAllegato(m.allegato):esc(m.testo).replace(/\n/g,'<br>')}<div class="msg-time">${ora(m.creato)}${mio?(m.stato==='letto'?' · ✓✓':' · ✓'):''}</div></div>`;
        }).join('') : '<div class="msg-empty">È l’inizio della conversazione 👋</div>';
        if (segna && s.messaggi.length) { await api(`/conversazioni/${encodeURIComponent(s.attiva)}/letto`, { method:'POST', body:JSON.stringify({ultimo_id:s.messaggi[s.messaggi.length-1].id}) }); window.controllaMessaggi?.(); }
        body.scrollTop = body.scrollHeight;
    };
    const inviaTesto = async () => {
        const input = main.querySelector('#msg-text'), testo = input.value.trim(); if(!testo || s.busy) return;
        s.busy = true; main.querySelector('#msg-send').disabled = true;
        try { await api(`/conversazioni/${encodeURIComponent(s.attiva)}/messaggi`, { method:'POST', body:JSON.stringify({testo}) }); input.value=''; await caricaMessaggi(false); await caricaConversazioni(); }
        catch(e){ alert(e.message); } finally { s.busy=false; if(main.querySelector('#msg-send')) main.querySelector('#msg-send').disabled=false; input.focus(); }
    };
    const inviaFile = async (ev) => {
        const file = ev.target.files?.[0]; if(!file) return;
        if(file.size > 100*1024*1024){ alert('Il file supera il limite di 100 MB'); ev.target.value=''; return; }
        const fd = new FormData(); fd.append('file',file);
        try { await api(`/conversazioni/${encodeURIComponent(s.attiva)}/allegati`, { method:'POST', body:fd }); await caricaMessaggi(false); await caricaConversazioni(); }
        catch(e){ alert(e.message); } finally { ev.target.value=''; }
    };
    const impostazioni = async () => {
        const c = s.conversazioni.find(x=>x.id===s.attiva); if(!c) return;
        const scelte = TIMER.map(t=>`${t.valore===c.timer_sec?'●':'○'} ${t.etichetta}`).join('\n');
        const scelta = prompt(`Eliminazione automatica dei messaggi\nLa modifica vale per entrambi i partecipanti.\n\n${scelte}\n\nInserisci: 0, 1, 7, 30 oppure 90 (giorni).`, c.timer_sec===0?'0':String(c.timer_sec/86400));
        if(scelta===null) return;
        const mappa = {'0':0,'1':86400,'7':604800,'30':2592000,'90':7776000};
        if(mappa[scelta]===undefined){ alert('Valore non valido'); return; }
        try { await api(`/conversazioni/${encodeURIComponent(s.attiva)}/timer`,{method:'PUT',body:JSON.stringify({secondi:mappa[scelta]})}); await caricaConversazioni(); await caricaMessaggi(false); }
        catch(e){alert(e.message);}
    };
    const cercaUtenti = async (termine) => {
        if(termine.trim().length<2){results.innerHTML='';return;}
        try { const r=await api('/utenti?q='+encodeURIComponent(termine)); s.utenti=r.utenti||[];
            results.innerHTML=s.utenti.length?s.utenti.map(u=>`<div class="msg-contact" data-user="${esc(u.uid)}"><div class="msg-avatar">${avatar(u.nome)}</div><div class="msg-contact-main"><div class="msg-contact-name">${esc(u.nome)}</div><div class="msg-preview">${esc(u.matricola?'Matricola '+u.matricola:'')}</div></div></div>`).join(''):'<div class="msg-empty">Nessun collega trovato nella rubrica locale</div>';
        }catch(e){results.innerHTML=`<div class="msg-empty">${esc(e.message)}</div>`;}
    };
    host.querySelector('#msg-search').addEventListener('input',e=>{
        clearTimeout(s.ricercaTimer); const term=e.target.value;
        s.ricercaTimer=setTimeout(()=>{ if(term.trim().length>=2) cercaUtenti(term); else {results.innerHTML=''; list.querySelectorAll('.msg-contact').forEach(el=>{el.style.display=el.textContent.toLowerCase().includes(term.toLowerCase())?'flex':'none';});} },250);
    });
    host.querySelector('#msg-new').onclick=()=>{host.querySelector('#msg-search').focus();host.querySelector('#msg-search').placeholder='Digita nome, cognome o matricola…';};
    host.addEventListener('click',async e=>{
        const user=e.target.closest('[data-user]');
        if(user){ try{const r=await api('/conversazioni',{method:'POST',body:JSON.stringify({uid:user.dataset.user})});results.innerHTML='';host.querySelector('#msg-search').value='';await caricaConversazioni();await renderChat(r.id);}catch(err){alert(err.message);} return; }
        const chat=e.target.closest('[data-id]'); if(chat) renderChat(chat.dataset.id);
    });
    await caricaConversazioni();
    s.polling=setInterval(async()=>{ if(document.hidden)return; try{await caricaConversazioni();if(s.attiva)await caricaMessaggi(true);}catch(e){console.warn('Messaggi: aggiornamento:',e.message);} },12000);
}
function creaHost(){
    const overlay=document.createElement('div');
    overlay.id='messaggi-overlay';
    overlay.style.cssText='display:flex;position:fixed;inset:0;z-index:10000;background:#0008;align-items:center;justify-content:center;padding:12px;';
    const host=document.createElement('div');
    host.id='modal-messaggi-main';
    host.style.cssText='width:min(1100px,100%);max-height:calc(100dvh - 24px);position:relative;';
    const close=document.createElement('button');
    close.textContent='✕'; close.setAttribute('aria-label','Chiudi');
    close.style.cssText='position:absolute;right:10px;top:8px;z-index:3;border:0;background:transparent;color:var(--text-main);font-size:20px;cursor:pointer;';
    close.onclick=()=>{ stato?.stop?.(); overlay.remove(); };
    overlay.append(host,close);
    overlay.addEventListener('click',e=>{if(e.target===overlay){stato?.stop?.();overlay.remove();}});
    document.body.append(overlay);
    return host;
}
