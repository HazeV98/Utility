// =====================================================================================
// MESSAGGI - interfaccia stile Utility (chat private)
// =====================================================================================
const TIMER = [
    { valore: 0, etichetta: 'Mai', dettaglio: 'I messaggi restano disponibili' },
    { valore: 86400, etichetta: '24 ore', dettaglio: 'Si eliminano 24 ore dopo l’invio' },
    { valore: 604800, etichetta: '7 giorni', dettaglio: 'Si eliminano dopo una settimana' },
    { valore: 2592000, etichetta: '30 giorni', dettaglio: 'Si eliminano dopo un mese' },
    { valore: 7776000, etichetta: '90 giorni', dettaglio: 'Si eliminano dopo tre mesi' }
];

const KEY_SKIP_NOTIFICHE = 'msg_notifiche_non_chiedere';

let stato = null;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dataOra = v => { const d = new Date(v); return isNaN(d) ? '' : d.toLocaleString('it-IT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); };
const ora = v => { const d = new Date(v); return isNaN(d) ? '' : d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }); };

const etichettaGiorno = v => {
    const d = new Date(v);
    if (isNaN(d)) return '';
    const oggi = new Date();
    const ieri = new Date();
    ieri.setDate(oggi.getDate() - 1);
    const stessaData = (a, b) => a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
    if (stessaData(d, oggi)) return 'Oggi';
    if (stessaData(d, ieri)) return 'Ieri';
    return d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', ...(d.getFullYear() !== oggi.getFullYear() ? { year: 'numeric' } : {}) });
};

const formatUltimoAccesso = (online, ts) => {
    if (online) return '<span class="msg-online-status"><span class="msg-online-dot"></span>Online</span>';
    if (!ts) return '<span class="msg-chat-presence">Conversazione privata</span>';
    const d = new Date(ts);
    if (isNaN(d)) return '<span class="msg-chat-presence">Conversazione privata</span>';
    const oggi = new Date();
    const ieri = new Date();
    ieri.setDate(oggi.getDate() - 1);
    const stessaData = (a, b) => a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
    const hhmm = d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    let giorno;
    if (stessaData(d, oggi)) giorno = 'oggi';
    else if (stessaData(d, ieri)) giorno = 'ieri';
    else giorno = 'il ' + d.toLocaleDateString('it-IT', {
        day: 'numeric',
        month: 'short',
        ...(d.getFullYear() !== oggi.getFullYear() ? { year: 'numeric' } : {})
    });
    return `<span class="msg-chat-presence">ultimo accesso ${esc(giorno)} alle ${esc(hhmm)}</span>`;
};

const chiaveGiorno = v => {
    const d = new Date(v);
    return isNaN(d) ? '' : `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

export async function avviaMotoreMessaggi(db, auth) {
    if (!auth?.currentUser) return;
    stato?.stop?.();
    const overlay = creaOverlay();
    const host = overlay.querySelector('#modal-messaggi-main');
    const s = {
        auth, host, overlay,
        conversazioni: [], attiva: null, messaggi: [], utenti: [],
        polling: null, pollingChat: null, ricercaTimer: null,
        busy: false, archiviate: false, chiudi: null,
        ultimoTypingInviato: 0, typingStopTimer: null,
        altroStaScrivendo: false, firmaMessaggi: ''
    };
    stato = s;

    const token = async () => {
        if (!auth.currentUser) throw new Error('Sessione scaduta');
        return auth.currentUser.getIdToken();
    };
    const api = async (path, opts = {}) => {
        const t = await token();
        const headers = {
            Authorization: 'Bearer ' + t,
            ...(opts.body && !(opts.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
            ...(opts.headers || {})
        };
        const r = await fetch((window.URL_BACKEND || '') + '/api/messaggi' + path, { ...opts, headers });
        let j = {};
        try { j = await r.json(); } catch (_) {}
        if (!r.ok) throw new Error(j.errore || `Errore server (${r.status})`);
        return j;
    };
    s.api = api;

    const segnalaPresenza = attivo => {
        if (!auth?.currentUser) return;
        api('/presenza', {
            method: 'POST',
            body: JSON.stringify({ attivo }),
            keepalive: true
        }).catch(() => {});
    };

    const segnalaScrivendo = attivo => {
        const chatId = s.attiva;
        if (!chatId) return;
        clearTimeout(s.typingStopTimer);
        if (attivo) {
            s.typingStopTimer = setTimeout(() => segnalaScrivendo(false), 4000);
            if (Date.now() - s.ultimoTypingInviato < 3000) return;
            s.ultimoTypingInviato = Date.now();
            api(`/conversazioni/${encodeURIComponent(chatId)}/scrivendo`, {
                method: 'POST',
                body: JSON.stringify({ attivo: true })
            }).catch(() => {});
        } else {
            if (!s.ultimoTypingInviato) return;
            s.ultimoTypingInviato = 0;
            api(`/conversazioni/${encodeURIComponent(chatId)}/scrivendo`, {
                method: 'POST',
                body: JSON.stringify({ attivo: false })
            }).catch(() => {});
        }
    };

    const onVisibility = () => {
        if (s.chiuso) return;
        if (document.hidden) {
            segnalaScrivendo(false);
            segnalaPresenza(false);
        } else {
            segnalaPresenza(true);
        }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const chiudi = () => {
        if (s.chiuso) return;
        segnalaScrivendo(false);
        segnalaPresenza(false);
        s.chiuso = true;
        s.stop();
        document.removeEventListener('keydown', onEsc);
        document.removeEventListener('visibilitychange', onVisibility);
        document.body.style.overflow = s.overflowPrecedente || '';
        overlay.remove();
        if (stato === s) stato = null;
    };
    s.chiudi = chiudi;
    s.stop = () => {
        clearInterval(s.polling);
        clearInterval(s.pollingChat);
        clearTimeout(s.ricercaTimer);
        clearTimeout(s.typingStopTimer);
    };

    const onEsc = e => {
        if (e.key === 'Escape') {
            const dialog = host.querySelector('.msg-dialog-backdrop:not([hidden])');
            if (dialog) dialog.remove();
            else chiudi();
        }
    };
    document.addEventListener('keydown', onEsc);
    s.overflowPrecedente = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    host.innerHTML = `
    <style>
      #modal-messaggi-main {
        --msg-accent: var(--primary, #0066cc);
        --msg-brand: #f97316;
        --msg-panel: var(--surface, #ffffff);
        --msg-text: var(--text-main, #1e293b);
        --msg-border: var(--border-color, color-mix(in srgb, var(--msg-text) 12%, var(--msg-panel)));
        --msg-bg: var(--surface-hover, color-mix(in srgb, var(--msg-panel) 93%, var(--msg-text) 7%));
        --msg-muted: var(--text-muted, color-mix(in srgb, var(--msg-text) 60%, transparent));
        --msg-subtle: color-mix(in srgb, var(--msg-text) 42%, transparent);
        display: flex;
        flex-direction: column;
        width: min(1120px, calc(100vw - 32px));
        height: min(800px, calc(100dvh - 48px));
        max-height: calc(100dvh - 48px);
        min-height: 0;
        position: relative;
        color: var(--msg-text);
        font-family: inherit;
        animation: msgPopIn .2s cubic-bezier(.16,1,.3,1);
      }
      :is([data-theme="dark"], .dark, .dark-mode) #modal-messaggi-main {
        --msg-panel: var(--surface, #1a1d24);
        --msg-text: var(--text-main, #f1f5f9);
        --msg-bg: var(--surface-hover, #232833);
      }
      @media (prefers-color-scheme: dark) {
        :root:not([data-theme="light"]) #modal-messaggi-main {
          --msg-panel: var(--surface, #1a1d24);
          --msg-text: var(--text-main, #f1f5f9);
          --msg-bg: var(--surface-hover, #232833);
        }
      }
      @keyframes msgPopIn {
        from { opacity: 0; transform: scale(.97) translateY(6px); }
        to { opacity: 1; transform: scale(1) translateY(0); }
      }
      #modal-messaggi-main * { box-sizing: border-box; }
      #modal-messaggi-main ::-webkit-scrollbar { width: 5px; height: 5px; }
      #modal-messaggi-main ::-webkit-scrollbar-track { background: transparent; }
      #modal-messaggi-main ::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--msg-text) 18%, transparent); border-radius: 10px; }
      #modal-messaggi-main ::-webkit-scrollbar-thumb:hover { background: color-mix(in srgb, var(--msg-text) 30%, transparent); }

      #modal-messaggi-main .msg-shell {
        height: 100%; width: 100%; flex: 1; min-height: 0; display: flex; overflow: hidden;
        border: 1px solid var(--msg-border); border-radius: 22px;
        background: var(--msg-panel); box-shadow: 0 26px 80px rgba(0, 0, 0, .42);
      }
      #modal-messaggi-main .msg-side {
        width: 370px; flex: 0 0 370px; display: flex; flex-direction: column; min-width: 0;
        background: var(--msg-panel); border-right: 1px solid var(--msg-border);
      }
      #modal-messaggi-main .msg-side-head {
        padding: 18px 18px 14px; display: flex; align-items: center; justify-content: space-between; gap: 12px;
      }
      #modal-messaggi-main .msg-brand { display: flex; align-items: center; gap: 13px; }
      #modal-messaggi-main .msg-brand-icon {
        width: 44px; height: 44px; border-radius: 13px; display: grid; place-items: center;
        background: linear-gradient(145deg, #fb923c, #ea580c);
        color: #ffffff; font-size: 19px;
        box-shadow: 0 4px 12px rgba(249, 115, 22, .3);
      }
      #modal-messaggi-main .msg-title { font-size: 23px; font-weight: 800; letter-spacing: -.4px; line-height: 1.15; }

      #modal-messaggi-main .msg-close {
        width: 40px; height: 40px; border: 0; border-radius: 50%;
        background: transparent; color: var(--msg-muted); font-size: 24px; cursor: pointer;
        display: grid; place-items: center; transition: color .16s ease, transform .12s ease; flex-shrink: 0;
      }
      #modal-messaggi-main .msg-close:hover { color: var(--danger, #e53935); background: transparent; }
      #modal-messaggi-main .msg-close:active { transform: scale(.92); }

      #modal-messaggi-main .msg-search-wrap { padding: 2px 16px 12px; position: relative; }
      #modal-messaggi-main .msg-search-icon {
        position: absolute; left: 30px; top: 50%; transform: translateY(-60%);
        color: var(--msg-muted); pointer-events: none; font-size: 15px;
      }
      #modal-messaggi-main .msg-search {
        width: 100%; height: 46px; border: 1px solid var(--msg-border); border-radius: 14px;
        background: var(--msg-bg); padding: 0 16px 0 42px; color: var(--msg-text);
        font: inherit; font-size: 15.5px; outline: none; transition: border-color .18s, box-shadow .18s, background .18s;
      }
      #modal-messaggi-main .msg-search::placeholder { color: var(--msg-subtle); }
      #modal-messaggi-main .msg-search:focus {
        border-color: var(--msg-accent); background: var(--msg-panel);
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--msg-accent) 16%, transparent);
      }

      #modal-messaggi-main .msg-tabs {
        display: flex; gap: 8px; padding: 0 16px 12px; border-bottom: 1px solid var(--msg-border);
      }
      #modal-messaggi-main .msg-tab {
        border: 1px solid transparent; background: transparent; color: var(--msg-muted);
        padding: 8px 14px; border-radius: 11px; font: inherit; font-size: 14px; font-weight: 700;
        cursor: pointer; transition: all .15s ease; display: inline-flex; align-items: center; gap: 7px;
      }
      #modal-messaggi-main .msg-tab:hover { color: var(--msg-text); background: var(--msg-bg); }
      #modal-messaggi-main .msg-tab.active {
        background: color-mix(in srgb, var(--msg-accent) 14%, transparent);
        border-color: color-mix(in srgb, var(--msg-accent) 24%, transparent);
        color: var(--msg-accent);
      }

      #modal-messaggi-main .msg-list {
        overflow-y: auto; flex: 1; padding: 10px 12px 16px; overscroll-behavior: contain;
        display: flex; flex-direction: column; gap: 6px;
      }
      #modal-messaggi-main .msg-empty {
        margin: auto; text-align: center; color: var(--msg-muted);
        padding: 32px 24px; font-size: 15px; line-height: 1.55; max-width: 320px;
      }

      #modal-messaggi-main .msg-swipe {
        position: relative; overflow: hidden; border-radius: 15px; touch-action: pan-y; flex-shrink: 0;
      }
      #modal-messaggi-main .msg-swipe-actions {
        position: absolute; right: 0; top: 0; bottom: 0; display: flex; align-items: stretch; width: 156px;
      }
      #modal-messaggi-main .msg-swipe-actions button {
        flex: 1; border: 0; color: #fff; font: inherit; font-size: 12px; font-weight: 700;
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; cursor: pointer;
      }
      #modal-messaggi-main .msg-swipe-actions button i { font-size: 15px; }
      #modal-messaggi-main .msg-swipe-actions .archive { background: #64748b; }
      #modal-messaggi-main .msg-swipe-actions .delete { background: var(--danger, #e53935); }

      #modal-messaggi-main .msg-contact {
        position: relative; z-index: 1; display: flex; gap: 13px; align-items: center; width: 100%;
        padding: 13px 14px; border-radius: 15px; background: var(--msg-bg); cursor: pointer;
        border: 1px solid var(--msg-border); transition: transform .2s ease, background .15s, border-color .15s;
      }
      #modal-messaggi-main .msg-contact:hover {
        border-color: color-mix(in srgb, var(--msg-accent) 40%, var(--msg-border));
      }
      #modal-messaggi-main .msg-contact.active {
        background: color-mix(in srgb, var(--msg-accent) 13%, var(--msg-panel));
        border-color: color-mix(in srgb, var(--msg-accent) 42%, transparent);
      }
      #modal-messaggi-main .msg-row-quick {
        display: none; gap: 5px; margin-left: auto; flex-shrink: 0;
      }
      @media (hover: hover) {
        #modal-messaggi-main .msg-contact:hover .msg-row-quick { display: flex; }
        #modal-messaggi-main .msg-contact:hover .msg-date { display: none; }
      }
      #modal-messaggi-main .msg-quick-btn {
        width: 30px; height: 30px; border: 1px solid var(--msg-border); border-radius: 9px;
        background: var(--msg-panel); color: var(--msg-muted); font-size: 13px; display: grid; place-items: center;
        cursor: pointer; transition: all .15s;
      }
      #modal-messaggi-main .msg-quick-btn:hover { color: var(--msg-accent); border-color: var(--msg-accent); }
      #modal-messaggi-main .msg-quick-btn.del:hover { color: var(--danger, #e53935); border-color: var(--danger, #e53935); }

      #modal-messaggi-main .msg-avatar {
        width: 48px; height: 48px; border-radius: 14px; flex: 0 0 48px;
        display: grid; place-items: center;
        background: linear-gradient(145deg, var(--msg-accent), color-mix(in srgb, var(--msg-accent) 68%, #0f172a));
        color: #fff; font-size: 16px; font-weight: 800; letter-spacing: .3px;
        box-shadow: 0 3px 10px color-mix(in srgb, var(--msg-accent) 24%, transparent);
      }
      #modal-messaggi-main .msg-contact-main { min-width: 0; flex: 1 1 auto; width: 100%; }
      #modal-messaggi-main .msg-contact-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; }
      #modal-messaggi-main .msg-contact-name { flex: 1 1 auto; min-width: 0; font-size: 15.5px; font-weight: 750; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      #modal-messaggi-main .msg-preview { font-size: 13.5px; color: var(--msg-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 3px; }
      #modal-messaggi-main .msg-date { margin-left: auto; flex-shrink: 0; text-align: right; font-size: 12px; color: var(--msg-subtle); white-space: nowrap; }
      #modal-messaggi-main .msg-count {
        min-width: 22px; height: 22px; border-radius: 20px; padding: 0 7px; flex-shrink: 0;
        background: var(--danger, #e53935); color: #fff; display: grid; place-items: center;
        font-size: 12px; font-weight: 800;
      }

      #modal-messaggi-main .msg-results {
        max-height: 270px; overflow-y: auto; border-bottom: 1px solid var(--msg-border);
        background: var(--msg-bg); padding: 4px 12px 10px; display: flex; flex-direction: column; gap: 6px;
      }
      #modal-messaggi-main .msg-results:empty { display: none; }
      #modal-messaggi-main .msg-results .msg-contact { background: var(--msg-panel); }
      #modal-messaggi-main .msg-result-label {
        padding: 8px 6px 2px; color: var(--msg-muted); font-size: 11.5px;
        text-transform: uppercase; letter-spacing: .8px; font-weight: 800;
      }

      #modal-messaggi-main .msg-main {
        position: relative; display: flex; flex: 1; min-width: 0; flex-direction: column; background: var(--msg-bg);
      }
      #modal-messaggi-main .msg-welcome {
        margin: auto; text-align: center; max-width: 360px; padding: 32px; color: var(--msg-muted);
        font-size: 15px; line-height: 1.55;
      }
      #modal-messaggi-main .msg-welcome-icon {
        width: 76px; height: 76px; margin: 0 auto 18px; border-radius: 22px;
        background: linear-gradient(145deg, #fb923c, #ea580c);
        color: #fff; display: grid; place-items: center; font-size: 32px;
        box-shadow: 0 10px 26px rgba(249, 115, 22, .28);
      }

      #modal-messaggi-main .msg-chathead {
        padding: 13px 18px; min-height: 74px; border-bottom: 1px solid var(--msg-border);
        display: flex; align-items: center; gap: 13px; background: var(--msg-panel);
      }
      #modal-messaggi-main .msg-chat-title { font-weight: 800; font-size: 17px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      #modal-messaggi-main .msg-chat-sub { display: flex; align-items: center; gap: 8px; margin-top: 2px; flex-wrap: wrap; }
      #modal-messaggi-main .msg-chat-presence { font-size: 13px; color: var(--msg-muted); }
      #modal-messaggi-main .msg-online-status {
        display: inline-flex; align-items: center; gap: 6px;
        font-size: 13px; color: #16a34a; font-weight: 700;
      }
      :is([data-theme="dark"], .dark, .dark-mode) #modal-messaggi-main .msg-online-status { color: #4ade80; }
      @media (prefers-color-scheme: dark) {
        :root:not([data-theme="light"]) #modal-messaggi-main .msg-online-status { color: #4ade80; }
      }
      #modal-messaggi-main .msg-online-dot {
        width: 8px; height: 8px; border-radius: 50%; background: currentColor; flex-shrink: 0;
      }
      #modal-messaggi-main .msg-typing-status { font-size: 13px; color: var(--msg-accent); font-weight: 700; }
      #modal-messaggi-main .msg-timer-badge {
        display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px; border-radius: 99px;
        font-size: 12px; font-weight: 700;
        background: color-mix(in srgb, var(--msg-accent) 15%, transparent); color: var(--msg-accent);
      }

      #modal-messaggi-main .msg-icon-btn {
        width: 38px; height: 38px; border: 0; border-radius: 50%;
        background: transparent; color: var(--msg-muted); font-size: 19px; cursor: pointer;
        display: grid; place-items: center; transition: color .15s ease, transform .12s ease; flex-shrink: 0;
      }
      #modal-messaggi-main .msg-icon-btn:hover { color: var(--msg-accent); background: transparent; }
      #modal-messaggi-main .msg-icon-btn:active { transform: scale(.92); }

      #modal-messaggi-main .msg-chatbody {
        flex: 1; overflow-y: auto; padding: 18px 20px 88px; display: flex; flex-direction: column;
        gap: 9px; overscroll-behavior: contain;
      }
      #modal-messaggi-main .msg-day {
        align-self: center; background: var(--msg-panel); color: var(--msg-muted);
        border: 1px solid var(--msg-border); font-size: 12px; font-weight: 700;
        padding: 5px 14px; border-radius: 99px; margin: 8px 0 6px;
      }
      #modal-messaggi-main .msg-bubble {
        align-self: flex-start; max-width: min(78%, 580px); padding: 12px 16px;
        border-radius: 18px 18px 18px 5px; background: var(--msg-panel); color: var(--msg-text);
        border: 1px solid var(--msg-border); overflow-wrap: anywhere;
        box-shadow: 0 2px 6px rgba(0, 0, 0, .07); font-size: 15.5px; line-height: 1.5;
      }
      #modal-messaggi-main .msg-bubble.grouped { margin-top: -4px; }
      #modal-messaggi-main .msg-bubble.mine {
        align-self: flex-end;
        background: linear-gradient(135deg, var(--msg-accent), color-mix(in srgb, var(--msg-accent) 80%, #0f172a));
        color: #ffffff; border-color: transparent; border-radius: 18px 18px 5px 18px;
        box-shadow: 0 4px 14px color-mix(in srgb, var(--msg-accent) 28%, transparent);
      }
      #modal-messaggi-main .msg-bubble.system {
        align-self: center; max-width: 90%; font-size: 13px; color: var(--msg-muted);
        background: var(--msg-panel); border: 1px solid var(--msg-border);
        border-radius: 14px; text-align: center; padding: 7px 15px; margin: 4px 0;
      }
      #modal-messaggi-main .msg-typing-bubble {
        padding: 13px 16px; display: inline-flex; align-items: center;
      }
      #modal-messaggi-main .msg-typing-dots {
        display: inline-flex; align-items: center; gap: 5px; height: 14px;
      }
      #modal-messaggi-main .msg-typing-dots span {
        width: 7px; height: 7px; border-radius: 50%;
        background: var(--msg-muted); opacity: .55;
        animation: msgTypingBounce 1.3s infinite ease-in-out;
      }
      #modal-messaggi-main .msg-typing-dots span:nth-child(2) { animation-delay: .18s; }
      #modal-messaggi-main .msg-typing-dots span:nth-child(3) { animation-delay: .36s; }
      @keyframes msgTypingBounce {
        0%, 60%, 100% { transform: translateY(0); opacity: .45; }
        30% { transform: translateY(-4px); opacity: 1; }
      }
      #modal-messaggi-main .msg-time {
        font-size: 11px; color: var(--msg-muted); text-align: right; margin-top: 5px; opacity: .88;
        display: flex; align-items: center; justify-content: flex-end; gap: 4px;
      }
      #modal-messaggi-main .msg-bubble.mine .msg-time { color: rgba(255, 255, 255, .85); }

      #modal-messaggi-main .msg-attach { max-width: 100%; max-height: 310px; border-radius: 12px; display: block; }
      #modal-messaggi-main video.msg-attach { width: min(420px, 100%); }
      #modal-messaggi-main .msg-file {
        display: flex; align-items: center; gap: 12px; padding: 11px 13px; border-radius: 13px;
        background: color-mix(in srgb, var(--msg-bg) 85%, transparent);
        border: 1px solid var(--msg-border); text-decoration: none; color: inherit; font-size: 14px;
      }
      #modal-messaggi-main .msg-bubble.mine .msg-file {
        background: rgba(255, 255, 255, .14); border-color: rgba(255, 255, 255, .24); color: #fff;
      }
      #modal-messaggi-main .msg-file-icon {
        width: 42px; height: 42px; border-radius: 11px; flex-shrink: 0; display: grid; place-items: center;
        background: color-mix(in srgb, var(--msg-accent) 16%, transparent); color: var(--msg-accent); font-size: 18px;
      }
      #modal-messaggi-main .msg-bubble.mine .msg-file-icon { background: rgba(255, 255, 255, .22); color: #fff; }

      #modal-messaggi-main .msg-compose {
        position: absolute; left: 0; right: 0; bottom: 0; z-index: 5;
        padding: 20px 16px 12px; display: flex; gap: 10px; align-items: flex-end;
        background: transparent; border-top: 0; pointer-events: none;
      }
      #modal-messaggi-main .msg-compose::before {
        content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none;
        background: linear-gradient(
          to bottom,
          transparent 0%,
          color-mix(in srgb, var(--msg-bg) 82%, transparent) 30%,
          var(--msg-bg) 56%,
          var(--msg-bg) 100%
        );
      }
      #modal-messaggi-main .msg-compose textarea {
        pointer-events: auto;
        flex: 1; resize: none; min-height: 46px; max-height: 132px;
        border: 1px solid var(--msg-border); border-radius: 23px;
        padding: 11px 18px; background: var(--msg-panel); color: var(--msg-text);
        font: inherit; font-size: 15.5px; line-height: 1.42; outline: none;
        box-shadow: 0 4px 16px rgba(0, 0, 0, .14);
        transition: border-color .16s, background .16s, box-shadow .16s;
      }
      #modal-messaggi-main .msg-compose textarea::placeholder { color: var(--msg-subtle); }
      #modal-messaggi-main .msg-compose textarea:focus {
        border-color: var(--msg-accent); background: var(--msg-panel);
        box-shadow: 0 4px 16px rgba(0, 0, 0, .14), 0 0 0 3px color-mix(in srgb, var(--msg-accent) 16%, transparent);
      }
      #modal-messaggi-main .msg-attach-btn {
        pointer-events: auto;
        height: 46px; width: 46px; border: 1px solid var(--msg-border); border-radius: 50%;
        background: var(--msg-panel); color: var(--msg-muted); font-size: 17px; cursor: pointer;
        display: grid; place-items: center; flex-shrink: 0; transition: all .15s;
        box-shadow: 0 4px 16px rgba(0, 0, 0, .14);
      }
      #modal-messaggi-main .msg-attach-btn:hover { color: var(--msg-accent); border-color: var(--msg-accent); background: var(--msg-panel); }
      #modal-messaggi-main .msg-send {
        pointer-events: auto;
        height: 46px; width: 46px; padding: 0; border: 0; border-radius: 50%;
        background: var(--msg-accent); color: #fff; font: inherit; font-weight: 750; font-size: 16px;
        cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
        flex-shrink: 0; transition: transform .12s, opacity .15s, filter .15s;
        box-shadow: 0 4px 16px color-mix(in srgb, var(--msg-accent) 34%, transparent);
      }
      #modal-messaggi-main .msg-send-label { display: none; }
      #modal-messaggi-main .msg-send:hover:not(:disabled) { filter: brightness(1.06); }
      #modal-messaggi-main .msg-send:active:not(:disabled) { transform: scale(.97); }
      #modal-messaggi-main .msg-send:disabled { opacity: .55; cursor: wait; }

      #modal-messaggi-main .msg-dialog-backdrop {
        position: absolute; inset: 0; z-index: 20; background: rgba(8, 13, 24, .66);
        display: grid; place-items: center; padding: 16px; border-radius: 22px;
        backdrop-filter: blur(5px); -webkit-backdrop-filter: blur(5px);
      }
      #modal-messaggi-main .msg-dialog {
        width: min(430px, 100%); background: var(--msg-panel); color: var(--msg-text);
        border: 1px solid var(--msg-border); border-radius: 20px; padding: 22px;
        box-shadow: 0 24px 70px rgba(0, 0, 0, .48);
      }
      #modal-messaggi-main .msg-dialog-head { display: flex; align-items: center; justify-content: space-between; gap: 14px; margin-bottom: 8px; }
      #modal-messaggi-main .msg-dialog-title { font-size: 19px; font-weight: 800; display: flex; align-items: center; gap: 9px; }
      #modal-messaggi-main .msg-dialog-desc { font-size: 14.5px; color: var(--msg-muted); line-height: 1.52; margin: 6px 0 16px; }
      #modal-messaggi-main .msg-timer-option {
        width: 100%; display: flex; align-items: center; gap: 13px; text-align: left;
        padding: 12px 14px; border: 1px solid var(--msg-border); border-radius: 14px;
        background: var(--msg-bg); color: inherit; font: inherit; margin: 7px 0; cursor: pointer; transition: all .15s;
      }
      #modal-messaggi-main .msg-timer-option:hover { border-color: color-mix(in srgb, var(--msg-accent) 45%, var(--msg-border)); }
      #modal-messaggi-main .msg-timer-option.selected {
        border-color: var(--msg-accent);
        background: color-mix(in srgb, var(--msg-accent) 13%, var(--msg-panel));
      }
      #modal-messaggi-main .msg-radio {
        width: 20px; height: 20px; border: 2px solid var(--msg-muted); border-radius: 50%;
        display: grid; place-items: center; flex: 0 0 20px;
      }
      #modal-messaggi-main .msg-timer-option.selected .msg-radio { border-color: var(--msg-accent); }
      #modal-messaggi-main .msg-timer-option.selected .msg-radio:after {
        content: ''; width: 10px; height: 10px; border-radius: 50%; background: var(--msg-accent);
      }
      #modal-messaggi-main .msg-timer-name { display: block; font-size: 15px; font-weight: 750; }
      #modal-messaggi-main .msg-timer-detail { display: block; font-size: 12.5px; color: var(--msg-muted); margin-top: 2px; }
      #modal-messaggi-main .msg-dialog-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 18px; }
      #modal-messaggi-main .msg-dialog-actions.split { display: grid; grid-template-columns: 1fr 1fr; }
      #modal-messaggi-main .msg-dialog-btn {
        padding: 11px 16px; border: 1px solid var(--msg-border); border-radius: 12px;
        background: var(--msg-bg); color: inherit; font: inherit; font-size: 14.5px; font-weight: 700;
        cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 7px;
      }
      #modal-messaggi-main .msg-dialog-btn:disabled { opacity: .6; cursor: wait; }
      #modal-messaggi-main .msg-dialog-btn.primary { background: var(--msg-accent); border-color: var(--msg-accent); color: #fff; }
      #modal-messaggi-main .msg-dialog-btn.danger { background: var(--danger, #e53935); border-color: var(--danger, #e53935); color: #fff; }
      #modal-messaggi-main .msg-dont-ask {
        display: flex; align-items: center; justify-content: center; gap: 9px;
        margin-top: 15px; padding-top: 13px; border-top: 1px solid var(--msg-border);
        font-size: 13.5px; color: var(--msg-muted); cursor: pointer; user-select: none;
      }
      #modal-messaggi-main .msg-dont-ask input {
        width: 17px; height: 17px; accent-color: var(--msg-accent); cursor: pointer; margin: 0;
      }
      #modal-messaggi-main .msg-notif-warn {
        margin-top: 12px; padding: 10px 12px; border-radius: 11px; font-size: 13px; line-height: 1.45;
        background: color-mix(in srgb, var(--danger, #e53935) 12%, transparent);
        color: var(--danger, #e53935); border: 1px solid color-mix(in srgb, var(--danger, #e53935) 28%, transparent);
      }

      @media (max-width: 720px) {
        #modal-messaggi-main { width: 100vw; height: 100dvh; max-height: 100dvh; }
        #modal-messaggi-main .msg-shell { border-radius: 0; border: 0; }
        #modal-messaggi-main .msg-side {
          width: 100%; flex-basis: 100%; border: 0;
          padding-top: env(safe-area-inset-top, 0px);
          padding-bottom: env(safe-area-inset-bottom, 0px);
        }
        #modal-messaggi-main .msg-main { display: none; }
        #modal-messaggi-main .msg-shell.chat-open .msg-side { display: none; }
        #modal-messaggi-main .msg-shell.chat-open .msg-main { display: flex; }
        #modal-messaggi-main .msg-chathead {
          padding: calc(10px + env(safe-area-inset-top, 0px)) 14px 10px;
          min-height: 68px;
        }
        #modal-messaggi-main .msg-chatbody { padding: 14px 12px calc(84px + env(safe-area-inset-bottom, 0px)); }
        #modal-messaggi-main .msg-bubble { max-width: 86%; font-size: 15.5px; }
        #modal-messaggi-main .msg-compose {
          padding: 18px 12px calc(10px + env(safe-area-inset-bottom, 0px));
        }
        #modal-messaggi-main .msg-compose textarea,
        #modal-messaggi-main .msg-search { font-size: 16px; }
        #modal-messaggi-main .msg-dialog-backdrop { border-radius: 0; }
      }
      @media (prefers-reduced-motion: reduce) {
        #modal-messaggi-main, #modal-messaggi-main * { animation: none !important; transition: none !important; scroll-behavior: auto !important; }
      }
    </style>
    <div class="msg-shell" id="msg-shell">
      <aside class="msg-side">
        <div class="msg-side-head">
          <div class="msg-brand">
            <div class="msg-brand-icon"><i class="fa-solid fa-comments"></i></div>
            <div class="msg-title">Messaggi</div>
          </div>
          <button class="msg-close" id="msg-close" title="Chiudi" aria-label="Chiudi"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="msg-search-wrap">
          <i class="fa-solid fa-magnifying-glass msg-search-icon"></i>
          <input class="msg-search" id="msg-search" placeholder="Cerca chat o un collega…" autocomplete="off">
        </div>
        <div class="msg-tabs">
          <button class="msg-tab active" data-tab="chat"><i class="fa-solid fa-comment-dots"></i> Conversazioni</button>
          <button class="msg-tab" data-tab="archivio"><i class="fa-solid fa-box-archive"></i> Archiviate</button>
        </div>
        <div class="msg-results" id="msg-results"></div>
        <div class="msg-list" id="msg-list"><div class="msg-empty"><i class="fa-solid fa-spinner fa-spin" style="margin-right:6px"></i> Caricamento conversazioni…</div></div>
      </aside>
      <section class="msg-main">
        <div class="msg-welcome">
          <div class="msg-welcome-icon"><i class="fa-solid fa-comments"></i></div>
          <div style="font-size:20px;font-weight:800;color:var(--msg-text);margin-bottom:8px">Nessuna chat selezionata</div>
          <div>Scegli una conversazione o cerca un collega dalla barra a sinistra per iniziare a scrivere.</div>
        </div>
      </section>
    </div>`;

    const shell = host.querySelector('#msg-shell');
    const list = host.querySelector('#msg-list');
    const results = host.querySelector('#msg-results');
    const main = host.querySelector('.msg-main');
    const search = host.querySelector('#msg-search');
    host.querySelector('#msg-close').onclick = chiudi;

    const avatar = nome => esc((nome || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase());
    const formatUltimo = c => c.ultimo?.creato ? dataOra(c.ultimo.creato) : '';

    const aggiornaBadgeModulo = () => {
        if (s.archiviate) return;
        const nonLetti = s.conversazioni.reduce((tot, c) => tot + (Number(c.non_letti) || 0), 0);
        const appId = (window.DYNAMIC_APPS || []).find(a => a.moduleName === 'messaggi')?.id || 'messaggi';
        window.aggiornaBadgeUI?.(appId, nonLetti);
    };

    const verificaNotificheAllApertura = async () => {
        try {
            if (localStorage.getItem(KEY_SKIP_NOTIFICHE) === '1') return;
            if (typeof window.statoNotificheDispositivo !== 'function') return;
            const st = await window.statoNotificheDispositivo();
            if (!st || !st.supportate || st.attive || s.chiuso) return;

            const backdrop = document.createElement('div');
            backdrop.className = 'msg-dialog-backdrop';
            backdrop.innerHTML = `
              <div class="msg-dialog" role="dialog" aria-modal="true" aria-labelledby="msg-notif-title">
                <div class="msg-dialog-head">
                  <div class="msg-dialog-title" id="msg-notif-title"><i class="fa-solid fa-bell" style="color:var(--msg-accent)"></i>Notifiche</div>
                  <button class="msg-close" data-close aria-label="Chiudi"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <div class="msg-dialog-desc">La funzione messaggi funziona meglio con l'attivazione delle notifiche, vuoi attivarle?</div>
                <div class="msg-dialog-actions split">
                  <button class="msg-dialog-btn" data-no>No</button>
                  <button class="msg-dialog-btn primary" data-si><i class="fa-solid fa-bell"></i>Sì</button>
                </div>
                <div class="msg-notif-warn" id="msg-notif-warn" hidden>Permesso negato: abilita le notifiche dalle impostazioni del dispositivo o del browser.</div>
                <label class="msg-dont-ask">
                  <input type="checkbox" id="msg-notif-skip">
                  <span>Non chiedere più</span>
                </label>
              </div>`;
            host.append(backdrop);

            const chiudiAvviso = () => {
                if (backdrop.querySelector('#msg-notif-skip')?.checked) {
                    localStorage.setItem(KEY_SKIP_NOTIFICHE, '1');
                }
                backdrop.remove();
            };

            backdrop.addEventListener('click', async e => {
                if (e.target === backdrop || e.target.closest('[data-close]') || e.target.closest('[data-no]')) {
                    chiudiAvviso();
                    return;
                }
                if (e.target.closest('[data-si]')) {
                    const btnSi = backdrop.querySelector('[data-si]');
                    const btnNo = backdrop.querySelector('[data-no]');
                    btnSi.disabled = true;
                    btnNo.disabled = true;
                    btnSi.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>Attivazione…';
                    try {
                        const ok = typeof window.attivaNotificheDispositivo === 'function'
                            ? await window.attivaNotificheDispositivo()
                            : false;
                        if (ok) {
                            backdrop.remove();
                        } else {
                            backdrop.querySelector('#msg-notif-warn').hidden = false;
                            btnSi.disabled = false;
                            btnNo.disabled = false;
                            btnSi.innerHTML = '<i class="fa-solid fa-bell"></i>Sì';
                        }
                    } catch (_) {
                        backdrop.querySelector('#msg-notif-warn').hidden = false;
                        btnSi.disabled = false;
                        btnNo.disabled = false;
                        btnSi.innerHTML = '<i class="fa-solid fa-bell"></i>Sì';
                    }
                }
            });
        } catch (e) {
            console.warn('Controllo notifiche messaggi:', e);
        }
    };

    const chiediConfermaElimina = id => {
        const backdrop = document.createElement('div');
        backdrop.className = 'msg-dialog-backdrop';
        backdrop.innerHTML = `
          <div class="msg-dialog" role="dialog" aria-modal="true">
            <div class="msg-dialog-head">
              <div class="msg-dialog-title">Elimina conversazione</div>
              <button class="msg-close" data-close aria-label="Chiudi"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div class="msg-dialog-desc">Vuoi eliminare questa chat dalla tua lista? L’altro collega continuerà a vedere la propria cronologia.</div>
            <div class="msg-dialog-actions">
              <button class="msg-dialog-btn" data-close>Annulla</button>
              <button class="msg-dialog-btn danger" data-confirm-del><i class="fa-solid fa-trash-can"></i>Elimina</button>
            </div>
          </div>`;
        host.append(backdrop);
        backdrop.addEventListener('click', async e => {
            if (e.target === backdrop || e.target.closest('[data-close]')) {
                backdrop.remove();
                return;
            }
            if (e.target.closest('[data-confirm-del]')) {
                const btn = backdrop.querySelector('[data-confirm-del]');
                btn.disabled = true;
                btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>Eliminazione…';
                try {
                    await api(`/conversazioni/${encodeURIComponent(id)}`, { method: 'DELETE' });
                    backdrop.remove();
                    if (s.attiva === id) {
                        segnalaScrivendo(false);
                        s.attiva = null;
                        shell.classList.remove('chat-open');
                        main.innerHTML = `<div class="msg-welcome"><div class="msg-welcome-icon"><i class="fa-solid fa-comments"></i></div><div style="font-size:19px;font-weight:800;color:var(--msg-text)">Conversazione eliminata</div></div>`;
                    }
                    await caricaConversazioni();
                } catch (err) {
                    alert(err.message);
                    backdrop.remove();
                }
            }
        });
    };

    const chiediConfermaNuovaChat = utente => {
        const backdrop = document.createElement('div');
        backdrop.className = 'msg-dialog-backdrop';
        backdrop.innerHTML = `
          <div class="msg-dialog" role="dialog" aria-modal="true" aria-labelledby="msg-newchat-title">
            <div class="msg-dialog-head">
              <div class="msg-dialog-title" id="msg-newchat-title"><i class="fa-solid fa-comments" style="color:var(--msg-accent)"></i>Nuova chat</div>
              <button class="msg-close" data-close aria-label="Chiudi"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div class="msg-dialog-desc">Vuoi iniziare una chat con <strong>${esc(utente.nome)}</strong>?</div>
            <div class="msg-dialog-actions">
              <button class="msg-dialog-btn" data-close>Annulla</button>
              <button class="msg-dialog-btn primary" data-confirm-chat><i class="fa-solid fa-check"></i>Inizia chat</button>
            </div>
          </div>`;
        host.append(backdrop);
        backdrop.addEventListener('click', async e => {
            if (e.target === backdrop || e.target.closest('[data-close]')) {
                backdrop.remove();
                return;
            }
            if (e.target.closest('[data-confirm-chat]')) {
                const btn = backdrop.querySelector('[data-confirm-chat]');
                const btnAnnulla = backdrop.querySelector('.msg-dialog-btn[data-close]');
                btn.disabled = true;
                if (btnAnnulla) btnAnnulla.disabled = true;
                btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>Apertura…';
                try {
                    const r = await api('/conversazioni', { method: 'POST', body: JSON.stringify({ uid: utente.uid }) });
                    backdrop.remove();
                    results.innerHTML = '';
                    search.value = '';
                    s.archiviate = false;
                    host.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('active', x.dataset.tab === 'chat'));
                    await caricaConversazioni();
                    await renderChat(r.id);
                } catch (err) {
                    alert(err.message);
                    backdrop.remove();
                }
            }
        });
    };

    const caricaConversazioni = async () => {
        const r = await api('/conversazioni' + (s.archiviate ? '?archiviate=1' : ''));
        s.conversazioni = r.conversazioni || [];
        aggiornaBadgeModulo();
        const filtro = search.value.trim().toLocaleLowerCase('it');
        const arr = s.conversazioni.filter(c => !filtro || `${c.nome} ${c.ultimo?.testo || ''}`.toLocaleLowerCase('it').includes(filtro));
        list.innerHTML = arr.length ? arr.map(c => `
          <div class="msg-swipe" data-swipe="${esc(c.id)}">
            <div class="msg-swipe-actions">
              <button class="archive" data-action="archive" data-id="${esc(c.id)}"><i class="fa-solid ${s.archiviate ? 'fa-rotate-left' : 'fa-box-archive'}"></i><span>${s.archiviate ? 'Ripristina' : 'Archivia'}</span></button>
              <button class="delete" data-action="delete" data-id="${esc(c.id)}"><i class="fa-solid fa-trash-can"></i><span>Elimina</span></button>
            </div>
            <div class="msg-contact ${s.attiva === c.id ? 'active' : ''}" data-id="${esc(c.id)}">
              <div class="msg-avatar">${avatar(c.nome)}</div>
              <div class="msg-contact-main">
                <div class="msg-contact-top">
                  <div class="msg-contact-name">${esc(c.nome)}</div>
                  <div class="msg-date">${formatUltimo(c)}</div>
                  <div class="msg-row-quick">
                    <button class="msg-quick-btn" data-action="archive" data-id="${esc(c.id)}" title="${s.archiviate ? 'Ripristina' : 'Archivia'}"><i class="fa-solid ${s.archiviate ? 'fa-rotate-left' : 'fa-box-archive'}"></i></button>
                    <button class="msg-quick-btn del" data-action="delete" data-id="${esc(c.id)}" title="Elimina"><i class="fa-solid fa-trash-can"></i></button>
                  </div>
                </div>
                <div class="msg-preview">${c.sta_scrivendo ? '<span class="msg-typing-status">sta scrivendo…</span>' : esc(c.ultimo?.testo || 'Nessun messaggio')}</div>
              </div>
              ${c.non_letti ? `<span class="msg-count">${c.non_letti}</span>` : ''}
            </div>
          </div>`).join('') : `
          <div class="msg-empty">
            <strong style="color:var(--msg-text);display:block;font-size:16px;margin-bottom:5px">${s.archiviate ? 'Archivio vuoto' : 'Nessuna conversazione'}</strong>
            <span>${s.archiviate ? 'Non hai chat archiviate al momento.' : 'Cerca un collega qui sopra per iniziare a scrivere.'}</span>
          </div>`;
        bindSwipe();
    };

    const htmlAllegato = a => {
        const url = esc((window.URL_BACKEND || '') + a.url);
        const downloadUrl = esc((window.URL_BACKEND || '') + a.url + (a.url.includes('?') ? '&' : '?') + 'download=1');
        const dimKb = Math.max(1, Math.round(a.dimensione / 1024));
        if (a.mime === 'image/heic' || a.mime === 'image/heif') {
            return `
              <a class="msg-file" href="${downloadUrl}" target="_blank" rel="noopener">
                <span class="msg-file-icon"><i class="fa-solid fa-file-image"></i></span>
                <span style="min-width:0;overflow-wrap:anywhere">
                  <strong style="display:block;font-weight:750">${esc(a.nome_originale)}</strong>
                  <small style="display:block;opacity:.78;margin-top:2px;font-size:12px">Foto iPhone (HEIC) · ${dimKb} KB · Tocca per scaricare</small>
                </span>
              </a>`;
        }
        if (a.mime.startsWith('image/')) {
            return `<a href="${url}" target="_blank" rel="noopener"><img class="msg-attach" src="${url}" loading="lazy" alt="${esc(a.nome_originale)}"></a>`;
        }
        if (a.mime.startsWith('video/')) {
            return `<video class="msg-attach" controls preload="metadata"><source src="${url}" type="${esc(a.mime)}"></video>`;
        }
        return `
          <a class="msg-file" href="${url}" target="_blank" rel="noopener">
            <span class="msg-file-icon"><i class="fa-solid fa-file-pdf"></i></span>
            <span style="min-width:0;overflow-wrap:anywhere">
              <strong style="display:block;font-weight:750">${esc(a.nome_originale)}</strong>
              <small style="display:block;opacity:.78;margin-top:2px;font-size:12px">PDF · ${dimKb} KB · Tocca per aprire</small>
            </span>
          </a>`;
    };

    const aggiornaHeaderChat = c => {
        const sub = main.querySelector('#msg-chat-sub');
        if (!sub || !c) return;
        const t = TIMER.find(x => x.valore === (c.timer_sec || 0));
        const statoTesto = s.altroStaScrivendo
            ? '<span class="msg-typing-status">sta scrivendo…</span>'
            : formatUltimoAccesso(c.online, c.ultimo_accesso);
        sub.innerHTML = `${statoTesto}${t && t.valore > 0 ? `<span class="msg-timer-badge"><i class="fa-solid fa-stopwatch"></i> ${t.etichetta}</span>` : ''}`;
    };

    const aggiornaIndicatoreScrittura = body => {
        if (!body) return;
        let bolla = body.querySelector('#msg-typing-bubble');
        if (s.altroStaScrivendo) {
            if (!bolla) {
                bolla = document.createElement('div');
                bolla.id = 'msg-typing-bubble';
                bolla.className = 'msg-bubble msg-typing-bubble';
                bolla.setAttribute('aria-label', 'Sta scrivendo');
                bolla.innerHTML = '<span class="msg-typing-dots"><span></span><span></span><span></span></span>';
            }
            body.append(bolla);
        } else if (bolla) {
            bolla.remove();
        }
    };

    const renderChat = async id => {
        if (s.attiva && s.attiva !== id) segnalaScrivendo(false);
        s.attiva = id;
        s.altroStaScrivendo = false;
        s.firmaMessaggi = '';
        shell.classList.add('chat-open');
        const c = s.conversazioni.find(x => x.id === id);
        if (!c) return;
        list.querySelectorAll('.msg-contact').forEach(el => el.classList.toggle('active', el.dataset.id === id));

        main.innerHTML = `
          <div class="msg-chathead">
            <button class="msg-icon-btn" id="msg-back" aria-label="Torna alle conversazioni" title="Indietro" style="display:none"><i class="fa-solid fa-chevron-left"></i></button>
            <div class="msg-avatar">${avatar(c.nome)}</div>
            <div style="min-width:0;flex:1">
              <div class="msg-chat-title">${esc(c.nome)}</div>
              <div class="msg-chat-sub" id="msg-chat-sub"></div>
            </div>
            <button class="msg-icon-btn" id="msg-settings" title="Messaggi effimeri" aria-label="Impostazioni chat"><i class="fa-solid fa-gear"></i></button>
          </div>
          <div class="msg-chatbody" id="msg-chatbody"><div class="msg-empty"><i class="fa-solid fa-spinner fa-spin" style="margin-right:6px"></i> Caricamento messaggi…</div></div>
          <div class="msg-compose">
            <button class="msg-attach-btn" id="msg-file" title="Allega foto, video o PDF" aria-label="Allega"><i class="fa-solid fa-paperclip"></i></button>
            <input id="msg-file-input" type="file" accept="image/jpeg,image/png,image/gif,image/webp,image/heic,image/heif,.heic,.heif,video/mp4,video/webm,video/quicktime,.mov,application/pdf" hidden>
            <textarea id="msg-text" placeholder="Scrivi un messaggio…" rows="1"></textarea>
            <button class="msg-send" id="msg-send" aria-label="Invia"><i class="fa-solid fa-paper-plane"></i><span class="msg-send-label">Invia</span></button>
          </div>`;

        aggiornaHeaderChat(c);
        const back = main.querySelector('#msg-back');
        back.style.display = matchMedia('(max-width:720px)').matches ? 'grid' : 'none';
        back.onclick = () => {
            segnalaScrivendo(false);
            shell.classList.remove('chat-open');
            s.attiva = null;
            s.altroStaScrivendo = false;
            list.querySelectorAll('.msg-contact').forEach(el => el.classList.remove('active'));
        };

        const textarea = main.querySelector('#msg-text');
        textarea.addEventListener('input', () => {
            textarea.style.height = 'auto';
            textarea.style.height = Math.min(textarea.scrollHeight, 132) + 'px';
            if (textarea.value.trim().length > 0) segnalaScrivendo(true);
            else segnalaScrivendo(false);
        });
        textarea.addEventListener('blur', () => segnalaScrivendo(false));
        textarea.addEventListener('keydown', e => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                inviaTesto();
            }
        });

        await caricaMessaggi(true, true);
        main.querySelector('#msg-send').onclick = inviaTesto;
        main.querySelector('#msg-file').onclick = () => main.querySelector('#msg-file-input').click();
        main.querySelector('#msg-file-input').onchange = inviaFile;
        main.querySelector('#msg-settings').onclick = impostazioni;
    };

    const caricaMessaggi = async (segna, forzaRender = false) => {
        if (!s.attiva) return;
        const id = s.attiva;
        const r = await api(`/conversazioni/${encodeURIComponent(id)}/messaggi?limite=100`);
        if (s.attiva !== id) return;
        s.messaggi = r.messaggi || [];
        const body = main.querySelector('#msg-chatbody');
        if (!body) return;

        const nuovaFirma = s.messaggi.map(m => `${m.id}:${m.stato || ''}`).join('|');
        const eraInFondo = forzaRender || (body.scrollHeight - body.scrollTop - body.clientHeight < 120);

        if (forzaRender || nuovaFirma !== s.firmaMessaggi) {
            s.firmaMessaggi = nuovaFirma;
            if (!s.messaggi.length) {
                body.innerHTML = `<div class="msg-empty"><strong style="color:var(--msg-text);display:block;font-size:16px;margin-bottom:5px">Nessun messaggio ancora</strong><span>Scrivi qui sotto per iniziare la conversazione.</span></div>`;
            } else {
                let ultimoGiorno = '';
                let ultimoMittente = '';
                body.innerHTML = s.messaggi.map(m => {
                    let dayBadge = '';
                    const gKey = chiaveGiorno(m.creato);
                    if (gKey && gKey !== ultimoGiorno) {
                        ultimoGiorno = gKey;
                        ultimoMittente = '';
                        dayBadge = `<div class="msg-day">${esc(etichettaGiorno(m.creato))}</div>`;
                    }
                    if (m.tipo === 'sistema') {
                        ultimoMittente = '';
                        return `${dayBadge}<div class="msg-bubble system">${esc(m.testo)}</div>`;
                    }
                    const mio = m.mittente_uid === auth.currentUser.uid;
                    const grouped = ultimoMittente === m.mittente_uid;
                    ultimoMittente = m.mittente_uid;
                    const contenuto = m.tipo === 'file' && m.allegato
                        ? htmlAllegato(m.allegato)
                        : esc(m.testo).replace(/\n/g, '<br>');
                    const spunta = mio
                        ? (m.stato === 'letto' ? '<i class="fa-solid fa-check-double"></i>' : '<i class="fa-solid fa-check"></i>')
                        : '';
                    return `${dayBadge}<div class="msg-bubble ${mio ? 'mine' : ''} ${grouped ? 'grouped' : ''}">${contenuto}<div class="msg-time"><span>${ora(m.creato)}</span>${spunta}</div></div>`;
                }).join('');
            }
        }

        s.altroStaScrivendo = !!r.sta_scrivendo;
        const convAttiva = s.conversazioni.find(x => x.id === id);
        if (convAttiva) {
            convAttiva.online = !!r.online;
            convAttiva.ultimo_accesso = r.ultimo_accesso || null;
            aggiornaHeaderChat(convAttiva);
        }
        aggiornaIndicatoreScrittura(body);

        if (segna && s.messaggi.length) {
            const ultimoId = s.messaggi[s.messaggi.length - 1].id;
            const conv = s.conversazioni.find(x => x.id === id);
            if (forzaRender || (conv && conv.non_letti)) {
                await api(`/conversazioni/${encodeURIComponent(id)}/letto`, {
                    method: 'POST',
                    body: JSON.stringify({ ultimo_id: ultimoId })
                });
            }
            if (conv && conv.non_letti) {
                conv.non_letti = 0;
                list.querySelector(`.msg-contact[data-id="${CSS.escape(id)}"] .msg-count`)?.remove();
                aggiornaBadgeModulo();
            }
            window.controllaMessaggi?.();
        }
        if (eraInFondo) body.scrollTop = body.scrollHeight;
    };

    const inviaTesto = async () => {
        const input = main.querySelector('#msg-text');
        const testo = input?.value.trim();
        if (!testo || s.busy) return;
        segnalaScrivendo(false);
        s.busy = true;
        const btn = main.querySelector('#msg-send');
        if (btn) btn.disabled = true;
        try {
            await api(`/conversazioni/${encodeURIComponent(s.attiva)}/messaggi`, {
                method: 'POST',
                body: JSON.stringify({ testo })
            });
            input.value = '';
            input.style.height = 'auto';
            await caricaMessaggi(false, true);
            await caricaConversazioni();
        } catch (e) {
            alert(e.message);
        } finally {
            s.busy = false;
            if (main.querySelector('#msg-send')) main.querySelector('#msg-send').disabled = false;
            input?.focus();
        }
    };

    const inviaFile = async ev => {
        const file = ev.target.files?.[0];
        if (!file) return;
        if (file.size > 100 * 1024 * 1024) {
            alert('Il file supera il limite di 100 MB');
            ev.target.value = '';
            return;
        }
        const fd = new FormData();
        fd.append('file', file);
        const btn = main.querySelector('#msg-file');
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
        }
        try {
            await api(`/conversazioni/${encodeURIComponent(s.attiva)}/allegati`, { method: 'POST', body: fd });
            await caricaMessaggi(false, true);
            await caricaConversazioni();
        } catch (e) {
            alert(e.message);
        } finally {
            ev.target.value = '';
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = '<i class="fa-solid fa-paperclip"></i>';
            }
        }
    };

    const impostazioni = () => {
        const c = s.conversazioni.find(x => x.id === s.attiva);
        if (!c) return;
        const backdrop = document.createElement('div');
        backdrop.className = 'msg-dialog-backdrop';
        let selezionato = c.timer_sec || 0;
        const disegna = () => {
            backdrop.innerHTML = `
              <div class="msg-dialog" role="dialog" aria-modal="true" aria-labelledby="msg-timer-title">
                <div class="msg-dialog-head">
                  <div class="msg-dialog-title" id="msg-timer-title"><i class="fa-solid fa-stopwatch" style="color:var(--msg-accent)"></i>Messaggi effimeri</div>
                  <button class="msg-close" data-close aria-label="Chiudi"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <div class="msg-dialog-desc">Scegli dopo quanto tempo eliminare automaticamente i messaggi di questa chat. Vale per entrambi dal momento dell’invio.</div>
                ${TIMER.map(t => `
                  <button class="msg-timer-option ${selezionato === t.valore ? 'selected' : ''}" data-timer="${t.valore}">
                    <span class="msg-radio"></span>
                    <span>
                      <span class="msg-timer-name">${t.etichetta}</span>
                      <span class="msg-timer-detail">${t.dettaglio}</span>
                    </span>
                  </button>`).join('')}
                <div class="msg-dialog-actions">
                  <button class="msg-dialog-btn" data-close>Annulla</button>
                  <button class="msg-dialog-btn primary" data-save><i class="fa-solid fa-check"></i>Salva</button>
                </div>
              </div>`;
        };
        disegna();
        host.append(backdrop);
        backdrop.addEventListener('click', e => {
            if (e.target === backdrop || e.target.closest('[data-close]')) backdrop.remove();
            const opt = e.target.closest('[data-timer]');
            if (opt) { selezionato = Number(opt.dataset.timer); disegna(); }
        });
        backdrop.addEventListener('click', async e => {
            if (!e.target.closest('[data-save]')) return;
            const b = backdrop.querySelector('[data-save]');
            b.disabled = true;
            b.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>Salvataggio…';
            try {
                await api(`/conversazioni/${encodeURIComponent(s.attiva)}/timer`, {
                    method: 'PUT',
                    body: JSON.stringify({ secondi: selezionato })
                });
                backdrop.remove();
                await caricaConversazioni();
                const agg = s.conversazioni.find(x => x.id === s.attiva);
                if (agg) aggiornaHeaderChat(agg);
                await caricaMessaggi(false, true);
            } catch (err) {
                alert(err.message);
                b.disabled = false;
                b.innerHTML = '<i class="fa-solid fa-check"></i>Salva';
            }
        });
    };

    const cercaUtenti = async termine => {
        if (termine.trim().length < 2) { results.innerHTML = ''; return; }
        try {
            const r = await api('/utenti?q=' + encodeURIComponent(termine));
            s.utenti = r.utenti || [];
            results.innerHTML = s.utenti.length
                ? `<div class="msg-result-label">Colleghi</div>` + s.utenti.map(u => `
                  <div class="msg-contact" data-user="${esc(u.uid)}">
                    <div class="msg-avatar">${avatar(u.nome)}</div>
                    <div class="msg-contact-main">
                      <div class="msg-contact-name">${esc(u.nome)}</div>
                      <div class="msg-preview">${esc(u.matricola ? 'Matricola ' + u.matricola : 'Tocca per aprire una chat')}</div>
                    </div>
                    <span style="color:var(--msg-accent);font-size:17px"><i class="fa-solid fa-plus"></i></span>
                  </div>`).join('')
                : '<div class="msg-empty" style="padding:18px">Nessun collega trovato</div>';
        } catch (e) {
            results.innerHTML = `<div class="msg-empty" style="padding:18px">${esc(e.message)}</div>`;
        }
    };

    search.addEventListener('input', e => {
        clearTimeout(s.ricercaTimer);
        const term = e.target.value;
        s.ricercaTimer = setTimeout(() => {
            if (term.trim().length >= 2) cercaUtenti(term);
            else {
                results.innerHTML = '';
                caricaConversazioni().catch(console.warn);
            }
        }, 250);
    });

    host.querySelectorAll('[data-tab]').forEach(b => b.onclick = async () => {
        s.archiviate = b.dataset.tab === 'archivio';
        host.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('active', x === b));
        await caricaConversazioni();
    });

    host.addEventListener('click', async e => {
        const action = e.target.closest('[data-action]');
        if (action) {
            e.stopPropagation();
            const id = action.dataset.id;
            if (action.dataset.action === 'archive') {
                try {
                    await api(`/conversazioni/${encodeURIComponent(id)}/archivio`, {
                        method: 'PUT',
                        body: JSON.stringify({ archiviata: !s.archiviate })
                    });
                    if (s.attiva === id) {
                        segnalaScrivendo(false);
                        s.attiva = null;
                        shell.classList.remove('chat-open');
                        main.innerHTML = `<div class="msg-welcome"><div class="msg-welcome-icon"><i class="fa-solid fa-comments"></i></div><div style="font-size:19px;font-weight:800;color:var(--msg-text)">Conversazione aggiornata</div></div>`;
                    }
                    await caricaConversazioni();
                } catch (err) {
                    alert(err.message);
                }
            } else {
                chiediConfermaElimina(id);
            }
            return;
        }
        const user = e.target.closest('[data-user]');
        if (user) {
            const uid = user.dataset.user;
            const trovato = s.utenti.find(u => u.uid === uid) || {
                uid,
                nome: user.querySelector('.msg-contact-name')?.textContent?.trim() || 'questo collega'
            };
            chiediConfermaNuovaChat(trovato);
            return;
        }
        const chat = e.target.closest('.msg-contact[data-id]');
        if (chat) renderChat(chat.dataset.id);
    });

    function bindSwipe() {
        list.querySelectorAll('.msg-swipe').forEach(row => {
            const card = row.querySelector('.msg-contact');
            let startX = 0, startY = 0, dx = 0, tracking = false, swiped = false;
            card.addEventListener('pointerdown', e => {
                if (e.target.closest('button')) return;
                startX = e.clientX; startY = e.clientY; dx = 0; tracking = true;
                card.setPointerCapture?.(e.pointerId);
            });
            card.addEventListener('pointermove', e => {
                if (!tracking) return;
                const x = e.clientX - startX, y = e.clientY - startY;
                if (Math.abs(y) > Math.abs(x) + 4) return;
                dx = Math.max(-156, Math.min(0, x));
                if (dx < 0) card.style.transform = `translateX(${dx}px)`;
            });
            const end = () => {
                if (!tracking) return;
                tracking = false;
                const reveal = dx < -64;
                card.style.transform = reveal ? 'translateX(-156px)' : '';
                if (reveal) { swiped = true; setTimeout(() => { swiped = false; }, 450); }
            };
            card.addEventListener('click', e => { if (swiped) { e.preventDefault(); e.stopPropagation(); swiped = false; } }, true);
            card.addEventListener('pointerup', end);
            card.addEventListener('pointercancel', end);
        });
    }

    overlay.addEventListener('click', e => { if (e.target === overlay) chiudi(); });
    verificaNotificheAllApertura();
    await caricaConversazioni();
    s.polling = setInterval(async () => {
        if (document.hidden || s.chiuso) return;
        try {
            await caricaConversazioni();
        } catch (e) {
            console.warn('Messaggi: aggiornamento:', e.message);
        }
    }, 12000);
    s.pollingChat = setInterval(async () => {
        if (document.hidden || s.chiuso || !s.attiva) return;
        try {
            await caricaMessaggi(true, false);
        } catch (e) {
            console.warn('Messaggi: aggiornamento chat:', e.message);
        }
    }, 2500);
}

function creaOverlay() {
    const overlay = document.createElement('div');
    overlay.className = 'msg-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:0;background:rgba(8,15,28,.65);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);';
    const host = document.createElement('div');
    host.id = 'modal-messaggi-main';
    overlay.append(host);
    document.body.append(overlay);
    return overlay;
}
