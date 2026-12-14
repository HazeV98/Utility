import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// ==========================================================================================
// MODULO STATISTICHE (unione di ui_statistiche.js + statistiche.js)
// - initUIStatistiche(): inietta l'HTML/CSS delle modali
// - avviaMotoreStatistiche(db, auth): logica (funzioni esposte su window)
// ==========================================================================================

// ==========================================
// PARTE UI (ex ui_statistiche.js)
// ==========================================
export function initUIStatistiche() {
    let existingMain = document.getElementById('modal-statistiche-main');
    if (existingMain) existingMain.remove();

    // Iniezione CSS specifico
    const style = document.createElement('style');
    style.innerHTML = `
        /* FIX FORZATO: Modale a finestra al centro dello schermo */
        #modal-statistiche-main, #modal-limite-malattia, #modal-calcolo-manuale-malattia, #modal-ricerca-turni {
            background-color: rgba(0, 0, 0, 0.5) !important;
            align-items: center !important;
            justify-content: center !important;
            padding: 0 !important;
            z-index: 1000;
        }
        
        .stat-header {
            width: 100%;
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 20px;
            flex-shrink: 0;
        }

        .stat-header h2 { margin: 0; color: var(--text-main); font-size: 24px; font-weight: 700; display: flex; align-items: center; gap: 8px;}

        .stat-description {
            font-size: 14px;
            color: var(--text-muted);
            line-height: 1.5;
            margin-bottom: 20px;
            text-align: left;
            background: var(--surface-hover);
            padding: 12px;
            border-radius: var(--radius-md);
            border-left: 4px solid var(--primary);
        }

        .stat-content-area { width: 100%; display: flex; flex-direction: column; gap: 16px; }
        
        .stat-card-panel { 
            background: var(--surface); 
            padding: 24px; 
            border-radius: var(--radius-lg); 
            box-shadow: var(--shadow-md); 
            border: 1px solid var(--border-color); 
            display: flex; 
            flex-direction: column; 
            gap: 16px; 
            flex-shrink: 0;
        }

        .stat-editor-label { display: block; font-size: 12px; color: var(--text-muted); margin-bottom: 8px; text-align: left; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;}
        .stat-input-help { font-size: 13px; color: var(--text-muted); margin-top: -4px; margin-bottom: 16px;}
        
        .stat-results-container { 
            display: none; 
            background: var(--surface); 
            padding: 24px; 
            border-radius: var(--radius-lg); 
            box-shadow: var(--shadow-md); 
            border: 1px solid var(--border-color); 
            margin-top: 10px; 
            flex-shrink: 0;
        }
        
        .stat-results-title { color: var(--text-main); font-size: 18px; font-weight: 700; margin-top: 0; margin-bottom: 20px; border-bottom: 1px solid var(--border-color); padding-bottom: 12px; display:flex; align-items:center; gap:8px; }
        
        .stat-row { display: flex; justify-content: space-between; align-items: center; padding: 14px 0; border-bottom: 1px solid var(--border-color); }
        .stat-row:last-child { border-bottom: none; padding-bottom: 0;}
        .stat-label { font-size: 14px; font-weight: 600; color: var(--text-main); display: flex; align-items: center; gap: 10px; }
        .stat-label i { width: 20px; text-align: center; font-size: 16px; }
        .stat-value { font-size: 16px; font-weight: 700; color: var(--text-main); background: var(--surface-hover); padding: 4px 10px; border-radius: 8px; border: 1px solid var(--border-color); min-width: 30px; text-align: center;}
        
        .color-ferie { color: var(--success); }
        .color-parentale { color: var(--info); }
        .color-sospeso { color: var(--danger); }
        .color-nebbia { color: var(--primary); }
        .color-malattia { color: var(--warning); }
        .color-sangue { color: var(--danger); }
        .color-straord { color: var(--primary); }
        .color-sp { color: var(--text-muted); }

        .manual-calc-header {
            position: sticky;
            top: 0;
            background: var(--surface);
            padding: 15px 0;
            border-bottom: 2px solid var(--border-color);
            z-index: 10;
            margin-bottom: 10px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .totale-manuale-box {
            font-size: 20px;
            font-weight: bold;
            background: var(--surface-hover);
            padding: 8px 16px;
            border-radius: var(--radius-md);
            border: 1px solid var(--border-color);
        }
    `;
    document.head.appendChild(style);

    // ==========================================
    // FINESTRA PRINCIPALE: DATI CALENDARIO
    // ==========================================
    const container = document.createElement('div');
    container.id = 'modal-statistiche-main';
    container.className = 'modal-overlay';
    // FIX: Rimosso "container.style.display = 'flex'" così non si apre da sola
    container.onclick = (e) => { window.chiudiSuSfondo(e, 'modal-statistiche-main') };

    container.innerHTML = `
        <div class="modal-content" style="max-width: 500px; height: 85vh; display: flex; flex-direction: column; padding: 20px; position: relative;">
            
            <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 20px; top: 20px; font-size: 24px; cursor: pointer; color: var(--text-muted); transition: 0.2s;" onmouseover="this.style.color='var(--danger)'" onmouseout="this.style.color='var(--text-muted)'" onclick="window.chiudiModal('modal-statistiche-main')"></i>
            
            <div class="stat-header" style="border: none; margin-bottom: 10px; padding-bottom: 0;">
                <h2 style="margin-top: 0; border-bottom: 1px solid var(--border-color); padding-bottom: 15px; width: 100%; display: flex; align-items: center; gap: 8px;">
                    <i class="fa-solid fa-chart-simple" style="color:var(--primary);"></i> Dati calendario
                </h2>
            </div>

            <div style="flex: 1; min-height: 0; overflow-y: auto; padding-right: 10px; display: flex; flex-direction: column; padding-bottom: 20px;">
                
                <p class="stat-description">
                    In questa finestra puoi vedere un riassunto dei dati inseriti nel calendario. Puoi selezionare un periodo inserendo le date qui sotto, lasciando i campi vuoti vedrai i dati inseriti totali. Puoi trovare anche il calcolo della malattia per controllare di non aver superato i 180 giorni in 3 anni e mezzo che fanno scattare la decurtazione della paga.
                </p>

                <div class="stat-content-area animate-pop">
                    <div class="stat-card-panel animate-pop" style="animation-delay: 0s;">
                        <div>
                            <label class="stat-editor-label">Da (Inizio):</label>
                            <input type="date" id="dateStart" class="input-field" style="width: 100%; padding: 14px; border: 2px solid var(--border-color); border-radius: var(--radius-md); box-sizing: border-box; font-size: 15px; background-color: var(--surface); color: var(--text-main); font-family: inherit;">
                        </div>
                        
                        <div style="margin-top: 16px;">
                            <label class="stat-editor-label">A (Fine):</label>
                            <input type="date" id="dateEnd" class="input-field" style="width: 100%; padding: 14px; border: 2px solid var(--border-color); border-radius: var(--radius-md); box-sizing: border-box; font-size: 15px; background-color: var(--surface); color: var(--text-main); font-family: inherit; margin-bottom: 8px;">
                            <div class="stat-input-help">Lascia vuoti i campi per calcolare i dati totali registrati.</div>
                        </div>
                        
                        <button class="btn-action" style="background-color: var(--success); color: white; border: none; padding: 16px; font-size: 15px; font-weight: 700; border-radius: var(--radius-md); cursor: pointer; width: 100%; margin-top: 10px; box-shadow: 0 4px 12px rgba(15,157,88,0.2);" onclick="window.calcolaStatistiche(false)"><i class="fa-solid fa-calculator"></i> Vedi dati</button>
                    </div>

                    <div id="results" class="stat-results-container animate-pop" style="animation-delay: 0.1s;">
                        <h3 class="stat-results-title" id="titoloRisultati"><i class="fa-solid fa-square-poll-vertical" style="color:var(--primary);"></i> Risultati Totali Registrati</h3>
                        
                        <div class="stat-row">
                            <div class="stat-label"><i class="fa-solid fa-umbrella-beach color-ferie"></i> Ferie (FER)</div>
                            <div class="stat-value" id="resFerie">0</div>
                        </div>
                        <div class="stat-row">
                            <div class="stat-label"><i class="fa-solid fa-baby-carriage color-parentale"></i> Congedi Parentali (KNOP)</div>
                            <div class="stat-value" id="resParentali">0</div>
                        </div>
                        <div class="stat-row">
                            <div class="stat-label"><i class="fa-solid fa-circle-exclamation color-sospeso"></i> Sospesi Riposo</div>
                            <div class="stat-value" id="resSospesi">0</div>
                        </div>
                        <div class="stat-row">
                            <div class="stat-label"><i class="fa-solid fa-smog color-nebbia"></i> Indennità Nebbia</div>
                            <div class="stat-value" id="resNebbia">0</div>
                        </div>
                        <div class="stat-row">
                            <div class="stat-label"><i class="fa-solid fa-house-medical color-malattia"></i> Malattia (KMAL)</div>
                            <div class="stat-value" id="resMalattia">0</div>
                        </div>
                        <div class="stat-row">
                            <div class="stat-label"><i class="fa-solid fa-droplet color-sangue"></i> Donazione Sangue</div>
                            <div class="stat-value" id="resSangue">0</div>
                        </div>
                        <div class="stat-row">
                            <div class="stat-label"><i class="fa-solid fa-stopwatch color-straord"></i> Ore Straordinario</div>
                            <div class="stat-value" id="resStraord">0h 0m</div>
                        </div>
                        <div class="stat-row">
                            <div class="stat-label"><i class="fa-solid fa-money-bill-transfer color-sp"></i> Permesso Senza Paga</div>
                            <div class="stat-value" id="resPermessoSP">0h 0m</div>
                        </div>
                    </div>

                    <!-- Bottoni Aggiuntivi -->
                    <div style="display: flex; flex-direction: column; gap: 10px; margin-top: 10px;">
                        <button class="btn-action" style="background-color: var(--warning); color: #fff; border: none; padding: 16px; font-size: 15px; font-weight: 700; border-radius: var(--radius-md); cursor: pointer; width: 100%; box-shadow: 0 4px 12px rgba(245, 158, 11, 0.2);" onclick="window.apriModalLimiteMalattia()">
                            <i class="fa-solid fa-notes-medical"></i> Dati limite malattia
                        </button>
                        
                        <button class="btn-action" style="background-color: var(--info); color: #fff; border: none; padding: 16px; font-size: 15px; font-weight: 700; border-radius: var(--radius-md); cursor: pointer; width: 100%; box-shadow: 0 4px 12px rgba(14, 165, 233, 0.2);" onclick="window.apriModalRicercaTurni()">
                            <i class="fa-solid fa-magnifying-glass"></i> Cerca altro
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(container);
}

// ==========================================
// FUNZIONI GLOBALI PER FINESTRE SECONDARIE
// ==========================================

window.apriModalLimiteMalattia = () => {
    let existingModal = document.getElementById('modal-limite-malattia');
    if (existingModal) existingModal.remove();

    let totaleMalattia = 0;
    if (typeof window.getTotaleMalattiaCalendario === 'function') {
        totaleMalattia = window.getTotaleMalattiaCalendario();
    }

    const modal = document.createElement('div');
    modal.id = 'modal-limite-malattia';
    modal.className = 'modal-overlay';
    modal.style.display = 'flex';
    modal.onclick = (e) => { window.chiudiSuSfondo(e, 'modal-limite-malattia') };

    modal.innerHTML = `
        <div class="modal-content animate-pop" style="max-width: 400px; padding: 24px; position: relative; text-align: center;">
            <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 20px; top: 20px; font-size: 24px; cursor: pointer; color: var(--text-muted);" onclick="window.chiudiModal('modal-limite-malattia')"></i>
            
            <h2 style="margin-top: 0; color: var(--text-main); font-size: 22px; margin-bottom: 20px;">
                <i class="fa-solid fa-notes-medical" style="color:var(--warning);"></i> Limite Malattia
            </h2>
            
            <p style="color: var(--text-muted); font-size: 15px; margin-bottom: 24px; text-align: left;">
                Ecco il totale dei giorni di malattia (KMAL) registrati nel calendario negli ultimi 42 mesi (3 anni e mezzo).
            </p>

            <div class="stat-card-panel" style="margin-bottom: 24px; padding: 20px;">
                <div style="font-size: 14px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; margin-bottom: 10px;">Malattia nel calendario:</div>
                <div style="font-size: 36px; font-weight: 800; color: var(--warning);">${totaleMalattia} <span style="font-size:16px; color:var(--text-main);">giorni</span></div>
            </div>

            <button class="btn-action" style="background-color: var(--primary); color: white; border: none; padding: 14px; font-size: 15px; font-weight: 700; border-radius: var(--radius-md); cursor: pointer; width: 100%;" onclick="window.apriCalcolatoreManualeMalattia()">
                <i class="fa-solid fa-calculator"></i> Apri finestra di calcolo
            </button>
        </div>
    `;
    document.body.appendChild(modal);
};

window.apriCalcolatoreManualeMalattia = () => {
    window.chiudiModal('modal-limite-malattia');

    let existingModal = document.getElementById('modal-calcolo-manuale-malattia');
    if (existingModal) existingModal.remove();

    let mesiHtml = '';
    let oggi = new Date();
    
    for (let i = 0; i < 42; i++) {
        let d = new Date(oggi.getFullYear(), oggi.getMonth() - i, 1);
        let nomeMese = d.toLocaleString('it-IT', { month: 'long', year: 'numeric' });
        nomeMese = nomeMese.charAt(0).toUpperCase() + nomeMese.slice(1);
        
        mesiHtml += `
            <div class="stat-row" style="padding: 10px 0;">
                <label class="stat-label" style="font-weight: 500;">${nomeMese}</label>
                <div style="display:flex; align-items:center; gap: 8px;">
                    <input type="number" min="0" max="31" class="manual-malattia-input input-field" value="0" oninput="window.aggiornaTotaleManualeMalattia()" style="width: 70px; text-align: center; padding: 8px; border: 1px solid var(--border-color); border-radius: var(--radius-md); background: var(--surface); color: var(--text-main); font-size: 16px;">
                    <span style="font-size: 12px; color: var(--text-muted);">gg</span>
                </div>
            </div>
        `;
    }

    const modal = document.createElement('div');
    modal.id = 'modal-calcolo-manuale-malattia';
    modal.className = 'modal-overlay';
    modal.style.display = 'flex';
    modal.onclick = (e) => { window.chiudiSuSfondo(e, 'modal-calcolo-manuale-malattia') };

    modal.innerHTML = `
        <div class="modal-content animate-pop" style="max-width: 450px; height: 90vh; display: flex; flex-direction: column; padding: 20px; position: relative;">
            
            <i class="fa-solid fa-arrow-left close-modal" style="position: absolute; left: 20px; top: 20px; font-size: 20px; cursor: pointer; color: var(--text-muted); z-index:20;" onclick="window.chiudiModal('modal-calcolo-manuale-malattia'); window.apriModalLimiteMalattia();"></i>
            
            <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 20px; top: 20px; font-size: 24px; cursor: pointer; color: var(--text-muted); z-index:20;" onclick="window.chiudiModal('modal-calcolo-manuale-malattia')"></i>
            
            <h2 style="margin-top: 0; color: var(--text-main); font-size: 20px; text-align: center; margin-bottom: 10px; padding-top: 5px;">
                Calcolo Manuale (42 Mesi)
            </h2>

            <div class="manual-calc-header">
                <span style="font-size: 15px; font-weight: 600; color: var(--text-main);">Totale inserito:</span>
                <div class="totale-manuale-box">
                    <span id="totaleManualeTesto">0</span> / 180
                </div>
            </div>

            <div style="flex: 1; min-height: 0; overflow-y: auto; padding-right: 10px; padding-bottom: 20px;">
                <p style="font-size: 13px; color: var(--text-muted); margin-top: 0; margin-bottom: 15px;">
                    Inserisci i giorni di malattia fatti nei mesi precedenti per verificare la somma totale degli ultimi 3 anni e mezzo.
                </p>
                ${mesiHtml}
            </div>
        </div>
    `;
    document.body.appendChild(modal);
};

window.aggiornaTotaleManualeMalattia = () => {
    let inputs = document.querySelectorAll('.manual-malattia-input');
    let totale = 0;
    
    inputs.forEach(inp => {
        let val = parseInt(inp.value);
        if (!isNaN(val) && val > 0) {
            totale += val;
        }
    });

    let totEl = document.getElementById('totaleManualeTesto');
    if(totEl) {
        totEl.innerText = totale;
        if (totale > 180) {
            totEl.style.color = 'var(--danger)';
        } else {
            totEl.style.color = 'var(--text-main)';
        }
    }
};

window.apriModalRicercaTurni = () => {
    let existingModal = document.getElementById('modal-ricerca-turni');
    if (existingModal) existingModal.remove();

    const modal = document.createElement('div');
    modal.id = 'modal-ricerca-turni';
    modal.className = 'modal-overlay';
    modal.style.display = 'flex';
    modal.onclick = (e) => { window.chiudiSuSfondo(e, 'modal-ricerca-turni') };

    modal.innerHTML = `
        <div class="modal-content animate-pop" style="max-width: 450px; padding: 24px; position: relative;">
            <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 20px; top: 20px; font-size: 24px; cursor: pointer; color: var(--text-muted);" onclick="window.chiudiModal('modal-ricerca-turni')"></i>
            
            <h2 style="margin-top: 0; color: var(--text-main); font-size: 22px; margin-bottom: 15px; display:flex; align-items:center; gap:8px;">
                <i class="fa-solid fa-magnifying-glass" style="color:var(--info);"></i> Cerca turno
            </h2>
            
            <p class="stat-description" style="border-left-color: var(--info);">
                I risultati verranno trovati <strong>solo fra i turni scritti manualmente</strong> nel calendario. I turni calcolati automaticamente non verranno trovati.
            </p>

            <div class="stat-card-panel" style="margin-bottom: 20px; padding: 20px;">
                
                <div style="display: flex; gap: 10px; margin-bottom: 15px;">
                    <div style="flex: 1;">
                        <label class="stat-editor-label">Da (Inizio):</label>
                        <input type="date" id="dateStartRicerca" class="input-field" style="width: 100%; padding: 12px; border: 2px solid var(--border-color); border-radius: var(--radius-md); box-sizing: border-box; font-size: 14px; background-color: var(--surface); color: var(--text-main); font-family: inherit;">
                    </div>
                    <div style="flex: 1;">
                        <label class="stat-editor-label">A (Fine):</label>
                        <input type="date" id="dateEndRicerca" class="input-field" style="width: 100%; padding: 12px; border: 2px solid var(--border-color); border-radius: var(--radius-md); box-sizing: border-box; font-size: 14px; background-color: var(--surface); color: var(--text-main); font-family: inherit;">
                    </div>
                </div>
                <div class="stat-input-help" style="margin-bottom: 20px;">Lascia le date vuote per cercare in tutto il calendario.</div>
                
                <label class="stat-editor-label">Nome del turno da cercare:</label>
                <div style="display:flex; flex-direction: column; gap: 12px;">
                    <input type="text" id="inputRicercaTurno" class="input-field" placeholder="Es. PRT, 1C01 ECC..." style="width: 100%; padding: 14px; border: 2px solid var(--border-color); border-radius: var(--radius-md); box-sizing: border-box; font-size: 16px; background-color: var(--surface); color: var(--text-main); text-transform: uppercase;">
                    <button class="btn-action" style="background-color: var(--info); color: white; border: none; padding: 14px 20px; font-size: 16px; font-weight: 700; border-radius: var(--radius-md); cursor: pointer;" onclick="window.cercaTurnoManuale()">Cerca</button>
                </div>
                
                <div id="risultatoRicercaTurno" style="margin-top: 20px; font-size: 15px; color: var(--text-main); text-align:center; min-height: 24px;">
                    <!-- Il risultato apparirà qui -->
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
};

// ==========================================
// PARTE LOGICA (ex statistiche.js)
// ==========================================
export function avviaMotoreStatistiche(db, auth) {

    // ==========================================
    // FUNZIONE GLOBALE DI CALCOLO
    // ==========================================
    window.calcolaStatistiche = (isAutoLoad = false) => {
        const startStr = document.getElementById('dateStart').value;
        const endStr = document.getElementById('dateEnd').value;

        // Avviso se si compila solo un campo
        if ((startStr && !endStr) || (!startStr && endStr)) {
            if (!isAutoLoad) alert("Seleziona entrambe le date, oppure lasciale entrambe vuote per i dati totali.");
            return;
        }

        if (startStr && endStr && startStr > endStr) {
            if (!isAutoLoad) alert("La data d'inizio deve essere precedente alla fine!");
            return;
        }

        let state = JSON.parse(localStorage.getItem('myTurniApp')) || { variazioni: {}, straordinario: {}, sospesoRiposo: {}, nebbia: {}, permessoSP: {} };
        
        let stats = {
            ferie: 0,
            parentali: 0,
            sospesi: 0,
            nebbia: 0,
            malattia: 0,
            sangue: 0,
            straordMinutiTotali: 0,
            permessoSPMinutiTotali: 0
        };

        let dateArray = [];

        // Se non ci sono date, calcola tutti i giorni che hanno variazioni o dati aggiuntivi
        if (!startStr && !endStr) {
            let allDates = new Set([
                ...Object.keys(state.variazioni || {}),
                ...Object.keys(state.sospesoRiposo || {}),
                ...Object.keys(state.straordinario || {}),
                ...Object.keys(state.nebbia || {}),
                ...Object.keys(state.permessoSP || {})
            ]);
            dateArray = Array.from(allDates);
            
            if (dateArray.length === 0 && !isAutoLoad) {
                alert("Nessun dato registrato nel calendario.");
            }
            
            document.getElementById('titoloRisultati').innerHTML = '<i class="fa-solid fa-square-poll-vertical" style="color:var(--primary);"></i> Risultati Totali Registrati';
        } else {
            // Altrimenti, calcola le statistiche giorno per giorno nel periodo selezionato
            let currentDate = new Date(startStr);
            let endDate = new Date(endStr);

            while (currentDate <= endDate) {
                let dStr = currentDate.getFullYear() + "-" + 
                           String(currentDate.getMonth() + 1).padStart(2, '0') + "-" + 
                           String(currentDate.getDate()).padStart(2, '0');
                dateArray.push(dStr);
                currentDate.setDate(currentDate.getDate() + 1);
            }
            
            document.getElementById('titoloRisultati').innerHTML = '<i class="fa-solid fa-calendar-day" style="color:var(--primary);"></i> Risultati del periodo';
        }

        // Calcolo effettivo sulle date selezionate o totali
        dateArray.forEach(dStr => {
            let varTurno = state.variazioni && state.variazioni[dStr] ? state.variazioni[dStr].toUpperCase() : "";

            // CALCOLA SOSPESO RIPOSO
            let isSospesoSpuntato = state.sospesoRiposo && state.sospesoRiposo[dStr];
            let isSospesoTesto = (varTurno === "SOSPESO" || varTurno === "SOR");
            let isSospesoRiposo = isSospesoSpuntato || isSospesoTesto;

            if (isSospesoRiposo) stats.sospesi++;

            // CALCOLA NEBBIA
            if (state.nebbia && state.nebbia[dStr]) stats.nebbia++;

            // CALCOLA ALTRE CAUSALI
            if (varTurno === "KNOP" || varTurno.includes("KNOP")) stats.parentali++;
            if (varTurno.includes("FER") || varTurno === "FERIE") stats.ferie++;
            if (varTurno.includes("KMAL") || varTurno === "MALATTIA") stats.malattia++;
            if (varTurno.includes("AVIS") || varTurno === "AVIS") stats.sangue++;

            // CALCOLA STRAORDINARI
            if (state.straordinario && state.straordinario[dStr]) {
                let h = parseInt(state.straordinario[dStr].ore) || 0;
                let m = parseInt(state.straordinario[dStr].minuti) || 0;
                stats.straordMinutiTotali += (h * 60) + m;
            }

            // CALCOLA PERMESSO SENZA PAGA
            if (state.permessoSP && state.permessoSP[dStr]) {
                let hSP = parseInt(state.permessoSP[dStr].ore) || 0;
                let mSP = parseInt(state.permessoSP[dStr].minuti) || 0;
                stats.permessoSPMinutiTotali += (hSP * 60) + mSP;
            }
        });

        // Stampa a schermo
        document.getElementById('resFerie').innerText = stats.ferie;
        document.getElementById('resParentali').innerText = stats.parentali;
        document.getElementById('resSospesi').innerText = stats.sospesi;
        document.getElementById('resNebbia').innerText = stats.nebbia;
        document.getElementById('resMalattia').innerText = stats.malattia;
        document.getElementById('resSangue').innerText = stats.sangue;

        let finalHours = Math.floor(stats.straordMinutiTotali / 60);
        let finalMins = stats.straordMinutiTotali % 60;
        document.getElementById('resStraord').innerText = `${finalHours}h ${finalMins}m`;

        let finalHoursSP = Math.floor(stats.permessoSPMinutiTotali / 60);
        let finalMinsSP = stats.permessoSPMinutiTotali % 60;
        document.getElementById('resPermessoSP').innerText = `${finalHoursSP}h ${finalMinsSP}m`;

        document.getElementById('results').style.display = 'block';
    };

    // ==========================================
    // FUNZIONE PER CALCOLO TOTALE MALATTIA (Ultimi 42 mesi)
    // ==========================================
    window.getTotaleMalattiaCalendario = () => {
        let state = JSON.parse(localStorage.getItem('myTurniApp')) || {};
        let totaleMalattia = 0;
        
        let dataOggi = new Date();
        dataOggi.setHours(23, 59, 59, 999); 
        
        let dataLimite = new Date();
        dataLimite.setMonth(dataLimite.getMonth() - 42);
        dataLimite.setHours(0, 0, 0, 0); 

        if (state.variazioni) {
            for (const [dateString, varTurno] of Object.entries(state.variazioni)) {
                let v = varTurno.toUpperCase();
                if (v.includes("KMAL") || v === "MALATTIA") {
                    // Fix Fuso orario: scompone la stringa YYYY-MM-DD per creare una data locale esatta
                    let parts = dateString.split('-');
                    if (parts.length === 3) {
                        let dataRegistrata = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
                        if (dataRegistrata >= dataLimite && dataRegistrata <= dataOggi) {
                            totaleMalattia++;
                        }
                    }
                }
            }
        }
        return totaleMalattia;
    };

    // ==========================================
    // FUNZIONE PER RICERCA TURNI SPECIFICI (Con Date)
    // ==========================================
    window.cercaTurnoManuale = () => {
        let testoRicerca = document.getElementById('inputRicercaTurno').value.trim().toUpperCase();
        let startStr = document.getElementById('dateStartRicerca').value;
        let endStr = document.getElementById('dateEndRicerca').value;
        let boxRisultato = document.getElementById('risultatoRicercaTurno');
        
        if (!testoRicerca) {
            boxRisultato.innerHTML = '<span style="color: var(--danger);">Inserisci un testo da cercare.</span>';
            return;
        }

        if ((startStr && !endStr) || (!startStr && endStr)) {
            alert("Seleziona entrambe le date, oppure lasciale entrambe vuote per cercare in tutto il calendario.");
            return;
        }

        if (startStr && endStr && startStr > endStr) {
            alert("La data d'inizio deve essere precedente alla fine!");
            return;
        }

        let state = JSON.parse(localStorage.getItem('myTurniApp')) || {};
        let conteggio = 0;

        if (state.variazioni) {
            for (const [dateStr, varTurno] of Object.entries(state.variazioni)) {
                if (varTurno.toUpperCase().includes(testoRicerca)) {
                    let matchesDate = true;
                    // Confronto stringhe YYYY-MM-DD (sicuro e veloce)
                    if (startStr && endStr) {
                        if (dateStr < startStr || dateStr > endStr) {
                            matchesDate = false;
                        }
                    }
                    if (matchesDate) {
                        conteggio++;
                    }
                }
            }
        }
        
        // Formattazione del testo per il risultato
        let periodoTesto = "";
        if (startStr && endStr) {
            let sDate = startStr.split('-').reverse().join('/');
            let eDate = endStr.split('-').reverse().join('/');
            periodoTesto = `dal ${sDate} al ${eDate}`;
        } else {
            periodoTesto = `nel calendario`;
        }
        
        boxRisultato.innerHTML = `Il turno <strong>${testoRicerca}</strong> è stato trovato <strong style="font-size:18px; color:var(--primary);">${conteggio}</strong> volte ${periodoTesto}.`;
    };

    // ==========================================
    // SYNC DATI FIREBASE (Avviato automaticamente)
    // ==========================================
    const eseguiSincronizzazione = async () => {
        if (auth.currentUser) {
            try {
                const docRef = doc(db, "calendario", auth.currentUser.uid);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                    let datiCloud = docSnap.data();
                    let datiLocali = JSON.parse(localStorage.getItem('myTurniApp')) || {};
                    
                    let stateAggiornato = { ...datiLocali, ...datiCloud }; 
                    localStorage.setItem('myTurniApp', JSON.stringify(stateAggiornato)); 
                }
            } catch(e) { console.error("Errore Sync Cloud Statistiche:", e); }
        }
        
        setTimeout(() => {
            if (typeof window.calcolaStatistiche === 'function') {
                window.calcolaStatistiche(true);
            }
        }, 300);
    };

    eseguiSincronizzazione();
}
