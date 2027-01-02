// assistente.js — barra e chat di Uty (nome e mascotte provvisori)
const NOME = 'Uty';

// MASCOTTE PROVVISORIA: per quella definitiva basta cambiare questa riga (SVG o <img src="...">)
const MASCOTTE = `<svg viewBox="0 0 48 52" aria-hidden="true">
<path d="M8 30a16 16 0 0 1 32 0v8a8 8 0 0 1-8 8H16a8 8 0 0 1-8-8z" fill="#2f7fb8"/>
<path d="M8 36h32v4H8z" fill="#fff"/>
<path d="M13 16q11-13 22 0z" fill="#17324d"/><rect x="10" y="15" width="28" height="4" rx="2" fill="#f2b632"/>
<g class="uty-occhi" fill="#fff"><circle cx="18" cy="27" r="4.5"/><circle cx="30" cy="27" r="4.5"/>
<g fill="#17324d"><circle cx="19" cy="28" r="2"/><circle cx="31" cy="28" r="2"/></g></g>
<path d="M17 46v4m14-4v4" stroke="#17324d" stroke-width="4" stroke-linecap="round"/></svg>`;

const CSS = `
#uty-barra{position:relative;display:flex;gap:8px;margin:4px 0 14px}
.uty-guscio{position:relative;flex:1;min-width:0;display:flex;cursor:text}
#uty-barra .uty-campo{pointer-events:none}
.uty-campo{flex:1;min-width:0;height:46px;border-radius:23px;border:1px solid var(--border-color,#ccc);background:var(--surface,#fff);color:var(--text-main,#222);padding:0 18px;font:inherit;font-size:16px}
.uty-invia{flex:0 0 46px;height:46px;border-radius:50%;border:0;background:var(--primary,#2f7fb8);color:#fff;font-size:17px;cursor:pointer}
.uty-campo:focus-visible,.uty-invia:focus-visible,.uty-chiudi:focus-visible{outline:2px solid var(--primary,#2f7fb8);outline-offset:2px}
.uty-passeggio{position:absolute;left:10px;right:10px;bottom:6px;height:34px;pointer-events:none}
.uty-va{position:absolute;bottom:0;width:30px;animation:uty-va 16s linear infinite}
.uty-va svg,.uty-va img{display:block;width:100%;animation:uty-passo .5s ease-in-out infinite alternate}
@keyframes uty-va{0%{left:0;transform:scaleX(1)}45%{left:calc(100% - 30px);transform:scaleX(1)}50%{left:calc(100% - 30px);transform:scaleX(-1)}95%{left:0;transform:scaleX(-1)}100%{left:0;transform:scaleX(1)}}
@keyframes uty-passo{to{transform:translateY(-3px)}}
#uty-chat{position:fixed;left:0;top:0;width:100%;height:100dvh;z-index:5000;display:flex;flex-direction:column;box-sizing:border-box;background:var(--surface,#fff);color:var(--text-main,#222);padding:env(safe-area-inset-top,0) 0 env(safe-area-inset-bottom,0);visibility:hidden;clip-path:inset(var(--uty-da));transition:clip-path .3s ease,visibility 0s .3s}
#uty-chat.aperta{visibility:visible;clip-path:inset(0);transition:clip-path .3s ease}
.uty-testa{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid var(--border-color,#ccc);font-weight:800;font-size:18px}
.uty-chiudi{border:0;background:none;color:inherit;font-size:22px;width:40px;height:40px;cursor:pointer}
.uty-messaggi{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px}
.uty-msg{max-width:85%;padding:10px 14px;border-radius:18px;white-space:pre-line;overflow-wrap:anywhere;font-size:15px;line-height:1.4}
.uty-msg.io{align-self:flex-end;background:var(--primary,#2f7fb8);color:#fff;border-bottom-right-radius:4px}
.uty-msg.uty{align-self:flex-start;border:1px solid var(--border-color,#ccc);border-bottom-left-radius:4px}
.uty-testa .uty-nome{margin-right:auto}
.uty-opzioni{width:min(320px,86vw);border:1px solid var(--border-color,#ccc);border-radius:18px;background:var(--surface,#fff);color:var(--text-main,#222);padding:18px}
.uty-opzioni::backdrop{background:rgba(0,0,0,.5)}
.uty-opzioni h3{margin:0 0 14px;font-size:17px}
.uty-opzioni button{display:block;width:100%;margin-top:10px;padding:12px;border-radius:14px;border:1px solid var(--border-color,#ccc);background:none;color:inherit;font:inherit;cursor:pointer}
.uty-opzioni .uty-salva{background:var(--primary,#2f7fb8);border-color:transparent;color:#fff}
.uty-opzioni p{margin:12px 0 0;font-size:14px}
.uty-fondo{display:flex;gap:8px;align-items:flex-end;padding:10px 12px}
.uty-posto{flex:0 0 44px}.uty-posto svg,.uty-posto img{display:block;width:100%}
@media(prefers-reduced-motion:reduce){.uty-va,.uty-va svg,.uty-va img{animation:none}#uty-chat,#uty-chat.aperta{transition:none}}
`;

const riga = (classe) => `<input class="uty-campo ${classe}" maxlength="200" placeholder="Chiedi a ${NOME}" aria-label="Chiedi a ${NOME}" autocomplete="off" enterkeyhint="send">
<button type="submit" class="uty-invia" aria-label="Invia"><i class="fa-solid fa-paper-plane"></i></button>`;

// Uty è visibile ad admin e vip (fase di test); le impostazioni restano solo agli admin. Il ruolo arriva dal profilo già letto da index.js: nessuna lettura in più.
let admin = false;
let abilitato = false;

export function avviaAssistente(backend) {
    const applica = (profilo) => {
        const eraAdmin = admin;
        admin = profilo?.ruolo === 'admin';
        abilitato = admin || profilo?.ruolo === 'vip';
        if (abilitato && eraAdmin === admin) monta(backend);
        else {
            if (document.getElementById('uty-chat')?.classList.contains('aperta')) document.documentElement.style.overflow = '';
            ['uty-barra', 'uty-chat', 'uty-stile'].forEach((id) => document.getElementById(id)?.remove());
            if (abilitato) monta(backend);
        }
    };
    window.addEventListener('utility-profilo', (e) => applica(e.detail));
    applica(window.currentUserData); // se il profilo è arrivato prima del modulo
}

function monta(backend) {
    const home = document.getElementById('home-dashboard');
    if (!home) { // la home non è ancora stata creata
        const oss = new MutationObserver(() => {
            if (document.getElementById('home-dashboard')) { oss.disconnect(); if (abilitato) monta(backend); }
        });
        oss.observe(document.body, { childList: true, subtree: true });
        return;
    }
    if (document.getElementById('uty-barra')) return;

    document.head.insertAdjacentHTML('beforeend', `<style id="uty-stile">${CSS}</style>`);
    home.insertAdjacentHTML('afterend', `<form id="uty-barra"><div class="uty-guscio"><input class="uty-campo" readonly placeholder="Chiedi a ${NOME}" aria-label="Chiedi a ${NOME}">
<div class="uty-passeggio"><div class="uty-va">${MASCOTTE}</div></div></div>
<button type="submit" class="uty-invia" aria-label="Apri la chat"><i class="fa-solid fa-paper-plane"></i></button></form>`);
    document.body.insertAdjacentHTML('beforeend', `<section id="uty-chat" role="dialog" aria-label="${NOME}">
<div class="uty-testa"><span class="uty-nome">${NOME}</span>${admin ? '<button type="button" class="uty-chiudi uty-ingranaggio" aria-label="Impostazioni"><i class="fa-solid fa-gear"></i></button>' : ''}<button type="button" class="uty-chiudi" aria-label="Chiudi">&times;</button></div>
<div class="uty-messaggi" aria-live="polite"></div>
<dialog class="uty-opzioni"><h3>Impostazioni ${NOME}</h3><button type="button" class="uty-salva">Azzera e salva log</button><button type="button" class="uty-ok">Chiudi</button><p aria-live="polite"></p></dialog>
<form class="uty-fondo"><div class="uty-posto">${MASCOTTE}</div>${riga('')}</form></section>`);

    const barra = document.getElementById('uty-barra');
    const chat = document.getElementById('uty-chat');
    const lista = chat.querySelector('.uty-messaggi');
    const campo = chat.querySelector('.uty-campo');

    // impostazioni (admin)
    const opzioni = chat.querySelector('.uty-opzioni');
    const esito = opzioni.querySelector('p');
    const salvaBtn = opzioni.querySelector('.uty-salva');
    chat.querySelector('.uty-ingranaggio')?.addEventListener('click', () => { esito.textContent = ''; campo.blur(); opzioni.showModal(); });
    opzioni.querySelector('.uty-ok').addEventListener('click', () => opzioni.close());
    salvaBtn.addEventListener('click', async () => {
        salvaBtn.disabled = true;
        esito.textContent = 'Salvataggio in corso…';
        try {
            const { getAuth } = await import('https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js');
            const r = await fetch(`${backend}/api/v1/assistente/salvalog`, {
                method: 'POST', headers: { Authorization: `Bearer ${await getAuth().currentUser.getIdToken()}` },
            });
            const j = await r.json();
            if (!j.ok) esito.textContent = j.errore || j.error || 'Salvataggio non riuscito.';
            else {
                const url = URL.createObjectURL(new Blob([JSON.stringify(j.log, null, 1)], { type: 'application/json' }));
                Object.assign(document.createElement('a'), { href: url, download: j.file }).click();
                setTimeout(() => URL.revokeObjectURL(url), 10000);
                contesto = null;
                storia = [];
                esito.textContent = `Scaricato ${j.file} (${j.richieste} richieste). Il log riparte da zero.`;
            }
        } catch {
            esito.textContent = 'Non riesco a raggiungere il server. Riprova.';
        }
        salvaBtn.disabled = false;
    });

    const scrivi = (chi, testo) => {
        const d = document.createElement('div');
        d.className = `uty-msg ${chi}`;
        d.textContent = testo;
        lista.appendChild(d);
        lista.scrollTop = lista.scrollHeight;
        return d;
    };

    // la chat si apre "allargandosi" dalla barra
    const origine = () => {
        const r = barra.getBoundingClientRect();
        chat.style.setProperty('--uty-da', `${r.top}px ${innerWidth - r.right}px ${Math.max(0, innerHeight - r.bottom)}px ${r.left}px round 23px`);
    };
    // la chat occupa sempre la parte di schermo visibile, anche con la tastiera aperta
    const adatta = () => {
        const v = window.visualViewport;
        if (!v || !chat.classList.contains('aperta')) return;
        chat.style.top = `${v.offsetTop}px`;
        chat.style.height = `${v.height}px`;
        lista.scrollTop = lista.scrollHeight;
    };
    window.visualViewport?.addEventListener('resize', adatta);
    window.visualViewport?.addEventListener('scroll', adatta);

    const apri = () => {
        origine();
        chat.offsetHeight; // applica il punto di partenza prima dell'animazione
        chat.classList.add('aperta');
        document.documentElement.style.overflow = 'hidden';
        adatta();
        if (!lista.children.length) scrivi('uty', `Ciao, sono ${NOME}. Non sono un’intelligenza artificiale che chiacchiera: cerco per te informazioni in Utility (turni, colleghi, ferie, buoni, varianti, meteo, contatti).\nScrivi richieste brevi, per esempio “turno 4P03 domani” o “che turno ho sabato?”. Per l’elenco scrivi “cosa puoi fare”.`);
        campo.focus({ preventScroll: true }); // subito, nello stesso tocco, così si apre la tastiera
    };
    const chiudi = () => {
        campo.blur();
        document.documentElement.style.overflow = '';
        chat.style.top = chat.style.height = '';
        origine();
        chat.classList.remove('aperta');
    };

    // immagine (si tocca per aprirla intera) o link al PDF, dentro la risposta
    function mostraAllegato(bolla, a) {
        const link = document.createElement('a');
        link.href = backend + a.url;
        link.target = '_blank';
        link.rel = 'noopener';
        link.style.cssText = 'display:block;margin-top:8px;color:inherit;';
        if (a.tipo === 'immagine') {
            const img = document.createElement('img');
            img.src = link.href;
            img.alt = a.nome;
            img.style.cssText = 'display:block;width:100%;min-width:220px;border-radius:10px;background:#fff;';
            img.onload = () => { lista.scrollTop = lista.scrollHeight; };
            link.appendChild(img);
        } else {
            link.textContent = `📄 ${a.nome.replace(/\.pdf$/i, '').replace(/_/g, ' ')}`;
            link.style.textDecoration = 'underline';
        }
        bolla.appendChild(link);
    }

    // contatti e link: si toccano per chiamare, scrivere o aprire
    function mostraCollegamento(bolla, c) {
        if (!/^(https?:|tel:|mailto:)/i.test(c.href)) return;
        const link = Object.assign(document.createElement('a'), { href: c.href, textContent: c.testo, rel: 'noopener' });
        if (/^http/i.test(c.href)) link.target = '_blank';
        link.style.cssText = 'display:block;margin-top:10px;color:var(--primary,#4aa3ff);text-decoration:underline;overflow-wrap:anywhere;';
        bolla.appendChild(link);
    }

    // nessuna modifica al calendario senza il tocco su "Conferma"
    function chiediConferma(bolla, azione) {
        const riga = document.createElement('div');
        riga.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;';
        const tasto = (testo, pieno, fn) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.textContent = testo;
            b.style.cssText = `padding:8px 14px;border-radius:18px;border:1px solid var(--primary,#4aa3ff);font:inherit;cursor:pointer;background:${pieno ? 'var(--primary,#4aa3ff)' : 'transparent'};color:${pieno ? '#fff' : 'inherit'};`;
            b.onclick = fn;
            riga.appendChild(b);
        };
        const chiudi = (testo) => {
            riga.remove();
            const esito = document.createElement('div');
            esito.style.marginTop = '8px';
            esito.textContent = testo;
            bolla.appendChild(esito);
            lista.scrollTop = lista.scrollHeight;
        };
        const applica = async (opzioni) => {
            riga.querySelectorAll('button').forEach((b) => { b.disabled = true; });
            try {
                const { applicaAlCalendario, applicaBuoni } = await import('./calendario_uty.js');
                if (azione.tipo === 'buoni') {
                    const esito = await applicaBuoni(azione.delta);
                    chiudi(`✅ Saldo aggiornato.${esito.confermato ? '' : ' La sincronizzazione sul cloud è ancora in corso.'}`);
                    return;
                }
                const r = await applicaAlCalendario(azione, opzioni);
                chiudi(!r.giorni ? 'Non c’era nulla da cambiare.'
                    : `✅ Fatto: ${r.giorni === 1 ? '1 giorno modificato' : `${r.giorni} giorni modificati`}.${r.confermato ? '' : ' La sincronizzazione sul cloud è ancora in corso.'}`);
            } catch (e) {
                riga.querySelectorAll('button').forEach((b) => { b.disabled = false; });
                const avviso = bolla.querySelector('[data-errore]') || bolla.appendChild(Object.assign(document.createElement('div'), { style: 'margin-top:8px;' }));
                avviso.dataset.errore = '1';
                avviso.textContent = e.message || 'Modifica non riuscita.';
            }
        };
        tasto('Conferma', true, () => applica());
        if (azione.date?.length > 1 && azione.operazioni.some((o) => o.campo === 'variazioni')) {
            tasto(azione.escludiRiposi ? 'Anche i riposi' : 'Salta i riposi', false, () => applica({ escludiRiposi: !azione.escludiRiposi }));
        }
        tasto('Annulla', false, () => chiudi('Annullato, non ho modificato nulla.'));
        bolla.appendChild(riga);
        lista.scrollTop = lista.scrollHeight;
    }

    let contesto = null; // ultimo turno e data di cui si è parlato
    let storia = []; // ultimi messaggi: finiscono nel log solo se una richiesta non viene capita
    async function chiedi(frase) {
        scrivi('io', frase);
        const attesa = scrivi('uty', 'Ci penso…');
        try {
            const headers = { 'Content-Type': 'application/json' };
            // il token serve al server per le richieste riservate (es. "chi fa")
            const { getAuth } = await import('https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js');
            const utente = getAuth().currentUser;
            if (utente) headers.Authorization = `Bearer ${await utente.getIdToken()}`;
            const r = await fetch(`${backend}/api/v1/assistente`, { method: 'POST', headers, body: JSON.stringify({ frase, contesto, storia }) });
            const j = await r.json();
            if (j.contesto) contesto = j.contesto;
            storia = [...storia, { frase, skill: j.skill || null }].slice(-6);
            attesa.textContent = j.testo || j.errore || j.error || 'Non ho ricevuto una risposta.';
            for (const a of j.allegati || []) mostraAllegato(attesa, a);
            for (const c of j.collegamenti || []) mostraCollegamento(attesa, c);
            if (j.azione?.tipo === 'calendario' || j.azione?.tipo === 'buoni') chiediConferma(attesa, j.azione);
        } catch {
            attesa.textContent = 'Non riesco a raggiungere il server. Controlla la connessione e riprova.';
        }
        lista.scrollTop = lista.scrollHeight;
    }

    const invio = (e) => {
        e.preventDefault();
        const input = e.currentTarget.querySelector('.uty-campo');
        const frase = input.value.trim();
        if (!frase) return;
        input.value = '';
        campo.focus({ preventScroll: true });
        chiedi(frase);
    };
    barra.addEventListener('click', (e) => { e.preventDefault(); apri(); });
    barra.addEventListener('submit', (e) => { e.preventDefault(); apri(); });
    chat.querySelector('form').addEventListener('submit', invio);
    chat.querySelector('.uty-chiudi:not(.uty-ingranaggio)').addEventListener('click', chiudi);
    chat.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !opzioni.open) chiudi(); });
}
