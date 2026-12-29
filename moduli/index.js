import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, onAuthStateChanged, GoogleAuthProvider, deleteUser, sendPasswordResetEmail, EmailAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup, verifyBeforeUpdateEmail } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc, getDocFromServer, collection, getDocs, query, orderBy, deleteDoc, where, Timestamp, arrayUnion, arrayRemove } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { getMessaging, getToken, deleteToken, onMessage } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-messaging.js";

import { avviaMotoreAuth } from './auth.js';

// ============================================================================
// INTERFACCIA BASE — CSS e HTML di viste, header e modali (impostazioni, profilo, accesso, gestione)
// index.html contiene solo lo scheletro di caricamento (#view-loading): il resto si monta qui.
// ============================================================================
const CSS_BASE = String.raw`
.app-grid .app-btn { display: flex; flex-direction: column; align-items: center; justify-content: flex-start; text-decoration: none; cursor: pointer; position: relative; width: 100%; min-width: 0; animation: slideInUpBouncy 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
.app-grid .app-btn:active .app-icon { transform: scale(0.88) translateY(4px); box-shadow: 0 1px 3px rgba(0,0,0,0.2), inset 0 6px 12px rgba(0,0,0,0.3); filter: brightness(0.9); transition: all 0.1s cubic-bezier(0.4, 0, 0.2, 1); }
.app-grid .app-btn:active .app-label { transform: scale(0.95); opacity: 0.7; transition: all 0.15s; }

.app-grid .app-icon { width: 62px; height: 62px; margin: 0 auto 10px auto; border-radius: 18px; color: white; font-size: 28px; display: flex; align-items: center; justify-content: center; box-shadow: 0 12px 24px -6px rgba(0,0,0,0.3), 0 4px 8px -2px rgba(0,0,0,0.15), inset 0 -6px 12px rgba(0,0,0,0.25); border: 1px solid rgba(0,0,0,0.05); transition: var(--transition); overflow: visible; position: relative; }
.app-grid .app-icon::before { content: ""; position: absolute; border-radius: inherit; top: 0; left: 0; width: 100%; height: 100%; background: rgba(255,255,255,0.4); opacity: 0; transition: opacity 0.3s; pointer-events: none; z-index: 2; }
.app-grid .app-btn:active .app-icon::before { opacity: 1; transition: 0s; }
.app-grid .app-icon::after { display: none; }
.app-grid .app-label { font-size: var(--label-size); color: var(--text-main); font-weight: 600; text-align: center; line-height: 1.2; text-shadow: none; width: 100%; word-wrap: break-word; transition: var(--transition); }



.sidebar-overlay { display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.7); backdrop-filter: blur(4px); z-index: 5999; animation: fadeIn 0.3s ease; }
.sidebar { position: fixed; top: 0; left: -320px; width: 280px; height: 100%; background-color: var(--surface); box-shadow: var(--shadow-lg); z-index: 6000; transition: left 0.4s cubic-bezier(0.2, 0.8, 0.2, 1); display: flex; flex-direction: column; overflow-y: auto;}
.sidebar.open { left: 0; }
.sidebar-header { display: flex; justify-content: space-between; align-items: center; padding: 28px 24px; background: linear-gradient(135deg, var(--primary) 0%, var(--primary-hover) 100%); color: white; }
.sidebar-header h3 { margin:0; font-weight: 700; display: flex; align-items: center; gap: 10px;}
.sidebar-link { padding: 16px 24px; text-decoration: none; color: var(--text-main); font-size: 15px; font-weight: 500; border-bottom: 1px solid var(--border-color); display: flex; align-items: center; transition: all 0.2s; }
.sidebar-link i { width: 28px; text-align: left; font-size: 18px; color: var(--text-muted); transition: color 0.2s;}
.sidebar-link:active, .sidebar-link:hover { background-color: var(--surface-hover); color: var(--primary); padding-left: 28px; }
.sidebar-link:active i, .sidebar-link:hover i { color: var(--primary); }

.btn-action { background-color: var(--success); color: white; border: none; padding: 16px; font-size: 16px; font-weight: 700; border-radius: var(--radius-md); cursor: pointer; width: 100%; margin-top: 10px; display:flex; justify-content:center; align-items:center; gap:8px; box-shadow: 0 8px 16px rgba(15,157,88,0.25); transition: var(--transition);}
.btn-action:hover { transform: translateY(-2px); box-shadow: 0 12px 20px rgba(15,157,88,0.3); filter: brightness(1.05); }
.btn-action:active { transform: scale(0.96) translateY(2px); box-shadow: 0 4px 8px rgba(15,157,88,0.2); }

.modal-overlay { display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background-color: rgba(0,0,0,0.6); justify-content: center; align-items: center; z-index: 7000; padding: 20px; box-sizing: border-box; backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); animation: fadeIn 0.3s ease; }
.modal-content { background: var(--surface); padding: 32px; border-radius: var(--radius-lg); width: 100%; max-width: 380px; text-align: left; box-shadow: var(--shadow-lg), 0 0 0 1px rgba(255,255,255,0.4) inset; border: 1px solid var(--border-color); position: relative; color: var(--text-main); max-height: 90vh; overflow-y: auto; animation: modalPop 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }

.float-wrapper { position: relative; margin-bottom: 16px; width: 100%; }
.float-wrapper .input-field { margin-bottom: 0; padding: 22px 14px 10px 14px; }
.float-wrapper label { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: var(--text-muted); font-size: 14px; transition: 0.2s cubic-bezier(0.4, 0, 0.2, 1); pointer-events: none; font-weight: 500; }
.float-wrapper .input-field:focus + label, .float-wrapper .input-field:not(:placeholder-shown) + label { top: 12px; font-size: 11px; color: var(--primary); font-weight: 700; }

.input-field { width: 100%; padding: 14px; margin-bottom: 16px; border: 2px solid var(--border-color); border-radius: var(--radius-md); box-sizing: border-box; font-size: 15px; background-color: var(--surface-hover); color: var(--text-main); font-family: inherit; transition: var(--transition); }
.input-field:focus { border-color: var(--primary); outline: none; background-color: var(--surface); transform: translateY(-2px); box-shadow: 0 8px 16px var(--primary-glow); }
.input-field::placeholder { color: var(--text-muted); opacity: 0.7; }

.btn-modal { border: none; border-radius: 12px; padding: 14px; cursor: pointer; font-weight: 700; font-size: 15px; width: 100%; margin-top: 10px; display:flex; justify-content:center; align-items:center; gap:8px; transition: var(--transition);}
.btn-modal:active { transform: scale(0.96); }
.btn-outline { background-color: transparent; border: 2px solid var(--primary); color: var(--primary); padding: 10px 16px; border-radius: var(--radius-md); font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; transition: 0.2s;}
.btn-outline:hover { background-color: var(--primary); color: white; }

.color-picker-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; background: var(--surface-hover); padding: 12px; border-radius: 12px; border: 1px solid var(--border-color); transition: var(--transition); }
.color-picker-row:hover { border-color: var(--primary); }
.color-picker-row label { font-size: 13px; font-weight: 600; color: var(--text-main); }
input[type="color"] { width: 44px; height: 44px; border: none; border-radius: 10px; cursor: pointer; padding: 0; background: transparent; }
input[type="range"] { width: 100%; margin: 10px 0; accent-color: var(--primary); }

.app-icon .app-notif-badge { z-index: 5; pointer-events: none; align-items: center !important; justify-content: center !important; box-sizing: border-box !important; min-width: 22px !important; height: 22px !important; padding: 0 6px !important; border-radius: 11px !important; font-size: 13px !important; line-height: 1 !important; top: -6px !important; right: -6px !important; text-align: center; font-variant-numeric: tabular-nums; }
.badge-notif { position: absolute; top: -6px; right: -6px; background: var(--danger); color: white; border-radius: 50%; font-size: 11px; font-weight: 800; min-width: 22px; height: 22px; padding: 0 5px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 8px rgba(217,48,37,0.4); border: 2px solid var(--surface); z-index: 20; pointer-events: none; }

.banner-alert { padding: 14px; border-radius: var(--radius-md); font-size: 14px; font-weight: 700; text-align: center; margin-bottom: 20px; width: 100%; max-width: 800px; margin-left: auto; margin-right: auto; cursor: pointer; box-shadow: var(--shadow-md); display:flex; align-items:center; justify-content:center; gap:10px; transition: var(--transition); animation: slideInUpBouncy 0.5s ease both, breathe 3s infinite ease-in-out 0.5s;}
.banner-alert:active { transform: scale(0.96); }
.banner-yellow { background: #fff3cd; color: #856404; border: 1px solid #ffeeba; }
.banner-red { background: var(--danger); color: white; }

/* ================================================================= */
/* --- STILI SPECIFICI PER I FILE E I MODULI INIETTATI ---           */
/* ================================================================= */
.folder-btn { background-color: var(--surface); color: var(--text-main); border: 2px solid var(--border-color); padding: 24px 20px; font-size: 16px; font-weight: 600; border-radius: var(--radius-md); cursor: pointer; text-align: left; box-shadow: var(--shadow-sm); transition: all 0.2s; display: flex; align-items: center; gap: 16px; width: 100%; margin-bottom: 12px;}
.folder-btn i { font-size: 24px; color: var(--primary); transition: transform 0.2s; }
.folder-btn:hover { border-color: var(--primary); box-shadow: var(--shadow-md); transform: translateY(-2px); }
.folder-btn:hover i { transform: scale(1.1); }

.file-row { display: flex; gap: 12px; width: 100%; align-items: stretch; margin-bottom: 12px;}
.file-btn { flex-grow: 1; background-color: var(--surface); color: var(--text-main); border: 1px solid var(--border-color); padding: 16px; font-size: 15px; border-radius: var(--radius-md); cursor: pointer; text-decoration: none; display: flex; align-items: center; justify-content: flex-start; gap: 12px; font-weight: 600; transition: all 0.2s; box-shadow: var(--shadow-sm); }
.file-btn:hover { border-color: var(--primary); background-color: var(--surface-hover); transform: translateY(-2px); box-shadow: var(--shadow-md); }

.download-btn { background-color: var(--primary); color: white; border: none; padding: 14px; border-radius: var(--radius-md); cursor: pointer; display: flex; align-items: center; justify-content: center; width: 54px; font-size: 18px; box-shadow: 0 4px 10px rgba(0, 102, 204, 0.3); transition: all 0.2s; }
.download-btn:active { transform: scale(0.95); }

.icon-btn { width: 56px; background-color: var(--surface); color: var(--primary); border: 1px solid var(--border-color); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 18px; transition: all 0.2s; box-shadow: var(--shadow-sm); }
.icon-btn:hover { background-color: var(--primary); color: white; border-color: var(--primary); transform: translateY(-2px); box-shadow: var(--shadow-md); }

.btn-search-spec { background-color: var(--surface); color: var(--success); border: 1px solid var(--border-color); }
.btn-search-spec:hover { background-color: var(--success); color: white; border-color: var(--success); }

.back-btn { background-color: transparent; color: var(--text-muted); border: 2px solid var(--border-color); padding: 14px; border-radius: var(--radius-md); cursor: pointer; width: 100%; font-weight: 600; font-size: 15px; margin-bottom: 12px; transition: all 0.2s; display: flex; align-items: center; justify-content: center; gap: 10px;}
.back-btn:hover { background-color: var(--surface); color: var(--text-main); border-color: var(--text-main); }

.search-container { position: relative; width: 100%; margin-bottom: 16px; }
.search-wrapper { position: relative; display: flex; align-items: center; }
.search-wrapper i { position: absolute; left: 16px; color: var(--text-muted); font-size: 16px; }
#shiftSearch { width: 100%; padding: 16px 16px 16px 44px; border: 2px solid var(--border-color); border-radius: var(--radius-md); font-size: 16px; box-sizing: border-box; outline: none; font-family: inherit; background: var(--surface); color: var(--text-main); transition: all 0.2s; box-shadow: var(--shadow-sm); }
#shiftSearch:focus { border-color: var(--primary); box-shadow: 0 0 0 4px var(--primary-glow); }

.suggestions-box { position: absolute; top: 100%; left: 0; right: 0; background: var(--surface); border: 1px solid var(--border-color); border-radius: var(--radius-md); max-height: 250px; overflow-y: auto; z-index: 1000; box-shadow: var(--shadow-lg); display: none; margin-top: 8px; padding: 8px 0; }
.suggestion-item { padding: 14px 20px; cursor: pointer; color: var(--text-main); display: flex; justify-content: space-between; align-items: center; font-weight: 500; transition: background-color 0.2s; }
.suggestion-item i { color: var(--primary); font-size: 18px; }
.suggestion-item:hover, .suggestion-item:active { background-color: var(--surface-hover); color: var(--primary); }

.modal-overlay-search { display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.8); z-index: 10000; align-items: center; justify-content: center; backdrop-filter: blur(8px); animation: fadeIn 0.3s ease;}
.modal-content-search { background: var(--surface); padding: 32px; border-radius: var(--radius-lg); max-width: 90%; width: 420px; max-height: 85vh; overflow-y: auto; position: relative; box-shadow: var(--shadow-lg); border: 1px solid var(--border-color); }
.tipo-toggle-container { display: flex; gap: 12px; margin-bottom: 24px; margin-top: 10px; }
.btn-tipo { flex: 1; padding: 16px; border: 2px solid var(--border-color); background: var(--surface); color: var(--text-muted); font-size: 15px; font-weight: 600; border-radius: var(--radius-md); cursor: pointer; transition: all 0.3s; display: flex; align-items: center; justify-content: center; gap: 8px;}
.btn-tipo.active { border-color: var(--primary); background: var(--primary); color: white; box-shadow: 0 4px 12px var(--primary-glow); }
#sc-rest-form { opacity: 0.4; pointer-events: none; transition: opacity 0.3s ease; filter: grayscale(1); }
#sc-rest-form.unlocked { opacity: 1; pointer-events: auto; filter: grayscale(0); }
.sc-form-group { margin-bottom: 20px; display: flex; flex-direction: column; }
.sc-form-group label { font-size: 13px; font-weight: 600; color: var(--text-muted); margin-bottom: 8px; text-align: left; text-transform: uppercase; letter-spacing: 0.5px;}
.sc-form-group input, .sc-form-group select { width: 100%; padding: 16px; border: 2px solid var(--border-color); border-radius: var(--radius-md); box-sizing: border-box; font-size: 16px; font-family: inherit; background: var(--surface); color: var(--text-main); transition: all 0.2s; }
.sc-form-group input:focus, .sc-form-group select:focus { border-color: var(--primary); outline: none; box-shadow: 0 0 0 4px var(--primary-glow); }
.risultato-box { background: var(--surface-hover); border-left: 4px solid var(--primary); padding: 20px; margin-top: 24px; font-size: 15px; line-height: 1.6; border-radius: 0 var(--radius-md) var(--radius-md) 0; text-align: left; color: var(--text-main); border-top: 1px solid var(--border-color); border-right: 1px solid var(--border-color); border-bottom: 1px solid var(--border-color); animation: fadeInUp 0.4s ease; box-shadow: var(--shadow-sm); }
#sc-suggestions { display: none; position: absolute; top: 100%; left: 0; right: 0; background: var(--surface); border: 1px solid var(--border-color); border-radius: 0 0 var(--radius-md) var(--radius-md); max-height: 160px; overflow-y: auto; z-index: 10; box-shadow: var(--shadow-md); margin-top: -4px; border-top: none; }
.sc-suggestion-item { padding: 16px; border-bottom: 1px solid var(--border-color); cursor: pointer; font-size: 16px; font-weight: 600; text-align: left; color: var(--text-main); }
.sc-suggestion-item:last-child { border-bottom: none; }
.sc-suggestion-item:hover, .sc-suggestion-item:active { background-color: var(--surface-hover); color: var(--primary); padding-left: 20px; transition: padding 0.2s;}

.status-message { text-align: center; color: var(--text-muted); font-size: 15px; padding: 24px; background: var(--surface); border-radius: var(--radius-md); box-shadow: var(--shadow-sm); border: 1px solid var(--border-color); font-weight: 500; display: flex; align-items: center; justify-content: center; gap: 10px;}

/* --- STILI SPECIFICI LINK, CONTATTI, BACHECA --- */
.category-block { display: flex; flex-direction: column; gap: 12px; text-align: left; margin-bottom: 10px; animation: slideInUp 0.4s ease both;}
.category-title { font-size: 13px; color: var(--text-muted); font-weight: 700; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px; margin-top: 16px; border-bottom: 2px solid var(--border-color); padding-bottom: 8px; display: flex; align-items: center; gap: 8px;}
.contact-row { display: flex; gap: 10px; width: 100%; align-items: stretch; }
.contact-row { animation: fadeInUp 0.4s ease forwards; }
.link-btn { flex-grow: 1; background-color: var(--surface); color: var(--text-main); border: 1px solid var(--border-color); padding: 16px; font-size: 15px; font-weight: 600; border-radius: 14px; cursor: pointer; text-decoration: none; display: flex; align-items: center; justify-content: space-between; transition: all 0.2s; box-shadow: var(--shadow-sm); }
.link-btn:active { background-color: var(--surface-hover); transform: scale(0.98); border-color: var(--primary); color: var(--primary);}
.link-btn i.fa-arrow-up-right-from-square { color: var(--primary); font-size: 16px; }
.copy-btn { width: 54px; background-color: var(--surface); color: var(--primary); border: 1px solid var(--border-color); border-radius: 14px; display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 18px; box-shadow: var(--shadow-sm); transition: all 0.2s; }
.copy-btn:active { background-color: var(--surface-hover); transform: scale(0.95); border-color: var(--primary); color: white; background-color: var(--primary);}

/* Bacheca specific */
.card { background: var(--surface); padding: 24px; border-radius: var(--radius-lg); box-shadow: var(--shadow-sm); border: 1px solid var(--border-color); text-align: left; margin-bottom: 16px; position: relative; border-left: 4px solid var(--primary); transition: transform 0.2s; animation: fadeInUp 0.4s ease forwards;}
.card:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
.card.card-dds { border-left-color: var(--danger); background-color: var(--danger-light); border: 1px solid var(--danger-border); border-left: 4px solid var(--danger);}
.msg-date { font-size: 12px; color: var(--text-muted); margin-bottom: 12px; font-weight: 600; text-transform: uppercase; padding-right: 90px; min-height: 15px; display:flex; align-items:center; gap:6px;}
.msg-title-dds { font-size: 16px; color: var(--danger); font-weight: 700; margin-bottom: 8px; display:flex; align-items:center; gap:8px;}
.msg-text { font-size: 15px; line-height: 1.6; color: var(--text-main); white-space: pre-wrap; margin-bottom: 12px; }
.msg-link { display: inline-flex; align-items: center; gap: 8px; background: var(--surface-hover); color: var(--primary); padding: 12px 16px; border-radius: var(--radius-md); border: 1px solid var(--border-color); font-size: 14px; text-decoration: none; font-weight: 600; margin-top: 5px; word-break: break-all; transition: 0.2s; }
.msg-link:hover { background: var(--primary); color: white; border-color: var(--primary); }

.checkbox-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 13px; }
.checkbox-grid label { background: var(--surface); padding: 10px; border-radius: 8px; border: 1px solid var(--border-color); display: flex; align-items: center; gap: 8px; color: var(--text-main); font-weight: 500;}
.checkbox-grid input[type="checkbox"] { accent-color: var(--primary); width: 16px; height: 16px;}
.date-tag { display: inline-flex; align-items: center; background-color: var(--danger); color: white; padding: 6px 12px; border-radius: 20px; font-size: 13px; font-weight: 600; margin-bottom: 6px; box-shadow: var(--shadow-sm);}
.date-tag-remove { margin-left: 8px; cursor: pointer; font-weight: bold; color: rgba(255,255,255,0.7); transition: 0.2s;}
.date-tag-remove:hover { color: white; transform: scale(1.2);}
.editor-label { display: block; font-size: 12px; color: var(--text-muted); margin-bottom: 8px; text-align: left; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;}

/* ================================================================= */
/* --- STILI AGGIUNTIVI: BACHECA TURNI, BARCADVISOR E BUONI ---      */
/* ================================================================= */

/* BACHECA TURNI */
.bt-tabs { display: flex; background: var(--surface-hover); border-radius: var(--radius-md); overflow: hidden; margin-bottom: 24px; border: 1px solid var(--border-color); padding: 4px;}
.bt-tab-btn { flex: 1; padding: 12px; text-align: center; font-weight: 600; color: var(--text-muted); cursor: pointer; background: transparent; border: none; transition: 0.2s; border-radius: 10px; font-size: 14px;}
.bt-tab-btn.active { background: var(--primary); color: white; box-shadow: var(--shadow-sm); }
.badge { display: inline-block; padding: 6px 12px; border-radius: 20px; font-size: 12px; font-weight: 700; margin-bottom: 6px; border: 1px solid; letter-spacing: 0.5px;}
.badge-riposo { background: rgba(154, 160, 166, 0.15); color: var(--text-muted); border-color: rgba(154, 160, 166, 0.3); }

/* BARCADVISOR */
.ba-stars { display: flex; gap: 8px; font-size: 28px; color: var(--border-color); justify-content: space-between;}
.ba-star { cursor: pointer; transition: color 0.2s, transform 0.1s; }
.ba-star.active { color: var(--warning); }
.ba-star:active { transform: scale(0.8); }

/* BUONI PASTO */
.bp-counter-container { display: flex; align-items: center; justify-content: center; gap: 24px; margin-bottom: 8px; width: 100%; }
.bp-btn-counter { background-color: var(--surface); color: var(--primary); border: 2px solid var(--primary); font-size: 32px; width: 64px; height: 64px; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-sm); transition: all 0.2s; }
.bp-btn-counter:active { transform: scale(0.9); background-color: var(--primary); color: white;}
.bp-count-display { font-size: 72px; font-weight: 800; color: var(--text-main); min-width: 100px; text-align: center; letter-spacing: -2px;}
.bp-quick-actions { display: flex; gap: 16px; width: 100%; justify-content: center; align-items: center; margin-bottom: 12px; position: relative; }
.bp-btn-quick { background-color: var(--surface); color: var(--danger); border: 2px solid var(--danger); width: 58px; height: 58px; border-radius: 50%; font-size: 18px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s; box-shadow: var(--shadow-sm); }
.bp-btn-quick:active { background-color: var(--danger); color: white; transform: scale(0.90); }
.bp-integration-box { background: var(--surface); padding: 20px; border-radius: var(--radius-md); box-shadow: var(--shadow-sm); display: flex; justify-content: space-between; align-items: center; width: 100%; box-sizing: border-box; border: 1px solid var(--border-color); margin-bottom: 8px;}
.bp-switch { position: relative; display: inline-block; width: 54px; min-width: 54px; height: 30px; flex: 0 0 54px; }
.bp-switch input { opacity: 0; width: 0; height: 0; }
.bp-slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: var(--border-color); transition: .4s; border-radius: 34px; }
.bp-slider:before { position: absolute; content: ""; height: 22px; width: 22px; left: 4px; bottom: 4px; background-color: white; transition: .4s; border-radius: 50%; box-shadow: 0 2px 4px rgba(0,0,0,0.2);}
.bp-switch input:checked + .bp-slider { background-color: var(--success); }
.bp-switch input:checked + .bp-slider:before { transform: translateX(24px); }

/* ================================================================= */
/* --- RESPONSIVITÀ PER TABLET E DESKTOP ---                         */
/* ================================================================= */
@media (min-width: 576px) {
    .app-grid { grid-template-columns: repeat(5, 1fr); gap: 32px 0; }
}
@media (min-width: 768px) {
    .app-grid { grid-template-columns: repeat(6, 1fr); gap: 36px 0; }
}
@media (min-width: 992px) {
    .app-grid { grid-template-columns: repeat(8, 1fr); gap: 42px 0; }
}
@media (min-width: 1200px) {
    .app-grid { grid-template-columns: repeat(10, 1fr); gap: 48px 0; }
}

/* --- STILI IMPOSTAZIONI COLLASSABILI --- */
.setting-category { margin-bottom: 12px; border: 1px solid var(--border-color); border-radius: var(--radius-md); background: var(--surface); }
.setting-header { padding: 16px; font-weight: 700; color: var(--text-main); cursor: pointer; display: flex; justify-content: space-between; align-items: center; user-select: none; transition: background 0.2s; border-radius: var(--radius-md); }
.setting-header:hover { background: var(--surface-hover); }
.setting-header i.fa-chevron-down { transition: transform 0.3s; }
.setting-header.open i.fa-chevron-down { transform: rotate(180deg); }
.setting-content { padding: 0 16px; max-height: 0; overflow: hidden; transition: max-height 0.3s ease-out, padding 0.3s ease; }
.setting-content.open { padding: 16px; max-height: 2000px; border-top: 1px solid var(--border-color); overflow: visible; }

    .home-dashboard{width:100%;margin:0 auto 12px;display:none;animation:slideInUpBouncy .45s ease both}
#home-dashboard-date .dash-header{margin:0 0 8px;padding:3px 6px;border:none;background:transparent;box-shadow:none}
#home-dashboard-turno .dash-card{margin:0 0 8px;text-align:left;padding:11px 12px;border-radius:14px}
#home-dashboard-turno #dash-card-turno-oggi{border-left:4px solid var(--primary)}
#home-dashboard-turno .dash-turno-title{font-size:11px;letter-spacing:.08em;text-align:left}
.home-dashboard-meteo-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.home-dashboard-meteo-card{display:block;width:100%;min-width:0;border:1px solid var(--border-color);border-radius:12px;padding:10px;background:var(--surface);color:var(--text-main);font:inherit;text-align:left;cursor:pointer;box-shadow:none}
.home-dashboard-meteo-label{font-size:10px;font-weight:800;letter-spacing:.06em;color:var(--text-muted);text-transform:uppercase}
.home-dashboard-meteo-value{font-size:clamp(21px,5vw,28px);font-weight:900;color:var(--text-main);margin:5px 0 2px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.home-dashboard-meteo-meta{font-size:11px;color:var(--text-muted);line-height:1.3}
.home-dashboard-loading{font-size:12px;color:var(--text-muted);padding:8px;text-align:center}
#home-dashboard[style*="block"] + #app-container{row-gap:18px;padding-top:4px}
#home-dashboard[style*="block"] + #app-container .app-icon{margin-bottom:7px}
@media(max-width:480px){.home-dashboard{margin-bottom:10px}.home-dashboard-meteo-card{padding:9px}}
#install-btn.visibile { display: inline-flex; }
`;

const HTML_BASE = `
    
    

    <div id="view-guest" class="view-container" style="display: none; justify-content: center; height: 90vh;">
        <div class="card-panel" style="text-align: center; padding: 40px 24px; background:var(--surface); border-radius:var(--radius-md); box-shadow:var(--shadow-sm); border:1px solid var(--border-color);">
            <h1 style="margin: 0 0 25px 0; color: var(--primary); display: flex; align-items: center; justify-content: center; font-size: 46px; font-weight: 800; letter-spacing: -1px;">
                <img src="icon-512.png" alt="U" style="height: 50px; margin-right: 4px; filter: drop-shadow(0 4px 8px rgba(0,0,0,0.2));">tility
            </h1>
            <p style="color: var(--text-muted); font-size: 16px; line-height: 1.6; margin-bottom: 40px;">
                Questa è un app non ufficiale gestita da un collega.<br>Accedi o registrati per continuare.
            </p>
            <button class="btn-action" style="padding: 18px;" onclick="window.apriModal('authModal', 'login')"><i class="fa-solid fa-right-to-bracket"></i> Accedi</button>
            <div style="margin-top: 25px;">
                <a href="#" onclick="window.apriModal('authModal', 'register'); return false;" style="font-size: 15px; color: var(--primary); font-weight: 600; text-decoration: none;">Non sei registrato? Registrati qui</a>
            </div>
        </div>
    </div>

    <div id="view-app" style="display: none;">
        <div class="header">
            <div class="header-side">
                <button id="btnOpenLogin" class="btn-header-alt" style="display:none; color: var(--danger); border-color: var(--danger);" onclick="window.apriModal('authModal', 'login')"><i class="fa-solid fa-right-to-bracket"></i> Login</button>
                <div style="display: flex; align-items: center; gap: 15px;">
                    <i id="btnOpenProfile" class="fa-solid fa-circle-user" style="font-size: 26px; cursor: pointer; color: var(--primary); transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'" onclick="window.apriModal('profileModal')"></i>
                    <i class="fa-solid fa-circle-question" style="font-size: 26px; cursor: pointer; color: var(--primary); transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'" onclick="window.avviaMotoreGuidaDaIndex()"></i>
                </div>
            </div>
            <div class="header-center">
                <h2 id="main-title"><img src="icon-512.png" alt="U">tility</h2>
            </div>
            <div class="header-side right">
                <button id="install-btn" style="margin-right: 10px;"><i class="fa-solid fa-download"></i> Installa</button>
                <div style="display: flex; align-items: center; gap: 15px; margin-left: 15px;">
                    <i class="fa-solid fa-gear" style="font-size: 26px; cursor: pointer; color: var(--primary); transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'" onclick="window.apriModal('settingsModal')"></i>
                    
                    <div style="position: relative; cursor: pointer; transition: transform 0.2s; display: flex; align-items: center;" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'" onclick="window.avviaMotoreBachecaUtilityDaIndex()">
                        <i class="fa-solid fa-bullhorn" style="font-size: 26px; color: var(--primary);"></i>
                        <div id="badge-messaggi" class="badge-notif" style="display: none; top: -5px; right: -8px;">0</div>
                    </div>
                </div>
            </div>
        </div>

        <div class="scroll-area">
            <div id="banner-nuovo-messaggio" class="banner-alert banner-yellow" style="display: none;" onclick="window.avviaMotoreBachecaUtilityDaIndex()">
    <i class="fa-solid fa-bell fa-shake"></i> Nuovo avviso in Bacheca Utility!
</div>

<div id="banner-dds-alert" class="banner-alert banner-red" style="display: none;" onclick="window.avviaMotoreBachecaUtilityDaIndex()">
    <i class="fa-solid fa-triangle-exclamation"></i> Nuova DDS: <span id="titolo-dds-text"></span>
</div>

            

            <section id="home-dashboard" class="home-dashboard" style="display:none;" aria-label="Dashboard principale">
                <div id="home-dashboard-date"></div>
                <div id="home-dashboard-turno"></div>
                <div id="home-dashboard-meteo"><div class="home-dashboard-loading"><i class="fa-solid fa-spinner fa-spin"></i> Caricamento dati meteo…</div></div>
            </section>
            <div id="app-container" class="app-grid"></div>
        </div>
    </div> 

    <!-- Tutte le modali base (Settings, App, Profilo, Auth, Gestione Accessi) -->
    
    <div id="settingsModal" class="modal-overlay" onclick="window.chiudiSuSfondo(event, 'settingsModal')">
        <div class="modal-content">
            <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 24px; top: 24px; font-size: 24px; cursor: pointer; color: var(--text-muted); transition: 0.2s;" onmouseover="this.style.color='var(--danger)'" onmouseout="this.style.color='var(--text-muted)'" onclick="window.chiudiModal('settingsModal')"></i>
            <h3 style="margin-top: 0; color: var(--text-main); font-weight: 700; border-bottom: 1px solid var(--border-color); padding-bottom: 15px; display:flex; align-items:center; gap:10px;"><i class="fa-solid fa-gear" style="color: var(--primary);"></i> Impostazioni</h3>

            <!-- CATEGORIA NOTIFICHE -->
            <div class="setting-category">
                <div class="setting-header" onclick="this.classList.toggle('open'); this.nextElementSibling.classList.toggle('open');">
                    <span><i class="fa-solid fa-bell" style="color:var(--primary); width:24px;"></i> Notifiche</span>
                    <i class="fa-solid fa-chevron-down"></i>
                </div>
                <div class="setting-content">
                    <div id="native-notifications-center" style="display: none; width: 100%;">
                        <p id="notif-status-text" style="font-size: 13px; color: var(--text-muted); text-align: center; margin: 0 0 15px 0; font-weight: 500;">Controllo stato in corso...</p>

                        <label style="display: flex; align-items: center; justify-content: space-between; gap: 12px; cursor: pointer; color: var(--text-main); font-weight: 600;">
                            <span><i class="fa-solid fa-bell" style="color: var(--primary); width: 24px;"></i> Notifiche</span>
                            <span class="bp-switch"><input type="checkbox" id="toggle-notifiche-generale" onchange="window.cambiaNotificheGenerali(this.checked)"><span class="bp-slider"></span></span>
                        </label>

                        <div id="notif-preferences-section" style="display: none; margin-top: 15px;">
                            <hr style="border: 0; border-top: 1px solid var(--border-color); margin: 0 0 15px 0;">
                            <label style="display: flex; align-items: center; justify-content: space-between; gap: 12px; cursor: pointer; color: var(--text-main); font-weight: 500;">
                                <span><i class="fa-solid fa-bullhorn" style="color: var(--primary); width: 24px;"></i> Annunci Bacheca</span>
                                <span class="bp-switch"><input type="checkbox" id="pref-notif-utility" onchange="window.salvaPreferenzeNotifiche()"><span class="bp-slider"></span></span>
                            </label>
                        </div>
                    </div>
                </div>
            </div>

            <!-- CATEGORIA COLORI E TEMA -->
<div class="setting-category">
    <div class="setting-header" onclick="this.classList.toggle('open'); this.nextElementSibling.classList.toggle('open');">
        <span><i class="fa-solid fa-palette" style="color:var(--primary); width:24px;"></i> Colori e Tema</span>
        <i class="fa-solid fa-chevron-down"></i>
    </div>
    <div class="setting-content">
        <label style="font-size: 12px; color: var(--text-muted); font-weight: 700; text-transform: uppercase; margin-bottom: 8px; display:block;">Tema dell'App:</label>
        <select id="set-theme" class="input-field" style="cursor:pointer;">
            <option value="system">Impostazioni di Sistema</option>
            <option value="light">Chiaro</option>
            <option value="dark">Scuro</option>
        </select>
        
        <label style="font-size: 12px; color: var(--text-muted); font-weight: 700; text-transform: uppercase; margin-bottom: 8px; margin-top: 15px; display:block;">Colori Sfondo Onda:</label>
        <div class="color-picker-row"><label>Colore Alto</label><input type="color" id="set-col1"></div>
        <div class="color-picker-row"><label>Colore Centrale</label><input type="color" id="set-col2"></div>
        <div class="color-picker-row"><label>Colore Basso</label><input type="color" id="set-col3"></div>
    </div>
</div>

            <div class="setting-category">
                <div class="setting-header" onclick="this.classList.toggle('open'); this.nextElementSibling.classList.toggle('open');">
                    <span><i class="fa-solid fa-house-laptop" style="color:var(--primary); width:24px;"></i> Menu principale</span><i class="fa-solid fa-chevron-down"></i>
                </div>
                <div class="setting-content">
                    <label style="display:flex;align-items:center;justify-content:space-between;gap:14px;cursor:pointer;color:var(--text-main);font-weight:600;">
                        <span style="display:flex;flex-direction:column;gap:4px;"><span>Mostra dashboard</span><small style="font-size:12px;font-weight:400;color:var(--text-muted);line-height:1.4;">Mostra il turno, la visibilità e la marea direttamente nel menu e nasconde l'icona Dashboard.</small></span>
                        <span class="bp-switch"><input type="checkbox" id="set-show-dashboard" checked><span class="bp-slider"></span></span>
                    </label>
                    <hr style="border: 0; border-top: 1px solid var(--border-color); margin: 15px 0;">
                    <label style="display:flex;align-items:center;justify-content:space-between;gap:14px;cursor:pointer;color:var(--text-main);font-weight:600;">
                        <span style="display:flex;flex-direction:column;gap:4px;"><span>Mostra dati meteo</span><small style="font-size:12px;font-weight:400;color:var(--text-muted);line-height:1.4;">Mostra i riquadri con marea e visibilità nel menu principale.</small></span>
                        <span class="bp-switch"><input type="checkbox" id="set-show-meteo" checked><span class="bp-slider"></span></span>
                    </label>
                </div>
            </div>

                        <!-- CATEGORIA SICUREZZA -->
            <div class="setting-category">
                <div class="setting-header" onclick="this.classList.toggle('open'); this.nextElementSibling.classList.toggle('open');">
                    <span><i class="fa-solid fa-shield-halved" style="color:var(--primary); width:24px;"></i> Sicurezza</span>
                    <i class="fa-solid fa-chevron-down"></i>
                </div>
                <div class="setting-content">
                    <label style="font-size: 12px; color: var(--text-muted); font-weight: 700; text-transform: uppercase; margin-bottom: 8px; display:block;">Gestione Account:</label>
                    <p style="font-size: 13px; color: var(--text-muted); margin-bottom: 15px; line-height: 1.4;">Da qui puoi richiedere il reset della tua password o l'eliminazione definitiva del tuo account e di tutti i dati associati.</p>
                    
                    <button class="btn-modal" style="background: var(--surface-hover); color: var(--text-main); border: 1px solid var(--border-color); margin-bottom: 12px;" onclick="window.resetPasswordUtenteAutenticato()"><i class="fa-solid fa-key" style="color:var(--primary);"></i> Cambia / Recupera Password</button>

                    <button class="btn-modal" style="background: var(--surface-hover); color: var(--text-main); border: 1px solid var(--border-color); margin-bottom: 12px;" onclick="window.apriCambioEmail()"><i class="fa-solid fa-envelope" style="color:var(--primary);"></i> Cambia indirizzo email</button>

                    <button class="btn-modal" style="background: transparent; color: var(--danger); border: 2px solid var(--danger);" onclick="window.eliminaAccount()"><i class="fa-solid fa-user-xmark"></i> Elimina Account</button>
                </div>
            </div>

            <hr style="border: 0; border-top: 1px solid var(--border-color); margin: 24px 0;">
            <button class="btn-modal" style="background: var(--success); color: white;" onclick="window.LayoutEngine.salvaPreferenzeGlobali()"><i class="fa-solid fa-floppy-disk"></i> Salva Impostazioni</button>
            <button class="btn-modal" style="background: transparent; color: var(--danger); border: 2px solid var(--danger);" onclick="window.LayoutEngine.ripristinaPredefiniti()"><i class="fa-solid fa-rotate-left"></i> Ripristina Predefiniti</button>
        </div>
    </div>

    <div id="changeEmailModal" class="modal-overlay" onclick="window.chiudiSuSfondo(event, 'changeEmailModal')">
        <div class="modal-content" style="text-align:left; max-width:440px;">
            <i class="fa-solid fa-xmark close-modal" style="position:absolute; right:24px; top:24px; font-size:24px; cursor:pointer; color:var(--text-muted);" onclick="window.chiudiModal('changeEmailModal')"></i>
            <h3 style="text-align:center; color:var(--text-main); margin-top:0; border-bottom:1px solid var(--border-color); padding-bottom:15px;">
                <i class="fa-solid fa-envelope" style="color:var(--primary);"></i> Cambia email
            </h3>
            <p style="font-size:13px; color:var(--text-muted); line-height:1.5; margin-bottom:16px;">
                Inserisci il nuovo indirizzo email. Per proteggere il tuo account dovrai confermare nuovamente la tua identità. La modifica diventerà effettiva dopo aver verificato il nuovo indirizzo.
            </p>
            <label style="display:block; font-size:12px; color:var(--text-muted); font-weight:700; margin-bottom:6px;">Email attuale</label>
            <input id="changeEmailCurrent" class="input-field" type="email" disabled style="margin-bottom:14px; opacity:.75;">
            <label style="display:block; font-size:12px; color:var(--text-muted); font-weight:700; margin-bottom:6px;">Nuovo indirizzo email</label>
            <input id="changeEmailNew" class="input-field" type="email" autocomplete="email" placeholder="nuova@email.it" style="margin-bottom:14px;">
            <div id="changeEmailPasswordWrap">
                <label style="display:block; font-size:12px; color:var(--text-muted); font-weight:700; margin-bottom:6px;">Password attuale</label>
                <input id="changeEmailPassword" class="input-field" type="password" autocomplete="current-password" placeholder="Inserisci la tua password" style="margin-bottom:14px;">
            </div>
            <div id="changeEmailGoogleInfo" style="display:none; font-size:12px; color:var(--text-muted); margin-bottom:14px; line-height:1.4;">
                Il tuo account usa Google: ti verrà chiesto di confermare l'accesso tramite la finestra Google.
            </div>
            <button id="changeEmailSubmit" class="btn-modal" style="background:var(--primary); color:white;" onclick="window.confermaCambioEmail()">
                <i class="fa-solid fa-paper-plane"></i> Invia verifica
            </button>
            <button class="btn-modal" style="background:transparent; color:var(--text-muted); margin-top:8px;" onclick="window.chiudiModal('changeEmailModal')">Annulla</button>
        </div>
    </div>

    <div id="profileModal" class="modal-overlay" onclick="window.chiudiSuSfondo(event, 'profileModal')">
        <div class="modal-content" style="text-align: left;">
            <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 24px; top: 24px; font-size: 24px; cursor: pointer; color: var(--text-muted);" onclick="window.chiudiModal('profileModal')"></i>
            <h3 style="text-align: center; color: var(--text-main); margin-top: 0; border-bottom: 1px solid var(--border-color); padding-bottom: 15px;"><i class="fa-solid fa-id-badge" style="color:var(--primary);"></i> Il tuo Profilo</h3>
            
            <div id="adminBadge" style="display:none; text-align:center; background:var(--danger); color:white; padding:8px; border-radius:8px; margin-bottom:20px; font-weight:700; font-size: 13px; letter-spacing:1px;"><i class="fa-solid fa-shield-halved"></i> AMMINISTRATORE</div>
            
            
            <div class="float-wrapper">
                <input type="text" id="profileEmail" class="input-field" placeholder=" " disabled style="background: var(--bg-color); color:var(--text-muted);">
                <label>Email Account</label>
            </div>
            
            <div style="display: flex; gap: 12px;">
                <div style="flex: 1;" class="float-wrapper">
                    <input type="text" id="profileNome" class="input-field" placeholder=" ">
                    <label>Nome</label>
                </div>
                <div style="flex: 1;" class="float-wrapper">
                    <input type="text" id="profileCognome" class="input-field" placeholder=" ">
                    <label>Cognome</label>
                </div>
            </div>

            <div style="display: flex; gap: 12px;">
                <div style="flex: 1;" class="float-wrapper">
                    <input type="text" id="profileMatricola" class="input-field" placeholder=" " inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off">
                    <label>Matricola</label>
                </div>
                <div style="flex: 1;" class="float-wrapper">
                    <input type="text" id="profileProgressivo" class="input-field" placeholder=" ">
                    <label>N° Omonimia</label>
                </div>
            </div>

            <div class="float-wrapper">
                <input type="text" id="profileSoprannome" class="input-field" placeholder=" ">
                <label>Soprannome (Facoltativo)</label>
            </div>

            <div class="float-wrapper">
                <input type="tel" id="profileTelefono" class="input-field" placeholder=" ">
                <label>Telefono</label>
            </div>

            <label style="font-size: 11px; font-weight: 700; color: var(--primary); margin-bottom:8px; display:block;">MANSIONE</label>
            <select id="profileMansione" class="input-field" style="cursor:pointer;">
                <option value="" disabled selected>Seleziona Mansione (Facoltativo)</option>
                <option value="Preposto al comando">Preposto al comando</option>
                <option value="Marinaio">Marinaio</option>
                <option value="Comandante">Comandante</option>
                <option value="Timoniere">Timoniere</option>
                <option value="Marinaio polivalente">Marinaio polivalente</option>
                <option value="Direttore di macchina">Direttore di macchina</option>
            </select>

            <hr style="border: 0; border-top: 1px solid var(--border-color); margin: 24px 0;">
            
            <button class="btn-modal" style="background: var(--success); color: white;" onclick="window.salvaProfilo()"><i class="fa-solid fa-floppy-disk"></i> Salva Modifiche</button>
            <button class="btn-modal" style="background: transparent; color: var(--danger); border: 2px solid var(--danger); margin-top: 12px;" onclick="window.logout()"><i class="fa-solid fa-right-from-bracket"></i> Esci dall'Account</button>
        </div>
    </div>

    <div id="authModal" class="modal-overlay" onclick="window.chiudiSuSfondo(event, 'authModal')">
        <div class="modal-content" style="text-align: center; padding:40px 32px;">
            <h2 id="authModalTitle" style="color:var(--primary); font-weight:800; margin-top:0; margin-bottom:24px; display:flex; align-items:center; justify-content:center; gap:10px;"><i class="fa-solid fa-cloud"></i> Accedi</h2>
            
            <div class="float-wrapper">
                <input type="email" id="emailInput" placeholder=" " class="input-field">
                <label>Indirizzo Email</label>
            </div>
            
            <div class="float-wrapper">
                <input type="password" id="passwordInput" placeholder=" " class="input-field">
                <label>Password</label>
            </div>
            
            <div id="forgotPasswordLink" style="margin-bottom: 20px; text-align: right;">
                <a href="#" onclick="window.recuperaPassword(); return false;" style="font-size: 13px; color: var(--primary); font-weight:600; text-decoration:none;">Password dimenticata?</a>
            </div>

            <div id="registerFields" style="display: none; text-align: left;">
                <div class="float-wrapper">
                    <input type="text" id="regNome" class="input-field" placeholder=" ">
                    <label>Nome *</label>
                </div>
                <div class="float-wrapper">
                    <input type="text" id="regCognome" class="input-field" placeholder=" ">
                    <label>Cognome *</label>
                </div>
                <div class="float-wrapper">
                    <input type="text" id="regMatricola" class="input-field" placeholder=" " inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off">
                    <label>Matricola *</label>
                </div>
                <div class="float-wrapper">
                    <input type="text" id="regProg" class="input-field" placeholder=" ">
                    <label>Numero Omonimia es. 02 (facoltativo)</label>
                </div>
            </div>
            
            <div id="authError" style="color: var(--danger); background: var(--danger-light); padding:10px; border-radius:8px; border:1px solid var(--danger-border); display: none; margin-bottom: 15px; font-size:13px; font-weight:600;"></div>
            
            <button id="btnEseguiAuth" class="btn-action" style="background: var(--primary); margin-top:0;" onclick="window.eseguiAuth()"><i class="fa-solid fa-right-to-bracket"></i> Accedi</button>
            
            <div style="margin-top: 20px;">
                <a href="#" id="authSwitchLink" onclick="window.switchAuthMode(); return false;" style="font-size: 14px; color: var(--text-muted); font-weight:600; text-decoration:underline;">Non hai un account? Registrati qui</a>
            </div>
            
            <div style="display:flex; align-items:center; gap:15px; margin:24px 0;">
                <div style="flex:1; height:1px; background:var(--border-color);"></div>
                <div style="color:var(--text-muted); font-size:12px; font-weight:600; text-transform:uppercase;">Oppure</div>
                <div style="flex:1; height:1px; background:var(--border-color);"></div>
            </div>
            
            <button class="btn-modal" style="background: white; color: #333; border: 1px solid #ddd; box-shadow: var(--shadow-sm);" onclick="window.loginGoogle()">
                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" style="width:18px; height:18px;"> Accedi con Google
            </button>
        </div>
    </div>

    <div id="modal-dati-obbligatori" class="modal-overlay">
        <div class="modal-content" style="text-align: center;">
            <h3 style="color:var(--primary); margin-top:0; font-weight:800;"><i class="fa-solid fa-clipboard-user"></i> Dati Obbligatori</h3>
            <p style="font-size: 14px; color: var(--text-muted); margin-bottom:24px;">Per la sicurezza del database aziendale è richiesto l'inserimento dei dati reali.</p>
            
            <div class="float-wrapper">
                <input type="text" id="obbl-nome" placeholder=" " class="input-field">
                <label>Nome *</label>
            </div>
            <div class="float-wrapper">
                <input type="text" id="obbl-cognome" placeholder=" " class="input-field">
                <label>Cognome *</label>
            </div>
            <div class="float-wrapper">
                <input type="text" id="obbl-matricola" placeholder=" " class="input-field" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off">
                <label>Matricola *</label>
            </div>
            <div class="float-wrapper">
                <input type="text" id="obbl-prog" placeholder=" " class="input-field">
                <label>Numero Omonimia es. 02 (facoltativo)</label>
            </div>
            <button class="btn-action" style="margin-top:10px;" onclick="window.salvaDatiObbligatori()"><i class="fa-solid fa-check"></i> Salva e Continua</button>
        </div>
    </div>

    <div id="modal-promo-notifiche" class="modal-overlay">
        <div class="modal-content" style="text-align: center; max-width: 400px;">
            <h3 style="color:var(--primary); margin-top:0; font-weight:800;"><i class="fa-solid fa-comments"></i> Utility Messenger</h3>
            <p style="font-size: 14px; line-height: 1.5; color: var(--text-main); margin-bottom: 20px;">Ciao, è stata recentemente aggiunta la funzione Utility Messenger pensata per far comunicare in modo più semplice due colleghi senza dover trovare il numero, per funzionare al meglio è importante che più persone possibile ricevano le notifiche, vuoi attivarle?</p>
            <button id="btn-promo-notifiche-attiva" class="btn-action" onclick="window.promoNotificheAttiva()"><i class="fa-solid fa-bell"></i> Attiva</button>
            <button class="btn-modal" style="margin-top:10px; background: white; color: #333; border: 1px solid #ddd; box-shadow: var(--shadow-sm);" onclick="window.promoNotificheNonOra()">Non ora</button>
            <label style="display:flex; align-items:center; justify-content:center; gap:8px; margin-top:16px; font-size:13px; color:var(--text-muted); cursor:pointer;">
                <input type="checkbox" id="promo-notifiche-non-chiedere"> Non chiedere più
            </label>
        </div>
    </div>

    <div id="modal-gestione" class="modal-overlay" onclick="window.chiudiSuSfondo(event, 'modal-gestione')">
        <div class="modal-content" style="max-width: 440px;">
            <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 24px; top: 24px; font-size: 24px; cursor: pointer; color: var(--text-muted);" onclick="window.chiudiModal('modal-gestione')"></i>
            <h3 style="color: var(--text-main); margin-top: 0; font-weight:700; display:flex; align-items:center; gap:10px;"><i class="fa-solid fa-users-gear" style="color:var(--primary);"></i> Utenti App</h3>
            
            <div style="display: flex; gap: 12px; margin-bottom: 20px;">
                <div style="background: var(--surface-hover); border: 1px solid var(--border-color); color: var(--text-main); padding: 12px; border-radius: 12px; font-size: 13px; font-weight: 600; flex: 1; text-align: center; box-shadow: var(--shadow-sm);">Totali: <span id="badge-totali" style="font-size:16px; color:var(--primary); display:block; margin-top:4px;">0</span></div>
                <div style="background: rgba(15,157,88,0.1); border: 1px solid rgba(15,157,88,0.2); color: var(--success); padding: 12px; border-radius: 12px; font-size: 13px; font-weight: 600; flex: 1; text-align: center; box-shadow: var(--shadow-sm);">Oggi: <span id="badge-oggi" style="font-size:16px; display:block; margin-top:4px;">0</span></div>
            </div>
            
            <div style="display: flex; gap: 10px; margin-bottom: 16px;">
                <div style="position:relative; flex:1;">
                    <i class="fa-solid fa-magnifying-glass" style="position:absolute; left:14px; top:50%; transform:translateY(-50%); color:var(--text-muted);"></i>
                    <input type="text" id="search-utenti-app" autocomplete="off" spellcheck="false" data-lpignore="true" placeholder="Cerca collega..." style="margin: 0; width:100%; padding: 12px 12px 12px 36px; font-size: 14px; border: 1px solid var(--border-color); border-radius: 10px; box-sizing: border-box; background: var(--surface); color:var(--text-main); outline:none;" onkeyup="window.filtraUtentiApp()">
                </div>
                <select id="sort-utenti-app" style="padding: 12px; font-size: 13px; margin: 0; border: 1px solid var(--border-color); border-radius: 10px; box-sizing: border-box; background: var(--surface); color:var(--text-main); cursor:pointer; outline:none;" onchange="window.renderGestioneAccessi()">
                    <option value="recente">Recenti prima</option>
                    <option value="alfabetico">Alfabetico</option>
                    <option value="incompleti">Profilo incompleto</option>
                </select>
            </div>
            
            <div id="lista-utenti-accessi" style="max-height: 55vh; overflow-y: auto; padding-right:5px;"></div>
        </div>
    </div>

    <div id="modal-dettaglio-utente" class="modal-overlay" onclick="window.chiudiSuSfondo(event, 'modal-dettaglio-utente')">
        <div class="modal-content" style="max-width: 380px;">
            <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 24px; top: 24px; font-size: 24px; cursor: pointer; color: var(--text-muted);" onclick="window.chiudiModal('modal-dettaglio-utente')"></i>
            <h3 style="margin-top: 0; color: var(--text-main); font-weight:700; text-align: center; border-bottom:1px solid var(--border-color); padding-bottom:15px;"><i class="fa-regular fa-address-card" style="color:var(--primary);"></i> Dettaglio Utente</h3>
            
            <div id="dettaglio-utente-body" style="font-size: 14px; line-height: 1.6; background: var(--surface-hover); padding: 20px; border-radius: 14px; border: 1px solid var(--border-color); margin-bottom: 20px; color:var(--text-main);">
            </div>
            
            <button id="btn-rendi-collab" class="btn-modal" style="background: #6f42c1; color: white; margin-bottom:10px;" onclick="window.cambiaRuoloUtente()"><i class="fa-solid fa-user-shield"></i> Rendi Collaboratore</button>
            <button id="btn-rendi-collab-mappe" class="btn-modal" style="background: #0d9488; color: white; margin-bottom:10px;" onclick="window.cambiaRuoloUtente()"><i class="fa-solid fa-map-location-dot"></i> Rendi Collaboratore Mappe</button>
            <button class="btn-modal" style="background: transparent; color: var(--text-muted); border: 2px solid var(--border-color);" onclick="window.chiudiModal('modal-dettaglio-utente')">Chiudi</button>
        </div>
    </div>
    
    <div id="modal-folder-view" class="modal-overlay" onclick="window.chiudiSuSfondo(event, 'modal-folder-view')">
        <div class="modal-content" style="max-width: 500px; padding: 24px; text-align: center;">
            <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 24px; top: 24px; font-size: 24px; cursor: pointer; color: var(--text-muted); transition: 0.2s;" onmouseover="this.style.color='var(--danger)'" onmouseout="this.style.color='var(--text-muted)'" onclick="window.chiudiModal('modal-folder-view')"></i>
            <h2 id="folder-modal-title" style="margin-top: 0; margin-bottom: 24px; font-size: 24px; color: var(--primary);">Raccolta</h2>
            <div id="folder-app-container" class="app-grid" style="width: 100%; gap: 24px 0;"></div>
        </div>
    </div>
`;

(function montaInterfacciaBase() {
    const stile = document.createElement('style');
    stile.id = 'stile-index';
    stile.textContent = CSS_BASE;
    document.head.appendChild(stile);
    document.getElementById('view-loading').insertAdjacentHTML('afterend', HTML_BASE);
})();

// ============================================================================
// SISTEMA DI LAZY LOADING OTTIMIZZATO E CORRETTO
// ============================================================================
const ModuliLazyLoader = {
    cache: new Map(),
    initializedUIs: new Set(),
    
    async caricaModulo(nomeModulo, isSplit = false) {
        if (!nomeModulo) return null;
        if (this.cache.has(nomeModulo)) return this.cache.get(nomeModulo);
        
        try {
            let esporta = {};
            
            if (isSplit) {
                const [motoreRes, uiRes] = await Promise.all([
                    import(`./${nomeModulo}.js`),
                    import(`./ui_${nomeModulo}.js`).catch(() => ({})) 
                ]);
                esporta = { ...motoreRes, ...uiRes };
            } else {
                esporta = await import(`./${nomeModulo}.js`);
            }
            
            this.cache.set(nomeModulo, esporta);
            
            const initFuncKey = Object.keys(esporta).find(k => k.startsWith('initUI'));
            if (initFuncKey && typeof esporta[initFuncKey] === 'function' && !this.initializedUIs.has(nomeModulo)) {
                try {
                    esporta[initFuncKey]();
                    this.initializedUIs.add(nomeModulo);
                } catch(err) { console.warn(`Errore durante initUI di ${nomeModulo}:`, err); }
            }
            return esporta;
        } catch (errore) {
            console.error(`✗ Errore caricamento modulo '${nomeModulo}':`, errore);
            alert(`Impossibile trovare il modulo: ${nomeModulo}. Assicurati che esista e sia configurato correttamente.`);
            return null;
        }
    },
    
    async avviaMotore(nomeModulo, isSplit) {
        const modulo = await this.caricaModulo(nomeModulo, isSplit);
        if (!modulo) return null;
        const motoreFuncKey = Object.keys(modulo).find(k => k.startsWith('avviaMotore'));
        return motoreFuncKey ? modulo[motoreFuncKey] : (modulo.default || modulo);
    }
};

const firebaseConfig = { 
    apiKey: "AIzaSyDpamGt2bsT6TJMwnerIUTSfCVFBTJtos4", 
    authDomain: "utility-haze.firebaseapp.com", 
    projectId: "utility-haze", 
    storageBucket: "utility-haze.firebasestorage.app", 
    messagingSenderId: "686237947418", 
    appId: "1:686237947418:web:f03ba19ab8fff43110a3a3" 
};

const app = initializeApp(firebaseConfig); 
const auth = getAuth(app); 
const db = getFirestore(app); 
const provider = new GoogleAuthProvider();

avviaMotoreAuth(auth, db, provider);

const ADMIN_UID = "xm1LR5TeiKgBfuo0Htt6q3G1LdU2";
const BACKEND_URL = 'https://utilitybe.homeserver.foo'; // backend del mini PC (bacheca, assistenza, dati)

// ---------- Copia sul server in background: non blocca mai l'app e non mostra errori ----------
async function inviaAlServer(metodo, percorso, corpo) {
    try {
        const u = auth.currentUser;
        if (!u) return false;
        const token = await u.getIdToken();
        const res = await fetch(BACKEND_URL + percorso, { method: metodo, headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' }, body: corpo ? JSON.stringify(corpo) : undefined });
        return res.ok;
    } catch (_) { return false; }
}
// Per i moduli che parlano con il server (es. il modulo admin)
window.URL_BACKEND = BACKEND_URL;
window.ottieniTokenServer = async () => {
    if (!auth.currentUser) throw new Error('Non autenticato');
    return auth.currentUser.getIdToken();
};

// Il profilo si copia sul server al login, solo se e' cambiato rispetto all'ultimo invio riuscito
const CAMPI_PROFILO_SERVER = ['nome', 'cognome', 'matricola', 'telefono', 'mansione', 'soprannome', 'progressivo'];
async function sincronizzaProfiloSulServer(dati) {
    const u = auth.currentUser;
    if (!u || !dati) return;
    const profilo = {};
    CAMPI_PROFILO_SERVER.forEach((k) => { if (dati[k] !== undefined && dati[k] !== null) profilo[k] = String(dati[k]); });
    if (u.email) profilo.email = u.email;
    const impronta = JSON.stringify(profilo);
    const chiave = `profilo_server_${u.uid}`;
    if (localStorage.getItem(chiave) === impronta) return;
    if (await inviaAlServer('PUT', '/api/dati/profilo', profilo)) localStorage.setItem(chiave, impronta);
} 
let globalIsAdmin = false; 
let globalIsCollab = false;
let globalIsVip = false;
window.currentUserData = {}; 
window.utentiMap = {};
window.utentiArrayCache = [];
window.DYNAMIC_APPS = [];
window.ModuleBadges = {};

window.caricaAppsConfig = async () => {
    try {
        const r = await fetch('./assets/apps.json?v=' + Date.now());
        if(r.ok) { window.DYNAMIC_APPS = await r.json(); }
        else { window.DYNAMIC_APPS = []; }
    } catch(e) { window.DYNAMIC_APPS = []; }
};

// ============================================================================
// ROUTER DINAMICO E LANCIATORI NATIVI 
// ============================================================================
window.eseguiAzioneApp = async (appId) => {
    const appConfig = window.DYNAMIC_APPS.find(a => a.id === appId);
    if (!appConfig) return;

    if (appConfig.href) {
        window.location.href = appConfig.href;
        return;
    }

    if (!auth.currentUser && appId !== 'orari') {
        alert("Devi effettuare il login per accedere a questa funzione."); 
        return;
    }
    if (window.currentUserData && window.currentUserData.app_banned) {
        alert("Accesso all'app revocato dal sistema."); 
        return; 
    }

    if (appId === 'turni') {
        if (window.currentUserData?.turni_banned) { alert("Accesso alla pagina Turni revocato."); return; }
        if (!window.currentUserData?.nome || !window.currentUserData?.matricola) {
            alert("Completa il profilo (Nome e Matricola) per visualizzare i turni.");
            window.apriModal('profileModal'); return;
        }
        const oggiStr = new Date().toISOString().split('T')[0];
        if (window.currentUserData && (window.currentUserData.turni_access !== true || window.currentUserData.last_turni_access !== oggiStr)) {
            setDoc(doc(db, "utenti", auth.currentUser.uid), { turni_access: true, last_turni_access: oggiStr }, { merge: true });
            window.currentUserData.turni_access = true; window.currentUserData.last_turni_access = oggiStr;
        }
    } else if (appId === 'link' && window.currentUserData?.link_banned) {
        alert("Accesso ai Link revocato."); return;
    } else if (appId === 'documenti' && window.currentUserData?.documenti_banned) {
        alert("Accesso ai Documenti revocato."); return;
    }

    if (appId === 'accessi') { return window.apriGestioneAccessi(); }

    let moduleName = (appConfig.isModule && appConfig.moduleName) ? appConfig.moduleName : null;
    let isSplit = appConfig.hasOwnProperty('splitModule') ? appConfig.splitModule : true;
    
    if (!moduleName) {
        const legacyMap = { 
    'bacheca_utility': 'bacheca_utility', 'guida': 'guida',
    'statistiche':'statistiche', 'rotazioni':'rotazioni', 'turni':'turni', 
    'bachecaturni':'bacheca_turni', 'barcadvisor':'barcadvisor', 'rubrica':'rubrica', 
    'ferie':'rotazione_ferie', 'orari':'orari', 'documenti':'documenti', 'link':'link', 
    'contatti':'contatti', 'buoni':'buoni_pasto', 'buoni_pasto':'buoni_pasto', 'promemoria':'promemoria', 
    'dds':'dds', 'report':'report', 'messaggi':'messaggi', 'admin':'admin' 
};

        moduleName = legacyMap[appId];
    }

    if (moduleName) {
        const fn = await ModuliLazyLoader.avviaMotore(moduleName, isSplit);
        if (fn) await fn(db, auth, window.currentUserData, globalIsAdmin);
    }

    // Riallinea il badge del modulo appena aperto: report.js/rotazioni.js
    // segnano già come "letto" alla lettura, qui aggiorniamo solo l'icona.
    if (appId === 'storie' && window.segnaStorieLette) window.segnaStorieLette();

    if (appId === 'rotazioni' || appId === 'report' || appId === 'promemoria') {
        setTimeout(() => {
            if (appId === 'rotazioni' && window.controllaRichiesteSospese) window.controllaRichiesteSospese();
            if (appId === 'report' && window.controllaSegnalazioni) window.controllaSegnalazioni();
            if (appId === 'promemoria' && window.controllaPromemoria) window.controllaPromemoria();
        }, 900);
    }

    const legacyModals = { 
    'bachecaturni': 'modal-bachecaturni-main', 
    'buoni': 'modal-buoni-main', 
    'buoni_pasto': 'modal-buoni-main',
    'ferie': 'modal-rotazione-ferie-main', 
    'report': 'modal-segnalazioni-main' 
};

    
    const modalId = legacyModals[appId] || `modal-${appId}-main`;
    const modale = document.getElementById(modalId);
    
    if (modale) modale.style.display = 'flex';
    else console.warn(`Interfaccia non trovata: nessun elemento HTML con id "${modalId}"`);
};

window.avviaMotoreGuidaDaIndex = async () => {
    if (window.currentUserData && window.currentUserData.app_banned === true) { 
        alert("L'accesso alle funzioni ti è stato revocato."); 
        return; 
    }
    const fn = await ModuliLazyLoader.avviaMotore('guida', true);
    if (fn) fn(db, auth, window.currentUserData, globalIsAdmin);
};

window.avviaMotoreBachecaUtilityDaIndex = async () => {
    const fullName = `${window.currentUserData?.nome || ''} ${window.currentUserData?.cognome || ''}`.trim();
    const fn = await ModuliLazyLoader.avviaMotore('bacheca_utility', false);
    if (fn) fn(app, db, auth, globalIsAdmin || globalIsCollab, fullName);
};

window.controllaBacheca = async () => {
    if (!auth.currentUser) return;
    try {
        let fbAccess = parseInt(window.currentUserData?.ultimo_accesso_bacheca || 0);
        let localAccess = parseInt(localStorage.getItem('ultimo_accesso_bacheca') || 0);
        let ultimoAccesso = Math.max(fbAccess, localAccess);

        const stateApp = JSON.parse(localStorage.getItem('myTurniApp')) || {};
        const pid = stateApp.profiloAttivoId || 'default';
        const profileObj = stateApp.profiliSalvati ? stateApp.profiliSalvati[pid] : stateApp;
        const rotazioneUtente = profileObj ? profileObj.depositoAttivo : null;

        // Il server restituisce solo gli avvisi non scaduti e visibili a questo utente (rotazione, ruolo)
        const token = await auth.currentUser.getIdToken();
        const risposta = await fetch(`${BACKEND_URL}/api/bacheca?rotazione=${encodeURIComponent(rotazioneUtente || '')}`, { headers: { 'Authorization': 'Bearer ' + token } });
        if (!risposta.ok) throw new Error('Server bacheca: errore ' + risposta.status);
        const { avvisi } = await risposta.json();

        let avvisiNormali = 0; let avvisiDDS = [];

        avvisi.forEach(m => {
            const giaLetto = localStorage.getItem('letto_' + m.id);
            if (m.timestamp > ultimoAccesso && !giaLetto) {
                if (m.tipo === "dds") avvisiDDS.push(m.titolo_dds);
                else avvisiNormali++;
            }
        });

        let totali = avvisiNormali + avvisiDDS.length;

        const badge = document.getElementById('badge-messaggi');
        if (badge) { 
            if (totali > 0) { badge.innerText = totali; badge.style.display = 'flex'; }
            else { badge.style.display = 'none'; }
        }

        const bannerNormal = document.getElementById('banner-nuovo-messaggio');
        if (bannerNormal) {
            if (avvisiNormali > 0) bannerNormal.style.display = 'flex';
            else bannerNormal.style.display = 'none';
        }
        
        const bannerDDS = document.getElementById('banner-dds-alert');
        const textDDS = document.getElementById('titolo-dds-text');
        if (bannerDDS && textDDS) {
            if (avvisiDDS.length > 0) {
                textDDS.innerText = avvisiDDS[0] + (avvisiDDS.length > 1 ? ` (+${avvisiDDS.length - 1})` : '');
                bannerDDS.style.display = 'flex';
            } else { bannerDDS.style.display = 'none'; }
        }
    } catch(e) { console.error("Errore check bacheca:", e); }
};

window.addEventListener('bacheca-utility-letta', async () => {
    const badge = document.getElementById('badge-messaggi'); if (badge) badge.style.display = 'none';
    const bannerNormal = document.getElementById('banner-nuovo-messaggio'); if (bannerNormal) bannerNormal.style.display = 'none';
    const bannerDDS = document.getElementById('banner-dds-alert'); if (bannerDDS) bannerDDS.style.display = 'none';

    const now = Date.now();
    localStorage.setItem('ultimo_accesso_bacheca', now);
    
    if (window.currentUserData) window.currentUserData.ultimo_accesso_bacheca = now;
    if (auth.currentUser) {
        try { await setDoc(doc(db, "utenti", auth.currentUser.uid), { ultimo_accesso_bacheca: now }, { merge: true }); } 
        catch(e) { console.error("Errore salvataggio ultimo accesso bacheca:", e); }
    }
});

// ============================================================================
// GESTIONE BADGE NOTIFICHE MODULI (icona app / cartella)
// L'id modulo (chiave in window.ModuleBadges) coincide sempre con l'appId,
// che a sua volta coincide col nome file del modulo senza ".js".
// ============================================================================

// Applica i conteggi correnti (window.ModuleBadges) a TUTTI gli elementi badge
// presenti nel DOM in questo momento (griglia principale + modale cartella).
window.sincronizzaBadgeDOM = () => {
    Object.keys(window.ModuleBadges).forEach(appId => {
        const count = window.ModuleBadges[appId] || 0;
        document.querySelectorAll(`[data-badge-appid="${appId}"]`).forEach(el => {
            if (count > 0) { el.innerText = count > 99 ? '99+' : count; el.style.display = 'flex'; }
            else { el.style.display = 'none'; }
        });
    });
    window.ricalcolaBadgeCartelle();
};

// Somma i badge di tutte le app contenute in ciascuna cartella e aggiorna
// il pallino aggregato mostrato sull'icona della cartella.
window.ricalcolaBadgeCartelle = () => {
    const folderTotals = {};
    (window.DYNAMIC_APPS || []).forEach(app => {
        if (!app.folder) return;
        const c = window.ModuleBadges[app.id] || 0;
        folderTotals[app.folder] = (folderTotals[app.folder] || 0) + c;
    });
    document.querySelectorAll('[data-badge-folder]').forEach(el => {
        const folderName = el.dataset.badgeFolder;
        const total = folderTotals[folderName] || 0;
        if (total > 0) { el.innerText = total > 99 ? '99+' : total; el.style.display = 'flex'; }
        else { el.style.display = 'none'; }
    });
};

// Aggiorna il conteggio di un singolo modulo e ripropaga la modifica nel DOM.
window.aggiornaBadgeUI = (appId, count) => {
    window.ModuleBadges[appId] = count || 0;
    window.sincronizzaBadgeDOM();
};

// --- ROTAZIONI: notifica solo per l'admin, nuove richieste in attesa ---
window.controllaRichiesteSospese = async () => {
    if (!auth.currentUser || !globalIsAdmin) { window.aggiornaBadgeUI('rotazioni', 0); return; }
    try {
        const token = await auth.currentUser.getIdToken();
        const risposta = await fetch(`${BACKEND_URL}/api/rotazioni/gestione/conteggio`, { headers: { 'Authorization': 'Bearer ' + token } });
        if (!risposta.ok) throw new Error('Server rotazioni: errore ' + risposta.status);
        const { richieste } = await risposta.json();
        window.aggiornaBadgeUI('rotazioni', richieste);
    } catch(e) { console.error("Errore badge rotazioni:", e); }
};

// --- MESSAGGI: totale dei messaggi privati non letti (rubrica e conteggio gestiti dal backend locale) ---
window.controllaMessaggi = async () => {
    if (!auth.currentUser) { window.aggiornaBadgeUI('messaggi', 0); return; }
    try {
        const token = await auth.currentUser.getIdToken();
        const risposta = await fetch(`${BACKEND_URL}/api/messaggi/badge`, { headers: { 'Authorization': 'Bearer ' + token } });
        if (!risposta.ok) throw new Error('Server messaggi: errore ' + risposta.status);
        const { non_letti } = await risposta.json();
        window.aggiornaBadgeUI('messaggi', non_letti);
    } catch(e) { console.error('Errore badge messaggi:', e); }
};

// --- REPORT (Assistenza): numero di chat con messaggi non letti (nuovi messaggi per l'admin, nuove risposte per l'utente) ---
// Il conteggio arriva dal backend; si azzera quando la chat viene aperta (gestito da report.js).
window.controllaSegnalazioni = async () => {
    if (!auth.currentUser) { window.aggiornaBadgeUI('report', 0); return; }
    try {
        const token = await auth.currentUser.getIdToken();
        const risposta = await fetch(`${BACKEND_URL}/api/assistenza/badge`, { headers: { 'Authorization': 'Bearer ' + token } });
        if (!risposta.ok) throw new Error('Server assistenza: errore ' + risposta.status);
        const { nonLette } = await risposta.json();
        window.aggiornaBadgeUI('report', nonLette);
    } catch(e) { console.error("Errore badge report:", e); }
};

// --- MESSAGGI: numero totale di messaggi non letti nelle chat attive ---
window.controllaMessaggi = async () => {
    if (!auth.currentUser) { window.aggiornaBadgeUI('messaggi', 0); return; }
    try {
        const token = await auth.currentUser.getIdToken();
        const risposta = await fetch(`${BACKEND_URL}/api/messaggi/conversazioni`, { headers: { 'Authorization': 'Bearer ' + token } });
        if (!risposta.ok) throw new Error('Server messaggi: errore ' + risposta.status);
        const { conversazioni = [] } = await risposta.json();
        const nonLetti = conversazioni.reduce((tot, c) => tot + (Number(c.non_letti) || 0), 0);
        window.aggiornaBadgeUI('messaggi', nonLetti);
    } catch (e) { console.error("Errore badge messaggi:", e); }
};


// --- PROMEMORIA: numero di promemoria attualmente impostati (non scaduti) ---
window.controllaPromemoria = async () => {
    try {
        const req = indexedDB.open("UtilityDB", 3);
        req.onsuccess = (event) => {
            const localDb = event.target.result;
            if (!localDb.objectStoreNames.contains("archivio_dds")) { window.aggiornaBadgeUI('promemoria', 0); return; }
            const tx = localDb.transaction("archivio_dds", "readonly");
            tx.objectStore("archivio_dds").getAll().onsuccess = (e) => {
                const oggiStr = new Date().toISOString().split('T')[0];
                const attivi = (e.target.result || []).filter(d =>
                    d.isPromemoria && (!d.dateValidita || !d.dateValidita.length || d.dateValidita[d.dateValidita.length - 1] >= oggiStr)
                );
                window.aggiornaBadgeUI('promemoria', attivi.length);
            };
        };
        req.onerror = () => { window.aggiornaBadgeUI('promemoria', 0); };
    } catch(e) { console.error("Errore badge promemoria:", e); }
};

// --- STORIE: storie di altri utenti e commenti ai propri post o a quelli seguiti ---
window.controllaStorie = async () => {
    if (!auth.currentUser) { window.aggiornaBadgeUI('storie', 0); return; }
    try {
        const fbAccess = parseInt(window.currentUserData?.ultimo_accesso_storie || 0);
        const localAccess = parseInt(localStorage.getItem('ultimo_accesso_storie') || 0);
        const ultimoAccesso = Math.max(fbAccess, localAccess);
        let count = 0;

        // 1. Nuove storie pubblicate da altri
        const qStorie = query(collection(db, "storie"), where("timestamp", ">", Timestamp.fromMillis(ultimoAccesso)));
        const snapStorie = await getDocs(qStorie);
        snapStorie.forEach(d => { if (d.data().autoreId !== auth.currentUser.uid) count++; });

        // 2. Nuovi commenti ai TUOI post
        // Rimuoviamo il where() sulla data e filtriamo in JS per non richiedere indici composti
        const qComPropri = query(collection(db, "storie"), where("autoreId", "==", auth.currentUser.uid));
        const snapComPropri = await getDocs(qComPropri);
        snapComPropri.forEach(d => { 
            const data = d.data();
            if (data.lastCommentTimestamp && data.lastCommentTimestamp.toMillis() > ultimoAccesso) {
                if (data.lastCommentAuthor !== auth.currentUser.uid) count++;
            }
        });

        // 3. Nuovi commenti ai post a cui hai messo la campanellina
        const qComSeguiti = query(collection(db, "storie"), where("followers", "array-contains", auth.currentUser.uid));
        const snapComSeguiti = await getDocs(qComSeguiti);
        snapComSeguiti.forEach(d => { 
            const data = d.data();
            if (data.lastCommentTimestamp && data.lastCommentTimestamp.toMillis() > ultimoAccesso) {
                if (data.autoreId !== auth.currentUser.uid && data.lastCommentAuthor !== auth.currentUser.uid) count++; 
            }
        });

        window.aggiornaBadgeUI('storie', count);
    } catch(e) { console.error("Errore badge storie:", e); }
};


// Segna tutte le storie come lette (chiamata all'apertura del modulo e quando arrivano storie a modulo aperto).
window.segnaStorieLette = async () => {
    const now = Date.now();
    localStorage.setItem('ultimo_accesso_storie', now);
    if (window.currentUserData) window.currentUserData.ultimo_accesso_storie = now;
    window.aggiornaBadgeUI('storie', 0);
    if (auth.currentUser) {
        try { await setDoc(doc(db, "utenti", auth.currentUser.uid), { ultimo_accesso_storie: now }, { merge: true }); }
        catch(e) { console.error("Errore salvataggio ultimo accesso storie:", e); }
    }
};

// Esegue un refresh di tutti i badge dei moduli monitorati.
window.aggiornaTuttiIBadge = () => {
    window.controllaRichiesteSospese();
    window.controllaSegnalazioni();
    window.controllaPromemoria();
    window.controllaStorie();
    window.controllaMessaggi();
};


// ============================================================================
// GESTIONE NOTIFICHE (APP NATIVA / WEB PUSH): toggle generale + toggle Annunci Bacheca
// Nel profilo (Firestore utenti/{uid}) si salvano: fcm_token (dispositivo collegato),
// preferenze_notifiche.bacheca_utility e rotazione_notifiche. L'invio lo fa il backend (bacheca.js).
// Le altre preferenze gia' presenti nel profilo (promemoria, dds, ...) non vengono toccate.
// ============================================================================
const VAPID_KEY = "BLex63nSSs-uyUZUIRzWPOQyznfTkHC8ZtNnInGArryQnYddSfIHjAH1IwfoopM9otZ4jl2NGL5vM4xtLHkqwyI";

const isNativePush = () => !!(window.Capacitor && window.Capacitor.isNativePlatform() && window.Capacitor.Plugins.PushNotifications);
const isWebPush = () => 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;

function rotazioneDaProfiloLocale() {
    try {
        const stateApp = JSON.parse(localStorage.getItem('myTurniApp')) || {};
        const pid = stateApp.profiloAttivoId || 'default';
        const profileObj = stateApp.profiliSalvati ? stateApp.profiliSalvati[pid] : stateApp;
        return (profileObj && profileObj.depositoAttivo) || null;
    } catch (e) { return null; }
}

function mostraStatoNotifiche(attive) {
    const toggle = document.getElementById('toggle-notifiche-generale');
    const statusText = document.getElementById('notif-status-text');
    const prefSection = document.getElementById('notif-preferences-section');
    if (toggle) toggle.checked = attive;
    if (prefSection) prefSection.style.display = attive ? 'block' : 'none';
    if (statusText) {
        statusText.innerHTML = attive
            ? "<i class='fa-solid fa-circle-check'></i> Notifiche attive su questo dispositivo"
            : "<i class='fa-solid fa-bell-slash'></i> Notifiche disattivate";
        statusText.style.color = attive ? "var(--success)" : "var(--text-muted)";
    }
}

// Ogni dispositivo aggiunge il proprio token all'elenco fcm_tokens: cosi' telefono e PC dello stesso account ricevono entrambi
// le notifiche (prima l'ultimo dispositivo aperto sovrascriveva gli altri). fcm_token resta l'ultimo, per compatibilita'.
async function salvaTokenDispositivo(token, tipoDispositivo) {
    if (!auth.currentUser) return;
    const ref = doc(db, "utenti", auth.currentUser.uid);
    const precedente = localStorage.getItem('fcm_token_dispositivo');
    if (precedente && precedente !== token) {
        try { await setDoc(ref, { fcm_tokens: arrayRemove(precedente) }, { merge: true }); } catch (e) { console.warn("Token precedente non rimosso:", e); }
    }
    await setDoc(ref, { fcm_token: token, fcm_tokens: arrayUnion(token), device_type: tipoDispositivo }, { merge: true });
    localStorage.setItem('fcm_token_dispositivo', token);
    localStorage.removeItem('notifiche_dispositivo_disattivate');
    if (window.currentUserData) {
        const lista = (Array.isArray(window.currentUserData.fcm_tokens) ? window.currentUserData.fcm_tokens : []).filter((x) => x !== precedente && x !== token);
        lista.push(token);
        window.currentUserData.fcm_tokens = lista;
        window.currentUserData.fcm_token = token;
    }
}

let listenerNativoRegistrato = false;
function registraListenerNativo() {
    if (listenerNativoRegistrato || !isNativePush()) return;
    listenerNativoRegistrato = true;
    window.Capacitor.Plugins.PushNotifications.addListener('registration', async (token) => {
        if (auth.currentUser) {
            await salvaTokenDispositivo(token.value, 'android_app');
        }
    });
}

// Con l'app aperta e visibile il sistema non mostra la notifica: all'arrivo di un messaggio si aggiornano
// badge e banner della bacheca, cosi' il nuovo avviso si vede subito.
let listenerPrimoPianoRegistrato = false;
function registraListenerPrimoPiano() {
    if (listenerPrimoPianoRegistrato) return;
    listenerPrimoPianoRegistrato = true;
    const aggiornaBacheca = () => {
        if (window.controllaBacheca) window.controllaBacheca();
        if (window.controllaMessaggi) window.controllaMessaggi();
        if (window.controllaSegnalazioni) window.controllaSegnalazioni();
        if (window.aggiornaAssistenza) window.aggiornaAssistenza();
        if (window.controllaMessaggi) window.controllaMessaggi();
    };
    try {
        if (isNativePush()) window.Capacitor.Plugins.PushNotifications.addListener('pushNotificationReceived', aggiornaBacheca);
        else if (isWebPush()) onMessage(getMessaging(app), aggiornaBacheca);
    } catch (e) { console.warn("Listener notifiche in primo piano non attivato:", e); }
}

// Chiede il permesso (se serve) e collega questo dispositivo. Restituisce true se riuscito.
async function collegaDispositivo() {
    if (!auth.currentUser) return false;

    if (isNativePush()) {
        const PushNotifications = window.Capacitor.Plugins.PushNotifications;
        registraListenerNativo();
        let permesso = await PushNotifications.checkPermissions();
        if (permesso.receive !== 'granted') permesso = await PushNotifications.requestPermissions();
        if (permesso.receive !== 'granted') return false;
        await PushNotifications.register(); // il token arriva dal listener 'registration'
        return true;
    }

    if (isWebPush()) {
        const permesso = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
        if (permesso !== 'granted') return false;
        const messaging = getMessaging(app);
        // Scope dedicato: sw.js (registrato in index.html) usa gia' lo scope './' e due service worker non possono
        // convivere nello stesso scope, altrimenti si sostituiscono a vicenda e le notifiche arrivano a intermittenza.
        const swRegistration = await navigator.serviceWorker.register('./firebase-messaging-sw.js', { scope: './firebase-cloud-messaging-push-scope' });
        const token = await getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: swRegistration });
        if (!token) return false;
        await salvaTokenDispositivo(token, 'pwa_web');
        return true;
    }

    return false;
}

async function scollegaDispositivo() {
    if (auth.currentUser) {
        const ref = doc(db, "utenti", auth.currentUser.uid);
        const mio = localStorage.getItem('fcm_token_dispositivo');
        if (!mio) {
            await setDoc(ref, { fcm_token: null, device_type: null }, { merge: true });   // dispositivo collegato con la versione precedente
            if (window.currentUserData) window.currentUserData.fcm_token = null;
        } else {
            // toglie solo il token di questo dispositivo: gli altri dispositivi dello stesso account restano collegati
            const snap = await getDocFromServer(ref);
            const dati = snap.exists() ? snap.data() : {};
            const restanti = (Array.isArray(dati.fcm_tokens) ? dati.fcm_tokens : []).filter((x) => x !== mio);
            const aggiornamento = { fcm_tokens: arrayRemove(mio) };
            if (dati.fcm_token === mio || !dati.fcm_token) aggiornamento.fcm_token = restanti.length ? restanti[0] : null;
            await setDoc(ref, aggiornamento, { merge: true });
            localStorage.removeItem('fcm_token_dispositivo');
            if (window.currentUserData) {
                window.currentUserData.fcm_tokens = restanti;
                if ('fcm_token' in aggiornamento) window.currentUserData.fcm_token = aggiornamento.fcm_token;
            }
        }
        localStorage.setItem('notifiche_dispositivo_disattivate', '1');   // questo dispositivo e' stato spento: non va riconosciuto come attivo
    }
    if (isWebPush()) {
        try { await deleteToken(getMessaging(app)); }
        catch (e) { console.warn("Service worker non presente", e); }
    }
}

// Tiene aggiornati nel profilo la rotazione (serve al server per gli avvisi mirati)
// e, al primo collegamento, attiva di default gli annunci della bacheca.
async function sincronizzaProfiloNotifiche(primoCollegamento) {
    if (!auth.currentUser) return;
    const dati = {};
    const rotazione = rotazioneDaProfiloLocale();
    const profilo = window.currentUserData || {};
    if (rotazione && profilo.rotazione_notifiche !== rotazione) dati.rotazione_notifiche = rotazione;

    const prefs = profilo.preferenze_notifiche || {};
    if (primoCollegamento && prefs.bacheca_utility === undefined) {
        dati.preferenze_notifiche = { bacheca_utility: true };
    }
    if (Object.keys(dati).length === 0) return;

    await setDoc(doc(db, "utenti", auth.currentUser.uid), dati, { merge: true });
    if (window.currentUserData) {
        if (dati.rotazione_notifiche) window.currentUserData.rotazione_notifiche = dati.rotazione_notifiche;
        if (dati.preferenze_notifiche) window.currentUserData.preferenze_notifiche = { ...prefs, ...dati.preferenze_notifiche };
    }
    const prefUtility = document.getElementById('pref-notif-utility');
    if (prefUtility && dati.preferenze_notifiche) prefUtility.checked = true;
}

// Stato di questo dispositivo: supportate (puo' ricevere notifiche), attive (collegato e permesso concesso), bloccate (permesso negato)
async function leggiStatoNotifiche(userData) {
    if (!isNativePush() && !isWebPush()) return { supportate: false, attive: false, bloccate: false };
    let permesso = 'prompt';
    try {
        permesso = isNativePush()
            ? (await window.Capacitor.Plugins.PushNotifications.checkPermissions()).receive
            : Notification.permission;
    } catch (e) { permesso = 'prompt'; }

    // Collegato se il suo token e' nell'elenco; chi si era collegato con la versione precedente ha solo fcm_token
    const mio = localStorage.getItem('fcm_token_dispositivo');
    const tokens = userData && Array.isArray(userData.fcm_tokens) ? userData.fcm_tokens : [];
    let registrato = mio ? (tokens.includes(mio) || (userData && userData.fcm_token === mio)) : !!(userData && userData.fcm_token);
    if (localStorage.getItem('notifiche_dispositivo_disattivate') === '1') registrato = false;
    return { supportate: true, attive: permesso === 'granted' && !!registrato, bloccate: permesso === 'denied' };
}
window.statoNotificheDispositivo = () => leggiStatoNotifiche(window.currentUserData);

window.inizializzaNotificheSeNativa = async (userData) => {
    if (!isNativePush() && !isWebPush()) return;
    document.getElementById('native-notifications-center').style.display = 'block';

    const prefUtility = document.getElementById('pref-notif-utility');
    if (prefUtility) prefUtility.checked = !!(userData && userData.preferenze_notifiche && userData.preferenze_notifiche.bacheca_utility);

    registraListenerNativo();
    registraListenerPrimoPiano();

    // Attive solo se il dispositivo risulta collegato (token nel profilo) e il permesso e' ancora concesso
    const attive = (await leggiStatoNotifiche(userData)).attive;
    mostraStatoNotifiche(attive);

    if (attive) {
        // Rinnova il token in silenzio e aggiorna la rotazione
        try { await collegaDispositivo(); await sincronizzaProfiloNotifiche(false); }
        catch (e) { console.warn("Aggiornamento notifiche non riuscito:", e); }
    }
};

window.cambiaNotificheGenerali = async (attiva) => {
    const toggle = document.getElementById('toggle-notifiche-generale');
    const statusText = document.getElementById('notif-status-text');
    if (toggle) toggle.disabled = true;
    if (statusText) {
        statusText.innerHTML = "<i class='fa-solid fa-spinner fa-spin'></i> Un momento...";
        statusText.style.color = "var(--text-muted)";
    }

    let esito = false;
    try {
        if (attiva) {
            const collegato = await collegaDispositivo();
            if (collegato) {
                await sincronizzaProfiloNotifiche(true);
                mostraStatoNotifiche(true);
                esito = true;
            } else {
                mostraStatoNotifiche(false);
                if (statusText) {
                    statusText.innerHTML = "<i class='fa-solid fa-xmark'></i> Permesso negato: attivalo dalle impostazioni del dispositivo o del browser.";
                    statusText.style.color = "var(--danger)";
                }
            }
        } else {
            await scollegaDispositivo();
            mostraStatoNotifiche(false);
        }
    } catch (error) {
        console.error("Errore gestione notifiche:", error);
        mostraStatoNotifiche(!attiva);
        if (statusText) {
            statusText.innerHTML = "<i class='fa-solid fa-triangle-exclamation'></i> Errore, riprova.";
            statusText.style.color = "var(--danger)";
        }
    } finally {
        if (toggle) toggle.disabled = false;
    }
    return esito;
};

// Per i moduli (es. Assistenza): chiede il permesso e collega questo dispositivo; true se riuscito
window.attivaNotificheDispositivo = () => window.cambiaNotificheGenerali(true);

// ---------- Promo Utility Messenger: invito ad attivare le notifiche a chi le ha disattivate ----------
// Compare all'apertura dell'app (una volta per sessione) se le notifiche di questo dispositivo non sono attive.
// "Non ora" la nasconde per PROMO_NOTIFICHE_GIORNI giorni; "Non chiedere piu'" la nasconde per sempre.
// Entrambi si ricordano per utente su questo dispositivo (localStorage).
const PROMO_NOTIFICHE_GIORNI = 3;
let promoNotificheMostrata = false;
const chiavePromoNotifiche = () => `promo_messenger_non_chiedere_${auth.currentUser ? auth.currentUser.uid : ''}`;
const chiavePromoRinvio = () => `promo_messenger_rinvio_${auth.currentUser ? auth.currentUser.uid : ''}`;

window.mostraPromoNotificheMessenger = async (userData) => {
    if (promoNotificheMostrata || !auth.currentUser) return;
    try {
        if (localStorage.getItem(chiavePromoNotifiche()) === '1') return;
        const rinvio = parseInt(localStorage.getItem(chiavePromoRinvio()), 10);
        if (rinvio && Date.now() - rinvio < PROMO_NOTIFICHE_GIORNI * 86400000) return;
        const stato = await leggiStatoNotifiche(userData);
        if (!stato.supportate || stato.attive || stato.bloccate) return;   // bloccate: il permesso va riattivato dalle impostazioni, la finestra non servirebbe
        // Non sovrapporre la finestra dei dati obbligatori
        const obbl = document.getElementById('modal-dati-obbligatori');
        if (obbl && obbl.style.display === 'flex') return;
        promoNotificheMostrata = true;
        const chk = document.getElementById('promo-notifiche-non-chiedere');
        if (chk) chk.checked = false;
        window.apriModal('modal-promo-notifiche');
    } catch (e) { console.warn("Promo notifiche non mostrata:", e); }
};

window.promoNotificheAttiva = async () => {
    const btn = document.getElementById('btn-promo-notifiche-attiva');
    if (btn) btn.disabled = true;
    try { await window.cambiaNotificheGenerali(true); } catch (e) {}
    if (btn) btn.disabled = false;
    window.chiudiModal('modal-promo-notifiche');
};

window.promoNotificheNonOra = () => {
    const chk = document.getElementById('promo-notifiche-non-chiedere');
    try {
        if (chk && chk.checked) localStorage.setItem(chiavePromoNotifiche(), '1');
        else localStorage.setItem(chiavePromoRinvio(), String(Date.now()));
    } catch (e) {}
    window.chiudiModal('modal-promo-notifiche');
};

window.salvaPreferenzeNotifiche = async () => {
    if (!auth.currentUser) return;
    const prefUtility = document.getElementById('pref-notif-utility');
    const attivo = prefUtility.checked;
    try {
        // merge: aggiorna solo questa preferenza e lascia intatte le altre
        await setDoc(doc(db, "utenti", auth.currentUser.uid), { preferenze_notifiche: { bacheca_utility: attivo } }, { merge: true });
        if (window.currentUserData) {
            window.currentUserData.preferenze_notifiche = { ...(window.currentUserData.preferenze_notifiche || {}), bacheca_utility: attivo };
        }
    } catch (error) {
        console.error("Errore salvataggio preferenze notifiche:", error);
        prefUtility.checked = !attivo;
    }
};

// ============================================================================
// GESTIONE LAYOUT GRAFICA - DOM NATIVO & EVENT DELEGATION
// ============================================================================
window.LayoutEngine = {
    prefs: { c1: "#a9dfcd", c2: "#ffffff", c3: "#a4c5e3", theme: "system", showDashboard: true, showMeteo: true },
    _eventsBound: false,
    init: async function(firebasePrefsStr) {
        const localStr = localStorage.getItem('preferenze_layout_haze');
        // Applica prima le preferenze locali e poi quelle Firebase.
        // Una preferenza esplicita false viene mantenuta; il default true vale
        // soltanto quando nessuna delle due fonti contiene showDashboard / showMeteo.
        for (const source of [localStr, firebasePrefsStr]) {
            if (!source) continue;
            try {
                const parsed = typeof source === "string" ? JSON.parse(source) : source;
                if (!parsed || typeof parsed !== "object") continue;
                if (parsed.c1) this.prefs.c1 = parsed.c1;
                if (parsed.c2) this.prefs.c2 = parsed.c2;
                if (parsed.c3) this.prefs.c3 = parsed.c3;
                if (parsed.theme) this.prefs.theme = parsed.theme;
                if (typeof parsed.showDashboard === "boolean") {
                    this.prefs.showDashboard = parsed.showDashboard;
                }
                if (typeof parsed.showMeteo === "boolean") {
                    this.prefs.showMeteo = parsed.showMeteo;
                }
            } catch(e) {}
        }
        
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
            if(this.prefs.theme === 'system') this.applicaGrafica();
        });

        this.applicaGrafica();
        this.popolaModaleImpostazioni();
        
        if (!this._eventsBound) {
            const gridContainer = document.getElementById('app-container');
            if (gridContainer) {
                gridContainer.addEventListener('click', (e) => {
                    const card = e.target.closest('.app-btn');
                    if (card && card.dataset.id) {
                        window.eseguiAzioneApp(card.dataset.id);
                    }
                });
                this._eventsBound = true;
            }
        }
        
        await window.caricaAppsConfig();
        this.render();
    },
    _dashboardMenuStarted: false,
    _meteoMenuStarted: false,
    _dashboardMenuNodes: null,
    caricaPreferenzeUtente: function(raw) {
        if (raw) {
            try {
                const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
                if (parsed && typeof parsed.showDashboard === "boolean") this.prefs.showDashboard = parsed.showDashboard;
                if (parsed && typeof parsed.showMeteo === "boolean") this.prefs.showMeteo = parsed.showMeteo;
                if (parsed?.c1) this.prefs.c1 = parsed.c1;
                if (parsed?.c2) this.prefs.c2 = parsed.c2;
                if (parsed?.c3) this.prefs.c3 = parsed.c3;
                if (parsed?.theme) this.prefs.theme = parsed.theme;
            } catch (_) {}
        }
        localStorage.setItem("preferenze_layout_haze", JSON.stringify(this.prefs));
        this.applicaGrafica();
        this.popolaModaleImpostazioni();
        this.render();
        this.applicaDashboardMenu();
    },
    applicaDashboardMenu: async function() {
        const home = document.getElementById("home-dashboard");
        if (!home) return;
        if (!this.prefs.showDashboard || !auth.currentUser) {
            home.style.display = "none";
            if (this._dashboardMenuNodes) {
                for (const item of this._dashboardMenuNodes) {
                    if (item.placeholder?.parentNode && item.node) {
                        item.placeholder.parentNode.insertBefore(item.node, item.placeholder);
                        item.placeholder.remove();
                    }
                }
                this._dashboardMenuNodes = null;
            }
            return;
        }
        home.style.display = "block";
        if (!this._dashboardMenuStarted) {
            try {
                const motore = await ModuliLazyLoader.avviaMotore("dashboard", false);
                if (typeof motore === "function") await motore(db, auth, window.currentUserData);
                this._dashboardMenuStarted = true;
            } catch (e) {
                console.error("Impossibile avviare la dashboard nel menu:", e);
                return;
            }
        }
        const meteoHost = document.getElementById("home-dashboard-meteo");
        const showMeteo = this.prefs.showMeteo !== false;
        if (meteoHost) {
            meteoHost.style.display = showMeteo ? "" : "none";
        }
        if (showMeteo) {
            if (!this._meteoMenuStarted) {
                try {
                    const motoreMeteo = await ModuliLazyLoader.avviaMotore("meteo", false);
                    if (typeof motoreMeteo === "function") await motoreMeteo();
                    this._meteoMenuStarted = true;
                } catch (e) {
                    console.error("Impossibile avviare il riepilogo Meteo nel menu:", e);
                }
            }
            if (this._meteoMenuStarted && window.aggiornaDatiSensoriMeteo) {
                window.aggiornaDatiSensoriMeteo(true);
            }
        }
        const modal = document.getElementById("modal-dashboard-main");
        if (!modal) return;
        if (!this._dashboardMenuNodes) {
            const turno = document.getElementById("dash-card-turno-oggi");
            const varianti = document.getElementById("dash-alert-varianti");
            const date = modal.querySelector(".dash-header");
            const dateHost = document.getElementById("home-dashboard-date");
            const turnoHost = document.getElementById("home-dashboard-turno");
            const nodes = [[date,dateHost],[varianti,turnoHost],[turno,turnoHost]];
            this._dashboardMenuNodes = [];
            for (const [node, host] of nodes) {
                if (!node || !host) continue;
                const placeholder = document.createComment("dashboard-home-placeholder");
                node.parentNode.insertBefore(placeholder,node);
                host.appendChild(node);
                this._dashboardMenuNodes.push({node,placeholder});
            }
        }
        modal.style.display = "none";
    },
    isDarkMode: function() {
        if (this.prefs.theme === 'dark') return true;
        if (this.prefs.theme === 'light') return false;
        return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    },
    applicaGrafica: function() {
        const themePref = this.prefs.theme || 'system';
        if(themePref !== 'system') document.documentElement.setAttribute('data-theme', themePref);
        else document.documentElement.removeAttribute('data-theme');

        let isDark = this.isDarkMode();
        let actualC1 = isDark ? "#1a1a1a" : this.prefs.c1;
        let actualC2 = isDark ? "#2d2d2d" : this.prefs.c2;
        let actualC3 = isDark ? "#1a1a1a" : this.prefs.c3;

        const c1 = encodeURIComponent(actualC1); const c2 = encodeURIComponent(actualC2); const c3 = encodeURIComponent(actualC3);
        const svg = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Crect width='100' height='100' fill='${c3}'/%3E%3Cpath d='M0,60 C35,90 65,30 100,60 L100,0 L0,0 Z' fill='${c2}'/%3E%3Cpath d='M0,45 C35,65 65,25 100,45 L100,0 L0,0 Z' fill='${c1}'/%3E%3C/svg%3E`;
        document.body.style.backgroundImage = `url("${svg}")`;
        document.documentElement.style.setProperty('--label-size', '14px');
        document.getElementById('app-container').className = 'app-grid';
    },
    popolaModaleImpostazioni: function() {
        if(document.getElementById('set-col1')) {
            document.getElementById('set-col1').value = this.prefs.c1;
            document.getElementById('set-col2').value = this.prefs.c2;
            document.getElementById('set-col3').value = this.prefs.c3;
            document.getElementById('set-theme').value = this.prefs.theme || 'system';
            const dashToggle = document.getElementById("set-show-dashboard");
            if (dashToggle) dashToggle.checked = !!this.prefs.showDashboard;
            const meteoToggle = document.getElementById("set-show-meteo");
            if (meteoToggle) meteoToggle.checked = this.prefs.showMeteo !== false;
        }
    },
        render: function() {
        const container = document.getElementById('app-container');
        container.innerHTML = ''; 
        
        let foldersMap = {};
        let visualIndex = 0; // <-- NUOVO CONTATORE AGGIUNTO QUI

        window.DYNAMIC_APPS.forEach((app) => { // <-- Tolto l'index dal ciclo
            if (this.prefs.showDashboard && app.id === "dashboard") return;
            const cond = app.conditions || [app.condition].filter(Boolean);
            const excl = app.excludeConditions || [];
            const isVisibleByCond = () => {
                if(excl.includes('admin') && globalIsAdmin) return false;
                if(globalIsAdmin) return true;
                if(excl.includes('vip') && globalIsVip) return false;
                if(excl.includes('collab') && globalIsCollab) return false;
                if(!cond || cond.length === 0) return true; 
                if(cond.includes('vip') && (globalIsVip || globalIsCollab)) return true;
                if(cond.includes('collab') && globalIsCollab) return true;
                if(cond.includes('tutti')) return true;
                return false;
            };

            if(!isVisibleByCond()) return;
            
            if (app.folder) {
                if (!foldersMap[app.folder]) {
                    foldersMap[app.folder] = { count: 0, element: null };
                    
                    const btn = document.createElement('div');
                    btn.className = 'app-btn';
                    btn.dataset.folder = app.folder;
                    // Usa visualIndex invece di index
                    btn.style.animationDelay = `${visualIndex * 0.04}s`; 
                    visualIndex++; // <-- Incrementa solo quando disegni la cartella
                    
                    btn.style.cursor = 'pointer';
                    btn.onclick = () => window.apriCartella(app.folder);
                    
                    // Contenitore cartella con CSS Grid 2x2 esatto
                    btn.innerHTML = `
                        <div class="app-icon folder-grid" style="background-color: var(--surface-hover); border: 2px solid var(--border-color); display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 4px; padding: 8px; box-sizing: border-box; align-items: center; justify-items: center; position: relative;">
                            <div class="app-notif-badge" data-badge-folder="${app.folder}" style="display:none; position:absolute; top:-4px; right:-4px; background:#e53935; color:#fff; font-size:10px; font-weight:800; min-width:18px; height:18px; line-height:18px; padding:0 4px; border-radius:9px; text-align:center; z-index:2; box-shadow:0 0 0 2px var(--surface);"></div>
                        </div>
                        <div class="app-label">${app.folder}</div>
                    `;
                    
                    foldersMap[app.folder].element = btn;
                    container.appendChild(btn);
                }
                
                // Aggiunge solo le prime 4 icone per l'anteprima esterna
                if (foldersMap[app.folder].count < 4) {
                    const grid = foldersMap[app.folder].element.querySelector('.folder-grid');
                    const finalColor = app.defaultColor || "#0066cc";
                    grid.insertAdjacentHTML('beforeend', `
                        <div style="background-color: ${finalColor}; border-radius: 5px; display: flex; align-items: center; justify-content: center; color: white; font-size: 11px; width: 100%; height: 100%; box-shadow: var(--shadow-sm);">
                            <i class="${app.icon || 'fa-solid fa-link'}"></i>
                        </div>
                    `);
                    foldersMap[app.folder].count++;
                }
            } else {
                const finalColor = app.defaultColor || "#0066cc";
                
                const btn = document.createElement('div');
                btn.className = 'app-btn';
                btn.dataset.id = app.id;
                // Usa visualIndex invece di index
                btn.style.animationDelay = `${visualIndex * 0.04}s`;
                visualIndex++; // <-- Incrementa quando disegni un'app normale
                
                btn.style.cursor = 'pointer';
                
                btn.innerHTML = `
                    <div class="app-icon" style="background-color: ${finalColor}; position: relative;">
                        <i class="${app.icon || 'fa-solid fa-link'}"></i>
                        <div class="app-notif-badge" data-badge-appid="${app.id}" style="display:none; position:absolute; top:-4px; right:-4px; background:#e53935; color:#fff; font-size:10px; font-weight:800; min-width:18px; height:18px; line-height:18px; padding:0 4px; border-radius:9px; text-align:center; box-shadow:0 0 0 2px var(--surface);"></div>
                    </div>
                    <div class="app-label">${app.label.replace(/\n/g, '<br>')}</div>
                `;
                
                container.appendChild(btn);
            }
        });

        window.sincronizzaBadgeDOM();

        setTimeout(() => {
            if(window.controllaBacheca) window.controllaBacheca();
            if(window.aggiornaTuttiIBadge) window.aggiornaTuttiIBadge();
        }, 200);
    },

    salvaPreferenzeGlobali: function() {
        this.prefs.c1 = document.getElementById('set-col1').value; 
        this.prefs.c2 = document.getElementById('set-col2').value; 
        this.prefs.c3 = document.getElementById('set-col3').value;
        this.prefs.theme = document.getElementById('set-theme').value;
        this.prefs.showDashboard = !!document.getElementById("set-show-dashboard")?.checked;
        const meteoEl = document.getElementById("set-show-meteo");
        this.prefs.showMeteo = meteoEl ? !!meteoEl.checked : true;
        this.applicaGrafica(); 
        window.chiudiModal('settingsModal'); 
        this.sincronizzaConFirebase();
        this.render();
        this.applicaDashboardMenu();
    },
    sincronizzaConFirebase: async function() {
        const str = JSON.stringify(this.prefs); 
        localStorage.setItem('preferenze_layout_haze', str);
        if (auth.currentUser) await setDoc(doc(db, "utenti", auth.currentUser.uid), { preferenze_layout: str }, { merge: true });
    }
};

window.apriModal = (id, authMode) => { 
    document.getElementById(id).style.display = 'flex'; 
    if(id === 'authModal' && authMode) { 
        currentAuthMode = authMode; 
        window.aggiornaUIAuth(); 
    }
    
    if (id === 'profileModal' && window.currentUserData) {
        if (auth.currentUser) document.getElementById('profileEmail').value = auth.currentUser.email || '';
        document.getElementById('profileNome').value = window.currentUserData.nome || '';
        document.getElementById('profileCognome').value = window.currentUserData.cognome || '';
        document.getElementById('profileMatricola').value = window.currentUserData.matricola || '';
        document.getElementById('profileProgressivo').value = window.currentUserData.progressivo || '';
        document.getElementById('profileSoprannome').value = window.currentUserData.soprannome || '';
        document.getElementById('profileTelefono').value = window.currentUserData.telefono || '';
        document.getElementById('profileMansione').value = window.currentUserData.mansione || '';
    }
};

window.chiudiModal = (id) => { document.getElementById(id).style.display = 'none'; };
window.chiudiSuSfondo = (e, id) => { if (e.target.id === id) window.chiudiModal(id); };

// ============================================================================
// GESTIONE ACCESSI E VIP
// ============================================================================
window.apriGestioneAccessi = async () => {
    window.apriModal('modal-gestione');
    const container = document.getElementById('lista-utenti-accessi');
    const bTot = document.getElementById('badge-totali'); 
    const bOggi = document.getElementById('badge-oggi');
    container.innerHTML = `<div style="text-align:center; padding:20px; color:var(--text-muted);"><i class="fa-solid fa-spinner fa-spin"></i> Attendere...</div>`;
    
    try {
        const snap = await getDocs(collection(db, "utenti")); 
        let tot = 0; let oggi = 0; 
        const formatterDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' });
        const oggiStr = formatterDate.format(new Date());
        
        window.utentiArrayCache = []; window.utentiMap = {};

        snap.forEach(d => {
            const u = d.data(); tot++; const isOggi = (u.last_app_access === oggiStr); if (isOggi) oggi++;
            u.uid = d.id;
            window.utentiMap[d.id] = u;
            window.utentiArrayCache.push(u);
        });
        
        if (bTot) bTot.innerText = tot; 
        if (bOggi) bOggi.innerText = oggi;
        window.renderGestioneAccessi();

    } catch(e) { container.innerHTML = "<div style='color:var(--danger); text-align:center;'><i class='fa-solid fa-triangle-exclamation'></i> Errore.</div>"; }
};

window.renderGestioneAccessi = () => {
    const container = document.getElementById('lista-utenti-accessi');
    const sortMode = document.getElementById('sort-utenti-app') ? document.getElementById('sort-utenti-app').value : 'recente';
    const formatterDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' });
    const oggiStr = formatterDate.format(new Date());
    
    let dataCopy = [...window.utentiArrayCache];

    const nIncompleti = dataCopy.filter(u => !profiloCompleto(u)).length;
    const optInc = document.querySelector('#sort-utenti-app option[value="incompleti"]');
    if (optInc) optInc.textContent = `Profilo incompleto (${nIncompleti})`;
    if (sortMode === 'incompleti') dataCopy = dataCopy.filter(u => !profiloCompleto(u));

    const sortAlpha = (a, b) => {
        let cognomeA = (a.cognome || '').trim().toUpperCase(); let cognomeB = (b.cognome || '').trim().toUpperCase();
        if (cognomeA < cognomeB) return -1; if (cognomeA > cognomeB) return 1;
        let nomeA = (a.nome || '').trim().toUpperCase(); let nomeB = (b.nome || '').trim().toUpperCase();
        if (nomeA < nomeB) return -1; if (nomeA > nomeB) return 1;
        return 0;
    };

    if (sortMode === 'alfabetico') { dataCopy.sort(sortAlpha); } 
    else {
        dataCopy.sort((a, b) => {
            let dateA = a.last_access_full || a.last_app_access || '1970-01-01';
            let dateB = b.last_access_full || b.last_app_access || '1970-01-01';
            if (dateA > dateB) return -1; if (dateA < dateB) return 1;
            return sortAlpha(a, b);
        });
    }

    const buildRiga = (u) => {
        const isOggi = (u.last_app_access === oggiStr); const isBanned = u.app_banned === true; 
        const fullName = `${u.cognome || ''} ${u.nome || ''} ${u.progressivo || ''}`.trim() || 'Sconosciuto';
        
        let roleBadge = "";
        if(u.ruolo === 'admin') roleBadge = " <span style='background:red;color:white;padding:2px 5px;border-radius:4px;font-size:10px;margin-left:5px;'>ADMIN</span>";
        if(u.ruolo === 'collaborator') roleBadge = " <span style='background:#6f42c1;color:white;padding:2px 5px;border-radius:4px;font-size:10px;margin-left:5px;'>COLLAB</span>";
        if(u.ruolo === 'collab-mappe') roleBadge = " <span style='background:#0d9488;color:white;padding:2px 5px;border-radius:4px;font-size:10px;margin-left:5px;'>COLLAB MAPPE</span>";
        if(u.ruolo === 'vip') roleBadge = " <span style='background:gold;color:black;padding:2px 5px;border-radius:4px;font-size:10px;margin-left:5px;'>VIP</span>";

        const incBadge = profiloCompleto(u) ? '' : " <span style='background:var(--danger);color:white;padding:2px 5px;border-radius:4px;font-size:10px;margin-left:5px;'>INCOMPLETO</span>";
        const dot = isOggi ? `<span style="display:inline-block; width:8px; height:8px; background:var(--success); border-radius:50%; margin-left:8px; box-shadow: 0 0 5px rgba(15,157,88,0.5);"></span>` : '';
        const clickableName = `<span style="font-weight:700; font-size:14px; cursor:pointer; color:var(--primary); text-decoration:none;" onmouseover="this.style.textDecoration='underline'" onmouseout="this.style.textDecoration='none'" onclick="window.apriDettaglioUtente('${u.uid}')">${fullName}${roleBadge}${incBadge}</span>`;
        const searchData = `${u.cognome || ''} ${u.nome || ''} ${u.matricola || ''}`.toUpperCase();
        
        let accessDisplay = 'Mai';
        if (u.last_access_full) {
            let d = new Date(u.last_access_full);
            accessDisplay = d.toLocaleDateString('it-IT') + ' ' + d.toLocaleTimeString('it-IT', {hour: '2-digit', minute:'2-digit'});
        } else if (u.last_app_access) {
            let p = u.last_app_access.split('-');
            if(p.length === 3) accessDisplay = `${p[2]}/${p[1]}/${p[0]}`; else accessDisplay = u.last_app_access;
        }
        
        return `<div class="utente-row-app" data-search="${searchData}" style="display:flex; justify-content:space-between; align-items:center; background:${isBanned ? 'var(--danger-light)' : 'var(--surface-hover)'}; padding:14px; border-radius:12px; margin-bottom:12px; border:1px solid ${isBanned ? 'var(--danger-border)' : 'var(--border-color)'}; box-shadow:var(--shadow-sm); transition: transform 0.2s;"><div><div style="display:flex; align-items:center;">${clickableName}${dot}</div><div style="font-size:12px; color:var(--text-muted); margin-top:4px;"><i class="fa-regular fa-id-badge"></i> ${u.matricola || '??'} • <i class="fa-regular fa-clock"></i> ${accessDisplay}</div></div><button style="border:1px solid ${isBanned ? 'var(--success)' : 'var(--danger)'}; color:${isBanned ? 'var(--success)' : 'var(--danger)'}; background:var(--surface); padding:8px 12px; border-radius:10px; font-weight:700; cursor:pointer; display:flex; align-items:center; gap:6px; font-size:13px; transition:all 0.2s;" onmouseover="this.style.background='${isBanned ? 'var(--success)' : 'var(--danger)'}'; this.style.color='white';" onmouseout="this.style.background='var(--surface)'; this.style.color='${isBanned ? 'var(--success)' : 'var(--danger)'}';" onclick="window.toggleAppBan('${u.uid}', ${!isBanned})">${isBanned ? '<i class="fa-solid fa-unlock"></i> Sblocca' : '<i class="fa-solid fa-ban"></i> Blocca'}</button></div>`;
    };

    let html = dataCopy.map(u => buildRiga(u)).join('');
    container.innerHTML = html;
    
    if (window.filtraUtentiApp) window.filtraUtentiApp();
};

window.filtraUtentiApp = () => {
    let input = document.getElementById('search-utenti-app');
    if (!input) return;
    let filter = input.value.toUpperCase();
    let rows = document.getElementsByClassName('utente-row-app');
    for (let i = 0; i < rows.length; i++) {
        let txtValue = rows[i].getAttribute('data-search');
        if (txtValue.indexOf(filter) > -1) rows[i].style.display = "flex";
        else rows[i].style.display = "none";
    }
};

window.toggleAppBan = async (uid, status) => { 
    if(confirm("Confermi l'azione?")) { 
        await setDoc(doc(db, "utenti", uid), { app_banned: status }, { merge: true }); 
        inviaAlServer('PUT', `/api/dati/profilo/${uid}`, { app_banned: status });   // copia sul server, in background
        window.apriGestioneAccessi(); 
    } 
};

window.apriDettaglioUtente = (uid) => {
    const u = window.utentiMap[uid]; if(!u) return;
    const isCollab = u.ruolo === 'collaborator';
    const isCollabMappe = u.ruolo === 'collab-mappe';
    const isVip = u.ruolo === 'vip';
    
    document.getElementById('dettaglio-utente-body').innerHTML = `
        <div style="margin-bottom:10px; display:flex; align-items:center; gap:8px;"><i class="fa-solid fa-user" style="color:var(--primary); width:16px;"></i> <strong>Nome:</strong> ${u.nome || '-'}</div>
        <div style="margin-bottom:10px; display:flex; align-items:center; gap:8px;"><i class="fa-regular fa-user" style="color:var(--primary); width:16px;"></i> <strong>Cognome:</strong> ${u.cognome || '-'}</div>
        <div style="margin-bottom:10px; display:flex; align-items:center; gap:8px;"><i class="fa-solid fa-hashtag" style="color:var(--primary); width:16px;"></i> <strong>Matricola:</strong> ${u.matricola || '-'}</div>
        <div style="margin-bottom:10px; display:flex; align-items:center; gap:8px;"><i class="fa-solid fa-tag" style="color:var(--primary); width:16px;"></i> <strong>Omonimia:</strong> ${u.progressivo || '-'}</div>
        <div style="margin-bottom:10px; display:flex; align-items:center; gap:8px;"><i class="fa-solid fa-envelope" style="color:var(--primary); width:16px;"></i> <strong>Email:</strong> ${u.email || 'Non registrata'}</div>
        <div style="margin-bottom:10px; display:flex; align-items:center; gap:8px;"><i class="fa-solid fa-phone" style="color:var(--primary); width:16px;"></i> <strong>Telefono:</strong> ${u.telefono || 'Non registrato'}</div>
        <div style="margin-bottom:5px; font-size:12px; color:var(--text-muted); word-break: break-all; margin-top:20px; border-top:1px solid var(--border-color); padding-top:10px;"><i class="fa-solid fa-fingerprint"></i> <strong>ID Account:</strong> ${u.uid || '-'}</div>`;
    
    const btnCollab = document.getElementById('btn-rendi-collab');
    if (btnCollab) {
        if (isCollab) { 
            btnCollab.innerHTML = "<i class='fa-solid fa-user-minus'></i> Revoca Collaboratore"; btnCollab.style.background = "transparent"; btnCollab.style.color = "var(--danger)"; btnCollab.style.border = "2px solid var(--danger)"; btnCollab.onclick = () => window.cambiaRuoloUtente(uid, 'user'); 
        } else { 
            btnCollab.innerHTML = "<i class='fa-solid fa-user-shield'></i> Rendi Collaboratore"; btnCollab.style.background = "#6f42c1"; btnCollab.style.color = "white"; btnCollab.style.border = "none"; btnCollab.onclick = () => window.cambiaRuoloUtente(uid, 'collaborator'); 
        }
    }

    const btnCollabMappe = document.getElementById('btn-rendi-collab-mappe');
    if (btnCollabMappe) {
        if (isCollabMappe) {
            btnCollabMappe.innerHTML = "<i class='fa-solid fa-user-minus'></i> Revoca Collaboratore Mappe"; btnCollabMappe.style.background = "transparent"; btnCollabMappe.style.color = "var(--danger)"; btnCollabMappe.style.border = "2px solid var(--danger)"; btnCollabMappe.onclick = () => window.cambiaRuoloUtente(uid, 'user');
        } else {
            btnCollabMappe.innerHTML = "<i class='fa-solid fa-map-location-dot'></i> Rendi Collaboratore Mappe"; btnCollabMappe.style.background = "#0d9488"; btnCollabMappe.style.color = "white"; btnCollabMappe.style.border = "none"; btnCollabMappe.onclick = () => window.cambiaRuoloUtente(uid, 'collab-mappe');
        }
    }

    document.getElementById('dettaglio-utente-body').insertAdjacentHTML('beforeend', `
        <button class="btn-modal" style="background:${isVip?'transparent':'gold'}; color:${isVip?'var(--danger)':'black'}; border:1px solid ${isVip?'var(--danger)':'gold'}; margin-top:15px; margin-bottom:5px; display:flex; align-items:center; justify-content:center; gap:6px; width: 100%;" onclick="window.cambiaRuoloUtente('${uid}', '${isVip?'user':'vip'}')"><i class="fa-solid fa-star"></i> ${isVip?'Revoca VIP':'Rendi VIP'}</button>
        <button class="btn-modal" style="background: #ff9800; color: white; margin-top:5px; margin-bottom:5px; display:flex; align-items:center; justify-content:center; gap:6px; width: 100%;" onclick="window.apriEditorAdminUtente('${uid}')"><i class="fa-solid fa-pen"></i> Correggi Dati Utente</button>
    `);
    
    window.apriModal('modal-dettaglio-utente');
};

window.apriEditorAdminUtente = (uid) => {
    const u = window.utentiMap[uid]; if(!u) return;
    document.getElementById('dettaglio-utente-body').innerHTML = `
        <div class="float-wrapper"><input type="text" id="adm-edit-nome" class="input-field" value="${u.nome || ''}"><label style="top:12px; font-size:11px; color:var(--primary); font-weight:700;">Nome</label></div>
        <div class="float-wrapper"><input type="text" id="adm-edit-cognome" class="input-field" value="${u.cognome || ''}"><label style="top:12px; font-size:11px; color:var(--primary); font-weight:700;">Cognome</label></div>
        <div class="float-wrapper"><input type="text" id="adm-edit-matricola" class="input-field" value="${u.matricola || ''}"><label style="top:12px; font-size:11px; color:var(--primary); font-weight:700;">Matricola</label></div>
        <div class="float-wrapper"><input type="text" id="adm-edit-prog" class="input-field" value="${u.progressivo || ''}"><label style="top:12px; font-size:11px; color:var(--primary); font-weight:700;">Omonimia</label></div>
        <div class="float-wrapper"><input type="text" id="adm-edit-tel" class="input-field" value="${u.telefono || ''}"><label style="top:12px; font-size:11px; color:var(--primary); font-weight:700;">Telefono</label></div>
        <button class="btn-modal" style="background: var(--success); color: white;" onclick="window.salvaEditorAdminUtente('${uid}')"><i class="fa-solid fa-floppy-disk"></i> Salva Dati Corretti</button>
    `;
};

window.salvaEditorAdminUtente = async (uid) => {
    if(!confirm("Confermi la modifica dei dati di questo utente?")) return;
    const datiAggiornati = {
        nome: document.getElementById('adm-edit-nome').value.trim(),
        cognome: document.getElementById('adm-edit-cognome').value.trim(),
        matricola: document.getElementById('adm-edit-matricola').value.trim(),
        progressivo: document.getElementById('adm-edit-prog').value.trim(),
        telefono: document.getElementById('adm-edit-tel').value.trim()
    };
    try {
        await setDoc(doc(db, "utenti", uid), datiAggiornati, { merge: true });
        inviaAlServer('PUT', `/api/dati/profilo/${uid}`, datiAggiornati);   // copia sul server, in background
        window.utentiMap[uid] = { ...window.utentiMap[uid], ...datiAggiornati };
        window.apriDettaglioUtente(uid);
        window.renderGestioneAccessi();
    } catch(e) { alert("Errore nel salvataggio su Firebase."); }
};

window.cambiaRuoloUtente = async (uid, nuovoRuolo) => { 
    if(!confirm("Confermi il cambio ruolo?")) return; 
    try { 
        await setDoc(doc(db, "utenti", uid), { ruolo: nuovoRuolo }, { merge: true }); 
        inviaAlServer('PUT', `/api/dati/profilo/${uid}`, { ruolo: nuovoRuolo });   // copia sul server, in background
        window.utentiMap[uid].ruolo = nuovoRuolo; 
        window.chiudiModal('modal-dettaglio-utente'); 
        alert("Ruolo aggiornato!"); 
        window.renderGestioneAccessi();
    } catch(e) { alert("Errore."); } 
};


// ============================================================================
// SISTEMA GESTIONE LAYOUT ADMIN / GITHUB
// ============================================================================
window.injectAdminConfigTools = () => {
    if(!document.getElementById('admin-settings-panel')) {
        const modal = document.querySelector('#settingsModal .modal-content');
        if(modal) {
            modal.insertAdjacentHTML('beforeend', `
            <div id="admin-settings-panel" style="display:none; margin-top:20px; padding-top:15px; border-top:1px solid var(--border-color);">
                <h3 style="font-size:14px; color:var(--danger); margin-bottom:10px;"><i class="fa-solid fa-code"></i> Modalità Sviluppatore</h3>
                <div style="background:var(--surface-hover); padding:10px; border-radius:8px;">
                    <label style="font-size:11px;">GitHub PAT:</label><input type="password" id="gh-pat" class="input-field" style="margin-bottom:5px;">
                    <label style="font-size:11px;">Repo (utente/repo):</label><input type="text" id="dev-gh-repo" class="input-field" style="margin-bottom:10px;">
                    <button class="btn-modal" style="background:var(--success); color:white; padding:6px; font-size:12px;" onclick="window.salvaGHCreds()">Salva Credenziali GH</button>
                    
                    <div style="display:flex; gap:10px; margin-top:15px; justify-content:center;">
                        <button title="Aggiungi Icona" class="btn-modal" style="width:50px; background:#0066cc; color:white; padding:10px; font-size:16px;" onclick="window.apriModalAddApp()"><i class="fa-solid fa-plus"></i></button>
                        <button title="Modifica Icone" class="btn-modal" style="width:50px; background:#6f42c1; color:white; padding:10px; font-size:16px;" onclick="window.apriModalEditListApp()"><i class="fa-solid fa-pen-to-square"></i></button>
                        <button title="Riordina Layout" class="btn-modal" style="width:50px; background:#fd7e14; color:white; padding:10px; font-size:16px;" onclick="window.apriModalReorderApp()"><i class="fa-solid fa-arrows-up-down"></i></button>
                    </div>
                </div>
            </div>`);
            
            document.body.insertAdjacentHTML('beforeend', `
            <div id="modal-add-app" class="modal-overlay" onclick="window.chiudiSuSfondo(event, 'modal-add-app')">
                <div class="modal-content">
                    <h2 id="modal-app-title">Aggiungi Icona</h2>
                    <input type="hidden" id="edit-original-id">
                    <input type="text" id="add-id" class="input-field" placeholder="ID univoco (es. mappa)" style="margin-bottom:10px;">
                    <input type="text" id="add-label" class="input-field" placeholder="Nome App" style="margin-bottom:10px;">
                    <input type="text" id="add-icon" class="input-field" placeholder="Classe FontAwesome (es. fa-solid fa-map)" style="margin-bottom:10px;">
                    
                    <div style="display:flex; gap:5px; margin-bottom:5px;">
                        <input type="color" id="add-color" value="#0066cc" style="flex:1; height:40px; border:none;">
                        <input type="text" id="add-color-hex" class="input-field" value="#0066cc" style="flex:2; text-align:center;" oninput="document.getElementById('add-color').value=this.value">
                    </div>
                    <div style="font-size:11px; color:var(--text-muted); margin-bottom:10px;">Accesso rapido colori: 
                        <span onclick="window.impostaColorePreset('#28a745')" style="background:#28a745; width:15px; height:15px; display:inline-block; border-radius:50%; cursor:pointer; margin-left:4px;"></span>
                        <span onclick="window.impostaColorePreset('#0066cc')" style="background:#0066cc; width:15px; height:15px; display:inline-block; border-radius:50%; cursor:pointer; margin-left:4px;"></span>
                        <span onclick="window.impostaColorePreset('#6f42c1')" style="background:#6f42c1; width:15px; height:15px; display:inline-block; border-radius:50%; cursor:pointer; margin-left:4px;"></span>
                        <span onclick="window.impostaColorePreset('#fd7e14')" style="background:#fd7e14; width:15px; height:15px; display:inline-block; border-radius:50%; cursor:pointer; margin-left:4px;"></span>
                        <span onclick="window.impostaColorePreset('#e83e8c')" style="background:#e83e8c; width:15px; height:15px; display:inline-block; border-radius:50%; cursor:pointer; margin-left:4px;"></span>
                        <span onclick="window.impostaColorePreset('#dc3545')" style="background:#dc3545; width:15px; height:15px; display:inline-block; border-radius:50%; cursor:pointer; margin-left:4px;"></span>
                    </div>

                    <select id="add-type" class="input-field" style="margin-bottom:10px;" onchange="document.getElementById('add-module-opts').style.display = this.value==='module'?'block':'none'">
                        <option value="link">Link Esterno / URL</option>
                        <option value="onclick">Funzione personalizzata (JS)</option>
                        <option value="module">Modulo Interno Dinamico</option>
                    </select>
                    
                    <input type="text" id="add-link-val" class="input-field" placeholder="URL o stringa JS o Nome Modulo" style="margin-bottom:10px;">

                    <div id="add-module-opts" style="display:none; margin-bottom:10px;">
                        <label><input type="checkbox" id="add-split"> Diviso in modulo.js e ui_modulo.js?</label>
                    </div>

                    <div style="background:var(--surface-hover); padding:10px; border-radius:8px; margin-bottom:15px;">
                        <label style="font-size:12px; font-weight:700; display:block; margin-bottom:5px;">Visibilità:</label>
                        <label style="display:block; font-size:13px; margin-bottom:4px;"><input type="checkbox" class="chk-cond" value="admin"> Solo Admin</label>
                        <label style="display:block; font-size:13px; margin-bottom:4px;"><input type="checkbox" class="chk-cond" value="vip"> VIP</label>
                        <label style="display:block; font-size:13px; margin-bottom:4px;"><input type="checkbox" class="chk-cond" value="collab"> Collaboratori</label>
                        <label style="display:block; font-size:13px;"><input type="checkbox" class="chk-cond" value="tutti"> Tutti (Pubblica)</label>
                    </div>

                    <div style="background:var(--surface-hover); padding:10px; border-radius:8px; margin-bottom:15px;">
                        <label style="font-size:12px; font-weight:700; display:block; margin-bottom:5px;">Nascondi comunque a (es. per evitare doppioni tra versione lite e completa):</label>
                        <label style="display:block; font-size:13px; margin-bottom:4px;"><input type="checkbox" class="chk-excl" value="vip"> Nascondi ai VIP</label>
                        <label style="display:block; font-size:13px; margin-bottom:4px;"><input type="checkbox" class="chk-excl" value="collab"> Nascondi ai Collaboratori</label>
                        <label style="display:block; font-size:13px;"><input type="checkbox" class="chk-excl" value="admin"> Nascondi agli Admin</label>
                    </div>


                    <button class="btn-modal" style="background:var(--success); color:white;" onclick="window.salvaAppConfig()"><i class="fa-solid fa-cloud-arrow-up"></i> Salva su GitHub</button>
                </div>
            </div>

            <div id="modal-edit-list" class="modal-overlay" onclick="window.chiudiSuSfondo(event, 'modal-edit-list')">
                <div class="modal-content">
                    <h2>Modifica / Elimina Icone</h2>
                    <div id="edit-list-container" style="max-height:60vh; overflow-y:auto; margin-bottom:20px;"></div>
                </div>
            </div>
            
            <div id="modal-reorder-app" class="modal-overlay" onclick="window.chiudiSuSfondo(event, 'modal-reorder-app')">
                <div class="modal-content">
                    <h2>Riordina Layout</h2>
                    <div id="reorder-list" style="max-height:60vh; overflow-y:auto; margin-bottom:20px;"></div>
                    <button class="btn-modal" style="background:var(--success); color:white;" onclick="window.salvaRiordinoGitHub()"><i class="fa-solid fa-cloud-arrow-up"></i> Salva Layout su GitHub</button>
                </div>
            </div>
            
            <div id="modal-sposta-cartella" class="modal-overlay" onclick="window.chiudiSuSfondo(event, 'modal-sposta-cartella')">
                <div class="modal-content">
                    <h2 style="margin-top: 0; color: var(--primary);">Sposta in Raccolta</h2>
                    <input type="hidden" id="sposta-app-id">
                    <label style="font-size:12px; font-weight:700; color:var(--text-muted); display:block; margin-bottom:8px;">Seleziona posizione:</label>
                    <select id="sposta-folder-select" class="input-field" style="margin-bottom:10px;" onchange="if(this.value==='new') document.getElementById('sposta-new-folder').style.display='block'; else document.getElementById('sposta-new-folder').style.display='none';">
                    </select>
                    <input type="text" id="sposta-new-folder" class="input-field" placeholder="Nome nuova raccolta" style="display:none; margin-bottom:10px;">
                    
                    <button class="btn-modal" style="background:var(--success); color:white;" onclick="window.salvaSpostamentoCartella()"><i class="fa-solid fa-check"></i> Conferma Spostamento</button>
                </div>
            </div>`);
        }
    }
    document.getElementById('gh-pat').value = localStorage.getItem('gh_pat') || '';
    document.getElementById('dev-gh-repo').value = localStorage.getItem('gh_repo') || '';
    document.getElementById('admin-settings-panel').style.display = 'block';
};

window.salvaGHCreds = () => {
    localStorage.setItem('gh_pat', document.getElementById('gh-pat').value);
    localStorage.setItem('gh_repo', document.getElementById('dev-gh-repo').value);
    alert("Credenziali salvate in locale.");
};

window.pushToGitHub = async (dataArray) => {
    const pat = localStorage.getItem('gh_pat'); const repo = localStorage.getItem('gh_repo');
    if(!pat || !repo) { alert("Inserisci prima PAT e Repo nelle impostazioni."); return false; }
    
    const url = `https://api.github.com/repos/${repo}/contents/assets/apps.json`;
    let sha = null;
    try {
        const r = await fetch(url, { headers: { "Authorization": `token ${pat}` } });
        if(r.ok) { const d = await r.json(); sha = d.sha; }
    } catch(e) {}

    const content = btoa(unescape(encodeURIComponent(JSON.stringify(dataArray, null, 4))));
    const body = { message: "Update apps.json via App Admin", content: content, branch: "main" };
    if(sha) body.sha = sha;

    try {
        const p = await fetch(url, { method: "PUT", headers: { "Authorization": `token ${pat}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
        if(p.ok) { alert("Salvataggio completato! Riavvia l'app per vedere i cambiamenti."); return true; }
        else { alert("Errore durante il caricamento su GitHub."); return false; }
    } catch(e) { alert("Errore di rete."); return false; }
};

window.impostaColorePreset = (hex) => {
    document.getElementById('add-color').value = hex;
    document.getElementById('add-color-hex').value = hex;
};

window.apriModalAddApp = () => {
    document.getElementById('modal-app-title').innerText = "Aggiungi Icona";
    document.getElementById('edit-original-id').value = "";
    document.getElementById('add-id').value = "";
    document.getElementById('add-label').value = "";
    document.getElementById('add-icon').value = "";
    document.getElementById('add-color').value = "#0066cc";
    document.getElementById('add-color-hex').value = "#0066cc";
    document.getElementById('add-type').value = "link";
    document.getElementById('add-link-val').value = "";
    document.getElementById('add-split').checked = false;
    document.querySelectorAll('.chk-cond').forEach(c => c.checked = false);
    document.querySelectorAll('.chk-excl').forEach(c => c.checked = false);
    document.getElementById('add-module-opts').style.display = 'none';
    window.apriModal('modal-add-app');
};

window.apriModalEditApp = (appId) => {
    const app = window.DYNAMIC_APPS.find(a => a.id === appId);
    if(!app) return;
    document.getElementById('modal-app-title').innerText = "Modifica Icona";
    document.getElementById('edit-original-id').value = app.id;
    document.getElementById('add-id').value = app.id;
    document.getElementById('add-label').value = app.label;
    document.getElementById('add-icon').value = app.icon || '';
    const col = app.defaultColor || '#0066cc';
    document.getElementById('add-color').value = col;
    document.getElementById('add-color-hex').value = col;
    
    if(app.href) { document.getElementById('add-type').value = 'link'; document.getElementById('add-link-val').value = app.href; }
    else if(app.onclick) { document.getElementById('add-type').value = 'onclick'; document.getElementById('add-link-val').value = app.onclick; }
    else if(app.isModule) { document.getElementById('add-type').value = 'module'; document.getElementById('add-link-val').value = app.moduleName; document.getElementById('add-split').checked = !!app.splitModule; }
    
    document.getElementById('add-module-opts').style.display = (app.isModule?'block':'none');
    
    const conds = app.conditions || [app.condition].filter(Boolean);
    document.querySelectorAll('.chk-cond').forEach(c => { c.checked = conds.includes(c.value); });
    
    const excls = app.excludeConditions || [];
    document.querySelectorAll('.chk-excl').forEach(c => { c.checked = excls.includes(c.value); });
    
    window.chiudiModal('modal-edit-list');
    window.apriModal('modal-add-app');
};

window.apriModalEditListApp = () => {
    const cont = document.getElementById('edit-list-container');
    cont.innerHTML = window.DYNAMIC_APPS.map((a, i) => `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:10px; background:var(--surface-hover); border-radius:8px; margin-bottom:5px;">
            <span><i class="${a.icon}" style="color:${a.defaultColor}; margin-right:10px;"></i> ${a.label}</span>
            <div style="display:flex; gap:5px;">
                <button class="btn-modal" style="background:#0066cc; color:white; padding:5px 10px; font-size:12px;" onclick="window.apriModalEditApp('${a.id}')"><i class="fa-solid fa-pen"></i></button>
                <button class="btn-modal" style="background:var(--danger); color:white; padding:5px 10px; font-size:12px;" onclick="window.eliminaApp('${a.id}')"><i class="fa-solid fa-trash"></i></button>
            </div>
        </div>
    `).join('');
    window.apriModal('modal-edit-list');
};

window.eliminaApp = async (appId) => {
    if(!confirm("Confermi l'eliminazione di questa icona?")) return;
    let currentApps = [...window.DYNAMIC_APPS].filter(a => a.id !== appId);
    if(await window.pushToGitHub(currentApps)) window.chiudiModal('modal-edit-list');
};

window.salvaAppConfig = async () => {
    const originalId = document.getElementById('edit-original-id').value;
    const id = document.getElementById('add-id').value.trim();
    if(!id) return alert("Inserisci un ID univoco.");
    
    const checkedConds = Array.from(document.querySelectorAll('.chk-cond:checked')).map(c => c.value);
    const checkedExcl = Array.from(document.querySelectorAll('.chk-excl:checked')).map(c => c.value);
    
    let appObj = {
        id: id,
        label: document.getElementById('add-label').value,
        icon: document.getElementById('add-icon').value,
        defaultColor: document.getElementById('add-color').value,
        conditions: checkedConds,
        excludeConditions: checkedExcl
    };
    
    const type = document.getElementById('add-type').value;
    const val = document.getElementById('add-link-val').value;
    if(type === 'link') appObj.href = val;
    else if(type === 'onclick') appObj.onclick = val;
    else if(type === 'module') {
        appObj.isModule = true;
        appObj.moduleId = id;
        appObj.moduleName = val;
        appObj.splitModule = document.getElementById('add-split').checked;
    }
    
    let currentApps = [...window.DYNAMIC_APPS];
    if(originalId) {
        const idx = currentApps.findIndex(a => a.id === originalId);
        if(idx !== -1) {
            if (currentApps[idx].folder) appObj.folder = currentApps[idx].folder;
            currentApps[idx] = appObj;
        } else currentApps.push(appObj);
    } else {
        currentApps.push(appObj);
    }
    
    if(await window.pushToGitHub(currentApps)) window.chiudiModal('modal-add-app');
};

window.apriModalReorderApp = () => {
    const cont = document.getElementById('reorder-list');
    cont.innerHTML = window.DYNAMIC_APPS.map((a, i) => `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:10px; background:var(--surface-hover); border-radius:8px; margin-bottom:5px;">
            <span style="display:flex; align-items:center; flex-wrap:wrap; gap:8px;">
                <i class="${a.icon}" style="color:${a.defaultColor};"></i> 
                ${a.label}
                ${a.folder ? `<span style="font-size:10px; background:var(--primary); color:white; padding:2px 6px; border-radius:10px;"><i class="fa-solid fa-folder"></i> ${a.folder}</span>` : ''}
            </span>
            <div style="display:flex; gap:5px;">
                <button class="btn-modal" style="background:#17a2b8; color:white; padding:5px 10px; font-size:12px; margin:0; width:auto;" onclick="window.apriSpostaInCartella('${a.id}')" title="Gestisci Raccolta"><i class="fa-solid fa-folder-open"></i></button>
                <button onclick="window.spostaApp(${i}, -1)" style="padding:5px 10px; border-radius:4px; background:var(--surface); border:1px solid gray;">▲</button>
                <button onclick="window.spostaApp(${i}, 1)" style="padding:5px 10px; border-radius:4px; background:var(--surface); border:1px solid gray;">▼</button>
            </div>
        </div>
    `).join('');
    window.apriModal('modal-reorder-app');
};

window.spostaApp = (index, dir) => {
    if(index + dir < 0 || index + dir >= window.DYNAMIC_APPS.length) return;
    let temp = window.DYNAMIC_APPS[index];
    window.DYNAMIC_APPS[index] = window.DYNAMIC_APPS[index+dir];
    window.DYNAMIC_APPS[index+dir] = temp;
    window.apriModalReorderApp();
};

window.salvaRiordinoGitHub = async () => { if(await window.pushToGitHub(window.DYNAMIC_APPS)) window.chiudiModal('modal-reorder-app'); };

// ============================================================================
// GESTIONE SICUREZZA ACCOUNT
// ============================================================================
window.eliminaAccount = async () => {
    const user = auth.currentUser;
    if (!user) return;

    const conferma = confirm("ATTENZIONE: Questa azione è IRREVERSIBILE. Tutti i tuoi dati e il tuo account verranno eliminati definitivamente. Sei sicuro di voler procedere?");
    if (!conferma) return;

    const confermaDefinitiva = confirm("Sei veramente sicuro? Cliccando OK il tuo account verrà distrutto in modo permanente.");
    if (!confermaDefinitiva) return;

    try {
        // 1. Elimina il profilo da Firestore (con copia di sicurezza)
        const refUtente = doc(db, "utenti", user.uid);
        let backupProfilo = null;
        try { backupProfilo = (await getDoc(refUtente)).data() || null; } catch (e) {}
        await deleteDoc(refUtente);
        
        // 2. Elimina l'utente da Firebase Authentication
        try { await deleteUser(user); }
        catch (e) {
            // Se l'eliminazione dell'account fallisce (es. login non recente) il profilo viene ripristinato,
            // altrimenti resterebbe un account senza dati
            if (backupProfilo) { try { await setDoc(refUtente, backupProfilo); } catch (e2) {} }
            throw e;
        }
        
        alert("Account eliminato con successo. Arrivederci.");
        window.location.reload();
    } catch (error) {
        console.error("Errore durante l'eliminazione dell'account:", error);
        // Firebase richiede un login recente per operazioni sensibili come l'eliminazione dell'account
        if (error.code === 'auth/requires-recent-login') {
            alert("Per motivi di sicurezza, devi effettuare nuovamente l'accesso prima di poter eliminare il tuo account. Effettua il logout, accedi di nuovo e riprova.");
        } else {
            alert("Si è verificato un errore durante l'eliminazione dell'account: " + error.message);
        }
    }
};

// ============================================================================
 // CAMBIO EMAIL ACCOUNT (Firebase Authentication)
 // La nuova email viene applicata solo dopo la verifica del link inviato da Firebase.
 // ============================================================================
window.apriCambioEmail = () => {
    const user = auth.currentUser;
    if (!user) { alert("Devi effettuare l'accesso per modificare l'email."); return; }

    const providerIds = (user.providerData || []).map(p => p.providerId);
    const usaPassword = providerIds.includes("password");
    const usaGoogle = providerIds.includes("google.com");

    document.getElementById("changeEmailCurrent").value = user.email || "";
    document.getElementById("changeEmailNew").value = "";
    document.getElementById("changeEmailPassword").value = "";
    document.getElementById("changeEmailPasswordWrap").style.display = usaPassword ? "block" : "none";
    document.getElementById("changeEmailGoogleInfo").style.display = (!usaPassword && usaGoogle) ? "block" : "none";

    if (!usaPassword && !usaGoogle) {
        alert("Il metodo di accesso di questo account non è gestito automaticamente per la riconferma. Contatta l'amministratore.");
        return;
    }
    window.apriModal("changeEmailModal");
};

window.confermaCambioEmail = async () => {
    const user = auth.currentUser;
    if (!user) { alert("Sessione non valida. Effettua nuovamente l'accesso."); return; }

    const nuovoIndirizzo = document.getElementById("changeEmailNew").value.trim();
    const password = document.getElementById("changeEmailPassword").value;
    const providerIds = (user.providerData || []).map(p => p.providerId);
    const usaPassword = providerIds.includes("password");
    const usaGoogle = providerIds.includes("google.com");
    const pulsante = document.getElementById("changeEmailSubmit");

    if (!nuovoIndirizzo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nuovoIndirizzo)) {
        alert("Inserisci un indirizzo email valido."); return;
    }
    if (nuovoIndirizzo.toLowerCase() === (user.email || "").toLowerCase()) {
        alert("Il nuovo indirizzo coincide con quello attuale."); return;
    }
    if (usaPassword && !password) {
        alert("Inserisci la password attuale per confermare la tua identità."); return;
    }

    pulsante.disabled = true;
    pulsante.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Invio in corso...';
    try {
        // Firebase richiede una riautenticazione recente per modificare l'email.
        if (usaPassword) {
            const credenziale = EmailAuthProvider.credential(user.email, password);
            await reauthenticateWithCredential(user, credenziale);
        } else if (usaGoogle) {
            await reauthenticateWithPopup(user, provider);
        }

        await verifyBeforeUpdateEmail(user, nuovoIndirizzo, {
            url: window.location.origin + window.location.pathname,
            handleCodeInApp: false
        });

        window.chiudiModal("changeEmailModal");
        alert("Email di verifica inviata a " + nuovoIndirizzo + ". Apri il messaggio ricevuto e conferma il nuovo indirizzo. L'account continuerà a usare l'email attuale fino alla verifica.");
    } catch (error) {
        console.error("Errore durante il cambio email:", error);
        const messaggi = {
            "auth/invalid-email": "L'indirizzo email inserito non è valido.",
            "auth/email-already-in-use": "Questo indirizzo email è già associato a un altro account.",
            "auth/weak-password": "La password inserita non è valida.",
            "auth/wrong-password": "La password attuale non è corretta.",
            "auth/invalid-credential": "Le credenziali inserite non sono corrette.",
            "auth/requires-recent-login": "Per sicurezza, accedi nuovamente e riprova.",
            "auth/too-many-requests": "Troppi tentativi. Attendi qualche minuto e riprova.",
            "auth/popup-closed-by-user": "La finestra di accesso Google è stata chiusa prima della conferma.",
            "auth/unauthorized-continue-uri": "Dominio non autorizzato nelle impostazioni Firebase Authentication."
        };
        alert(messaggi[error.code] || ("Impossibile avviare il cambio email: " + (error.message || "errore sconosciuto")));
    } finally {
        pulsante.disabled = false;
        pulsante.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Invia verifica';
    }
};

window.resetPasswordUtenteAutenticato = async () => {
    const user = auth.currentUser;
    
    if (!user || !user.email) {
        alert("Errore: Impossibile trovare un'email associata a questo account.");
        return;
    }

    const conferma = confirm(`Vuoi ricevere un'email all'indirizzo ${user.email} per reimpostare la tua password?`);
    if (!conferma) return;

    try {
        await sendPasswordResetEmail(auth, user.email);
        alert(`Email inviata con successo a ${user.email}. Controlla la tua casella di posta (anche nella cartella Spam) e segui il link per cambiare password.`);
    } catch (error) {
        console.error("Errore durante l'invio dell'email di reset:", error);
        alert("Si è verificato un errore durante l'invio dell'email: " + error.message);
    }
};



// ============================================================================
// SCHERMO SEMPRE ACCESO (Wake Lock) - GPS e BateoLive
// Si attiva da solo quando uno dei 2 modali è visibile e si rilascia alla chiusura,
// qualunque sia il pulsante usato per chiuderlo (nessuna modifica ai moduli).
// ============================================================================
const WakeLockModuli = {
    modaliIds: ['modal-gps-main', 'modal-bateolive-main'],
    sentinel: null,
    inRichiesta: false,
    osservati: new Set(),

    inUso() {
        return this.modaliIds.some(id => {
            const el = document.getElementById(id);
            return !!el && getComputedStyle(el).display !== 'none';
        });
    },

    async sync() {
        if (!('wakeLock' in navigator)) return;

        if (this.inUso()) {
            if (this.sentinel || this.inRichiesta || document.visibilityState !== 'visible') return;
            this.inRichiesta = true;
            try {
                const lock = await navigator.wakeLock.request('screen');
                lock.addEventListener('release', () => { if (this.sentinel === lock) this.sentinel = null; });
                this.sentinel = lock;
                // il modale potrebbe essere stato chiuso mentre aspettavamo
                if (!this.inUso()) await this.rilascia();
            } catch (e) {
                console.warn('Wake Lock non disponibile:', e);
            } finally {
                this.inRichiesta = false;
            }
        } else {
            await this.rilascia();
        }
    },

    async rilascia() {
        const lock = this.sentinel;
        this.sentinel = null;
        if (lock) { try { await lock.release(); } catch (e) {} }
    },

    osserva() {
        this.modaliIds.forEach(id => {
            const el = document.getElementById(id);
            if (!el || this.osservati.has(id)) return;
            this.osservati.add(id);
            new MutationObserver(() => this.sync()).observe(el, { attributes: true, attributeFilter: ['style'] });
        });
        this.sync();
    },

    init() {
        // i modali vengono creati al primo avvio del modulo (lazy-load): li agganciamo appena compaiono nel body
        this.osserva();
        const bodyObs = new MutationObserver(() => {
            this.osserva();
            if (this.osservati.size === this.modaliIds.length) bodyObs.disconnect();
        });
        bodyObs.observe(document.body, { childList: true });

        // il browser rilascia il lock quando la pagina va in background: lo richiediamo al ritorno
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') this.sync();
        });
    }
};
WakeLockModuli.init();

// ============================================================================
// CONTROLLO PROFILO OBBLIGATORIO (Nome, Cognome, Matricola)
// ============================================================================
// La matricola è un numero di 4 cifre (si conserva come testo, per non perdere gli zeri iniziali).
// Regola: la finestra dei dati obbligatori compare SOLO se la lettura dal server
// è riuscita E mancano davvero dei campi. Se il server non è raggiungibile
// (rete debole, PWA appena risvegliata, offline) non si chiede nulla.
const profiloCompleto = (d) => !!(d && String(d.nome || '').trim() && String(d.cognome || '').trim() && /^\d{4}$/.test(String(d.matricola ?? '').trim()));
window.profiloCompleto = profiloCompleto;

async function caricaProfiloDalServer(uid) {
    for (let i = 1; i <= 3; i++) {
        try { return await getDocFromServer(doc(db, "utenti", uid)); }
        catch (e) { await new Promise(r => setTimeout(r, 1000 * i)); }
    }
    return null; // irraggiungibile ≠ profilo incompleto
}

window.apriDatiObbligatori = (dati = {}) => {
    const set = (id, v) => { const el = document.getElementById(id); if (el && !el.value) el.value = v || ''; };
    set('obbl-nome', dati.nome); set('obbl-cognome', dati.cognome);
    set('obbl-matricola', dati.matricola); set('obbl-prog', dati.progressivo);
    window.apriModal('modal-dati-obbligatori');
};

// Restituisce i dati letti dal server, oppure null se non raggiungibile.
// Apre la finestra obbligatoria solo se il profilo è davvero incompleto.
window.verificaProfilo = async (user) => {
    const snap = await caricaProfiloDalServer(user.uid);
    if (!snap) return null;
    const dati = snap.exists() ? snap.data() : {};
    // Durante la registrazione il profilo viene scritto subito dopo la creazione dell'account
    if (!window.profiloInRegistrazione && !profiloCompleto(dati)) window.apriDatiObbligatori(dati);
    return dati;
};

// ============================================================================
// SERVICE WORKER E INSTALLAZIONE APP (PWA)
// ============================================================================
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
            .then(registration => {
                console.log('[Service Worker] Registrato con successo.');
                registration.update(); // controlla in background se c'è una versione aggiornata di sw.js
            })
            .catch(error => console.error('[Service Worker] Errore di registrazione:', error));
    });
}

// Tasto "Installa" nell'header: compare solo se il browser lo permette e l'app non è già installata
const InstallaApp = {
    evento: null,

    installata() {
        return window.matchMedia('(display-mode: standalone)').matches
            || window.matchMedia('(display-mode: fullscreen)').matches
            || window.navigator.standalone === true;
    },

    aggiorna() {
        const btn = document.getElementById('install-btn');
        if (btn) btn.classList.toggle('visibile', !!this.evento && !this.installata());
    },

    init() {
        this.evento = window.__installPrompt || null; // evento già arrivato prima del caricamento dei moduli
        window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); this.evento = e; this.aggiorna(); });
        window.addEventListener('appinstalled', () => { this.evento = null; this.aggiorna(); });

        const btn = document.getElementById('install-btn');
        if (btn) btn.addEventListener('click', async () => {
            const e = this.evento;
            if (!e) return;
            this.evento = null; // l'evento si può usare una volta sola
            this.aggiorna();
            try { await e.prompt(); await e.userChoice; } catch (err) { console.warn('Installazione non completata:', err); }
        });
        this.aggiorna();
    }
};
InstallaApp.init();

// ============================================================================
// AUTH E START
// ============================================================================
onAuthStateChanged(auth, async (user) => {
    const vLoad = document.getElementById('view-loading'); const vGuest = document.getElementById('view-guest'); const vApp = document.getElementById('view-app');
    
    if (user) {
        vLoad.style.display = 'none'; vGuest.style.display = 'none'; vApp.style.display = 'flex';
        document.getElementById('btnOpenLogin').style.display = 'none'; 
        document.getElementById('btnOpenProfile').style.display = 'flex';

        const cacheKey = `userDataCache_haze_${user.uid}`;
        try { localStorage.removeItem('userDataCache_haze'); } catch(e) {} // vecchia cache condivisa tra account
        let cachedData = {}; try { cachedData = JSON.parse(localStorage.getItem(cacheKey)) || {}; } catch(e) {}
        
        globalIsAdmin = (user.uid === ADMIN_UID); 
        globalIsCollab = cachedData.ruolo === 'collaborator';
        globalIsVip = cachedData.ruolo === 'vip';
        
        if(globalIsAdmin) { 
            const admBadge = document.getElementById('adminBadge');
            if (admBadge) admBadge.style.display = 'block'; 
            
            const menuAdm = document.getElementById('menu-admin');
            if (menuAdm) menuAdm.style.display = 'flex'; 
            
            window.injectAdminConfigTools();
        }

        window.LayoutEngine.init();

        try {
            const dati = await window.verificaProfilo(user); // null se il server non è raggiungibile
            let safeData = { ...cachedData, ...(dati || {}), ...(window.profiloInRegistrazione || {}) };
            window.currentUserData = safeData; 
            window.dispatchEvent(new CustomEvent('utility-profilo', { detail: safeData }));
            if (window.LayoutEngine?.caricaPreferenzeUtente) window.LayoutEngine.caricaPreferenzeUtente(safeData.preferenze_layout);
            globalIsCollab = safeData.ruolo === 'collaborator';
            globalIsVip = safeData.ruolo === 'vip';

            localStorage.setItem(cacheKey, JSON.stringify(safeData));

            const oggiLog = new Date();
            const formatterDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' });
            const oggiLogStr = formatterDate.format(oggiLog);

            const profiloOk = !window.profiloInRegistrazione && profiloCompleto(safeData);
            if (profiloOk && (safeData.last_app_access !== oggiLogStr || !safeData.email)) {
                setDoc(doc(db, "utenti", user.uid), { last_app_access: oggiLogStr, last_access_full: oggiLog.toISOString(), email: user.email }, { merge: true }).catch(() => {});
            }

            if (profiloOk) sincronizzaProfiloSulServer(safeData);   // copia sul server, in background
            if (profiloOk && window.inizializzaNotificheSeNativa) window.inizializzaNotificheSeNativa(safeData);
            if (profiloOk && window.mostraPromoNotificheMessenger) window.mostraPromoNotificheMessenger(safeData);
        } catch(e) {}
    } else { 
        window.currentUserData = {}; window.dispatchEvent(new CustomEvent('utility-profilo', { detail: null }));
        vLoad.style.display = 'none'; window.LayoutEngine.init(); vGuest.style.display = 'flex'; vApp.style.display = 'none';
    }
});

// ============================================================================
// GESTIONE RACCOLTE (CARTELLE)
// ============================================================================
window.apriSpostaInCartella = (appId) => {
    const app = window.DYNAMIC_APPS.find(a => a.id === appId);
    if(!app) return;
    document.getElementById('sposta-app-id').value = appId;
    
    const folders = [...new Set(window.DYNAMIC_APPS.map(a => a.folder).filter(Boolean))];
    const select = document.getElementById('sposta-folder-select');
    select.innerHTML = '<option value="">Main (Pagina Principale)</option>';
    folders.forEach(f => {
        select.insertAdjacentHTML('beforeend', `<option value="${f}">${f}</option>`);
    });
    select.insertAdjacentHTML('beforeend', '<option value="new">+ Nuova Raccolta al momento...</option>');
    
    select.value = (app.folder && folders.includes(app.folder)) ? app.folder : "";
    document.getElementById('sposta-new-folder').style.display = 'none';
    document.getElementById('sposta-new-folder').value = '';
    
    window.apriModal('modal-sposta-cartella');
};

window.salvaSpostamentoCartella = async () => {
    const appId = document.getElementById('sposta-app-id').value;
    let folder = document.getElementById('sposta-folder-select').value;
    
    if (folder === 'new') {
        folder = document.getElementById('sposta-new-folder').value.trim();
        if (!folder) return alert("Inserisci il nome della nuova raccolta.");
    }
    
    const appIndex = window.DYNAMIC_APPS.findIndex(a => a.id === appId);
    if (appIndex > -1) {
        if (folder === "") delete window.DYNAMIC_APPS[appIndex].folder;
        else window.DYNAMIC_APPS[appIndex].folder = folder;
        
        if(await window.pushToGitHub(window.DYNAMIC_APPS)) {
            window.chiudiModal('modal-sposta-cartella');
            window.apriModalReorderApp();
            window.LayoutEngine.render();
        }
    }
};


window.apriCartella = (folderName) => {
    document.getElementById('folder-modal-title').innerText = folderName;
    const container = document.getElementById('folder-app-container');
    container.innerHTML = '';

    const apps = window.DYNAMIC_APPS.filter(a => a.folder === folderName);
    apps.forEach((app, index) => {
        if (window.LayoutEngine?.prefs?.showDashboard && app.id === "dashboard") return;
        const cond = app.conditions || [app.condition].filter(Boolean);
        const excl = app.excludeConditions || [];
        const isExcluded = (excl.includes('admin') && globalIsAdmin) ||
                          (!globalIsAdmin && (
                          (excl.includes('vip') && globalIsVip) ||
                          (excl.includes('collab') && globalIsCollab)));
        const isVisible = !isExcluded && (
                          (globalIsAdmin) || (!cond || cond.length === 0) || 
                          (cond.includes('vip') && (globalIsVip || globalIsCollab)) || 
                          (cond.includes('collab') && globalIsCollab) || 
                          (cond.includes('tutti')));

        if(!isVisible) return;

        const finalColor = app.defaultColor || "#0066cc";
        const btn = document.createElement('div');
        btn.className = 'app-btn';
        btn.dataset.id = app.id;
        btn.style.animationDelay = `${index * 0.04}s`;
        btn.style.cursor = 'pointer';
        btn.innerHTML = `
            <div class="app-icon" style="background-color: ${finalColor}; position: relative;">
                <i class="${app.icon || 'fa-solid fa-link'}"></i>
                <div class="app-notif-badge" data-badge-appid="${app.id}" style="display:none; position:absolute; top:-4px; right:-4px; background:#e53935; color:#fff; font-size:10px; font-weight:800; min-width:18px; height:18px; line-height:18px; padding:0 4px; border-radius:9px; text-align:center; box-shadow:0 0 0 2px var(--surface);"></div>
            </div>
            <div class="app-label" style="font-size: 13px;">${app.label.replace(/\n/g, '<br>')}</div>
        `;
        btn.onclick = () => { window.chiudiModal('modal-folder-view'); window.eseguiAzioneApp(app.id); };
        container.appendChild(btn);
    });
    window.apriModal('modal-folder-view');
    window.sincronizzaBadgeDOM();
};

// Assistente Uty: barra sotto la dashboard e chat
import('./assistente.js').then((m) => m.avviaAssistente(BACKEND_URL)).catch((e) => console.error('Assistente non avviato:', e));
