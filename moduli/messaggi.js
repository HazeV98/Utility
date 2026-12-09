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

const ICONS = {
    mail: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
    mailLg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
    close: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
    search: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
    back: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`,
    settings: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.42 1.15H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>`,
    plus: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
    send: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>`,
    archive: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>`,
    trash: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`,
    file: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>`,
    timer: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M9 2h6"/></svg>`
};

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

const chiaveGiorno = v => {
    const d = new Date(v);
    return isNaN(d) ? '' : `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

export async function avviaMotoreMessaggi(db, auth) {
    if (!auth?.currentUser) return;
    stato?.stop?.();
    const overlay = creaOverlay();
    const host = overlay.querySelector('#modal-messaggi-main');
    const s = { auth, host, overlay, conversazioni: [], attiva: null, messaggi: [], utenti: [], polling: null, ricercaTimer: null, busy: false, archiviate: false, chiudi: null };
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

    const chiudi = () => {
        if (s.chiuso) return;
        s.chiuso = true;
        s.stop();
        document.removeEventListener('keydown', onEsc);
        document.body.style.overflow = s.overflowPrecedente || '';
        overlay.remove();
        if (stato === s) stato = null;
    };
    s.chiudi = chiudi;
    s.stop = () => { clearInterval(s.polling); clearTimeout(s.ricercaTimer); };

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
        --msg-accent: var(--primary, #3978d6);
        --msg-panel: var(--surface, #ffffff);
        --msg-text: var(--text-main, #1e293b);
        --msg-border: var(--border-color, color-mix(in srgb, var(--msg-text) 12%, var(--msg-panel)));
        --msg-bg: var(--surface-hover, color-mix(in srgb, var(--msg-panel) 93%, var(--msg-text) 7%));
        --msg-muted: var(--text-muted, color-mix(in srgb, var(--msg-text) 58%, transparent));
        --msg-subtle: color-mix(in srgb, var(--msg-text) 40%, transparent);
        display: flex;
        flex-direction: column;
        width: min(1100px, calc(100vw - 32px));
        height: min(780px, calc(100dvh - 48px));
        max-height: calc(100dvh - 48px);
        min-height: 0;
        position: relative;
        color: var(--msg-text);
        font-family: inherit;
        animation: msgPopIn .2s cubic-bezier(.16,1,.3,1);
      }
      :is([data-theme="dark"], .dark, .dark-mode) #modal-messaggi-main {
        --msg-panel: var(--surface, #161c27);
        --msg-text: var(--text-main, #f1f5f9);
        --msg-bg: var(--surface-hover, #1e2636);
      }
      @media (prefers-color-scheme: dark) {
        :root:not([data-theme="light"]) #modal-messaggi-main {
          --msg-panel: var(--surface, #161c27);
          --msg-text: var(--text-main, #f1f5f9);
          --msg-bg: var(--surface-hover, #1e2636);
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
        background: var(--msg-panel); box-shadow: 0 26px 80px rgba(0, 0, 0, .38);
      }
      #modal-messaggi-main .msg-side {
        width: 350px; flex: 0 0 350px; display: flex; flex-direction: column; min-width: 0;
        background: var(--msg-panel); border-right: 1px solid var(--msg-border);
      }
      #modal-messaggi-main .msg-side-head {
        padding: 20px 18px 12px; display: flex; align-items: center; justify-content: space-between; gap: 12px;
      }
      #modal-messaggi-main .msg-brand { display: flex; align-items: center; gap: 12px; }
      #modal-messaggi-main .msg-brand-icon {
        width: 40px; height: 40px; border-radius: 13px; display: grid; place-items: center;
        background: color-mix(in srgb, var(--msg-accent) 15%, transparent); color: var(--msg-accent);
      }
      #modal-messaggi-main .msg-title { font-size: 20px; font-weight: 800; letter-spacing: -.4px; line-height: 1.15; }
      #modal-messaggi-main .msg-subtitle { font-size: 12px; color: var(--msg-muted); margin-top: 2px; }

      #modal-messaggi-main .msg-close {
        width: 36px; height: 36px; border: 1px solid var(--msg-border); border-radius: 11px;
        background: var(--msg-bg); color: var(--msg-muted); cursor: pointer;
        display: grid; place-items: center; transition: all .16s ease; flex-shrink: 0;
      }
      #modal-messaggi-main .msg-close:hover { background: #e5484d; border-color: #e5484d; color: #fff; }

      #modal-messaggi-main .msg-search-wrap { padding: 4px 16px 12px; position: relative; }
      #modal-messaggi-main .msg-search-icon {
        position: absolute; left: 29px; top: 50%; transform: translateY(-62%);
        color: var(--msg-muted); pointer-events: none; display: grid; place-items: center;
      }
      #modal-messaggi-main .msg-search {
        width: 100%; height: 42px; border: 1px solid var(--msg-border); border-radius: 13px;
        background: var(--msg-bg); padding: 0 14px 0 38px; color: var(--msg-text);
        font: inherit; font-size: 13.5px; outline: none; transition: border-color .18s, box-shadow .18s, background .18s;
      }
      #modal-messaggi-main .msg-search::placeholder { color: var(--msg-subtle); }
      #modal-messaggi-main .msg-search:focus {
        border-color: var(--msg-accent); background: var(--msg-panel);
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--msg-accent) 16%, transparent);
      }

      #modal-messaggi-main .msg-tabs {
        display: flex; gap: 6px; padding: 0 16px 12px; border-bottom: 1px solid var(--msg-border);
      }
      #modal-messaggi-main .msg-tab {
        border: 1px solid transparent; background: transparent; color: var(--msg-muted);
        padding: 7px 13px; border-radius: 10px; font: inherit; font-size: 12.5px; font-weight: 700;
        cursor: pointer; transition: all .15s ease;
      }
      #modal-messaggi-main .msg-tab:hover { color: var(--msg-text); background: var(--msg-bg); }
      #modal-messaggi-main .msg-tab.active {
        background: color-mix(in srgb, var(--msg-accent) 14%, transparent);
        border-color: color-mix(in srgb, var(--msg-accent) 22%, transparent);
        color: var(--msg-accent);
      }

      #modal-messaggi-main .msg-list {
        overflow-y: auto; flex: 1; padding: 8px 10px 14px; overscroll-behavior: contain;
        display: flex; flex-direction: column;
      }
      #modal-messaggi-main .msg-empty {
        margin: auto; text-align: center; color: var(--msg-muted);
        padding: 32px 24px; font-size: 13.5px; line-height: 1.55; max-width: 300px;
      }

      #modal-messaggi-main .msg-swipe {
        position: relative; overflow: hidden; border-radius: 14px; margin: 2px 0; touch-action: pan-y;
      }
      #modal-messaggi-main .msg-swipe-actions {
        position: absolute; right: 0; top: 0; bottom: 0; display: flex; align-items: stretch; width: 148px;
      }
      #modal-messaggi-main .msg-swipe-actions button {
        flex: 1; border: 0; color: #fff; font-size: 11px; font-weight: 700;
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; cursor: pointer;
      }
      #modal-messaggi-main .msg-swipe-actions .archive { background: #64748b; }
      #modal-messaggi-main .msg-swipe-actions .delete { background: #e11d48; }

      #modal-messaggi-main .msg-contact {
        position: relative; z-index: 1; display: flex; gap: 12px; align-items: center;
        padding: 11px 12px; border-radius: 14px; background: var(--msg-panel); cursor: pointer;
        border: 1px solid transparent; transition: transform .2s ease, background .15s, border-color .15s;
      }
      #modal-messaggi-main .msg-contact:hover { background: var(--msg-bg); }
      #modal-messaggi-main .msg-contact.active {
        background: color-mix(in srgb, var(--msg-accent) 11%, var(--msg-panel));
        border-color: color-mix(in srgb, var(--msg-accent) 26%, transparent);
      }
      #modal-messaggi-main .msg-row-quick {
        display: none; gap: 4px; margin-left: 4px;
      }
      @media (hover: hover) {
        #modal-messaggi-main .msg-contact:hover .msg-row-quick { display: flex; }
        #modal-messaggi-main .msg-contact:hover .msg-date { display: none; }
      }
      #modal-messaggi-main .msg-quick-btn {
        width: 28px; height: 28px; border: 1px solid var(--msg-border); border-radius: 8px;
        background: var(--msg-panel); color: var(--msg-muted); display: grid; place-items: center;
        cursor: pointer; transition: all .15s;
      }
      #modal-messaggi-main .msg-quick-btn:hover { color: var(--msg-accent); border-color: var(--msg-accent); }
      #modal-messaggi-main .msg-quick-btn.del:hover { color: #e11d48; border-color: #e11d48; }

      #modal-messaggi-main .msg-avatar {
        width: 44px; height: 44px; border-radius: 14px; flex: 0 0 44px;
        display: grid; place-items: center;
        background: linear-gradient(145deg, var(--msg-accent), color-mix(in srgb, var(--msg-accent) 68%, #1e293b));
        color: #fff; font-size: 14px; font-weight: 800; letter-spacing: .3px;
        box-shadow: 0 3px 10px color-mix(in srgb, var(--msg-accent) 24%, transparent);
      }
      #modal-messaggi-main .msg-contact-main { min-width: 0; flex: 1; }
      #modal-messaggi-main .msg-contact-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      #modal-messaggi-main .msg-contact-name { font-size: 13.5px; font-weight: 750; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      #modal-messaggi-main .msg-preview { font-size: 12px; color: var(--msg-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 3px; }
      #modal-messaggi-main .msg-date { font-size: 11px; color: var(--msg-subtle); white-space: nowrap; }
      #modal-messaggi-main .msg-count {
        min-width: 20px; height: 20px; border-radius: 20px; padding: 0 6px;
        background: var(--msg-accent); color: #fff; display: grid; place-items: center;
        font-size: 11px; font-weight: 800;
      }

      #modal-messaggi-main .msg-results {
        max-height: 250px; overflow-y: auto; border-bottom: 1px solid var(--msg-border);
        background: var(--msg-bg); padding-bottom: 6px;
      }
      #modal-messaggi-main .msg-results:empty { display: none; }
      #modal-messaggi-main .msg-results .msg-contact { background: transparent; margin: 2px 8px; }
      #modal-messaggi-main .msg-results .msg-contact:hover { background: var(--msg-panel); }
      #modal-messaggi-main .msg-result-label {
        padding: 10px 18px 4px; color: var(--msg-muted); font-size: 10.5px;
        text-transform: uppercase; letter-spacing: .8px; font-weight: 800;
      }

      #modal-messaggi-main .msg-main {
        display: flex; flex: 1; min-width: 0; flex-direction: column; background: var(--msg-bg);
      }
      #modal-messaggi-main .msg-welcome {
        margin: auto; text-align: center; max-width: 340px; padding: 30px; color: var(--msg-muted);
        font-size: 13.5px; line-height: 1.55;
      }
      #modal-messaggi-main .msg-welcome-icon {
        width: 72px; height: 72px; margin: 0 auto 18px; border-radius: 24px;
        background: color-mix(in srgb, var(--msg-accent) 14%, var(--msg-panel));
        color: var(--msg-accent); display: grid; place-items: center;
        border: 1px solid color-mix(in srgb, var(--msg-accent) 20%, transparent);
      }

      #modal-messaggi-main .msg-chathead {
        padding: 12px 18px; min-height: 70px; border-bottom: 1px solid var(--msg-border);
        display: flex; align-items: center; gap: 12px; background: var(--msg-panel);
      }
      #modal-messaggi-main .msg-chat-title { font-weight: 800; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      #modal-messaggi-main .msg-chat-sub { display: flex; align-items: center; gap: 8px; margin-top: 2px; flex-wrap: wrap; }
      #modal-messaggi-main .msg-chat-presence { font-size: 12px; color: var(--msg-muted); }
      #modal-messaggi-main .msg-timer-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 99px;
        font-size: 11px; font-weight: 700;
        background: color-mix(in srgb, var(--msg-accent) 14%, transparent); color: var(--msg-accent);
      }

      #modal-messaggi-main .msg-icon-btn {
        width: 38px; height: 38px; border: 1px solid var(--msg-border); border-radius: 12px;
        background: var(--msg-bg); color: var(--msg-muted); cursor: pointer;
        display: grid; place-items: center; transition: all .15s ease; flex-shrink: 0;
      }
      #modal-messaggi-main .msg-icon-btn:hover { color: var(--msg-accent); border-color: var(--msg-accent); background: var(--msg-panel); }

      #modal-messaggi-main .msg-chatbody {
        flex: 1; overflow-y: auto; padding: 18px 20px; display: flex; flex-direction: column;
        gap: 8px; overscroll-behavior: contain;
      }
      #modal-messaggi-main .msg-day {
        align-self: center; background: var(--msg-panel); color: var(--msg-muted);
        border: 1px solid var(--msg-border); font-size: 11px; font-weight: 700;
        padding: 4px 12px; border-radius: 99px; margin: 8px 0 6px;
      }
      #modal-messaggi-main .msg-bubble {
        align-self: flex-start; max-width: min(76%, 560px); padding: 10px 14px;
        border-radius: 18px 18px 18px 5px; background: var(--msg-panel); color: var(--msg-text);
        border: 1px solid var(--msg-border); overflow-wrap: anywhere;
        box-shadow: 0 1px 3px rgba(0, 0, 0, .06); font-size: 13.5px; line-height: 1.48;
      }
      #modal-messaggi-main .msg-bubble.grouped { margin-top: -4px; }
      #modal-messaggi-main .msg-bubble.mine {
        align-self: flex-end;
        background: linear-gradient(135deg, var(--msg-accent), color-mix(in srgb, var(--msg-accent) 82%, #0f172a));
        color: #ffffff; border-color: transparent; border-radius: 18px 18px 5px 18px;
        box-shadow: 0 3px 12px color-mix(in srgb, var(--msg-accent) 26%, transparent);
      }
      #modal-messaggi-main .msg-bubble.system {
        align-self: center; max-width: 88%; font-size: 11.5px; color: var(--msg-muted);
        background: var(--msg-panel); border: 1px solid var(--msg-border);
        border-radius: 14px; text-align: center; padding: 6px 14px; margin: 4px 0;
      }
      #modal-messaggi-main .msg-time {
        font-size: 10px; color: var(--msg-muted); text-align: right; margin-top: 4px; opacity: .88;
      }
      #modal-messaggi-main .msg-bubble.mine .msg-time { color: rgba(255, 255, 255, .82); }

      #modal-messaggi-main .msg-attach { max-width: 100%; max-height: 300px; border-radius: 12px; display: block; }
      #modal-messaggi-main video.msg-attach { width: min(400px, 100%); }
      #modal-messaggi-main .msg-file {
        display: flex; align-items: center; gap: 11px; padding: 10px 12px; border-radius: 12px;
        background: color-mix(in srgb, var(--msg-bg) 85%, transparent);
        border: 1px solid var(--msg-border); text-decoration: none; color: inherit; font-size: 12.5px;
      }
      #modal-messaggi-main .msg-bubble.mine .msg-file {
        background: rgba(255, 255, 255, .14); border-color: rgba(255, 255, 255, .22); color: #fff;
      }
      #modal-messaggi-main .msg-file-icon {
        width: 38px; height: 38px; border-radius: 10px; flex-shrink: 0; display: grid; place-items: center;
        background: color-mix(in srgb, var(--msg-accent) 15%, transparent); color: var(--msg-accent);
      }
      #modal-messaggi-main .msg-bubble.mine .msg-file-icon { background: rgba(255, 255, 255, .2); color: #fff; }

      #modal-messaggi-main .msg-compose {
        padding: 12px 16px; display: flex; gap: 10px; align-items: flex-end;
        background: var(--msg-panel); border-top: 1px solid var(--msg-border);
      }
      #modal-messaggi-main .msg-compose textarea {
        flex: 1; resize: none; min-height: 42px; max-height: 124px;
        border: 1px solid var(--msg-border); border-radius: 14px;
        padding: 10px 14px; background: var(--msg-bg); color: var(--msg-text);
        font: inherit; font-size: 13.5px; line-height: 1.4; outline: none;
        transition: border-color .16s, background .16s, box-shadow .16s;
      }
      #modal-messaggi-main .msg-compose textarea::placeholder { color: var(--msg-subtle); }
      #modal-messaggi-main .msg-compose textarea:focus {
        border-color: var(--msg-accent); background: var(--msg-panel);
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--msg-accent) 14%, transparent);
      }
      #modal-messaggi-main .msg-attach-btn {
        height: 42px; width: 42px; border: 1px solid var(--msg-border); border-radius: 13px;
        background: var(--msg-bg); color: var(--msg-muted); cursor: pointer;
        display: grid; place-items: center; flex-shrink: 0; transition: all .15s;
      }
      #modal-messaggi-main .msg-attach-btn:hover { color: var(--msg-accent); border-color: var(--msg-accent); background: var(--msg-panel); }
      #modal-messaggi-main .msg-send {
        height: 42px; padding: 0 16px; border: 0; border-radius: 13px;
        background: var(--msg-accent); color: #fff; font: inherit; font-weight: 750; font-size: 13px;
        cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 7px;
        flex-shrink: 0; transition: transform .12s, opacity .15s, filter .15s;
        box-shadow: 0 4px 14px color-mix(in srgb, var(--msg-accent) 28%, transparent);
      }
      #modal-messaggi-main .msg-send:hover:not(:disabled) { filter: brightness(1.06); }
      #modal-messaggi-main .msg-send:active:not(:disabled) { transform: scale(.97); }
      #modal-messaggi-main .msg-send:disabled { opacity: .55; cursor: wait; }

      #modal-messaggi-main .msg-dialog-backdrop {
        position: absolute; inset: 0; z-index: 20; background: rgba(8, 13, 24, .64);
        display: grid; place-items: center; padding: 16px; border-radius: 22px;
        backdrop-filter: blur(5px); -webkit-backdrop-filter: blur(5px);
      }
      #modal-messaggi-main .msg-dialog {
        width: min(410px, 100%); background: var(--msg-panel); color: var(--msg-text);
        border: 1px solid var(--msg-border); border-radius: 20px; padding: 22px;
        box-shadow: 0 24px 70px rgba(0, 0, 0, .45);
      }
      #modal-messaggi-main .msg-dialog-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; margin-bottom: 6px; }
      #modal-messaggi-main .msg-dialog-title { font-size: 17px; font-weight: 800; }
      #modal-messaggi-main .msg-dialog-desc { font-size: 12.5px; color: var(--msg-muted); line-height: 1.5; margin: 6px 0 14px; }
      #modal-messaggi-main .msg-timer-option {
        width: 100%; display: flex; align-items: center; gap: 12px; text-align: left;
        padding: 11px 12px; border: 1px solid var(--msg-border); border-radius: 13px;
        background: var(--msg-bg); color: inherit; margin: 6px 0; cursor: pointer; transition: all .15s;
      }
      #modal-messaggi-main .msg-timer-option:hover { border-color: color-mix(in srgb, var(--msg-accent) 45%, var(--msg-border)); }
      #modal-messaggi-main .msg-timer-option.selected {
        border-color: var(--msg-accent);
        background: color-mix(in srgb, var(--msg-accent) 12%, var(--msg-panel));
      }
      #modal-messaggi-main .msg-radio {
        width: 18px; height: 18px; border: 1.5px solid var(--msg-muted); border-radius: 50%;
        display: grid; place-items: center; flex: 0 0 18px;
      }
      #modal-messaggi-main .msg-timer-option.selected .msg-radio { border-color: var(--msg-accent); }
      #modal-messaggi-main .msg-timer-option.selected .msg-radio:after {
        content: ''; width: 9px; height: 9px; border-radius: 50%; background: var(--msg-accent);
      }
      #modal-messaggi-main .msg-timer-name { display: block; font-size: 13px; font-weight: 750; }
      #modal-messaggi-main .msg-timer-detail { display: block; font-size: 11px; color: var(--msg-muted); margin-top: 2px; }
      #modal-messaggi-main .msg-dialog-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 16px; }
      #modal-messaggi-main .msg-dialog-btn {
        padding: 10px 15px; border: 1px solid var(--msg-border); border-radius: 11px;
        background: var(--msg-bg); color: inherit; font: inherit; font-size: 12.5px; font-weight: 700; cursor: pointer;
      }
      #modal-messaggi-main .msg-dialog-btn.primary { background: var(--msg-accent); border-color: var(--msg-accent); color: #fff; }
      #modal-messaggi-main .msg-dialog-btn.danger { background: #e11d48; border-color: #e11d48; color: #fff; }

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
          min-height: 64px;
        }
        #modal-messaggi-main .msg-chatbody { padding: 14px 12px; }
        #modal-messaggi-main .msg-bubble { max-width: 86%; }
        #modal-messaggi-main .msg-compose {
          padding: 10px 12px calc(10px + env(safe-area-inset-bottom, 0px));
        }
        #modal-messaggi-main .msg-send-label { display: none; }
        #modal-messaggi-main .msg-send { width: 42px; padding: 0; }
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
            <div class="msg-brand-icon">${ICONS.mail}</div>
            <div>
              <div class="msg-title">Messaggi</div>
              <div class="msg-subtitle">La tua messaggistica Utility</div>
            </div>
          </div>
          <button class="msg-close" id="msg-close" title="Chiudi" aria-label="Chiudi">${ICONS.close}</button>
        </div>
        <div class="msg-search-wrap">
          <span class="msg-search-icon">${ICONS.search}</span>
          <input class="msg-search" id="msg-search" placeholder="Cerca chat o un collega…" autocomplete="off">
        </div>
        <div class="msg-tabs">
          <button class="msg-tab active" data-tab="chat">Conversazioni</button>
          <button class="msg-tab" data-tab="archivio">Archiviate</button>
        </div>
        <div class="msg-results" id="msg-results"></div>
        <div class="msg-list" id="msg-list"><div class="msg-empty">Caricamento conversazioni…</div></div>
      </aside>
      <section class="msg-main">
        <div class="msg-welcome">
          <div class="msg-welcome-icon">${ICONS.mailLg}</div>
          <div style="font-size:18px;font-weight:800;color:var(--msg-text);margin-bottom:6px">Tutto parte da qui</div>
          <div>Seleziona una conversazione oppure cerca un collega dalla barra a sinistra per iniziare a scrivere.</div>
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
        window.aggiornaBadgeUI?.('messaggi', nonLetti);
    };

    const chiediConfermaElimina = id => {
        const backdrop = document.createElement('div');
        backdrop.className = 'msg-dialog-backdrop';
        backdrop.innerHTML = `
          <div class="msg-dialog" role="dialog" aria-modal="true">
            <div class="msg-dialog-head">
              <div class="msg-dialog-title">Elimina conversazione</div>
              <button class="msg-close" data-close aria-label="Chiudi">${ICONS.close}</button>
            </div>
            <div class="msg-dialog-desc">Vuoi eliminare questa chat dalla tua lista? L’altro collega continuerà a vedere la propria cronologia.</div>
            <div class="msg-dialog-actions">
              <button class="msg-dialog-btn" data-close>Annulla</button>
              <button class="msg-dialog-btn danger" data-confirm-del>Elimina</button>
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
                btn.textContent = 'Eliminazione…';
                try {
                    await api(`/conversazioni/${encodeURIComponent(id)}`, { method: 'DELETE' });
                    backdrop.remove();
                    if (s.attiva === id) {
                        s.attiva = null;
                        shell.classList.remove('chat-open');
                        main.innerHTML = `<div class="msg-welcome"><div class="msg-welcome-icon">${ICONS.mailLg}</div><div style="font-weight:800;color:var(--msg-text)">Conversazione eliminata</div></div>`;
                    }
                    await caricaConversazioni();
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
              <button class="archive" data-action="archive" data-id="${esc(c.id)}">${ICONS.archive}<span>${s.archiviate ? 'Ripristina' : 'Archivia'}</span></button>
              <button class="delete" data-action="delete" data-id="${esc(c.id)}">${ICONS.trash}<span>Elimina</span></button>
            </div>
            <div class="msg-contact ${s.attiva === c.id ? 'active' : ''}" data-id="${esc(c.id)}">
              <div class="msg-avatar">${avatar(c.nome)}</div>
              <div class="msg-contact-main">
                <div class="msg-contact-top">
                  <div class="msg-contact-name">${esc(c.nome)}</div>
                  <div class="msg-date">${formatUltimo(c)}</div>
                  <div class="msg-row-quick">
                    <button class="msg-quick-btn" data-action="archive" data-id="${esc(c.id)}" title="${s.archiviate ? 'Ripristina' : 'Archivia'}">${ICONS.archive}</button>
                    <button class="msg-quick-btn del" data-action="delete" data-id="${esc(c.id)}" title="Elimina">${ICONS.trash}</button>
                  </div>
                </div>
                <div class="msg-preview">${esc(c.ultimo?.testo || 'Nessun messaggio')}</div>
              </div>
              ${c.non_letti ? `<span class="msg-count">${c.non_letti}</span>` : ''}
            </div>
          </div>`).join('') : `
          <div class="msg-empty">
            <strong style="color:var(--msg-text);display:block;margin-bottom:4px">${s.archiviate ? 'Archivio vuoto' : 'Nessuna conversazione'}</strong>
            <span>${s.archiviate ? 'Non hai chat archiviate al momento.' : 'Cerca un collega qui sopra per iniziare a scrivere.'}</span>
          </div>`;
        bindSwipe();
    };

    const htmlAllegato = a => {
        const url = esc((window.URL_BACKEND || '') + a.url);
        if (a.mime.startsWith('image/')) {
            return `<a href="${url}" target="_blank" rel="noopener"><img class="msg-attach" src="${url}" loading="lazy" alt="${esc(a.nome_originale)}"></a>`;
        }
        if (a.mime.startsWith('video/')) {
            return `<video class="msg-attach" controls preload="metadata"><source src="${url}" type="${esc(a.mime)}"></video>`;
        }
        return `
          <a class="msg-file" href="${url}?download=1" target="_blank" rel="noopener">
            <span class="msg-file-icon">${ICONS.file}</span>
            <span style="min-width:0;overflow-wrap:anywhere">
              <strong style="display:block;font-weight:750">${esc(a.nome_originale)}</strong>
              <small style="display:block;opacity:.75;margin-top:2px">PDF · ${Math.max(1, Math.round(a.dimensione / 1024))} KB · Tocca per aprire</small>
            </span>
          </a>`;
    };

    const aggiornaHeaderChat = c => {
        const sub = main.querySelector('#msg-chat-sub');
        if (!sub || !c) return;
        const t = TIMER.find(x => x.valore === (c.timer_sec || 0));
        sub.innerHTML = `<span class="msg-chat-presence">Conversazione privata</span>${t && t.valore > 0 ? `<span class="msg-timer-badge">${ICONS.timer} ${t.etichetta}</span>` : ''}`;
    };

    const renderChat = async id => {
        s.attiva = id;
        shell.classList.add('chat-open');
        const c = s.conversazioni.find(x => x.id === id);
        if (!c) return;
        list.querySelectorAll('.msg-contact').forEach(el => el.classList.toggle('active', el.dataset.id === id));

        main.innerHTML = `
          <div class="msg-chathead">
            <button class="msg-icon-btn" id="msg-back" aria-label="Torna alle conversazioni" title="Indietro" style="display:none">${ICONS.back}</button>
            <div class="msg-avatar">${avatar(c.nome)}</div>
            <div style="min-width:0;flex:1">
              <div class="msg-chat-title">${esc(c.nome)}</div>
              <div class="msg-chat-sub" id="msg-chat-sub"></div>
            </div>
            <button class="msg-icon-btn" id="msg-settings" title="Messaggi effimeri" aria-label="Impostazioni chat">${ICONS.settings}</button>
          </div>
          <div class="msg-chatbody" id="msg-chatbody"><div class="msg-empty">Caricamento messaggi…</div></div>
          <div class="msg-compose">
            <button class="msg-attach-btn" id="msg-file" title="Allega foto, video o PDF" aria-label="Allega">${ICONS.plus}</button>
            <input id="msg-file-input" type="file" accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm,application/pdf" hidden>
            <textarea id="msg-text" placeholder="Scrivi un messaggio…" rows="1"></textarea>
            <button class="msg-send" id="msg-send">${ICONS.send}<span class="msg-send-label">Invia</span></button>
          </div>`;

        aggiornaHeaderChat(c);
        const back = main.querySelector('#msg-back');
        back.style.display = matchMedia('(max-width:720px)').matches ? 'grid' : 'none';
        back.onclick = () => {
            shell.classList.remove('chat-open');
            s.attiva = null;
            list.querySelectorAll('.msg-contact').forEach(el => el.classList.remove('active'));
        };

        const textarea = main.querySelector('#msg-text');
        textarea.addEventListener('input', () => {
            textarea.style.height = 'auto';
            textarea.style.height = Math.min(textarea.scrollHeight, 124) + 'px';
        });
        textarea.addEventListener('keydown', e => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                inviaTesto();
            }
        });

        await caricaMessaggi(true);
        main.querySelector('#msg-send').onclick = inviaTesto;
        main.querySelector('#msg-file').onclick = () => main.querySelector('#msg-file-input').click();
        main.querySelector('#msg-file-input').onchange = inviaFile;
        main.querySelector('#msg-settings').onclick = impostazioni;
    };

    const caricaMessaggi = async segna => {
        if (!s.attiva) return;
        const id = s.attiva;
        const r = await api(`/conversazioni/${encodeURIComponent(id)}/messaggi?limite=100`);
        if (s.attiva !== id) return;
        s.messaggi = r.messaggi || [];
        const body = main.querySelector('#msg-chatbody');
        if (!body) return;

        if (!s.messaggi.length) {
            body.innerHTML = `<div class="msg-empty"><strong style="color:var(--msg-text);display:block;margin-bottom:4px">Nessun messaggio ancora</strong><span>Scrivi qui sotto per iniziare la conversazione.</span></div>`;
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
                return `${dayBadge}<div class="msg-bubble ${mio ? 'mine' : ''} ${grouped ? 'grouped' : ''}">${contenuto}<div class="msg-time">${ora(m.creato)}${mio ? (m.stato === 'letto' ? ' · ✓✓' : ' · ✓') : ''}</div></div>`;
            }).join('');
        }

        if (segna && s.messaggi.length) {
            await api(`/conversazioni/${encodeURIComponent(id)}/letto`, {
                method: 'POST',
                body: JSON.stringify({ ultimo_id: s.messaggi[s.messaggi.length - 1].id })
            });
            const conv = s.conversazioni.find(x => x.id === id);
            if (conv && conv.non_letti) {
                conv.non_letti = 0;
                list.querySelector(`.msg-contact[data-id="${CSS.escape(id)}"] .msg-count`)?.remove();
                aggiornaBadgeModulo();
            }
            window.controllaMessaggi?.();
        }
        body.scrollTop = body.scrollHeight;
    };

    const inviaTesto = async () => {
        const input = main.querySelector('#msg-text');
        const testo = input?.value.trim();
        if (!testo || s.busy) return;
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
            await caricaMessaggi(false);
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
        if (btn) btn.disabled = true;
        try {
            await api(`/conversazioni/${encodeURIComponent(s.attiva)}/allegati`, { method: 'POST', body: fd });
            await caricaMessaggi(false);
            await caricaConversazioni();
        } catch (e) {
            alert(e.message);
        } finally {
            ev.target.value = '';
            if (btn) btn.disabled = false;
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
                  <div>
                    <div class="msg-dialog-title" id="msg-timer-title">Messaggi effimeri</div>
                    <div class="msg-dialog-desc">Scegli dopo quanto tempo eliminare automaticamente i messaggi di questa chat. Vale per entrambi dal momento dell’invio.</div>
                  </div>
                  <button class="msg-close" data-close aria-label="Chiudi">${ICONS.close}</button>
                </div>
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
                  <button class="msg-dialog-btn primary" data-save>Salva impostazione</button>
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
            b.textContent = 'Salvataggio…';
            try {
                await api(`/conversazioni/${encodeURIComponent(s.attiva)}/timer`, {
                    method: 'PUT',
                    body: JSON.stringify({ secondi: selezionato })
                });
                backdrop.remove();
                await caricaConversazioni();
                const agg = s.conversazioni.find(x => x.id === s.attiva);
                if (agg) aggiornaHeaderChat(agg);
                await caricaMessaggi(false);
            } catch (err) {
                alert(err.message);
                b.disabled = false;
                b.textContent = 'Salva impostazione';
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
                    <span style="color:var(--msg-accent);display:grid;place-items:center">${ICONS.plus}</span>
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
                        s.attiva = null;
                        shell.classList.remove('chat-open');
                        main.innerHTML = `<div class="msg-welcome"><div class="msg-welcome-icon">${ICONS.mailLg}</div><div style="font-weight:800;color:var(--msg-text)">Conversazione aggiornata</div></div>`;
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
            try {
                const r = await api('/conversazioni', { method: 'POST', body: JSON.stringify({ uid: user.dataset.user }) });
                results.innerHTML = '';
                search.value = '';
                s.archiviate = false;
                host.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('active', x.dataset.tab === 'chat'));
                await caricaConversazioni();
                await renderChat(r.id);
            } catch (err) {
                alert(err.message);
            }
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
                dx = Math.max(-148, Math.min(0, x));
                if (dx < 0) card.style.transform = `translateX(${dx}px)`;
            });
            const end = () => {
                if (!tracking) return;
                tracking = false;
                const reveal = dx < -64;
                card.style.transform = reveal ? 'translateX(-148px)' : '';
                if (reveal) { swiped = true; setTimeout(() => { swiped = false; }, 450); }
            };
            card.addEventListener('click', e => { if (swiped) { e.preventDefault(); e.stopPropagation(); swiped = false; } }, true);
            card.addEventListener('pointerup', end);
            card.addEventListener('pointercancel', end);
        });
    }

    overlay.addEventListener('click', e => { if (e.target === overlay) chiudi(); });
    await caricaConversazioni();
    s.polling = setInterval(async () => {
        if (document.hidden || s.chiuso) return;
        try {
            await caricaConversazioni();
            if (s.attiva) await caricaMessaggi(true);
        } catch (e) {
            console.warn('Messaggi: aggiornamento:', e.message);
        }
    }, 12000);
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
 
