import { doc, setDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// ==========================================================================================
// MODULO BUONI PASTO (unione di ui_buoni_pasto.js + buoni_pasto.js)
// - initUIBuoniPasto(): inietta l HTML delle modali (una sola volta)
// - avviaMotoreBuoniPasto(db, auth): logica (funzioni esposte su window)
// ==========================================================================================

// ==========================================
// PARTE UI (ex ui_buoni_pasto.js)
// ==========================================
const buoniPastoHTML = `
    <!-- MODALE BUONI PASTO -->
    <div id="modal-buoni-main" class="modal-overlay" onclick="window.chiudiSuSfondo(event, 'modal-buoni-main')">
        <div class="modal-content" style="max-width: 440px; height: 85vh; display: flex; flex-direction: column; padding: 20px;">
            <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 20px; top: 20px; font-size: 24px; cursor: pointer; color: var(--text-muted); transition: 0.2s;" onmouseover="this.style.color='var(--danger)'" onmouseout="this.style.color='var(--text-muted)'" onclick="window.chiudiModal('modal-buoni-main')"></i>
            
            <h3 style="margin-top: 0; color: var(--primary); font-weight: 800; border-bottom: 1px solid var(--border-color); padding-bottom: 15px; display:flex; align-items:center; gap:10px;">
                <i class="fa-solid fa-utensils"></i> Buoni Pasto
            </h3>

            <div style="flex: 1; overflow-y: auto; padding-right: 5px; display: flex; flex-direction: column; width: 100%;">
                
                <div class="bp-counter-container animate-pop">
                    <button class="bp-btn-counter" onclick="window.modificaBuoniBP(-1)"><i class="fa-solid fa-minus"></i></button>
                    <div class="bp-count-display" id="bp-buoni-count">0</div>
                    <button class="bp-btn-counter" onclick="window.modificaBuoniBP(1)"><i class="fa-solid fa-plus"></i></button>
                </div>

                <div class="bp-quick-actions animate-pop">
                    <button class="bp-btn-quick" id="bp-btn-quick-1" onclick="window.modificaBuoniBP(-2)">-2</button>
                    <button class="bp-btn-quick" id="bp-btn-quick-2" onclick="window.modificaBuoniBP(-5)">-5</button>
                    <button class="bp-btn-quick" id="bp-btn-quick-3" onclick="window.modificaBuoniBP(-10)">-10</button>
                    <button class="settings-btn" style="position: absolute; right: 10px; background: none; border: none; font-size: 24px; cursor: pointer; color: var(--text-muted); transition: transform 0.2s, color 0.2s;" onmouseover="this.style.color='var(--primary)'" onmouseout="this.style.color='var(--text-muted)'" onclick="window.apriImpostazioniBP()"><i class="fa-solid fa-gear"></i></button>
                </div>

                <div class="bp-integration-box animate-pop">
                    <div style="text-align: left; flex-grow: 1;">
                        <div style="font-weight: 700; color: var(--text-main); font-size: 16px; display:flex; align-items:center; gap:8px;"><i class="fa-solid fa-bolt" style="color:var(--warning);"></i> Calcolo Automatico</div>
                        <div style="font-size: 13px; color: var(--text-muted); margin-top: 6px;">Sincronizza con il Calendario</div>
                    </div>
                    <label class="bp-switch">
                        <input type="checkbox" id="bp-toggleInt" onchange="window.gestisciToggleIntegrazioneBP()">
                        <span class="bp-slider"></span>
                    </label>
                </div>

                <div style="padding: 16px; background-color: var(--surface-hover); border-left: 4px solid var(--primary); border-radius: var(--radius-md); color: var(--text-main); font-size: 14px; line-height: 1.5; width: 100%; box-sizing: border-box; border: 1px solid var(--border-color); margin-bottom: 15px;" class="animate-pop">
                    <i class="fa-solid fa-circle-info" style="color:var(--primary); margin-bottom: 8px; font-size:16px;"></i><br>
                    <strong>Nota Bene:</strong> I buoni pasto non maturano in presenza di Riposi (<strong>RI, AL</strong>), Ferie (<strong>FER, FEP, FES</strong>), Malattia (<strong>KMAL</strong>) o permessi vari (<strong>PRT, KNOP, AVIS, KINF</strong>).
                </div>

                <button class="btn-action animate-pop" style="margin-top: 0; margin-bottom: 15px;" onclick="window.apriCalcolatoreBP()"><i class="fa-solid fa-calculator"></i> Calcolatore Buoni</button>

                <div style="margin-top: 4px; padding: 16px; background-color: var(--danger-light); border: 1px dashed var(--danger-border); border-radius: var(--radius-md); color: var(--danger); font-size: 13px; text-align: center; line-height: 1.5; width: 100%; box-sizing: border-box; font-weight: 500;" class="animate-pop">
                    <i class="fa-solid fa-triangle-exclamation"></i> La responsabilità dell'inserimento e della verifica dei dati è unicamente dell'utente.
                </div>

            </div>
        </div>
    </div>

    <div id="bp-modal-settings" class="modal-overlay" onclick="window.chiudiSuSfondo(event, 'bp-modal-settings')" style="z-index: 7500;">
        <div class="modal-content">
            <h3 style="margin-top:0; margin-bottom:20px; color:var(--text-main); display:flex; justify-content:center; align-items:center; gap:10px; border-bottom:1px solid var(--border-color); padding-bottom:15px;"><i class="fa-solid fa-gear" style="color:var(--text-muted);"></i> Impostazioni</h3>
            <p style="font-size: 14px; color: var(--text-muted); margin-bottom: 24px; line-height: 1.6; text-align:center;">Personalizza i valori da sottrarre con i 3 pulsanti rapidi rossi.</p>
            <div style="display: flex; flex-direction: row; gap: 12px; margin-bottom: 24px;">
                <div style="flex: 1; text-align: center;">
                    <label style="display: block; margin-bottom: 8px; font-size:13px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Tasto 1</label>
                    <input type="number" id="bp-quick-val-1" class="input-field" style="text-align: center; font-weight: 700; color: var(--danger); font-size: 20px; margin-bottom:0;">
                </div>
                <div style="flex: 1; text-align: center;">
                    <label style="display: block; margin-bottom: 8px; font-size:13px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Tasto 2</label>
                    <input type="number" id="bp-quick-val-2" class="input-field" style="text-align: center; font-weight: 700; color: var(--danger); font-size: 20px; margin-bottom:0;">
                </div>
                <div style="flex: 1; text-align: center;">
                    <label style="display: block; margin-bottom: 8px; font-size:13px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Tasto 3</label>
                    <input type="number" id="bp-quick-val-3" class="input-field" style="text-align: center; font-weight: 700; color: var(--danger); font-size: 20px; margin-bottom:0;">
                </div>
            </div>
            <button class="btn-action btn-success" onclick="window.salvaImpostazioniBP()"><i class="fa-solid fa-check"></i> Salva Impostazioni</button>
            <button class="btn-outline" style="width:100%; justify-content:center; margin-top: 10px;" onclick="window.chiudiImpostazioniBP()">Chiudi</button>
        </div>
    </div>

    <div id="bp-wizard-step1" class="modal-overlay" style="z-index: 7500;">
        <div class="modal-content" style="text-align:center;">
            <i class="fa-solid fa-triangle-exclamation" style="font-size: 48px; color: var(--warning); margin-bottom: 16px;"></i>
            <h3 style="color: var(--text-main); margin-top:0;">Attenzione</h3>
            <p style="font-size: 14px; color: var(--text-muted); margin-bottom: 24px; line-height: 1.6;">
                Attivando l'integrazione, l'app aggiungerà <b>automaticamente</b> i buoni pasto in base ai turni presenti nel tuo calendario.<br><br>
                Affinché il calcolo sia esatto, assicurati di aggiornare sempre il calendario inserendo <b>Ferie, Malattie, Sospesi Riposo, ecc.</b><br><br>Sei pronto per iniziare?
            </p>
            <button class="btn-action btn-success" onclick="window.vaiAWizard2BP()">Sì, continua</button>
            <button class="btn-outline" style="width:100%; justify-content:center; margin-top: 10px;" onclick="window.chiudiWizardBP()">Annulla</button>
        </div>
    </div>

    <div id="bp-wizard-step2" class="modal-overlay" style="z-index: 7500;">
        <div class="modal-content" style="text-align:center;">
            <h3 style="color: var(--text-main); margin-top:0;"><i class="fa-solid fa-wallet" style="color:var(--success);"></i> Saldo Attuale</h3>
            <p style="font-size: 14px; color: var(--text-muted); margin-bottom: 24px; line-height: 1.6;">
                Conosci già quanti buoni pasto hai a disposizione attualmente (compreso il turno di oggi)?
            </p>
            <div id="bp-scelta-saldo-btn">
                <button class="btn-action btn-success" onclick="window.mostraInputSaldoBP()">Sì, inserisco il numero</button>
                <button class="btn-outline" style="width:100%; justify-content:center; margin-top: 10px;" onclick="window.passaACalcolatoreBP()"><i class="fa-solid fa-calculator"></i> No, calcoliamolo</button>
            </div>
            
            <div id="bp-input-saldo-area" style="display: none;">
                <div style="display: flex; flex-direction: column; gap: 12px; margin-bottom: 24px; text-align: left;">
                    <label style="font-size: 13px; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Inserisci i buoni a tua disposizione:</label>
                    <input type="number" id="bp-wizard-buoni-manuali" class="input-field" placeholder="Es. 12" style="font-size: 24px; text-align: center; font-weight: 700; color: var(--primary);">
                </div>
                <button class="btn-action" style="margin-top:0;" onclick="window.salvaSaldoEAttivaBP()"><i class="fa-solid fa-bolt"></i> Salva e Attiva Integrazione</button>
            </div>
            
            <button class="btn-outline" style="width:100%; justify-content:center; margin-top: 15px; border-color:var(--text-muted); color:var(--text-muted);" onclick="window.chiudiWizardBP()">Annulla</button>
        </div>
    </div>

    <div id="bp-modal-calcolatore" class="modal-overlay" style="z-index: 7500;">
        <div class="modal-content">
            <h3 style="margin-top:0; margin-bottom:20px; color:var(--text-main); display:flex; justify-content:center; align-items:center; gap:10px; border-bottom:1px solid var(--border-color); padding-bottom:15px;"><i class="fa-solid fa-calculator" style="color:var(--primary);"></i> Calcolatore Buoni</h3>
            
            <button class="btn-outline" onclick="window.precompilaDaCalendarioBP()" style="font-size: 14px; padding: 12px; margin-bottom: 24px; width:100%; justify-content:center;"><i class="fa-solid fa-wand-magic-sparkles"></i> Precompila con dati Calendario</button>

            <div style="display: flex; flex-direction: column; gap: 12px; margin-bottom: 24px; text-align: left;">
                <label style="font-size: 13px; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Presenze mese corrente</label>
                <input type="number" id="bp-pres-corrente" class="input-field" placeholder="0" style="margin-bottom:0;">
                
                <label style="font-size: 13px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; margin-top:10px;">Presenze mese passato</label>
                <input type="number" id="bp-pres-passato" class="input-field" placeholder="0" style="margin-bottom:0;">
                
                <label style="font-size: 13px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; margin-top:10px;">Buoni caricati sulla tessera</label>
                <input type="number" id="bp-buoni-tessera" class="input-field" placeholder="0" style="margin-bottom:0;">
            </div>

            <button class="btn-action btn-success" style="margin-top:0;" onclick="window.eseguiCalcoloBP()"><i class="fa-solid fa-equals"></i> Calcola Risultato</button>
            <div id="bp-btn-attiva-dopo-calcolo" style="display: none; margin-top:10px;">
                <button class="btn-action" style="margin-top:0;" onclick="window.salvaCalcoloEAttivaBP()"><i class="fa-solid fa-bolt"></i> Salva e Attiva Integrazione</button>
            </div>
            <button class="btn-outline" style="width:100%; justify-content:center; margin-top: 10px;" onclick="window.chiudiCalcolatoreBP()">Chiudi</button>
            
            <div id="bp-risultato-calcolo" style="margin-top: 20px; font-size: 24px; font-weight: 800; color: var(--primary); background: var(--primary-glow); padding: 16px; border-radius: var(--radius-md); text-align:center;"></div>
        </div>
    </div>
`;

export function initUIBuoniPasto() {
    // Inietta il blocco HTML una sola volta
    if (!document.getElementById('modal-buoni-main')) {
        document.body.insertAdjacentHTML('beforeend', buoniPastoHTML);
    }
}


// ==========================================
// PARTE LOGICA (ex buoni_pasto.js)
// ==========================================
// --- VARIABILI GLOBALI E STATO ---
let stateApp = JSON.parse(localStorage.getItem('myTurniApp')) || { variazioni: {} };
let pid = stateApp.profiloAttivoId || 'default';

let ROT_FERIE_INV = [];
let ROT_FERIE_EST = [];

let buoniAttuali = 0;
let integrazioneAttiva = false;
let quickVals = [2, 5, 10];
let isWizardOpen = false;
let calcolatoreDaWizard = false;

const TURNI_ESCLUSI_FISSI = ["RI", "RIPOSO", "AL", "FER", "FEP", "FES", "FERIE", "PRT", "MAL", "MALATTIA", "KMAL", "KNOP", "AVIS", "KINF"];
const DATA_INIZIO_NUOVI_TURNI = "2026-03-02"; // solo per i calendari non ancora migrati (con history)

let unsubBuoni = null;

// ---------- Copia sul server (la legge l'assistente Uty): in background, Firebase resta invariato ----------
let serverBuoniAttesa = {};
let serverBuoniTimer = null;

async function inviaBuoniAlServer() {
    clearTimeout(serverBuoniTimer);
    const corpo = serverBuoniAttesa;
    if (!Object.keys(corpo).length || !window.URL_BACKEND || !window.ottieniTokenServer) return;
    serverBuoniAttesa = {};
    try {
        const token = await window.ottieniTokenServer();
        const res = await fetch(window.URL_BACKEND + '/api/dati/buoni', {
            method: 'PUT', keepalive: true,
            headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
            body: JSON.stringify(corpo),
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
    } catch (e) {
        serverBuoniAttesa = { ...corpo, ...serverBuoniAttesa };   // i valori più recenti vincono
        serverBuoniTimer = setTimeout(inviaBuoniAlServer, 60000);
    }
}

// attende un attimo, così più tocchi su + e - diventano un solo invio
function programmaBuoniServer(dati) {
    Object.assign(serverBuoniAttesa, dati);
    clearTimeout(serverBuoniTimer);
    serverBuoniTimer = setTimeout(inviaBuoniAlServer, 2000);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) inviaBuoniAlServer(); });
window.addEventListener('online', inviaBuoniAlServer);

// --- FUNZIONI DI UTILITÀ ---
function formatStr(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, '0') + "-" + String(d.getDate()).padStart(2, '0');
}

function stringToNum(s) { 
    if(!s) return 0; 
    let p = s.split('-'); 
    return Math.floor(new Date(p[0], p[1]-1, p[2], 12, 0, 0).getTime() / 86400000); 
}

function isDateInRange(dStr, startStr, endStr, year) {
    let d = new Date(year, parseInt(dStr.split('-')[1])-1, parseInt(dStr.split('-')[2]));
    let s = new Date(year, parseInt(startStr.split('-')[0])-1, parseInt(startStr.split('-')[1]));
    let e = new Date(year, parseInt(endStr.split('-')[0])-1, parseInt(endStr.split('-')[1]));
    return d >= s && d <= e;
}

function isGiornoRiposoBase(curr, cfg) {
    if (!cfg || !cfg.riposoStart) return false;
    let ref = stringToNum(cfg.riposoStart);
    if (cfg.depositoAttivo === 'disp_det') return (((curr - ref) % 6 + 6) % 6 === 0);
    let pos = ((curr - ref + 6) % 15 + 15) % 15;
    return (pos === 6 || pos === 13 || pos === 14);
}

// Configurazione di riposo valida in un giorno: con i segmenti (nuovo sistema) quello in vigore, altrimenti come prima
function cfgRiposoPerGiorno(state, dStr) {
    const segs = state.cfgSegmenti;
    if (Array.isArray(segs) && segs.length > 0) {
        const curr = stringToNum(dStr);
        let scelto = null, primo = null;
        for (const sg of segs) {
            const n = stringToNum(sg.da);
            if (!primo || n < stringToNum(primo.da)) primo = sg;
            if (n <= curr && (!scelto || n >= stringToNum(scelto.da))) scelto = sg;
        }
        const sg = scelto || primo;
        return { riposoStart: sg.riposoStart, depositoAttivo: sg.depositoAttivo || state.depositoAttivo };
    }
    return (state.history && stringToNum(dStr) < stringToNum(DATA_INIZIO_NUOVI_TURNI)) ? state.history : state;
}

function getFerieGiorno(dStr, state) {
    if(!state.ferie || !state.ferie.baseAnno) return null;
    let year = parseInt(dStr.split('-')[0]);
    let r = [];

    let iEst = state.ferie.baseEstiva;
    if (iEst !== -1 && iEst !== null && iEst !== undefined && ROT_FERIE_EST.length > 0) {
        let idxEst = (iEst + (year - state.ferie.baseAnno)) % ROT_FERIE_EST.length;
        if(idxEst < 0) idxEst += ROT_FERIE_EST.length; 
        if(state.ferie.scambi && state.ferie.scambi[year] && state.ferie.scambi[year].estiva !== undefined) {
            idxEst = state.ferie.scambi[year].estiva;
        }
        let pEst = ROT_FERIE_EST[idxEst];
        if(pEst && isDateInRange(dStr, pEst.s, pEst.e, year)) r.push("FEP");
    }

    let iInv = state.ferie.baseInvernale;
    if (iInv !== -1 && iInv !== null && iInv !== undefined && ROT_FERIE_INV.length > 0) {
        let idxInv = (iInv + (year - state.ferie.baseAnno)) % ROT_FERIE_INV.length;
        if(idxInv < 0) idxInv += ROT_FERIE_INV.length;
        if(state.ferie.scambi && state.ferie.scambi[year] && state.ferie.scambi[year].invernale !== undefined) {
            idxInv = state.ferie.scambi[year].invernale;
        }
        let pInv = ROT_FERIE_INV[idxInv];
        if(pInv && isDateInRange(dStr, pInv.s, pInv.e, year)) r.push("FEP");
    }
    return r.length > 0 ? "FEP" : null;
}

function isBuonoMaturato(dStr, state, esclusiArray, ignoraUso = false) {
    let isSospeso = state.sospesoRiposo && state.sospesoRiposo[dStr];
    let isBuonoUsato = state.buonoPasto && state.buonoPasto[dStr]; 
    
    if (!ignoraUso && isBuonoUsato) return false;
    
    let turnoVal = (state.variazioni && state.variazioni[dStr]) ? state.variazioni[dStr].toUpperCase() : "";

    if (!turnoVal) {
        let ferieProg = getFerieGiorno(dStr, state);
        if (ferieProg) turnoVal = ferieProg;
    }

    if (turnoVal) {
        if (esclusiArray.includes(turnoVal)) {
            if (isSospeso && (turnoVal === "RI" || turnoVal === "RIPOSO" || turnoVal === "AL" || turnoVal === "FER" || turnoVal === "FEP")) return true;
            return false;
        }
        return true;
    }

    let cfg = cfgRiposoPerGiorno(state, dStr);
    if (isGiornoRiposoBase(stringToNum(dStr), cfg)) {
        if (isSospeso) return true;
        return false;
    }

    return true;
}

async function caricaFerie() {
    try {
        const resFerie = await fetch("rotazione_ferie.json?v=" + new Date().getTime());
        if (resFerie.ok) {
            const datiFerie = await resFerie.json();
            if (datiFerie.invernali) ROT_FERIE_INV = datiFerie.invernali;
            if (datiFerie.estive) ROT_FERIE_EST = datiFerie.estive;
        }
    } catch (e) {
        console.error("Errore caricamento file ferie programmate", e);
    }
}

function inizializzaTondini() {
    for(let i=0; i<3; i++) {
        let btn = document.getElementById(`bp-btn-quick-${i+1}`);
        if(btn) {
            btn.innerText = `-${quickVals[i]}`;
            btn.onclick = () => window.modificaBuoniBP(-quickVals[i]);
        }
    }
}

function sincronizzaBuoni(fromCloud = false) {
    const toggleInt = document.getElementById('bp-toggleInt');
    if(toggleInt) toggleInt.checked = true;
    
    let esclusiArray = [...TURNI_ESCLUSI_FISSI];
    let state = JSON.parse(localStorage.getItem('myTurniApp')) || { variazioni: {} };
    
    let oggi = new Date();
    oggi.setHours(0, 0, 0, 0); 
    
    let baseDataStr = localStorage.getItem(`buoni_base_data_${pid}`);
    let baseSaldo = parseInt(localStorage.getItem(`buoni_base_saldo_${pid}`));
    
    if (!baseDataStr || isNaN(baseSaldo)) {
        impostaSaldoDaInput(buoniAttuali);
        baseDataStr = localStorage.getItem(`buoni_base_data_${pid}`);
        baseSaldo = parseInt(localStorage.getItem(`buoni_base_saldo_${pid}`));
    }
    
    let p = baseDataStr.split('-');
    let baseDateObj = new Date(p[0], p[1]-1, p[2], 0, 0, 0);
    
    let thirtyDaysAgo = new Date(oggi);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    while (baseDateObj < thirtyDaysAgo) {
        baseDateObj.setDate(baseDateObj.getDate() + 1);
        let dStr = formatStr(baseDateObj);
        if (isBuonoMaturato(dStr, state, esclusiArray)) {
            baseSaldo++;
        }
    }
    
    baseDataStr = formatStr(baseDateObj);
    localStorage.setItem(`buoni_base_data_${pid}`, baseDataStr);
    localStorage.setItem(`buoni_base_saldo_${pid}`, baseSaldo);
    
    let dinamici = 0;
    let calcDate = new Date(baseDateObj);
    calcDate.setDate(calcDate.getDate() + 1);
    
    while (calcDate <= oggi) {
        let dStr = formatStr(calcDate);
        if (isBuonoMaturato(dStr, state, esclusiArray)) {
            dinamici++;
        }
        calcDate.setDate(calcDate.getDate() + 1);
    }
    
    buoniAttuali = baseSaldo + dinamici;
    
    const countDisplay = document.getElementById('bp-buoni-count');
    if(countDisplay) countDisplay.innerText = buoniAttuali;
    
    localStorage.setItem(`buoni_salvati_${pid}`, buoniAttuali);
    
    if (!fromCloud && typeof window.syncBuoniToCloudBP === 'function') {
        window.syncBuoniToCloudBP();
    }
}

// Al 1° gennaio il conto riparte da zero: la base diventa il 31/12 dell'anno scorso
function chiudiAnno() {
    const anno = new Date().getFullYear();
    if (Number(localStorage.getItem(`buoni_anno_${pid}`)) >= anno) return false;

    localStorage.setItem(`buoni_anno_${pid}`, anno);
    localStorage.setItem(`buoni_base_saldo_${pid}`, 0);
    localStorage.setItem(`buoni_base_data_${pid}`, `${anno - 1}-12-31`);
    localStorage.setItem(`buoni_salvati_${pid}`, 0);

    buoniAttuali = 0;
    const countDisplay = document.getElementById('bp-buoni-count');
    if(countDisplay) countDisplay.innerText = buoniAttuali;
    return true;
}

function impostaSaldoDaInput(inputValore) {
    localStorage.setItem(`buoni_anno_${pid}`, new Date().getFullYear());
    let state = JSON.parse(localStorage.getItem('myTurniApp')) || { variazioni: {} };
    let esclusiArray = [...TURNI_ESCLUSI_FISSI];
    
    let oggi = new Date();
    oggi.setHours(0, 0, 0, 0);
    
    let thirtyDaysAgo = new Date(oggi);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    let thirtyDaysAgoStr = formatStr(thirtyDaysAgo);
    
    let maturatiUltimi30 = 0;
    let d = new Date(thirtyDaysAgo);
    d.setDate(d.getDate() + 1);
    while(d <= oggi) {
        let dStr = formatStr(d);
        if (isBuonoMaturato(dStr, state, esclusiArray)) maturatiUltimi30++;
        d.setDate(d.getDate() + 1);
    }
    
    let baseSaldo = inputValore - maturatiUltimi30;
    
    localStorage.setItem(`buoni_base_saldo_${pid}`, baseSaldo);
    localStorage.setItem(`buoni_base_data_${pid}`, thirtyDaysAgoStr);
    localStorage.setItem(`buoni_salvati_${pid}`, inputValore);
    
    buoniAttuali = inputValore;
    const countDisplay = document.getElementById('bp-buoni-count');
    if(countDisplay) countDisplay.innerText = buoniAttuali;
}

function attivaIntegrazioneFinale() {
    integrazioneAttiva = true;
    localStorage.setItem(`buoni_integrazione_attiva_${pid}`, 'true');
    const toggleInt = document.getElementById('bp-toggleInt');
    if(toggleInt) toggleInt.checked = true;
    if (typeof window.syncBuoniToCloudBP === 'function') window.syncBuoniToCloudBP();
}

function calcolaPresenzeInMese(giornoInizio, giornoFine, mese, anno, state, esclusiArray) {
    let conteggio = 0;
    for (let i = giornoInizio; i <= giornoFine; i++) {
        let d = new Date(anno, mese, i, 0, 0, 0);
        let dStr = formatStr(d);
        if (isBuonoMaturato(dStr, state, esclusiArray, true)) {
            conteggio++;
        }
    }
    return conteggio;
}

// ==============================================================
// FUNZIONI ESPOSTE GLOBALMENTE SULL'OGGETTO WINDOW
// ==============================================================

window.modificaBuoniBP = function(valore) {
    if (chiudiAnno() && integrazioneAttiva) sincronizzaBuoni(true);
    buoniAttuali += valore;
    
    const countDisplay = document.getElementById('bp-buoni-count');
    if(countDisplay) countDisplay.innerText = buoniAttuali;
    localStorage.setItem(`buoni_salvati_${pid}`, buoniAttuali);
    
    if (integrazioneAttiva) {
        impostaSaldoDaInput(buoniAttuali);
    }
    if (typeof window.syncBuoniToCloudBP === 'function') window.syncBuoniToCloudBP();
};

window.apriImpostazioniBP = function() {
    document.getElementById('bp-quick-val-1').value = quickVals[0];
    document.getElementById('bp-quick-val-2').value = quickVals[1];
    document.getElementById('bp-quick-val-3').value = quickVals[2];
    document.getElementById('bp-modal-settings').style.display = 'flex';
};

window.chiudiImpostazioniBP = function() {
    document.getElementById('bp-modal-settings').style.display = 'none';
};

window.salvaImpostazioniBP = function() {
    let v1 = Math.abs(parseInt(document.getElementById('bp-quick-val-1').value)) || 2;
    let v2 = Math.abs(parseInt(document.getElementById('bp-quick-val-2').value)) || 5;
    let v3 = Math.abs(parseInt(document.getElementById('bp-quick-val-3').value)) || 10;
    
    quickVals = [v1, v2, v3];
    localStorage.setItem(`buoni_quick_vals_${pid}`, JSON.stringify(quickVals));
    
    inizializzaTondini();
    window.chiudiImpostazioniBP();
};

window.gestisciToggleIntegrazioneBP = function() {
    const toggle = document.getElementById('bp-toggleInt');
    if (toggle.checked) {
        toggle.checked = false; 
        document.getElementById('bp-wizard-step1').style.display = 'flex';
        isWizardOpen = true;
    } else {
        integrazioneAttiva = false;
        localStorage.setItem(`buoni_integrazione_attiva_${pid}`, 'false');
        if (typeof window.syncBuoniToCloudBP === 'function') window.syncBuoniToCloudBP();
    }
};

window.vaiAWizard2BP = function() {
    document.getElementById('bp-wizard-step1').style.display = 'none';
    document.getElementById('bp-wizard-step2').style.display = 'flex';
    document.getElementById('bp-scelta-saldo-btn').style.display = 'block';
    document.getElementById('bp-input-saldo-area').style.display = 'none';
};

window.chiudiWizardBP = function() {
    document.getElementById('bp-wizard-step1').style.display = 'none';
    document.getElementById('bp-wizard-step2').style.display = 'none';
    isWizardOpen = false;
};

window.mostraInputSaldoBP = function() {
    document.getElementById('bp-scelta-saldo-btn').style.display = 'none';
    document.getElementById('bp-input-saldo-area').style.display = 'block';
    document.getElementById('bp-wizard-buoni-manuali').value = buoniAttuali;
};

window.salvaSaldoEAttivaBP = function() {
    let val = parseInt(document.getElementById('bp-wizard-buoni-manuali').value);
    if (!isNaN(val)) {
        impostaSaldoDaInput(val);
        attivaIntegrazioneFinale();
        window.chiudiWizardBP();
        if (typeof window.syncBuoniToCloudBP === 'function') window.syncBuoniToCloudBP();
    } else {
        alert("Inserisci un numero valido.");
    }
};

window.passaACalcolatoreBP = function() {
    window.chiudiWizardBP();
    window.apriCalcolatoreBP(true); 
};

window.apriCalcolatoreBP = function(daWizard = false) {
    calcolatoreDaWizard = daWizard;
    document.getElementById('bp-modal-calcolatore').style.display = 'flex';
    document.getElementById('bp-risultato-calcolo').innerText = ''; 
    document.getElementById('bp-btn-attiva-dopo-calcolo').style.display = 'none';
};

window.chiudiCalcolatoreBP = function() {
    document.getElementById('bp-modal-calcolatore').style.display = 'none';
};

window.eseguiCalcoloBP = function() {
    const presCorrente = parseInt(document.getElementById('bp-pres-corrente').value) || 0;
    const presPassato = parseInt(document.getElementById('bp-pres-passato').value) || 0;
    const buoniTessera = parseInt(document.getElementById('bp-buoni-tessera').value) || 0;
    
    let nuovoSaldo = presCorrente + presPassato + buoniTessera - 62;

    document.getElementById('bp-risultato-calcolo').innerText = "Saldo: " + nuovoSaldo;
    buoniAttuali = nuovoSaldo; 
    
    if (calcolatoreDaWizard) {
        document.getElementById('bp-btn-attiva-dopo-calcolo').style.display = 'block';
    } else {
        impostaSaldoDaInput(buoniAttuali);
        if (typeof window.syncBuoniToCloudBP === 'function') window.syncBuoniToCloudBP();
    }
};

window.salvaCalcoloEAttivaBP = function() {
    impostaSaldoDaInput(buoniAttuali);
    window.chiudiCalcolatoreBP();
    attivaIntegrazioneFinale();
};

window.precompilaDaCalendarioBP = function() {
    let esclusiArray = [...TURNI_ESCLUSI_FISSI];
    let state = JSON.parse(localStorage.getItem('myTurniApp')) || { variazioni: {} };
    
    let oggi = new Date();
    let meseCorrente = oggi.getMonth();
    let annoCorrente = oggi.getFullYear();
    
    let mesePassato = meseCorrente - 1;
    let annoPassato = annoCorrente;
    if (mesePassato < 0) { mesePassato = 11; annoPassato--; }

    let presenzeCorrente = calcolaPresenzeInMese(1, oggi.getDate(), meseCorrente, annoCorrente, state, esclusiArray);
    
    let ultimoGiornoPassato = new Date(annoPassato, mesePassato + 1, 0).getDate();
    let presenzePassato = calcolaPresenzeInMese(1, ultimoGiornoPassato, mesePassato, annoPassato, state, esclusiArray);

    document.getElementById('bp-pres-corrente').value = presenzeCorrente;
    document.getElementById('bp-pres-passato').value = presenzePassato;
    
    alert("Dati precompilati in base al calendario!");
};

// --- Inizializzazione Principale del Modulo ---
export async function avviaMotoreBuoniPasto(db, auth) {
    const currentUser = auth.currentUser;
    
    // Rinfresco stato
    stateApp = JSON.parse(localStorage.getItem('myTurniApp')) || { variazioni: {} };
    pid = stateApp.profiloAttivoId || 'default';

    // Gestione Migrazione Dati
    if (localStorage.getItem('buoni_salvati') !== null && localStorage.getItem(`buoni_salvati_${pid}`) === null) {
        localStorage.setItem(`buoni_salvati_${pid}`, localStorage.getItem('buoni_salvati'));
        localStorage.setItem(`buoni_integrazione_attiva_${pid}`, localStorage.getItem('buoni_integrazione_attiva') || 'false');
        if(localStorage.getItem('buoni_base_data')) localStorage.setItem(`buoni_base_data_${pid}`, localStorage.getItem('buoni_base_data'));
        if(localStorage.getItem('buoni_base_saldo')) localStorage.setItem(`buoni_base_saldo_${pid}`, localStorage.getItem('buoni_base_saldo'));
        if(localStorage.getItem('buoni_quick_vals')) localStorage.setItem(`buoni_quick_vals_${pid}`, localStorage.getItem('buoni_quick_vals'));
    }

    buoniAttuali = parseInt(localStorage.getItem(`buoni_salvati_${pid}`)) || 0;
    integrazioneAttiva = localStorage.getItem(`buoni_integrazione_attiva_${pid}`) === 'true';
    quickVals = JSON.parse(localStorage.getItem(`buoni_quick_vals_${pid}`)) || [2, 5, 10];

    // Funzione globale di Sincronizzazione verso Firebase
    window.syncBuoniToCloudBP = async () => {
        if (currentUser) {
            try {
                const docRef = doc(db, "calendario", currentUser.uid);
                let dataToSave = {};
                
                dataToSave[`buoni_pasto_totali_${pid}`] = buoniAttuali;
                dataToSave[`buoni_integrazione_${pid}`] = integrazioneAttiva;
                dataToSave[`buoni_base_saldo_${pid}`] = parseInt(localStorage.getItem(`buoni_base_saldo_${pid}`)) || 0;
                dataToSave[`buoni_base_data_${pid}`] = localStorage.getItem(`buoni_base_data_${pid}`) || "";
                
                const annoConto = Number(localStorage.getItem(`buoni_anno_${pid}`));
                if (annoConto) dataToSave[`buoni_anno_${pid}`] = annoConto;
                
                programmaBuoniServer(dataToSave);   // copia sul server, in background
                await setDoc(docRef, dataToSave, { merge: true });
            } catch(e) { console.error("Errore Sync Cloud Buoni:", e); }
        }
    };

    // Impostazione UI e Caricamento
    await caricaFerie(); 
    inizializzaTondini();
    // Senza utente chiudo subito l'anno; con l'utente aspetto i dati del cloud (ascoltatore sotto)
    if (!currentUser) chiudiAnno();
    if (integrazioneAttiva) {
        sincronizzaBuoni(!!currentUser);
    } else {
        const countDisplay = document.getElementById('bp-buoni-count');
        if(countDisplay) countDisplay.innerText = buoniAttuali;
    }

    // Ascoltatore Dati Firebase
    if (currentUser) {
        if(unsubBuoni) unsubBuoni();
        const docRef = doc(db, "calendario", currentUser.uid);
        unsubBuoni = onSnapshot(docRef, (docSnap) => {
            if (docSnap.exists()) {
                let datiCloud = docSnap.data();
                let datiLocali = JSON.parse(localStorage.getItem('myTurniApp')) || {};

                let cloudTime = datiCloud.lastUpdate || 0;
                let localTime = datiLocali.lastUpdate || 0;

                // 1. Sincronizzazione Base Calendario
                if (cloudTime > localTime) {
                    const restoCloud = { ...datiCloud };
                    Object.keys(restoCloud).forEach(k => { if (k.startsWith('buoni_')) delete restoCloud[k]; });
                    Object.assign(stateApp, restoCloud);
                    pid = stateApp.profiloAttivoId || 'default';
                    
                    if (stateApp.profiliSalvati && stateApp.profiliSalvati[pid]) {
                        let p = stateApp.profiliSalvati[pid];
                        stateApp.variazioni = p.variazioni || {};
                        stateApp.note = p.note || {};
                        stateApp.colori = p.colori || {};
                        stateApp.nebbia = p.nebbia || {};
                        stateApp.straordinario = p.straordinario || {};
                        stateApp.sospesoRiposo = p.sospesoRiposo || {};
                        stateApp.buonoPasto = p.buonoPasto || {};
                        stateApp.permessoSP = p.permessoSP || {};
                        stateApp.ferie = p.ferie || {};
                    }
                    
                    localStorage.setItem('myTurniApp', JSON.stringify(stateApp));
                    
                    if (integrazioneAttiva) {
                        sincronizzaBuoni(true);
                    }
                }

                // all'apertura il server si allinea a quello che c'è già su Firebase
                const buoniCloud = Object.fromEntries(Object.entries(datiCloud).filter(([k]) => k.startsWith('buoni_')));
                if (Object.keys(buoniCloud).length) programmaBuoniServer(buoniCloud);

                // 2. Recupero Contatore Buoni Pasto
                pid = stateApp.profiloAttivoId || 'default'; 
                
                if (datiCloud[`buoni_pasto_totali_${pid}`] !== undefined) {
                    let cloudInt = datiCloud[`buoni_integrazione_${pid}`] === true;
                    
                    if (datiCloud[`buoni_base_saldo_${pid}`] !== undefined) {
                        localStorage.setItem(`buoni_base_saldo_${pid}`, datiCloud[`buoni_base_saldo_${pid}`]);
                        localStorage.setItem(`buoni_base_data_${pid}`, datiCloud[`buoni_base_data_${pid}`]);
                    }
                    
                    const annoCloud = datiCloud[`buoni_anno_${pid}`];
                    if (annoCloud !== undefined) localStorage.setItem(`buoni_anno_${pid}`, annoCloud);
                    else localStorage.removeItem(`buoni_anno_${pid}`);
                    const annoChiuso = chiudiAnno();
                    
                    integrazioneAttiva = cloudInt;
                    localStorage.setItem(`buoni_integrazione_attiva_${pid}`, cloudInt ? 'true' : 'false');
                    
                    const toggleInt = document.getElementById('bp-toggleInt');
                    if(toggleInt) toggleInt.checked = integrazioneAttiva;
                    
                    if (integrazioneAttiva) {
                        sincronizzaBuoni(true);
                    } else {
                        let cloudBuoni = annoChiuso ? 0 : parseInt(datiCloud[`buoni_pasto_totali_${pid}`]);
                        buoniAttuali = cloudBuoni;
                        localStorage.setItem(`buoni_salvati_${pid}`, cloudBuoni);
                        const countDisplay = document.getElementById('bp-buoni-count');
                        if(countDisplay) countDisplay.innerText = buoniAttuali;
                    }
                    
                    if (annoChiuso) window.syncBuoniToCloudBP();
                    
                } else {
                    if (localStorage.getItem(`buoni_salvati_${pid}`) !== null) {
                        window.syncBuoniToCloudBP();
                    }
                }
            }
        });
    }
}
