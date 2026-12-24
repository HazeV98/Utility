import { initializeApp } from "https://www.gstatic.com/firebasejs/12.12.0/firebase-app.js";
import { getFirestore, doc, setDoc, getDoc, updateDoc, deleteField, deleteDoc, onSnapshot, collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/12.12.0/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.12.0/firebase-auth.js";
import {
    dateToLocalISO, haSegmenti, trovaSegmento, cfgBasePerGiorno, versioneInVigore, aggiornamentiPendenti, creaSegmento, aggiungiSegmento, versioniNecessarie, versioniMancanti, caricaVersioniRotazione, stringToNum, creaDataSicura, convertiTurnoPerMansione,
    isGiornoRiposoBase, trovaChiaveEsatta, cachePerData, calcolaTurnoBase, ferieDelGiorno, caricaDatiTurni,
    situazioneVariante
} from "./turni-core.js"; // logica turni condivisa con dashboard e gps: va importato sempre con questo stesso percorso
import { apriTurno } from "./turno-view.js"; // finestra con tutti i dati del turno (condivisa con dashboard e turni)

// ============================================================================
// INTERFACCIA — CSS e HTML della pagina calendario
// calendario.html contiene solo librerie, tema e il cerchio di caricamento: il resto si monta qui.
// ============================================================================
const CSS_CALENDARIO = String.raw`
/* --- STILI BARRA SUPERIORE MODERNA --- */
        #topBar { 
            padding: calc(15px + env(safe-area-inset-top)) 20px 10px 20px; 
            display: flex; justify-content: space-between; 
            align-items: center; 
            background: transparent;
            position: sticky; top: 0; z-index: 100;
            pointer-events: none;
        }

        .topbar-btn {
            pointer-events: auto;
            background: var(--surface);
            color: var(--text);
            width: 48px;
            height: 48px;
            border-radius: 50%;
            display: flex;
            justify-content: center;
            align-items: center;
            text-decoration: none;
            box-shadow: 0 4px 15px rgba(0,0,0,0.06);
            border: 1px solid var(--border-color);
            font-size: 20px;
            cursor: pointer;
            transition: transform 0.2s ease, box-shadow 0.2s ease;
            backdrop-filter: blur(10px);
            -webkit-backdrop-filter: blur(10px);
        }
        .topbar-btn:active {
            transform: scale(0.92);
        }

        /* --- STILI MENU LATERALE DESTRO (AZIONI) --- */
        .sidebar-overlay { display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background-color: rgba(0,0,0,0.5); z-index: 2000; backdrop-filter: blur(3px); }
        .right-sidebar { position: fixed; top: 0; right: -300px; width: 280px; height: 100%; background-color: var(--surface); box-shadow: -5px 0 25px rgba(0,0,0,0.1); z-index: 2001; transition: right 0.3s cubic-bezier(0.4, 0, 0.2, 1); display: flex; flex-direction: column; }
        .right-sidebar.open { right: 0; }
        .sidebar-header { display: flex; justify-content: space-between; align-items: center; padding: calc(20px + env(safe-area-inset-top)) 20px 20px 20px; background-color: var(--primary); color: white; }
        
        /* --- STILI CALENDARIO MODERNO --- */
        #calendar { 
            background: var(--surface); 
            padding: 20px 15px; 
            border-radius: 28px; 
            margin: 0 15px 20px 15px; 
            box-shadow: 0 8px 30px rgba(0,0,0,0.04); 
            border: 2px solid var(--border-color);
        }

        /* Override FullCalendar Base */
        .fc-theme-standard td, .fc-theme-standard th, .fc-theme-standard .fc-scrollgrid {
            border: none !important;
        }
        .fc-scrollgrid {
            border-collapse: separate !important;
            border-spacing: 6px !important;
        }
        
        /* Header Giorni (Lun, Mar, ecc) */
        .fc-theme-standard th {
            background: var(--surface) !important;
        }
        .fc-col-header-cell {
            padding: 10px 0 !important;
            background-color: transparent !important;
        }
        .fc-col-header-cell-cushion {
            color: var(--text) !important;
            font-weight: 700;
            text-transform: uppercase;
            font-size: 0.75em;
            letter-spacing: 0.5px;
            text-decoration: none !important;
        }

        /* Celle dei Giorni */
        .fc-daygrid-day {
            background: var(--cell-bg) !important;
            border-radius: 12px !important;
            border: 1px solid var(--border-color) !important;
            overflow: hidden;
            transition: transform 0.2s;
        }
        .fc-daygrid-day-frame {
            min-height: 85px !important; 
            padding: 4px !important;
            cursor: pointer;
        }
        .fc-daygrid-day-number {
            font-weight: 600;
            font-size: 0.9em;
            padding: 6px !important;
            color: var(--text);
            text-decoration: none !important;
        }

        /* Giorno Corrente */
        .fc-day-today {
            background: rgba(94, 114, 228, 0.08) !important;
            border: 2px solid var(--primary) !important;
        }
        .fc-day-today .fc-daygrid-day-number {
            font-weight: 800 !important;
            background: var(--primary);
            color: white !important;
            border-radius: 50%;
            width: 24px;
            height: 24px;
            display: inline-flex;
            justify-content: center;
            align-items: center;
            margin: 4px;
            padding: 0 !important;
        }

        /* Toolbar (Mese e Bottoni) */
        .fc .fc-toolbar.fc-header-toolbar {
            margin-bottom: 25px;
            padding: 0 5px;
            gap: 10px;
        }
        .fc-toolbar-title { 
            font-weight: 800 !important; 
            font-size: 1.5em !important; 
            text-transform: capitalize; 
            color: var(--text); 
            letter-spacing: -0.5px;
        }
        .fc .fc-button-primary { 
            background: var(--surface) !important; 
            border: 1px solid var(--border-color) !important; 
            color: var(--text) !important; 
            border-radius: 12px !important; 
            text-transform: capitalize !important; 
            font-weight: 600 !important; 
            padding: 8px 14px !important;
            box-shadow: 0 2px 5px rgba(0,0,0,0.02) !important;
            transition: all 0.2s;
        }
        .fc .fc-button-primary:hover {
            background: var(--bg) !important;
        }
        .fc .fc-button-primary:not(:disabled):active, .fc .fc-button-primary:not(:disabled).fc-button-active {
            background: var(--border-color) !important;
            color: var(--text) !important;
            box-shadow: inset 0 2px 4px rgba(0,0,0,0.05) !important;
        }
        
        /* Eventi / Turni */
        .fc-event { 
            border: none !important; 
            padding: 6px 4px !important; 
            margin: 3px 2px !important; 
            border-radius: 8px !important; 
            font-weight: 700 !important; 
            font-size: 0.85em !important; 
            text-align: center; 
            cursor: pointer !important;
            box-shadow: 0 2px 4px rgba(0,0,0,0.08);
        }

        .bg-riposo { background-color: var(--riposo) !important; }
        .bg-disp { background-color: var(--disp) !important; color: #fff !important; }
        .bg-turno { background-color: var(--turno) !important; color: #fff !important; }
        .bg-modificato { background-color: #f5365c !important; color: #fff !important; }
        .bg-ferie { background-color: #20c997 !important; color: white !important; font-size: 0.75em !important; padding: 4px 2px !important; margin-bottom: 4px !important; }
        .bg-ferie-custom { font-size: 0.75em !important; padding: 4px 2px !important; margin-bottom: 4px !important; }
        #ferieModal .color-circle { width: 30px; height: 30px; margin: 4px; }

        .disclaimer-banner {
            margin: 15px; padding: 15px; background-color: rgba(255, 193, 7, 0.15);
            border: 1px solid rgba(255, 193, 7, 0.3); border-radius: 16px; color: #856404;
            font-size: 13px; text-align: center; line-height: 1.4; font-weight: 500;
        }
        [data-theme="dark"] .disclaimer-banner { color: #ffd861; }

        /* --- STILI MODALI --- */
        #welcomeModal, #stepModal, #editModal, #altroModal, #resetModal, #backupModal, #backupTelegramInfoModal, #imageModal, #jumpModal, #icsModal, #multiEditModal, #cambioBibbiaModal, #pdfTipo2Modal, #coloriRotazioneModal, #ferieModal, #pdfSyncModal, #mansioneModal, #condivisioneModal, #nuovaCondivisioneModal, #richiesteCondivisioneModal, #calendarioCollegaModal, #dettaglioTurnoCollegaModal { display: none; position: fixed; z-index: 9999; left: 0; top: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); }
        .modal-content { background: var(--surface); color: var(--text); margin: 15% auto; padding: 25px; width: 85%; max-width: 400px; border-radius: 28px; box-shadow: 0 15px 35px rgba(0,0,0,0.2); text-align: center; max-height: 80vh; overflow-y: auto; border: 1px solid var(--border-color); }

        select, input[type="text"], input[type="date"], input[type="number"] { width: 100%; box-sizing: border-box; margin: 15px 0; padding: 15px; border: 2px solid var(--border-color); border-radius: 14px; font-size: 16px; background: var(--bg); color: var(--text); -webkit-appearance: none; font-family: 'Inter', sans-serif; font-weight: 500; transition: border-color 0.2s; }
        select:focus, input:focus { border-color: var(--primary); outline: none; }
        .btn { padding: 16px; border: none; border-radius: 16px; color: white; cursor: pointer; width: 100%; margin-top: 10px; font-weight: 700; font-size: 15px; font-family: 'Inter', sans-serif; transition: transform 0.1s, opacity 0.2s; }
        .btn:active { transform: scale(0.97); }
        /* Pulsanti tondi del turno: immagine e dettagli */
        .azioni-turno { display: flex; justify-content: center; gap: 18px; margin-bottom: 15px; }
        .btn-tondo { width: 56px; height: 56px; border-radius: 50%; border: none; color: white; font-size: 22px; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(0,0,0,0.15); transition: transform 0.1s, opacity 0.2s; }
        .btn-tondo:active { transform: scale(0.93); }
        /* la finestra dettagli turno (turno-view.js) deve stare sopra le modali del calendario (z-index 9999) */
        :root { --tv-z-turno: 9999; }
        /* lente di ricerca del calendario: glifo Font Awesome (f002 = magnifying-glass) al posto dell'emoji */
        .fc .fc-btnSalto-button { font-family: "Font Awesome 6 Free"; font-weight: 900; }
        .btn-reset { padding: 12px 15px; width: auto; font-size: 14px; }
        .instruction-text { font-size: 15px; line-height: 1.6; color: var(--text-muted); margin-bottom: 10px; }
        
        .color-circle { width: 40px; height: 40px; border-radius: 50%; display: inline-block; margin: 6px; cursor: pointer; box-shadow: 0 4px 6px rgba(0,0,0,0.1); transition: transform 0.2s, border 0.2s; }
        .color-circle.selected { border: 3px solid var(--text); transform: scale(1.15); box-shadow: 0 6px 12px rgba(0,0,0,0.2); }
        .color-yellow { background: #f1c40f; }
        .color-orange { background: #fd7e14; }
        .color-red { background: #f5365c; }
        .color-pink { background: #e83e8c; }
        .color-purple { background: #8965e0; }
        .color-blue { background: #5e72e4; }
        .color-teal { background: #11cdef; }
        .color-green { background: #2dce89; }
        
        #coloriRotazioneModal .color-circle { width: 30px; height: 30px; margin: 4px; }

        /* --- OTTIMIZZAZIONI MOBILE ESTREME --- */
        @media (max-width: 500px) {
            .fc .fc-toolbar.fc-header-toolbar {
                display: flex;
                flex-wrap: wrap;
                justify-content: space-between !important;
                align-items: center;
                margin-bottom: 15px;
                gap: 10px 0; /* Gap verticale tra la riga del Mese e la riga dei pulsanti */
            }
            .fc-toolbar-chunk {
                display: flex;
                align-items: center;
            }
            /* 1) Il Titolo (Mese) occupa l'intera larghezza, spinto in cima (Riga 1) */
            .fc-toolbar-chunk:nth-child(2) {
                width: 100% !important;
                order: 1 !important; 
                justify-content: center !important;
            }
            /* 2) Chunk Frecce a Destra (Riga 2) */
            .fc-toolbar-chunk:has(.fc-prev-button) {
                order: 3 !important; 
                justify-content: flex-end !important;
            }
            /* 3) Chunk Cerca e Oggi a Sinistra (Riga 2) */
            .fc-toolbar-chunk:has(.fc-today-button), 
            .fc-toolbar-chunk:not(:nth-child(2)):not(:has(.fc-prev-button)) {
                order: 2 !important; 
                justify-content: flex-start !important;
            }
            
            /* Fallback di sicurezza per vecchi browser */
            @supports not selector(:has(a)) {
                .fc-toolbar-chunk:nth-child(1) { order: 3; justify-content: flex-end; }
                .fc-toolbar-chunk:nth-child(3) { order: 2; justify-content: flex-start; }
            }

            .fc-toolbar-title {
                font-size: 1.35em !important;
            }
            .fc .fc-button-primary { 
                padding: 6px 12px !important; 
                font-size: 0.9em !important;
            }

            /* Fix giorni schiacciati (recupero pixel laterali e spaziatura) */
            #calendar { 
                padding: 12px 5px; 
                margin: 0 8px 20px 8px; 
                border-radius: 20px; 
            }
            .fc-scrollgrid { 
                border-spacing: 2px !important; 
            }
            .fc-col-header-cell {
                padding: 8px 0 !important;
            }
            .fc-col-header-cell-cushion {
                font-size: 0.7em;
            }
            .fc-daygrid-day-frame { 
                min-height: 70px !important; 
                padding: 2px !important; 
            }
            .fc-daygrid-day-number {
                font-size: 0.8em;
                padding: 4px !important;
            }
            
            /* Giorno corrente su mobile */
            .fc-day-today .fc-daygrid-day-number {
                width: 20px;
                height: 20px;
                font-size: 0.8em;
            }

            /* Eventi adattati */
            .fc-event { 
                font-size: 0.7em !important; 
                padding: 3px 1px !important; 
                margin: 2px 1px !important; 
                border-radius: 6px !important;
            }

            .modal-content { padding: 20px; }
        }
`;

const HTML_CALENDARIO = `
<div id="sidebar-overlay" class="sidebar-overlay" onclick="chiudiMenuDestro();"></div>

<div id="right-sidebar" class="right-sidebar">
    <div class="sidebar-header">
        <h3 style="margin:0; font-weight: 700;">Menu Azioni</h3>
        <button style="background:none; border:none; color:white; font-size:24px; cursor:pointer;" onclick="chiudiMenuDestro()"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div style="padding: 20px; display: flex; flex-direction: column; gap: 15px; overflow-y: auto;">
        
        <div style="background: var(--bg); padding: 15px; border-radius: 16px; margin-bottom: 5px; border: 1px solid var(--border-color);">
            <h4 style="margin: 0 0 12px 0; color: var(--text); font-size: 15px;"><i class="fa-solid fa-share-nodes"></i> Condivisione Turni</h4>
            <button class="btn btn-reset" style="background: var(--primary); color: white; margin:0; width:100%; font-weight: bold; position: relative;" onclick="apriCondivisioneModal()">
                <i class="fa-solid fa-users"></i> Gestisci Condivisioni
                <span id="badgeCondivisioniMenu" style="display:none; position:absolute; top:-6px; right:-6px; background:#f5365c; color:white; border-radius:50%; font-size:11px; width:20px; height:20px; align-items:center; justify-content:center; border:2px solid var(--bg);"></span>
            </button>
            <div id="listaCondivisioniSidebar" style="margin-top: 10px; display: flex; flex-direction: column; gap: 8px;"></div>
        </div>
        <button class="btn btn-reset" style="background: #2dce89; margin:0; width:100%;" onclick="apriMultiEdit()"><i class="fa-solid fa-pen-to-square"></i> Modifica Multipla</button>
        <button class="btn btn-reset" style="background: #11cdef; margin:0; width:100%;" onclick="apriColoriRotazione()"><i class="fa-solid fa-palette"></i> Colori Rotazione</button>
        <button class="btn btn-reset" style="background: #fd7e14; margin:0; width:100%;" onclick="apriMansioneModal()"><i class="fa-solid fa-id-badge"></i> Mansione</button>
        <hr style="width: 100%; border: 0; border-top: 1px solid var(--border-color);">
        
        <button class="btn btn-reset" style="background: #5e72e4; margin:0; width:100%;" onclick="scaricaPDF()"><i class="fa-solid fa-file-pdf"></i> Esporta PDF (Tipo 1)</button>
        <button class="btn btn-reset" style="background: #5e72e4; margin:0; width:100%;" onclick="apriPdfTipo2Modal()"><i class="fa-solid fa-file-pdf"></i> Esporta PDF (Tipo 2)</button>
        
        <button class="btn btn-reset" style="background: #5e72e4; margin:0; width:100%;" onclick="apriIcsModal()"><i class="fa-solid fa-calendar-arrow-down"></i> Esporta ICS</button>
        <hr style="width: 100%; border: 0; border-top: 1px solid var(--border-color);">
        
        <button class="btn btn-reset" style="background: #20c997; margin:0; width:100%;" onclick="apriFerieModal()"><i class="fa-solid fa-umbrella-beach"></i> Ferie Programmate</button>
        
        <input type="file" id="pdfBibbiaInput" style="display:none" accept=".pdf" onchange="elaboraPdfBibbia(event)">
        <button class="btn btn-reset" style="background: #e83e8c; margin:0; width:100%;" onclick="document.getElementById('pdfBibbiaInput').click()"><i class="fa-solid fa-file-import"></i> Sincronizza da PDF</button>

        <button class="btn btn-reset" style="background: #f1c40f; color: #32325d; margin:0; width:100%;" onclick="apriCambioBibbia()"><i class="fa-solid fa-rotate"></i> Cambio Bibbia</button>
        <button class="btn btn-reset" style="background: #adb5bd; margin:0; width:100%;" onclick="apriBackup()"><i class="fa-solid fa-floppy-disk"></i> Backup Dati</button>
        <button class="btn btn-reset" style="background: #f5365c; margin:0; width:100%;" onclick="apriReset()"><i class="fa-solid fa-trash-can"></i> Reset Totale</button>
    </div>
</div>

<div id="topBar">
    <a href="index.html" class="topbar-btn" aria-label="Torna alla Home">
        <i class="fa-solid fa-house"></i>
    </a>
    <div style="flex-grow: 1;"></div>
    <button class="topbar-btn" onclick="apriMenuDestro()" aria-label="Menu Azioni" style="position: relative;">
        <i class="fa-solid fa-ellipsis-vertical"></i>
        <span id="badgeMenuAzioni" style="display:none; position:absolute; top:-2px; right:-2px; background:#f5365c; color:white; border-radius:50%; font-size:11px; width:18px; height:18px; align-items:center; justify-content:center; border:2px solid var(--surface); pointer-events:none;"></span>
    </button>
</div>

<!-- ================= MODALS ================= -->

<div id="pdfSyncModal">
    <div class="modal-content" style="max-height: 85vh; display: flex; flex-direction: column;">
        <h3 style="color: #e83e8c; margin-top: 0;"><i class="fa-solid fa-file-pdf"></i> Sincronizzazione PDF</h3>
        <p class="instruction-text" style="font-size: 14px;">Seleziona i turni da aggiornare rispetto al calendario attuale:</p>
        
        <div id="pdfSyncList" style="text-align: left; overflow-y: auto; flex: 1; border: 1px solid var(--border-color); border-radius: 14px; padding: 10px; margin-bottom: 15px;">
            </div>
        
        <button class="btn" style="background: #2dce89; margin-top: auto;" onclick="applicaModifichePdf()">Applica Modifiche</button>
        <button class="btn" style="background: var(--bg); color: var(--text-muted); margin-top: 10px;" onclick="chiudiPdfSyncModal()">Annulla</button>
    </div>
</div>

<div id="mansioneModal" onclick="chiudiMansioneSeSfondo(event)">
    <div class="modal-content">
        <h3 style="color: #fd7e14; margin-top: 0;"><i class="fa-solid fa-id-badge"></i> Mansione Turni</h3>
        <p class="instruction-text" style="font-size: 14px;">I codici dei turni vengono visualizzati in base alla mansione selezionata.</p>
        
        <label style="font-size: 14px; color: var(--text-muted); text-align: left; display: block; margin-top: 10px; font-weight:bold;">Mansione per questo profilo:</label>
        <select id="selectMansioneProfilo">
            <option value="">Nessuna conversione (Default rotazione)</option>
            <option value="Marinaio">Marinaio</option>
            <option value="Timoniere">Timoniere</option>
            <option value="Marinaio polivalente">Marinaio polivalente</option>
            <option value="Comandante">Comandante</option>
            <option value="Preposto al comando">Preposto al comando</option>
            <option value="Direttore di macchina">Direttore di macchina</option>
        </select>
        
        <button class="btn" style="background: #fd7e14; margin-top: 15px;" onclick="salvaMansione()">Salva Mansione</button>
        <button class="btn" style="background: var(--bg); color: var(--text-muted); margin-top: 10px;" onclick="chiudiMansioneModal()">Chiudi</button>
    </div>
</div>

<div id="condivisioneModal">
    <div class="modal-content" style="max-height: 85vh; display: flex; flex-direction: column;">
        <h3 style="color: var(--primary); margin-top: 0;"><i class="fa-solid fa-share-nodes"></i> Condivisione Turni</h3>
        <p class="instruction-text" style="font-size: 14px;">Condividi i tuoi turni con un collega. La condivisione diventa attiva solo quando entrambi si accettano a vicenda.</p>

        <div style="display: flex; gap: 10px; margin-bottom: 15px;">
            <button class="btn" style="background: #2dce89; margin: 0; flex: 1;" onclick="apriNuovaCondivisioneModal()"><i class="fa-solid fa-plus"></i> Nuova condivisione</button>
            <button class="btn" style="background: #fd7e14; margin: 0; flex: 1; position: relative;" onclick="apriRichiesteCondivisioneModal()">
                <i class="fa-solid fa-inbox"></i> Richieste
                <span id="badgeRichieste" style="display:none; position:absolute; top:-6px; right:-6px; background:#f5365c; color:white; border-radius:50%; font-size:11px; width:20px; height:20px; align-items:center; justify-content:center;"></span>
            </button>
        </div>

        <label style="font-size: 13px; color: var(--text-muted); text-align: left; display: block; font-weight: bold;">Colleghi condivisi:</label>
        <div id="listaCondivisioniGestione" style="text-align: left; overflow-y: auto; flex: 1; margin-top: 10px;">
            <p style="color: var(--text-muted); font-size: 13px;">Caricamento...</p>
        </div>

        <button class="btn" style="background: var(--bg); color: var(--text-muted); margin-top: 15px;" onclick="chiudiCondivisioneModal()">Chiudi</button>
    </div>
</div>

<div id="nuovaCondivisioneModal">
    <div class="modal-content">
        <h3 style="color: #2dce89; margin-top: 0;"><i class="fa-solid fa-plus"></i> Nuova Condivisione</h3>
        <p class="instruction-text" style="font-size: 14px;">Inserisci la matricola del collega a cui inviare la richiesta di condivisione.</p>
        <input type="text" id="inputMatricolaCondivisione" placeholder="Matricola collega" oninput="this.value = this.value.toUpperCase();" onkeydown="if(event.key === 'Enter') inviaRichiestaCondivisione();">
        <button class="btn" style="background: #2dce89; margin-top: 10px;" onclick="inviaRichiestaCondivisione()">Invia Richiesta</button>
        <button class="btn" style="background: var(--bg); color: var(--text-muted); margin-top: 10px;" onclick="chiudiNuovaCondivisioneModal()">Annulla</button>
    </div>
</div>

<div id="richiesteCondivisioneModal">
    <div class="modal-content" style="max-height: 85vh; display: flex; flex-direction: column;">
        <h3 style="color: #fd7e14; margin-top: 0;"><i class="fa-solid fa-inbox"></i> Richieste di Condivisione</h3>

        <label style="font-size: 13px; color: var(--text-muted); text-align: left; font-weight: bold;">Ricevute:</label>
        <div id="listaRichiesteRicevute" style="text-align: left; overflow-y: auto; margin-bottom: 15px;">
            <p style="color: var(--text-muted); font-size: 13px;">Caricamento...</p>
        </div>

        <label style="font-size: 13px; color: var(--text-muted); text-align: left; font-weight: bold;">Inviate (in attesa):</label>
        <div id="listaRichiesteInviate" style="text-align: left; overflow-y: auto; flex: 1;">
            <p style="color: var(--text-muted); font-size: 13px;">Caricamento...</p>
        </div>

        <button class="btn" style="background: var(--bg); color: var(--text-muted); margin-top: 15px;" onclick="chiudiRichiesteCondivisioneModal()">Chiudi</button>
    </div>
</div>

<div id="calendarioCollegaModal">
    <div class="modal-content" style="max-height: 92vh; margin: 4vh auto; display: flex; flex-direction: column; max-width: 700px; position: relative; box-sizing: border-box; padding-top: 45px;">
        <button onclick="chiudiCalendarioCollegaModal()" aria-label="Chiudi" style="position: absolute; top: 12px; right: 12px; background: var(--bg); border: 1px solid var(--border-color); color: var(--text-muted); width: 34px; height: 34px; border-radius: 50%; font-size: 18px; cursor: pointer; display: flex; align-items: center; justify-content: center; line-height: 1;">&times;</button>
        <h3 id="titoloCalendarioCollega" style="margin-top: 0; color: var(--primary);">Turni Collega</h3>
        <div id="calendarCollega" style="overflow-y: auto; flex: 1; min-height: 0;"></div>
    </div>
</div>

<div id="dettaglioTurnoCollegaModal">
    <div class="modal-content">
        <h3 id="modalDateCollega" style="margin-top:0;">Data</h3>
        <div id="infoTurniAreaCollega" style="font-size:0.9em; margin-bottom:15px; padding:12px; background:var(--bg); border: 1px solid var(--border-color); border-radius:14px; text-align:left; color:var(--text-muted);"></div>
        <div id="azioniTurnoCollega" class="azioni-turno" style="display: none;">
            <button id="btnImmagineTurnoCollega" class="btn-tondo" style="background: #2dce89;" onclick="apriImmagineTurno()" title="Mostra immagine turno" aria-label="Mostra immagine turno"><i class="fa-regular fa-image"></i></button>
            <button id="btnDettaglioTurnoCollega" class="btn-tondo" style="background: var(--primary);" onclick="apriDettaglioTurnoView()" title="Dettagli turno" aria-label="Dettagli turno"><i class="fa-solid fa-list-ul"></i></button>
        </div>
        <button class="btn" style="background: var(--bg); color: var(--text-muted);" onclick="chiudiDettaglioTurnoCollegaModal()">Chiudi</button>
    </div>
</div>

<div id="ferieModal">
    <div class="modal-content" style="padding: 20px;">
        <h3 style="color: #20c997; margin-top: 0;"><i class="fa-solid fa-umbrella-beach"></i> Ferie Programmate</h3>
        
        <div style="display: flex; margin-bottom: 20px; border-radius: 12px; overflow: hidden; border: 1px solid #20c997; padding: 2px;">
            <button id="btnTabFerieBase" style="flex:1; padding:10px; border:none; background:#20c997; color:white; font-weight:bold; cursor:pointer; font-family:'Inter'; border-radius: 10px;" onclick="switchFerieTab('base')">Impostazioni</button>
            <button id="btnTabFerieScambio" style="flex:1; padding:10px; border:none; background:transparent; color:#20c997; font-weight:bold; cursor:pointer; font-family:'Inter'; border-radius: 10px;" onclick="switchFerieTab('scambio')">Scambio</button>
        </div>

        <div id="ferieBaseSection" style="display: block;">
            <p class="instruction-text" style="font-size: 14px; margin-bottom: 15px;">Imposta il tuo gruppo base. Gli anni successivi verranno calcolati in automatico.</p>
            <div style="text-align: left; margin-bottom: 15px;">
                <label style="font-weight: bold; font-size: 14px; color: var(--text-muted);">Anno di partenza (Base):</label>
                <input type="number" id="ferieAnnoBase" placeholder="Es. 2026">
                
                <label style="font-weight: bold; font-size: 14px; color: var(--text-muted); margin-top: 10px; display: block;">Periodo Estivo Base:</label>
                <select id="ferieEstiveBase">
                    <option value="-1">Nessuna / Non lo so</option>
                </select>
                
                <label style="font-weight: bold; font-size: 14px; color: var(--text-muted); margin-top: 10px; display: block;">Periodo Invernale Base:</label>
                <select id="ferieInvernaliBase">
                    <option value="-1">Nessuna / Non lo so</option>
                </select>
            </div>
        </div>

        <div id="ferieScambioSection" style="display: none;">
            <p style="font-size: 13px; color: var(--text-muted); text-align: left; margin-bottom: 15px;">Sostituisci il periodo calcolato in automatico per un singolo anno (es. scambio con collega).</p>
            <div style="text-align: left; margin-bottom: 15px;">
                <label style="font-weight: bold; font-size: 14px; color: var(--text-muted);">Anno dello scambio:</label>
                <input type="number" id="ferieScambioAnno" placeholder="Es. 2026">
                
                <label style="font-weight: bold; font-size: 14px; color: var(--text-muted); margin-top: 10px; display: block;">Nuovo Periodo Estivo:</label>
                <select id="ferieEstiveScambio">
                    <option value="-1">Mantieni Automatico</option>
                </select>
                
                <label style="font-weight: bold; font-size: 14px; color: var(--text-muted); margin-top: 10px; display: block;">Nuovo Periodo Invernale:</label>
                <select id="ferieInvernaliScambio">
                    <option value="-1">Mantieni Automatico</option>
                </select>
            </div>
        </div>

        <div style="text-align: left; margin-bottom: 15px;">
            <label style="font-weight: bold; font-size: 14px; color: var(--text-muted); display: block; margin-bottom: 5px;">Colore riga sul calendario:</label>
            <div id="ferieColoreContainer" style="display: flex; justify-content: flex-start; flex-wrap: wrap;">
                <div class="color-circle" style="background: #20c997;" data-color="" title="Predefinito" onclick="selezionaColoreFerie('', this)"></div>
                <div class="color-circle color-yellow" data-color="#f1c40f" onclick="selezionaColoreFerie('#f1c40f', this)"></div>
                <div class="color-circle color-orange" data-color="#fd7e14" onclick="selezionaColoreFerie('#fd7e14', this)"></div>
                <div class="color-circle color-red" data-color="#f5365c" onclick="selezionaColoreFerie('#f5365c', this)"></div>
                <div class="color-circle color-pink" data-color="#e83e8c" onclick="selezionaColoreFerie('#e83e8c', this)"></div>
                <div class="color-circle color-purple" data-color="#8965e0" onclick="selezionaColoreFerie('#8965e0', this)"></div>
                <div class="color-circle color-blue" data-color="#5e72e4" onclick="selezionaColoreFerie('#5e72e4', this)"></div>
                <div class="color-circle color-teal" data-color="#11cdef" onclick="selezionaColoreFerie('#11cdef', this)"></div>
                <div class="color-circle color-green" data-color="#2dce89" onclick="selezionaColoreFerie('#2dce89', this)"></div>
            </div>
        </div>

        <button class="btn" style="background: #20c997; margin-top: 10px;" onclick="salvaFerie()">Salva Configurazioni</button>
        <button class="btn" style="background: #f5365c; margin-top: 10px;" onclick="resetFerie()">Reset Dati Ferie</button>
        <button class="btn" style="background: var(--bg); color: var(--text-muted); margin-top: 10px;" onclick="chiudiFerieModal()">Chiudi</button>
    </div>
</div>

<div id="coloriRotazioneModal">
    <div class="modal-content" style="padding: 20px;">
        <h3 style="color: #11cdef; margin-top: 0;"><i class="fa-solid fa-palette"></i> Colori Rotazione</h3>
        <p class="instruction-text" style="font-size: 14px; margin-bottom: 20px;">Assegna un colore per ogni giorno lavorativo della tua rotazione.</p>
        
        <div style="margin-bottom: 12px; text-align: left; padding-bottom: 10px; border-bottom: 2px dashed var(--border-color);">
            <div style="font-weight: bold; color: var(--riposo); font-size: 14px; margin-bottom: 5px;">Giorno di Riposo (RI / AL):</div>
            <div class="day-riposo" style="display: flex; justify-content: flex-start; flex-wrap: wrap;">
                <div class="color-circle" style="background: var(--bg); border: 1px solid var(--border-color); display:flex; align-items:center; justify-content:center; font-size:12px; color: var(--text);" data-color="" onclick="selezionaColoreRotazione('riposo', '', this)"><i class="fa-solid fa-xmark"></i></div>
                <div class="color-circle color-yellow" data-color="#f1c40f" onclick="selezionaColoreRotazione('riposo', '#f1c40f', this)"></div>
                <div class="color-circle color-orange" data-color="#fd7e14" onclick="selezionaColoreRotazione('riposo', '#fd7e14', this)"></div>
                <div class="color-circle color-red" data-color="#f5365c" onclick="selezionaColoreRotazione('riposo', '#f5365c', this)"></div>
                <div class="color-circle color-pink" data-color="#e83e8c" onclick="selezionaColoreRotazione('riposo', '#e83e8c', this)"></div>
                <div class="color-circle color-purple" data-color="#8965e0" onclick="selezionaColoreRotazione('riposo', '#8965e0', this)"></div>
                <div class="color-circle color-blue" data-color="#5e72e4" onclick="selezionaColoreRotazione('riposo', '#5e72e4', this)"></div>
                <div class="color-circle color-teal" data-color="#11cdef" onclick="selezionaColoreRotazione('riposo', '#11cdef', this)"></div>
                <div class="color-circle color-green" data-color="#2dce89" onclick="selezionaColoreRotazione('riposo', '#2dce89', this)"></div>
            </div>
        </div>
        
        <div style="margin-bottom: 12px; text-align: left;">
            <div style="font-weight: bold; color: var(--text-muted); font-size: 14px; margin-bottom: 5px;">1° Giorno:</div>
            <div class="day-1" style="display: flex; justify-content: flex-start; flex-wrap: wrap;">
                <div class="color-circle" style="background: var(--bg); border: 1px solid var(--border-color); display:flex; align-items:center; justify-content:center; font-size:12px; color: var(--text);" data-color="" onclick="selezionaColoreRotazione(1, '', this)"><i class="fa-solid fa-xmark"></i></div>
                <div class="color-circle color-yellow" data-color="#f1c40f" onclick="selezionaColoreRotazione(1, '#f1c40f', this)"></div>
                <div class="color-circle color-orange" data-color="#fd7e14" onclick="selezionaColoreRotazione(1, '#fd7e14', this)"></div>
                <div class="color-circle color-red" data-color="#f5365c" onclick="selezionaColoreRotazione(1, '#f5365c', this)"></div>
                <div class="color-circle color-pink" data-color="#e83e8c" onclick="selezionaColoreRotazione(1, '#e83e8c', this)"></div>
                <div class="color-circle color-purple" data-color="#8965e0" onclick="selezionaColoreRotazione(1, '#8965e0', this)"></div>
                <div class="color-circle color-blue" data-color="#5e72e4" onclick="selezionaColoreRotazione(1, '#5e72e4', this)"></div>
                <div class="color-circle color-teal" data-color="#11cdef" onclick="selezionaColoreRotazione(1, '#11cdef', this)"></div>
                <div class="color-circle color-green" data-color="#2dce89" onclick="selezionaColoreRotazione(1, '#2dce89', this)"></div>
            </div>
        </div>
        
        <div style="margin-bottom: 12px; text-align: left;">
            <div style="font-weight: bold; color: var(--text-muted); font-size: 14px; margin-bottom: 5px;">2° Giorno:</div>
            <div class="day-2" style="display: flex; justify-content: flex-start; flex-wrap: wrap;">
                <div class="color-circle" style="background: var(--bg); border: 1px solid var(--border-color); display:flex; align-items:center; justify-content:center; font-size:12px; color: var(--text);" data-color="" onclick="selezionaColoreRotazione(2, '', this)"><i class="fa-solid fa-xmark"></i></div>
                <div class="color-circle color-yellow" data-color="#f1c40f" onclick="selezionaColoreRotazione(2, '#f1c40f', this)"></div>
                <div class="color-circle color-orange" data-color="#fd7e14" onclick="selezionaColoreRotazione(2, '#fd7e14', this)"></div>
                <div class="color-circle color-red" data-color="#f5365c" onclick="selezionaColoreRotazione(2, '#f5365c', this)"></div>
                <div class="color-circle color-pink" data-color="#e83e8c" onclick="selezionaColoreRotazione(2, '#e83e8c', this)"></div>
                <div class="color-circle color-purple" data-color="#8965e0" onclick="selezionaColoreRotazione(2, '#8965e0', this)"></div>
                <div class="color-circle color-blue" data-color="#5e72e4" onclick="selezionaColoreRotazione(2, '#5e72e4', this)"></div>
                <div class="color-circle color-teal" data-color="#11cdef" onclick="selezionaColoreRotazione(2, '#11cdef', this)"></div>
                <div class="color-circle color-green" data-color="#2dce89" onclick="selezionaColoreRotazione(2, '#2dce89', this)"></div>
            </div>
        </div>
        
        <div style="margin-bottom: 12px; text-align: left;">
            <div style="font-weight: bold; color: var(--text-muted); font-size: 14px; margin-bottom: 5px;">3° Giorno:</div>
            <div class="day-3" style="display: flex; justify-content: flex-start; flex-wrap: wrap;">
                <div class="color-circle" style="background: var(--bg); border: 1px solid var(--border-color); display:flex; align-items:center; justify-content:center; font-size:12px; color: var(--text);" data-color="" onclick="selezionaColoreRotazione(3, '', this)"><i class="fa-solid fa-xmark"></i></div>
                <div class="color-circle color-yellow" data-color="#f1c40f" onclick="selezionaColoreRotazione(3, '#f1c40f', this)"></div>
                <div class="color-circle color-orange" data-color="#fd7e14" onclick="selezionaColoreRotazione(3, '#fd7e14', this)"></div>
                <div class="color-circle color-red" data-color="#f5365c" onclick="selezionaColoreRotazione(3, '#f5365c', this)"></div>
                <div class="color-circle color-pink" data-color="#e83e8c" onclick="selezionaColoreRotazione(3, '#e83e8c', this)"></div>
                <div class="color-circle color-purple" data-color="#8965e0" onclick="selezionaColoreRotazione(3, '#8965e0', this)"></div>
                <div class="color-circle color-blue" data-color="#5e72e4" onclick="selezionaColoreRotazione(3, '#5e72e4', this)"></div>
                <div class="color-circle color-teal" data-color="#11cdef" onclick="selezionaColoreRotazione(3, '#11cdef', this)"></div>
                <div class="color-circle color-green" data-color="#2dce89" onclick="selezionaColoreRotazione(3, '#2dce89', this)"></div>
            </div>
        </div>
        
        <div style="margin-bottom: 12px; text-align: left;">
            <div style="font-weight: bold; color: var(--text-muted); font-size: 14px; margin-bottom: 5px;">4° Giorno:</div>
            <div class="day-4" style="display: flex; justify-content: flex-start; flex-wrap: wrap;">
                <div class="color-circle" style="background: var(--bg); border: 1px solid var(--border-color); display:flex; align-items:center; justify-content:center; font-size:12px; color: var(--text);" data-color="" onclick="selezionaColoreRotazione(4, '', this)"><i class="fa-solid fa-xmark"></i></div>
                <div class="color-circle color-yellow" data-color="#f1c40f" onclick="selezionaColoreRotazione(4, '#f1c40f', this)"></div>
                <div class="color-circle color-orange" data-color="#fd7e14" onclick="selezionaColoreRotazione(4, '#fd7e14', this)"></div>
                <div class="color-circle color-red" data-color="#f5365c" onclick="selezionaColoreRotazione(4, '#f5365c', this)"></div>
                <div class="color-circle color-pink" data-color="#e83e8c" onclick="selezionaColoreRotazione(4, '#e83e8c', this)"></div>
                <div class="color-circle color-purple" data-color="#8965e0" onclick="selezionaColoreRotazione(4, '#8965e0', this)"></div>
                <div class="color-circle color-blue" data-color="#5e72e4" onclick="selezionaColoreRotazione(4, '#5e72e4', this)"></div>
                <div class="color-circle color-teal" data-color="#11cdef" onclick="selezionaColoreRotazione(4, '#11cdef', this)"></div>
                <div class="color-circle color-green" data-color="#2dce89" onclick="selezionaColoreRotazione(4, '#2dce89', this)"></div>
            </div>
        </div>
        
        <div style="margin-bottom: 12px; text-align: left;">
            <div style="font-weight: bold; color: var(--text-muted); font-size: 14px; margin-bottom: 5px;">5° Giorno:</div>
            <div class="day-5" style="display: flex; justify-content: flex-start; flex-wrap: wrap;">
                <div class="color-circle" style="background: var(--bg); border: 1px solid var(--border-color); display:flex; align-items:center; justify-content:center; font-size:12px; color: var(--text);" data-color="" onclick="selezionaColoreRotazione(5, '', this)"><i class="fa-solid fa-xmark"></i></div>
                <div class="color-circle color-yellow" data-color="#f1c40f" onclick="selezionaColoreRotazione(5, '#f1c40f', this)"></div>
                <div class="color-circle color-orange" data-color="#fd7e14" onclick="selezionaColoreRotazione(5, '#fd7e14', this)"></div>
                <div class="color-circle color-red" data-color="#f5365c" onclick="selezionaColoreRotazione(5, '#f5365c', this)"></div>
                <div class="color-circle color-pink" data-color="#e83e8c" onclick="selezionaColoreRotazione(5, '#e83e8c', this)"></div>
                <div class="color-circle color-purple" data-color="#8965e0" onclick="selezionaColoreRotazione(5, '#8965e0', this)"></div>
                <div class="color-circle color-blue" data-color="#5e72e4" onclick="selezionaColoreRotazione(5, '#5e72e4', this)"></div>
                <div class="color-circle color-teal" data-color="#11cdef" onclick="selezionaColoreRotazione(5, '#11cdef', this)"></div>
                <div class="color-circle color-green" data-color="#2dce89" onclick="selezionaColoreRotazione(5, '#2dce89', this)"></div>
            </div>
        </div>
        
        <div style="margin-bottom: 12px; text-align: left;">
            <div style="font-weight: bold; color: var(--text-muted); font-size: 14px; margin-bottom: 5px;">6° Giorno:</div>
            <div class="day-6" style="display: flex; justify-content: flex-start; flex-wrap: wrap;">
                <div class="color-circle" style="background: var(--bg); border: 1px solid var(--border-color); display:flex; align-items:center; justify-content:center; font-size:12px; color: var(--text);" data-color="" onclick="selezionaColoreRotazione(6, '', this)"><i class="fa-solid fa-xmark"></i></div>
                <div class="color-circle color-yellow" data-color="#f1c40f" onclick="selezionaColoreRotazione(6, '#f1c40f', this)"></div>
                <div class="color-circle color-orange" data-color="#fd7e14" onclick="selezionaColoreRotazione(6, '#fd7e14', this)"></div>
                <div class="color-circle color-red" data-color="#f5365c" onclick="selezionaColoreRotazione(6, '#f5365c', this)"></div>
                <div class="color-circle color-pink" data-color="#e83e8c" onclick="selezionaColoreRotazione(6, '#e83e8c', this)"></div>
                <div class="color-circle color-purple" data-color="#8965e0" onclick="selezionaColoreRotazione(6, '#8965e0', this)"></div>
                <div class="color-circle color-blue" data-color="#5e72e4" onclick="selezionaColoreRotazione(6, '#5e72e4', this)"></div>
                <div class="color-circle color-teal" data-color="#11cdef" onclick="selezionaColoreRotazione(6, '#11cdef', this)"></div>
                <div class="color-circle color-green" data-color="#2dce89" onclick="selezionaColoreRotazione(6, '#2dce89', this)"></div>
            </div>
        </div>
        
        <button class="btn" style="background: #11cdef; margin-top: 15px;" onclick="salvaColoriRotazione()">Salva Modifiche</button>
        <button class="btn" style="background: var(--bg); color: var(--text-muted); margin-top: 10px;" onclick="chiudiColoriRotazione()">Annulla</button>
    </div>
</div>

<div id="pdfTipo2Modal">
    <div class="modal-content">
        <h3 style="color: #5e72e4; margin-top: 0;"><i class="fa-solid fa-file-pdf"></i> Esporta PDF (Tipo 2)</h3>
        <p class="instruction-text" style="font-size: 14px;">Seleziona mese e anno per esportare la lista dei turni.</p>
        
        <div style="display: flex; gap: 10px; margin-bottom: 10px;">
            <select id="pdfTipo2Mese" style="flex: 1; margin: 0;">
                <option value="01">Gennaio</option>
                <option value="02">Febbraio</option>
                <option value="03">Marzo</option>
                <option value="04">Aprile</option>
                <option value="05">Maggio</option>
                <option value="06">Giugno</option>
                <option value="07">Luglio</option>
                <option value="08">Agosto</option>
                <option value="09">Settembre</option>
                <option value="10">Ottobre</option>
                <option value="11">Novembre</option>
                <option value="12">Dicembre</option>
            </select>
            <input type="number" id="pdfTipo2Anno" style="flex: 1; margin: 0; padding: 15px;">
        </div>
        
        <button class="btn" style="background: #5e72e4;" onclick="generaPdfTipo2()"><i class="fa-solid fa-download"></i> Scarica PDF</button>
        <button class="btn" style="background: var(--bg); color: var(--text-muted); margin-top: 15px;" onclick="chiudiPdfTipo2Modal()">Annulla</button>
    </div>
</div>

<div id="multiEditModal">
    <div class="modal-content">
        <h3 style="color: #2dce89; margin-top: 0;"><i class="fa-solid fa-pen-to-square"></i> Modifica Multipla</h3>
        <p class="instruction-text" style="font-size: 14px;">Applica lo stesso turno a più giorni consecutivi (es. FERIE).</p>
        
        <label style="font-size: 14px; color: var(--text-muted); text-align: left; display: block; margin-top: 10px; font-weight:bold;">Da (Inizio):</label>
        <input type="date" id="multiStart">
        
        <label style="font-size: 14px; color: var(--text-muted); text-align: left; display: block; margin-top: 10px; font-weight:bold;">A (Fine):</label>
        <input type="date" id="multiEnd">
        
        <label style="font-size: 14px; color: var(--text-muted); text-align: left; display: block; margin-top: 10px; font-weight:bold;">Turno da inserire:</label>
        <input type="text" id="multiTurno" placeholder="Es. FER, KMAL..." oninput="this.value = this.value.toUpperCase();">
        
        <label style="display: flex; align-items: center; font-size: 14px; color: var(--text-muted); margin-top: 15px; font-weight: bold; cursor: pointer; text-align: left;">
            <input type="checkbox" id="checkEscludiRiposi" style="width: 20px; height: 20px; margin-right: 10px; accent-color: #2dce89;" checked>
            Escludi i Riposi (RI / AL)
        </label>
        
        <button class="btn" style="background: #2dce89; margin-top: 20px;" onclick="salvaModificaMultipla()">Salva Modifiche</button>
        <button class="btn" style="background: var(--bg); color: var(--text-muted); margin-top: 15px;" onclick="chiudiMultiEdit()">Annulla</button>
    </div>
</div>

<div id="cambioBibbiaModal">
    <div class="modal-content">
        <h3 style="color: #f1c40f; margin-top: 0;"><i class="fa-solid fa-rotate"></i> Cambio Bibbia</h3>
        <p class="instruction-text">Vuoi configurare una nuova rotazione? <b>I tuoi turni manuali, straordinari, colori e note verranno mantenuti.</b> Verrà ripristinata solo la rotazione calcolata automaticamente.</p>
        <button class="btn" style="background: #f1c40f; color: #32325d;" onclick="confermaCambioBibbia()">Sì, configura nuova ruota</button>
        <button class="btn" style="background: var(--bg); color: var(--text-muted); margin-top: 15px;" onclick="chiudiCambioBibbia()">Annulla</button>
    </div>
</div>

<div id="resetModal">
    <div class="modal-content">
        <h3 style="color: #f5365c; margin-top: 0;"><i class="fa-solid fa-triangle-exclamation"></i> Attenzione!</h3>
        <p class="instruction-text">Vuoi cancellare DEFINITIVAMENTE tutti i dati e i turni salvati?</p>
        <button class="btn" style="background: #f5365c;" onclick="confermaReset()">Sì, cancella tutto</button>
        <button class="btn" style="background: var(--bg); color: var(--text-muted); margin-top: 15px;" onclick="chiudiReset()">Annulla</button>
    </div>
</div>

<div id="backupModal">
    <div class="modal-content">
        <h3 style="color: var(--turno); margin-top: 0;"><i class="fa-solid fa-floppy-disk"></i> Backup Dati</h3>
        <input type="file" id="fileInput" style="display:none" accept=".json" onchange="importaDatiDaFile(event)">
        <button class="btn" style="background: var(--turno);" onclick="esportaDatiSuFile()">Scarica Backup (Esporta)</button>
        <button class="btn" style="background: var(--riposo);" onclick="document.getElementById('fileInput').click()">Carica Backup (Importa)</button>

        <div style="background: var(--bg); padding: 15px; border-radius: 16px; margin-top: 15px; text-align: left; border: 1px solid var(--border-color);">

            <label style="display: flex; align-items: center; font-size: 15px; color: var(--text-muted); font-weight: bold; cursor: pointer;">
                <input type="checkbox" id="backupAutoToggle" style="width: 22px; height: 22px; margin-right: 10px; accent-color: #2dce89;" onchange="toggleBackupAutomatico(this.checked)">
                <i class="fa-solid fa-clock-rotate-left fa-fw" style="margin-right: 5px;"></i> Backup Automatico Giornaliero
            </label>
            <p style="font-size: 12px; color: var(--text-muted); margin: 6px 0 0 32px;">Sincronizzato su tutti i tuoi dispositivi.</p>

            <div id="backupAutoOpzioni" style="display: none; margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--border-color);">

                <label style="display: flex; align-items: center; font-size: 14px; color: var(--text-muted); margin-bottom: 10px; cursor: pointer;">
                    <input type="checkbox" id="backupAutoLocaleToggle" style="width: 20px; height: 20px; margin-right: 10px; accent-color: #5e72e4;" onchange="toggleBackupAutoLocale(this.checked)">
                    Salva file sul dispositivo
                </label>

                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px;">
                    <label style="display: flex; align-items: center; font-size: 14px; color: var(--text-muted); cursor: pointer;">
                        <input type="checkbox" id="backupAutoTelegramToggle" style="width: 20px; height: 20px; margin-right: 10px; accent-color: #0088cc;" onchange="toggleBackupAutoTelegram(this.checked)">
                        <i class="fa-brands fa-telegram fa-fw" style="margin-right: 5px;"></i> Invia a Telegram
                    </label>
                    <button type="button" aria-label="Guida configurazione Telegram" title="Come configurare Telegram" onclick="apriBackupTelegramInfo()" style="border: 0; background: transparent; color: #0088cc; font-size: 18px; cursor: pointer; padding: 4px 6px;">
                        <i class="fa-solid fa-circle-info"></i>
                    </button>
                </div>

                <label style="display: block; font-size: 14px; color: var(--text-muted); margin-bottom: 10px;">
                    Frequenza backup
                    <select id="backupAutoFrequenza" onchange="cambiaFrequenzaBackupAuto(this.value)" style="margin: 6px 0 0 0; padding: 10px; font-size: 14px;">
                        <option value="giornaliero">Una volta al giorno</option>
                        <option value="ogni_modifica">Ad ogni modifica</option>
                    </select>
                </label>

                <div id="backupTelegramCredenziali" style="display: none; margin-top: 12px;">
                    <input type="text" id="backupTelegramToken" placeholder="Token del bot Telegram" onblur="salvaCredenzialiTelegram()" style="width: 100%; padding: 12px; margin: 0 0 8px 0; border: 1px solid var(--border-color); border-radius: 10px; font-size: 14px; box-sizing: border-box;">
                    <input type="text" id="backupTelegramChatId" placeholder="Chat ID" onblur="salvaCredenzialiTelegram()" style="width: 100%; padding: 12px; margin: 0; border: 1px solid var(--border-color); border-radius: 10px; font-size: 14px; box-sizing: border-box;">
                    <button class="btn" style="background: #0088cc; margin-top: 10px;" onclick="testBackupTelegram()">Invia Backup di Prova</button>
                    <p style="font-size: 12px; color: var(--text-muted); margin: 8px 0 0 0;">Token e Chat ID restano solo su questo dispositivo: vanno inseriti separatamente su ognuno.</p>
                </div>
            </div>
        </div>

        <button class="btn" style="background: var(--bg); color: var(--text-muted); margin-top: 15px;" onclick="chiudiBackup()">Chiudi</button>
    </div>
</div>

<div id="backupTelegramInfoModal" onclick="if(event.target.id === 'backupTelegramInfoModal') chiudiBackupTelegramInfo()">
    <div class="modal-content" style="text-align: left;">
        <h3 style="color: #0088cc; margin-top: 0; text-align: center;"><i class="fa-brands fa-telegram"></i> Configurare i backup Telegram</h3>
        <p class="instruction-text" style="font-size: 14px;">Per ricevere automaticamente i file di backup serve un bot Telegram e una chat di destinazione.</p>
        <ol style="padding-left: 22px; color: var(--text); font-size: 14px; line-height: 1.6;">
            <li>Apri Telegram e cerca <b>@BotFather</b>.</li>
            <li>Invia <b>/newbot</b>, scegli il nome visualizzato e poi un username che termini con <b>bot</b>.</li>
            <li>BotFather risponderà con il <b>token API</b>. Incollalo nel campo Token del bot.</li>
            <li>Apri la chat del nuovo bot e inviagli almeno un messaggio, ad esempio <b>/start</b>.</li>
            <li>Cerca su telegram <b>@userinfobot </b>premi <b>Avvia</b> copia il numero nel campo <b>ID </b>e incollalo qui nel campo ID</li>
            <li>Nel risultato cerca <b>chat</b> e copia il valore numerico di <b>id</b> nel campo Chat ID.</li>
            <li>Attiva l'opzione Telegram e usa <b>Invia Backup di Prova</b> per verificare la configurazione.</li>
        </ol>
        <p style="font-size: 12px; color: var(--text-muted); line-height: 1.5;">Il token consente di controllare il bot: non condividerlo. Le credenziali vengono salvate solo nel browser del dispositivo corrente.</p>
        <button class="btn" style="background: var(--bg); color: var(--text-muted); margin-top: 10px;" onclick="chiudiBackupTelegramInfo()">Chiudi</button>
    </div>
</div>

<div id="icsModal">
    <div class="modal-content">
        <h3 style="color: #5e72e4; margin-top: 0;"><i class="fa-solid fa-calendar-arrow-down"></i> Esporta in ICS</h3>
        <p class="instruction-text" style="font-size: 14px;">Seleziona il periodo da esportare.</p>
        <label style="font-size: 14px; color: var(--text-muted); text-align: left; display: block; margin-top: 10px;">Da:</label>
        <input type="date" id="icsStartDate">
        <label style="font-size: 14px; color: var(--text-muted); text-align: left; display: block; margin-top: 10px;">A:</label>
        <input type="date" id="icsEndDate">
        <button class="btn" style="background: #5e72e4;" onclick="esportaICS()">Scarica .ics</button>
        <button class="btn" style="background: var(--bg); color: var(--text-muted); margin-top: 15px;" onclick="chiudiIcsModal()">Chiudi</button>
    </div>
</div>

<div id="jumpModal">
    <div class="modal-content">
        <h3 style="color: var(--turno); margin-top: 0;"><i class="fa-solid fa-magnifying-glass"></i> Vai alla data</h3>
        <div style="display: flex; gap: 10px;">
            <select id="jumpMonth" style="flex: 1;">
                <option value="01">Gennaio</option>
                <option value="02">Febbraio</option>
                <option value="03">Marzo</option>
                <option value="04">Aprile</option>
                <option value="05">Maggio</option>
                <option value="06">Giugno</option>
                <option value="07">Luglio</option>
                <option value="08">Agosto</option>
                <option value="09">Settembre</option>
                <option value="10">Ottobre</option>
                <option value="11">Novembre</option>
                <option value="12">Dicembre</option>
            </select>
            <select id="jumpYear" style="flex: 1;"></select>
        </div>
        <button class="btn" style="background: var(--turno);" onclick="eseguiSalto()">Vai</button>
        <button class="btn" style="background: var(--bg); color: var(--text-muted); margin-top: 15px;" onclick="chiudiJumpModal()">Annulla</button>
    </div>
</div>

<div id="welcomeModal">
    <div class="modal-content">
        <h3 id="welcomeTitle" style="color: var(--turno); margin-top: 0;">Benvenuto</h3>
        <p id="welcomeDesc" class="instruction-text">Scegli la tua rotazione:</p>
        <select id="depotSelectMain">
            <option value="" disabled selected>Scegli...</option>
            <optgroup label="Disponibili">
                <option value="disp_indet">Disponibile 6-2-6-1</option>
                <option value="disp_det">Disponibile 5-1</option>
            </optgroup>
            <optgroup label="Rotazioni">
                <option value="rot_fnove">Rotazione F.Nove</option>
                <option value="spez_fnove">Spezzati F.Nove</option>
                <option value="tc_spez_fnove">T.C. Spezzati F.Nove</option>
                <option value="rot_proma">Rotazione P.Roma</option>
                <option value="spez_proma">Spezzati P.Roma</option>
                <option value="ris_proma">Riserva P.Roma</option>
                <option value="rot_szaccaria">Rotazione S.Zaccaria</option>
                <option value="spez_szaccaria">Spezzati S.Zaccaria</option>
                <option value="tc_spez_szaccaria">T.C. Spezzati S.Zaccaria</option>
                <option value="rot_lido">Rotazione Lido</option>
                <option value="spez_lido">Spezzati Lido</option>
                <option value="tc_spez_lido">T.C. Spezzati Lido</option>
                <option value="rot_linea12">Rotazione Linea 12</option>
                <option value="rot_linea13">Rotazione Linea 13</option> 
                <option value="rot_linea14">Rotazione Linea 14 M/N</option>
                <option value="rot_linea14_mb">Rotazione Linea 14 M/B</option>
                <option value="rot_17sn">Rotazione Linea 17 S. Nicolò</option>
                <option value="tc_rot_17sn">T.C. Rotazione 17 S. Nicolò</option>
                <option value="rot_17tr">Rotazione Linea 17 Tron.</option>
                <option value="tc_rot_17tr">T.C. Rotazione Linea 17 Tronc.</option>
                <option value="tfg_proma">T.F.G. P.Roma</option>
                <option value="tfg_lido">T.F.G. Lido</option>
                <option value="m115">M115</option>
                <option value="m116">M116</option>
                <option value="notti">Notti</option>
            </optgroup>
        </select>
        <div style="text-align: left; margin-top: 5px;">
            <label style="font-size: 13px; font-weight: bold; color: var(--text-muted); display: block; margin-bottom: 2px;">Mansione (opzionale):</label>
            <select id="mansioneSelectMain" style="margin-top: 0; margin-bottom: 10px;">
                <option value="">Seleziona Mansione...</option>
                <option value="Marinaio">Marinaio</option>
                <option value="Timoniere">Timoniere</option>
                <option value="Marinaio polivalente">Marinaio polivalente</option>
                <option value="Comandante">Comandante</option>
                <option value="Preposto al comando">Preposto al comando</option>
                <option value="Direttore di macchina">Direttore di macchina</option>
            </select>
        </div>
        <button id="btnConfRot" class="btn" style="background: var(--border-color); color: var(--text-muted);" onclick="confermaRotazione()" disabled>Prosegui</button>
        <button id="btnSaltaSetup" class="btn" style="background: transparent; color: var(--text-muted); border: 2px solid var(--border-color); margin-top: 10px;" onclick="saltaConfigurazione()">Salta per ora (Usa i Menu)</button>
    </div>
</div>

<div id="stepModal">
    <div class="modal-content">
        <h3 id="stepTitle" style="color: var(--turno); margin-top: 0;">Configurazione</h3>
        <span id="stepDateDisplay" style="font-weight:bold; color:var(--turno); display:block; margin-bottom:10px;"></span>
        <p id="stepDesc" class="instruction-text"></p>
        <div id="stepActionArea"></div>
        <div id="stepButtons">
            <button id="btnConfirmDate" class="btn" style="background: var(--riposo); display:none;" onclick="procediConfigurazione()">Sì, conferma data</button>
            <button id="btnConfirmFinal" class="btn" style="background: var(--riposo); display:none;" onclick="attivaRotazioneFinale()">Conferma e Attiva</button>
            <button id="btnBackStep" class="btn" style="background: var(--border-color); color: var(--text-muted); display:none;" onclick="tornaAllaRotazione()">Indietro (Cambia Rotazione)</button>
            <button id="btnCloseStep" class="btn" style="background: var(--bg); color: var(--text-muted); margin-top: 15px;" onclick="chiudiStep()">Chiudi</button>
        </div>
    </div>
</div>

<div id="editModal" onclick="chiudiEditSeSfondo(event)">
    <div class="modal-content">
        <h3 id="modalDate" style="margin-top:0;">Data</h3>
        
        <div id="avvisoVariantiArea" style="display: none; background-color: rgba(255, 193, 7, 0.15); border: 1px solid rgba(255, 193, 7, 0.3); border-radius: 14px; color: #856404; padding: 12px; margin-bottom: 15px; font-size: 14px; font-weight: bold; line-height: 1.4; text-align: left;"></div>
        
        <div id="infoTurniArea" style="font-size:0.9em; margin-bottom:15px; padding:12px; background:var(--bg); border: 1px solid var(--border-color); border-radius:14px; text-align:left; color:var(--text-muted); display:none;"></div>
        
        <div id="azioniTurno" class="azioni-turno" style="display: none;">
            <button id="btnImmagineTurno" class="btn-tondo" style="background: #2dce89;" onclick="apriImmagineTurno()" title="Mostra immagine turno" aria-label="Mostra immagine turno"><i class="fa-regular fa-image"></i></button>
            <button id="btnDettaglioTurno" class="btn-tondo" style="background: var(--primary);" onclick="apriDettaglioTurnoView()" title="Dettagli turno" aria-label="Dettagli turno"><i class="fa-solid fa-list-ul"></i></button>
        </div>
        
        <input type="text" id="singleTurnoSelect" placeholder="Inserisci il turno" oninput="this.value = this.value.toUpperCase(); abilitaSalvataggio();" onkeydown="if(event.key === 'Enter') salvaCambioSingolo();">
        
        <button id="btnSalvaCambio" class="btn" style="background: var(--text); color: var(--surface);" onclick="salvaCambioSingolo()" disabled>Salva Cambio</button>
        <button class="btn" style="background: var(--border-color); color: var(--text);" onclick="resetGiornoSingolo()"><i class="fa-solid fa-rotate-left"></i> Ripristina Originale</button>
        <button class="btn" style="background: #11cdef;" onclick="apriAltroModal()"><i class="fa-solid fa-ellipsis"></i> Altro (Note, Nebbia, Straord...)</button>
        <button class="btn" style="background: var(--bg); color: var(--text-muted); margin-top: 15px;" onclick="chiudiEdit()">Chiudi</button>
    </div>
</div>

<div id="altroModal" onclick="chiudiAltroSeSfondo(event)">
    <div class="modal-content">
        <h3 style="margin-top:0; color: var(--text);"><i class="fa-solid fa-ellipsis"></i> Altre Opzioni</h3>
        
        <div style="background: var(--bg); padding: 15px; border-radius: 16px; margin-bottom: 15px; text-align: left; border: 1px solid var(--border-color);">
            
            <label style="display: flex; align-items: center; font-size: 15px; color: var(--text-muted); margin-bottom: 10px; font-weight: bold; cursor: pointer;">
                <input type="checkbox" id="checkSospesoRiposoAltro" style="width: 22px; height: 22px; margin-right: 10px; accent-color: #f5365c;">
                Sospeso Riposo
            </label>

            <label style="display: flex; align-items: center; font-size: 15px; color: var(--text-muted); margin-bottom: 10px; font-weight: bold; cursor: pointer;">
                <input type="checkbox" id="checkNebbiaAltro" style="width: 22px; height: 22px; margin-right: 10px; accent-color: #5e72e4;">
                <i class="fa-solid fa-smog fa-fw" style="margin-right: 5px;"></i> Indennità Nebbia
            </label>
            
            <label style="display: flex; align-items: center; font-size: 15px; color: var(--text-muted); margin-bottom: 10px; font-weight: bold; cursor: pointer;">
                <input type="checkbox" id="checkBuonoPastoAltro" style="width: 22px; height: 22px; margin-right: 10px; accent-color: #f1c40f;">
                <i class="fa-solid fa-utensils fa-fw" style="margin-right: 5px;"></i> Buono Pasto Utilizzato
            </label>

            <label style="display: flex; align-items: center; font-size: 15px; color: var(--text-muted); font-weight: bold; cursor: pointer;">
                <input type="checkbox" id="checkStraordinarioAltro" style="width: 22px; height: 22px; margin-right: 10px; accent-color: #5e72e4;" onchange="toggleStraordinarioAltro()">
                <i class="fa-solid fa-stopwatch fa-fw" style="margin-right: 5px;"></i> Straordinario
            </label>
            
            <div id="straordinarioInputsAltro" style="display: none; margin-top: 10px; flex-direction: row; gap: 10px;">
                <input type="number" id="oreStraordAltro" placeholder="Ore" min="0" style="flex: 1; padding: 12px; margin: 0; border: 1px solid var(--border-color); border-radius: 10px; font-size: 15px;">
                <input type="number" id="minutiStraordAltro" placeholder="Minuti" min="0" max="59" style="flex: 1; padding: 12px; margin: 0; border: 1px solid var(--border-color); border-radius: 10px; font-size: 15px;">
            </div>

            <label style="display: flex; align-items: center; font-size: 15px; color: var(--text-muted); margin-top: 15px; font-weight: bold; cursor: pointer;">
                <input type="checkbox" id="checkPermessoSPAltro" style="width: 22px; height: 22px; margin-right: 10px; accent-color: #f5365c;" onchange="togglePermessoSPAltro()">
                <i class="fa-solid fa-money-bill-wave fa-fw" style="margin-right: 5px;"></i> Permesso Senza Paga
            </label>
            
            <div id="permessoSPInputsAltro" style="display: none; margin-top: 10px; flex-direction: row; gap: 10px;">
                <input type="number" id="orePermessoSPAltro" placeholder="Ore" min="0" style="flex: 1; padding: 12px; margin: 0; border: 1px solid var(--border-color); border-radius: 10px; font-size: 15px;">
                <input type="number" id="minutiPermessoSPAltro" placeholder="Minuti" min="0" max="59" style="flex: 1; padding: 12px; margin: 0; border: 1px solid var(--border-color); border-radius: 10px; font-size: 15px;">
            </div>

            <hr style="border: 0; border-top: 1px solid var(--border-color); margin: 15px 0;">
            
            <label style="display: block; font-size: 15px; color: var(--text-muted); margin-bottom: 8px; font-weight: bold;"><i class="fa-solid fa-clipboard fa-fw"></i> Note:</label>
            <textarea id="notaAltro" placeholder="Scrivi una nota per questo giorno..." style="width: 100%; box-sizing: border-box; padding: 12px; border: 1px solid var(--border-color); border-radius: 12px; font-size: 14px; font-family: 'Inter', sans-serif; resize: vertical; min-height: 80px; background: var(--surface); color: var(--text);"></textarea>
        </div>

        <div style="text-align: left; margin-bottom: 10px; color: var(--text-muted); font-weight: bold; font-size: 15px;">Colore Sfondo:</div>
        <div style="display: flex; justify-content: center; flex-wrap: wrap; margin-bottom: 15px;">
            <div class="color-circle color-yellow" data-color="#f1c40f" onclick="selezionaColoreAltro('#f1c40f', this)"></div>
            <div class="color-circle color-orange" data-color="#fd7e14" onclick="selezionaColoreAltro('#fd7e14', this)"></div>
            <div class="color-circle color-red" data-color="#f5365c" onclick="selezionaColoreAltro('#f5365c', this)"></div>
            <div class="color-circle color-pink" data-color="#e83e8c" onclick="selezionaColoreAltro('#e83e8c', this)"></div>
            <div class="color-circle color-purple" data-color="#8965e0" onclick="selezionaColoreAltro('#8965e0', this)"></div>
            <div class="color-circle color-blue" data-color="#5e72e4" onclick="selezionaColoreAltro('#5e72e4', this)"></div>
            <div class="color-circle color-teal" data-color="#11cdef" onclick="selezionaColoreAltro('#11cdef', this)"></div>
            <div class="color-circle color-green" data-color="#2dce89" onclick="selezionaColoreAltro('#2dce89', this)"></div>
        </div>
        <button class="btn" style="background: var(--surface); color: var(--text); margin-top: 0; padding: 12px; font-size: 14px; border: 1px solid var(--border-color);" onclick="selezionaColoreAltro('', null)"><i class="fa-solid fa-eraser"></i> Rimuovi Colore</button>

        <button class="btn" style="background: var(--primary); color: white; margin-top: 20px;" onclick="salvaAltro()">Salva</button>
        <button class="btn" style="background: var(--bg); color: var(--text-muted); margin-top: 10px;" onclick="chiudiAltroModal()">Annulla</button>
    </div>
</div>

<div id="imageModal" style="z-index: 10000; overflow: hidden;" onclick="chiudiSeSfondo(event)">
    <div style="position: absolute; top: calc(20px + env(safe-area-inset-top)); right: 20px; font-size: 35px; color: white; cursor: pointer; text-shadow: 0 2px 4px rgba(0,0,0,0.5); z-index: 10001;" onclick="chiudiImageModal()">&times;</div>
    <div id="imageFlexContainer" style="display:flex; flex-direction: column; justify-content:center; align-items:center; height:100%; padding:20px; padding-bottom: 80px; position: relative;">
        <img id="turnoImage" src="" style="max-width: 100%; max-height: 70vh; border-radius: 16px; box-shadow: 0 15px 40px rgba(0,0,0,0.4); object-fit: contain;">
        <div id="imageBanner" style="position: relative; z-index: 10001; margin-top: 15px; background: rgba(0,0,0,0.7); color: #fff; padding: 12px 24px; border-radius: 16px; font-size: 13px; text-align: center; max-width: 90%; box-shadow: 0 4px 15px rgba(0,0,0,0.3); backdrop-filter: blur(5px);">
            ⚠️ Controllare sempre i turni ufficiali e la presenza di eventuali varianti ai turni.
        </div>
    </div>
    <button onclick="scaricaImmagineTurno()" style="position: absolute; bottom: calc(30px + env(safe-area-inset-bottom)); left: 50%; transform: translateX(-50%); background: #11cdef; color: white; border: none; padding: 14px 28px; border-radius: 24px; font-weight: bold; font-size: 16px; box-shadow: 0 8px 20px rgba(17, 205, 239, 0.4); cursor: pointer; z-index: 10001;"><i class="fa-solid fa-download"></i> Scarica Immagine</button>
</div>

<!-- ================= CONTENUTO PRINCIPALE ================= -->

<div id="calendar"></div>

<div id="empty-state-calendario" style="display: none; padding: 40px 20px; text-align: center; margin: 20px;">
    <div style="font-size: 60px; margin-bottom: 20px; opacity: 0.8;">📅</div>
    <h3 style="color: var(--text); margin-top: 0; font-size: 22px;">Nessun turno attivo</h3>
    <p style="color: var(--text-muted); font-size: 16px; line-height: 1.6; max-width: 400px; margin: 0 auto 20px auto;">
        Usa il menu in alto a destra <b>(⋮)</b> per: <br>
        • Gestire i Profili (Bibbie)<br>
        • Importare un Backup
    </p>
    <button class="btn" style="background: var(--turno); max-width: 250px;" onclick="document.getElementById('welcomeModal').style.display = 'block';">Avvia Configurazione</button>
</div>

<div class="disclaimer-banner">
    <i class="fa-solid fa-triangle-exclamation"></i> Questo è uno strumento non ufficiale che può presentare errori. L'ordine dei turni cambia periodicamente, I turni a lungo termine vanno quindi considerati indicativi.
</div>
`;

(function montaInterfacciaCalendario() {
    if (document.getElementById('right-sidebar')) return; // già montata
    const stile = document.createElement('style');
    stile.id = 'stile-calendario';
    stile.textContent = CSS_CALENDARIO;
    document.head.appendChild(stile);
    document.body.insertAdjacentHTML('afterbegin', HTML_CALENDARIO);
    const avvio = document.getElementById('avvio-calendario');
    if (avvio) avvio.remove();
})();

const firebaseConfig = {
    apiKey: "AIzaSyDpamGt2bsT6TJMwnerIUTSfCVFBTJtos4",
    authDomain: "utility-haze.firebaseapp.com",
    projectId: "utility-haze",
    storageBucket: "utility-haze.firebasestorage.app",
    messagingSenderId: "686237947418",
    appId: "1:686237947418:web:f03ba19ab8fff43110a3a3"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// ---------- Copia sul server (database del mini PC): sempre in background ----------
// Ogni salvataggio sul cloud viene copiato anche sul server senza mai bloccare o rallentare l'app: se il server non risponde
// l'app funziona come prima e l'invio si ripete da solo (o al prossimo salvataggio). Piu' modifiche ravvicinate = un solo invio.
const BACKEND_URL = 'https://utilitybe.homeserver.foo';
let serverInAttesa = null;       // ultimo stato da inviare (testo JSON)
let serverTimer = null;
let serverInvioInCorso = false;
let serverTentativi = 0;

async function chiamaServerInBackground(metodo, percorso, corpo) {
    const u = auth.currentUser;
    if (!u) throw new Error('non autenticato');
    const token = await u.getIdToken();
    const res = await fetch(BACKEND_URL + percorso, { method: metodo, headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' }, body: corpo });
    if (!res.ok) throw new Error('HTTP ' + res.status);
}

// Documento JSON delle rotazioni di un mese (es. rotazioni_dicembre_2026): ora sta sul server, riservato a chi ha accesso alle rotazioni
async function leggiRotazioniDalServer(meseNome, anno) {
    const u = auth.currentUser;
    if (!u) throw new Error('non autenticato');
    const token = await u.getIdToken();
    const res = await fetch(`${BACKEND_URL}/api/rotazioni/mesi/rotazioni_${meseNome}_${anno}/json`, { headers: { 'Authorization': 'Bearer ' + token } });
    if (!res.ok) throw new Error('File non trovato');
    return res.json();
}

async function inviaCalendarioAlServer() {
    if (!serverInAttesa || serverInvioInCorso) return;
    const corpo = serverInAttesa;
    serverInAttesa = null;
    serverInvioInCorso = true;
    try {
        await chiamaServerInBackground('PUT', '/api/dati/calendario', corpo);
        serverTentativi = 0;
    } catch (e) {
        if (!serverInAttesa) serverInAttesa = corpo;   // l'ultimo stato non si perde
        if (++serverTentativi <= 5) { clearTimeout(serverTimer); serverTimer = setTimeout(inviaCalendarioAlServer, 60000); }
    } finally {
        serverInvioInCorso = false;
    }
}

function programmaInvioServer(corpoJson) {
    serverInAttesa = corpoJson;
    serverTentativi = 0;
    clearTimeout(serverTimer);
    serverTimer = setTimeout(inviaCalendarioAlServer, 4000);
}
document.addEventListener('visibilitychange', () => { if (document.hidden && serverInAttesa) { clearTimeout(serverTimer); inviaCalendarioAlServer(); } });
window.addEventListener('online', () => { if (serverInAttesa) inviaCalendarioAlServer(); });

window.utenteLoggato = null;
window.statoCloudPronto = false; // true solo dopo che il merge iniziale locale/cloud e' completato

window.deleteCloudData = async () => {
    if (window.utenteLoggato) {
        serverInAttesa = null; clearTimeout(serverTimer);
        chiamaServerInBackground('DELETE', '/api/dati/calendario').catch(() => {});   // copia sul server, in background
        try {
            await setDoc(doc(db, "calendario", window.utenteLoggato), { deleted: true, lastUpdate: new Date().getTime() });
            await deleteDoc(doc(db, "calendario", window.utenteLoggato));
        } catch(e) { console.error("Errore eliminazione Cloud:", e); }
    }
};

window.syncToCloud = async (dati) => {
    if (window.utenteLoggato && window.statoCloudPronto) {
        try {
            dati.migrazioneCompletata = true;
            // I campi buoni_* sono gestiti da buoni_pasto.js: non vanno mai riscritti da qui
            const payload = {};
            Object.keys(dati).forEach(k => { if (!k.startsWith('buoni_')) payload[k] = dati[k]; });
            programmaInvioServer(JSON.stringify(payload));   // copia sul server, in background
            await setDoc(doc(db, "calendario", window.utenteLoggato), payload, { mergeFields: Object.keys(payload) });
        } catch(e) { console.error("Errore salvataggio Cloud:", e); }
    }
};

// --- VARIABILI GLOBALI ---
let ROT_FERIE_INV = [];
let ROT_FERIE_EST = [];
let VERSIONE_FERIE = "1.0.0"; 
const AVVISO_VARIANTI = true;


let state = JSON.parse(localStorage.getItem('myTurniApp')) || { 
    version: "0", 
    variazioni: {}, 
    colori: {}, 
    nebbia: {}, 
    straordinario: {}, 
    sospesoRiposo: {}, 
    note: {}, 
    buonoPasto: {}, 
    permessoSP: {}, 
    setupStep: 0, 
    dbCache: {}, 
    rotCache: {}, 
    dispCache: {}, 
    ferie: {} 
};

if (!state.colori) state.colori = {}; 
if (!state.nebbia) state.nebbia = {};
if (!state.straordinario) state.straordinario = {};
if (!state.sospesoRiposo) state.sospesoRiposo = {};
if (!state.note) state.note = {};
if (!state.buonoPasto) state.buonoPasto = {};
if (!state.permessoSP) state.permessoSP = {};
if (!state.dispCache) state.dispCache = {};
if (!state.coloriRotazione) state.coloriRotazione = {}; 
if (!state.backupAuto) state.backupAuto = { attivo: false, locale: true, telegram: false, frequenza: 'giornaliero' };
if (!state.backupAuto.frequenza) state.backupAuto.frequenza = 'giornaliero';
if (!state.condivisioni) state.condivisioni = [];
if (!state.condivisioniRifiutate) state.condivisioniRifiutate = [];

let selectedDate, tempRotDate, calendar;
let rotazioniMeta = {};          // elenco di tutte le versioni di ogni rotazione (indice): { rot_fnove: [{ valida_dal }] }
let datiTurni = null;            // dati condivisi di turni-core (rot si arricchisce man mano che si scaricano le versioni)
const rotazioniFallite = new Set(); // 'rotazione|data' non scaricate: il controllo automatico non riprova in ciclo
let datiRotazioniOk = false;     // true se le rotazioni sono state scaricate
let aggiornamentoInCorso = null; // versione di rotazione che l'utente sta configurando ({ valida_dal, versione })
let modaleWelcomeModo = 'nuovo'; // 'nuovo' = scelta rotazione, 'riconfigura' = riconfigurazione una tantum
let calendarCollega = null;
let stateCollega = null;
let currentImagePath = "";
let imgBaseFallback = ""; 
let pzInstance = null; 
let tempColoreAltro = "";
let variantiData = {};
let turnoViewCtx = null; // { codice, data, variante } del giorno aperto: lo usa il pulsante "dettagli turno"

// --- FUNZIONI MENU DESTRO E MODIFICA MULTIPLA ---
function apriMenuDestro() {
    document.getElementById('right-sidebar').classList.add('open');
    document.getElementById('sidebar-overlay').style.display = 'block';
    aggiornaListeCondivisioniAttive();
}

function chiudiMenuDestro() {
    document.getElementById('right-sidebar').classList.remove('open');
    document.getElementById('sidebar-overlay').style.display = 'none';
}

function apriMultiEdit() {
    chiudiMenuDestro();
    document.getElementById('multiEditModal').style.display = 'block';
}

function chiudiMultiEdit() {
    document.getElementById('multiEditModal').style.display = 'none';
}

// --- HELPER CONVERSIONE MANSIONE (MUTUATO DA DASHBOARD) ---

function getMansioneAttiva() {
    if (state && state.mansione) {
        return state.mansione;
    }
    if (state && state.profiloAttivoId && state.profiliSalvati && state.profiliSalvati[state.profiloAttivoId] && state.profiliSalvati[state.profiloAttivoId].mansione) {
        return state.profiliSalvati[state.profiloAttivoId].mansione;
    }
    try {
        const cached = JSON.parse(localStorage.getItem('userDataCache_haze') || '{}');
        if (cached && cached.mansione) return cached.mansione;
    } catch(e) {}
    if (window.userProfileData && window.userProfileData.mansione) {
        return window.userProfileData.mansione;
    }
    return "";
}

// --- GESTIONE CONDIVISIONE CALENDARIO TRA UTENTI ---
function getMatricolaAttiva() {
    if (window.userProfileData && window.userProfileData.matricola) return window.userProfileData.matricola;
    try {
        const cached = JSON.parse(localStorage.getItem('userDataCache_haze') || '{}');
        if (cached && cached.matricola) return cached.matricola;
    } catch(e) {}
    return "";
}

function apriCondivisioneModal() {
    chiudiMenuDestro();
    document.getElementById('condivisioneModal').style.display = 'block';
    aggiornaListeCondivisioniAttive();
    aggiornaBadgeRichieste();
}

function chiudiCondivisioneModal() {
    document.getElementById('condivisioneModal').style.display = 'none';
}

function apriNuovaCondivisioneModal() {
    const input = document.getElementById('inputMatricolaCondivisione');
    if (input) input.value = '';
    document.getElementById('nuovaCondivisioneModal').style.display = 'block';
}

function chiudiNuovaCondivisioneModal() {
    document.getElementById('nuovaCondivisioneModal').style.display = 'none';
}

async function inviaRichiestaCondivisione() {
    const input = document.getElementById('inputMatricolaCondivisione');
    const matricola = (input.value || '').trim().toUpperCase();
    if (!matricola) { alert('Inserisci una matricola.'); return; }

    const miaMatricola = getMatricolaAttiva();
    if (!miaMatricola) { alert('Imposta prima la tua matricola nel profilo per poter condividere i turni.'); return; }
    if (matricola === miaMatricola.toUpperCase()) { alert('Non puoi condividere i turni con te stesso.'); return; }
    if (state.condivisioni.includes(matricola)) { alert('Richiesta già inviata o condivisione già attiva con questa matricola.'); return; }

    try {
        const q = query(collection(db, "utenti"), where("matricola", "==", matricola));
        const snap = await getDocs(q);
        if (snap.empty) { alert('Nessun utente trovato con questa matricola.'); return; }

        state.condivisioni.push(matricola);
        state.condivisioniRifiutate = (state.condivisioniRifiutate || []).filter(m => m !== matricola);
        salvaLocal();
        chiudiNuovaCondivisioneModal();
        aggiornaListeCondivisioniAttive();
        alert('Richiesta di condivisione inviata.');
    } catch(e) {
        console.error("Errore ricerca utente per condivisione:", e);
        alert("Errore durante l'invio della richiesta. Riprova.");
    }
}

function renderRigaRichiestaRicevuta(matricola, p) {
    const nomeCompleto = `${p.cognome || ''} ${p.nome || ''}`.trim() || 'Utente sconosciuto';
    return `<div style="padding:10px; background:var(--bg); border-radius:10px; margin-bottom:8px; border:1px solid var(--border-color);">
        <div style="font-size:14px; font-weight:bold;">${nomeCompleto}</div>
        <div style="font-size:12px; color:var(--text-muted); margin-bottom:8px;"><i class="fa-regular fa-id-badge"></i> ${matricola}${p.progressivo ? ' • ' + p.progressivo : ''}</div>
        <div style="display:flex; gap:8px;">
            <button class="btn btn-reset" style="background:#2dce89; color:white; margin:0; flex:1; padding:8px; font-size:13px;" onclick="accettaRichiestaCondivisione('${matricola}')"><i class="fa-solid fa-check"></i> Accetta</button>
            <button class="btn btn-reset" style="background:#f5365c; color:white; margin:0; flex:1; padding:8px; font-size:13px;" onclick="rifiutaRichiestaCondivisione('${matricola}')"><i class="fa-solid fa-xmark"></i> Rifiuta</button>
        </div>
    </div>`;
}

async function apriRichiesteCondivisioneModal() {
    document.getElementById('richiesteCondivisioneModal').style.display = 'block';
    const contRic = document.getElementById('listaRichiesteRicevute');
    const contInv = document.getElementById('listaRichiesteInviate');
    contRic.innerHTML = '<p style="color:var(--text-muted); font-size:13px;">Caricamento...</p>';
    contInv.innerHTML = '';

    const miaMatricola = getMatricolaAttiva();
    if (!miaMatricola) {
        contRic.innerHTML = '<p style="color:var(--text-muted); font-size:13px;">Imposta prima la tua matricola nel profilo.</p>';
        contInv.innerHTML = '';
        return;
    }

    try {
        const q = query(collection(db, "calendario"), where("condivisioni", "array-contains", miaMatricola));
        const snap = await getDocs(q);

        let ricevuteHtml = "";
        let matricoleMutue = [];

        for (const docSnap of snap.docs) {
            const uidAltro = docSnap.id;
            if (uidAltro === window.utenteLoggato) continue;
            const profiloSnap = await getDoc(doc(db, "utenti", uidAltro));
            if (!profiloSnap.exists()) continue;
            const p = profiloSnap.data();
            const matricolaAltro = p.matricola || "";
            if (!matricolaAltro) continue;

            if (state.condivisioni.includes(matricolaAltro)) {
                matricoleMutue.push(matricolaAltro);
                continue;
            }
            if ((state.condivisioniRifiutate || []).includes(matricolaAltro)) continue;

            ricevuteHtml += renderRigaRichiestaRicevuta(matricolaAltro, p);
        }

        contRic.innerHTML = ricevuteHtml || '<p style="color:var(--text-muted); font-size:13px;">Nessuna richiesta ricevuta.</p>';

        let inviateHtml = "";
        for (const matricolaInviata of state.condivisioni) {
            if (matricoleMutue.includes(matricolaInviata)) continue;
            inviateHtml += `<div style="padding:10px; background:var(--bg); border-radius:10px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
                <span style="font-size:14px;"><i class="fa-regular fa-clock"></i> ${matricolaInviata}</span>
                <button class="btn btn-reset" style="background:#f5365c; color:white; margin:0; padding:6px 10px; font-size:12px;" onclick="annullaRichiestaInviata('${matricolaInviata}')">Annulla</button>
            </div>`;
        }
        contInv.innerHTML = inviateHtml || '<p style="color:var(--text-muted); font-size:13px;">Nessuna richiesta in attesa.</p>';

        aggiornaBadgeRichieste();
    } catch(e) {
        console.error("Errore caricamento richieste di condivisione:", e);
        contRic.innerHTML = '<p style="color:#f5365c; font-size:13px;">Errore nel caricamento delle richieste.</p>';
    }
}

function chiudiRichiesteCondivisioneModal() {
    document.getElementById('richiesteCondivisioneModal').style.display = 'none';
}

function accettaRichiestaCondivisione(matricola) {
    if (!state.condivisioni.includes(matricola)) state.condivisioni.push(matricola);
    state.condivisioniRifiutate = (state.condivisioniRifiutate || []).filter(m => m !== matricola);
    salvaLocal();
    apriRichiesteCondivisioneModal();
    aggiornaListeCondivisioniAttive();
}

function rifiutaRichiestaCondivisione(matricola) {
    if (!state.condivisioniRifiutate) state.condivisioniRifiutate = [];
    if (!state.condivisioniRifiutate.includes(matricola)) state.condivisioniRifiutate.push(matricola);
    salvaLocal();
    apriRichiesteCondivisioneModal();
}

function annullaRichiestaInviata(matricola) {
    state.condivisioni = state.condivisioni.filter(m => m !== matricola);
    salvaLocal();
    apriRichiesteCondivisioneModal();
    aggiornaListeCondivisioniAttive();
}

async function aggiornaBadgeRichieste() {
    const badgeIds = ['badgeRichieste', 'badgeMenuAzioni', 'badgeCondivisioniMenu'];
    const badges = badgeIds.map(id => document.getElementById(id)).filter(Boolean);
    if (badges.length === 0) return;

    const impostaBadge = (count) => {
        badges.forEach(b => {
            if (count > 0) {
                b.textContent = b.id === 'badgeMenuAzioni' ? '' : count;
                b.style.display = 'flex';
            } else {
                b.style.display = 'none';
            }
        });
    };

    const miaMatricola = getMatricolaAttiva();
    if (!miaMatricola) { impostaBadge(0); return; }

    try {
        const q = query(collection(db, "calendario"), where("condivisioni", "array-contains", miaMatricola));
        const snap = await getDocs(q);
        let count = 0;

        for (const docSnap of snap.docs) {
            if (docSnap.id === window.utenteLoggato) continue;
            const profiloSnap = await getDoc(doc(db, "utenti", docSnap.id));
            if (!profiloSnap.exists()) continue;
            const matricolaAltro = profiloSnap.data().matricola || "";
            if (!matricolaAltro) continue;
            if (state.condivisioni.includes(matricolaAltro)) continue;
            if ((state.condivisioniRifiutate || []).includes(matricolaAltro)) continue;
            count++;
        }

        impostaBadge(count);
    } catch(e) { impostaBadge(0); }
}

async function aggiornaListeCondivisioniAttive() {
    const contSidebar = document.getElementById('listaCondivisioniSidebar');
    const contGestione = document.getElementById('listaCondivisioniGestione');
    if (!contSidebar && !contGestione) return;

    const miaMatricola = getMatricolaAttiva();
    if (!miaMatricola) {
        if (contSidebar) contSidebar.innerHTML = '';
        if (contGestione) contGestione.innerHTML = '<p style="color:var(--text-muted); font-size:13px;">Imposta prima la tua matricola nel profilo.</p>';
        return;
    }
    if (!state.condivisioni || state.condivisioni.length === 0) {
        if (contSidebar) contSidebar.innerHTML = '';
        if (contGestione) contGestione.innerHTML = '<p style="color:var(--text-muted); font-size:13px;">Nessuna condivisione attiva. Usa "Nuova condivisione" per iniziare.</p>';
        return;
    }

    if (contGestione) contGestione.innerHTML = '<p style="color:var(--text-muted); font-size:13px;">Caricamento...</p>';

    try {
        const q = query(collection(db, "calendario"), where("condivisioni", "array-contains", miaMatricola));
        const snap = await getDocs(q);
        let htmlSidebar = "";
        let htmlGestione = "";

        for (const docSnap of snap.docs) {
            const uidAltro = docSnap.id;
            if (uidAltro === window.utenteLoggato) continue;
            const profiloSnap = await getDoc(doc(db, "utenti", uidAltro));
            if (!profiloSnap.exists()) continue;
            const p = profiloSnap.data();
            const matricolaAltro = p.matricola || "";
            if (!matricolaAltro || !state.condivisioni.includes(matricolaAltro)) continue;

            const nomeCompleto = `${p.cognome || ''} ${p.nome || ''}`.trim() || 'Utente sconosciuto';

            htmlSidebar += `<button class="btn btn-reset" style="background:var(--surface); border:1px solid var(--border-color); color:var(--text); margin:0; padding:10px; font-size:13px; font-weight:bold; text-align:left;" onclick="apriCalendarioCollega('${uidAltro}')"><i class="fa-solid fa-user"></i> ${nomeCompleto}${p.progressivo ? ' (' + p.progressivo + ')' : ''}</button>`;

            htmlGestione += `<div style="border:1px solid var(--border-color); border-radius:12px; margin-bottom:8px; padding:12px; text-align:left; background:var(--bg);">
                <div style="font-weight:bold; font-size:14px;"><i class="fa-solid fa-user"></i> ${nomeCompleto}${p.progressivo ? ' (' + p.progressivo + ')' : ''}</div>
                <div style="font-size:12px; color:var(--text-muted); margin:4px 0 8px 0;"><i class="fa-regular fa-id-badge"></i> ${matricolaAltro}</div>
                <button class="btn btn-reset" style="background:#f5365c; color:white; margin:0; width:100%; padding:8px; font-size:13px;" onclick="revocaCondivisione('${matricolaAltro}')"><i class="fa-solid fa-user-slash"></i> Annulla condivisione</button>
            </div>`;
        }

        if (contSidebar) contSidebar.innerHTML = htmlSidebar;
        if (contGestione) contGestione.innerHTML = htmlGestione || '<p style="color:var(--text-muted); font-size:13px;">Nessuna condivisione attiva al momento.</p>';
    } catch(e) {
        console.error("Errore caricamento lista condivisioni:", e);
        if (contGestione) contGestione.innerHTML = '<p style="color:#f5365c; font-size:13px;">Errore nel caricamento.</p>';
    }
}

function revocaCondivisione(matricola) {
    if (!confirm(`Vuoi revocare la condivisione dei turni con la matricola ${matricola}? Il collega non vedrà più i tuoi turni e tu non vedrai più i suoi.`)) return;
    state.condivisioni = state.condivisioni.filter(m => m !== matricola);
    salvaLocal();
    aggiornaListeCondivisioniAttive();
    aggiornaBadgeRichieste();
}

async function apriCalendarioCollega(uid) {
    try {
        const [calSnap, profSnap] = await Promise.all([
            getDoc(doc(db, "calendario", uid)),
            getDoc(doc(db, "utenti", uid))
        ]);
        if (!calSnap.exists()) { alert('Non è stato possibile leggere i turni di questo collega.'); return; }

        stateCollega = calSnap.data();
        ["variazioni","colori","nebbia","straordinario","sospesoRiposo","note","buonoPasto","permessoSP","coloriRotazione","ferie"].forEach(campo => {
            if (!stateCollega[campo]) stateCollega[campo] = {};
        });
        if (!stateCollega.dbCache) stateCollega.dbCache = state.dbCache;
        if (!stateCollega.rotCache) stateCollega.rotCache = state.rotCache;
        if (!stateCollega.dispCache) stateCollega.dispCache = state.dispCache;

        const p = profSnap.exists() ? profSnap.data() : {};
        const nomeCompleto = `${p.cognome || ''} ${p.nome || ''}`.trim() || 'Collega';
        document.getElementById('titoloCalendarioCollega').textContent =
            `${nomeCompleto}${p.progressivo ? ' (' + p.progressivo + ')' : ''}`;

        document.getElementById('calendarioCollegaModal').style.display = 'block';

        if (!calendarCollega) {
            calendarCollega = new FullCalendar.Calendar(document.getElementById('calendarCollega'), {
                initialView: 'dayGridMonth',
                locale: 'it',
                firstDay: 1,
                height: 'auto',
                eventOrder: 'myOrder',
                buttonText: { today: 'Oggi' },
                headerToolbar: { left: 'prev,next', center: 'title', right: 'today' },
                eventContent: function(arg) { return { html: arg.event.title }; },
                eventClick: (info) => apriDettaglioGiornoCollega(info.event.startStr),
                events: function(info, successCallback) {
                    const calcola = () => {
                        const backupState = state;
                        state = stateCollega;
                        let risultato = [];
                        try { risultato = calcolaTurni(info.start, info.end); }
                        catch(e) { console.error("Errore calcolo turni collega:", e); }
                        finally { state = backupState; }
                        successCallback(risultato);
                    };
                    assicuraRotazioniPeriodo(info.start, info.end, stateCollega)
                        .catch(e => console.error("Errore caricamento rotazioni collega", e))
                        .then(calcola);
                }
            });
            calendarCollega.render();
        } else {
            calendarCollega.refetchEvents();
        }
    } catch(e) {
        console.error("Errore apertura calendario collega:", e);
        alert('Non è stato possibile leggere i turni di questo collega. Controlla che la condivisione sia reciproca.');
    }
}

async function apriDettaglioGiornoCollega(date) {
    { // le rotazioni del collega vanno scaricate PRIMA di scambiare lo stato
        const g0 = creaDataSicura(date); const g1 = new Date(g0); g1.setDate(g1.getDate() + 1);
        try { await assicuraRotazioniPeriodo(g0, g1, stateCollega); } catch(e) { console.error(e); }
    }
    const backupState = state;
    state = stateCollega;
    try {
        let dateObj = creaDataSicura(date);
        let endDateObj = new Date(dateObj);
        endDateObj.setDate(endDateObj.getDate() + 1);

        let turniCalc = calcolaTurni(dateObj, endDateObj);
        let turnoCorrenteObj = turniCalc.find(e => e.start === date && !e.title.includes('FERIE') && e.title !== 'FEP');
        let nomeTurnoCompleto = turnoCorrenteObj ? turnoCorrenteObj.title : "Nessun turno";
        let nomeTurnoPulito = nomeTurnoCompleto.replace(/<i[^>]*><\/i>/g, '').replace(/\(Sospeso\)/g, '').trim();
        let codiceBase = nomeTurnoPulito.toUpperCase();

        const dateChiavi = Object.keys(state.dbCache || {}).sort();
        let dbCorrente = {};
        let dataAttiva = dateChiavi[0] || "2026-03-02";
        const dSelezionata = stringToNum(date);
        for (let i = dateChiavi.length - 1; i >= 0; i--) {
            if (dSelezionata >= stringToNum(dateChiavi[i])) {
                dbCorrente = state.dbCache[dateChiavi[i]];
                dataAttiva = dateChiavi[i];
                break;
            }
        }

        let chiaveTrovata = trovaChiaveEsatta(dbCorrente, codiceBase, date);
        let dettagli = dbCorrente[chiaveTrovata];
        const variante = situazioneVariante(datiTurni, codiceBase, date);
        if (variante.tipo === 'turno' && variante.inizio) dettagli = variante;

        let htmlInfo = dettagli
            ? `<b>Inizio:</b> ${dettagli.inizio} (${dettagli.luogoInizio})<br><b>Fine:</b> ${dettagli.fine} (${dettagli.luogoFine})`
            : `Nessun orario disponibile per questo turno.`;

        document.getElementById('modalDateCollega').innerText = formattaData(date);
        document.getElementById('infoTurniAreaCollega').innerHTML = htmlInfo;

        const azioniTurno = document.getElementById('azioniTurnoCollega');
        let isRiposo = (codiceBase === 'RI' || codiceBase === 'RIPOSO' || codiceBase === 'AL');

        if (!isRiposo && codiceBase && codiceBase !== 'DISP' && codiceBase !== 'NESSUN TURNO') {
            let suffix = "";
            if (chiaveTrovata && chiaveTrovata.includes('_')) {
                suffix = "_" + chiaveTrovata.split('_').slice(1).join('_');
            }
            let codiceConSuffisso = codiceBase + suffix;

            if (chiaveTrovata && chiaveTrovata !== codiceBase) {
                currentImagePath = `turni_${dataAttiva}/${codiceConSuffisso}.jpg`;
                imgBaseFallback = `turni_${dataAttiva}/${chiaveTrovata}.jpg`;
            } else {
                currentImagePath = `turni_${dataAttiva}/${codiceBase}.jpg`;
                imgBaseFallback = "";
            }
            azioniTurno.style.display = 'flex';
            if (variante.tipo === 'turno') { currentImagePath = variante.img; imgBaseFallback = ""; }
            turnoViewCtx = { codice: codiceBase, data: date, variante: giornoHaVarianti(date) };
        } else {
            currentImagePath = "";
            imgBaseFallback = "";
            azioniTurno.style.display = 'none';
            turnoViewCtx = null;
        }
    } catch(e) {
        console.error("Errore dettaglio turno collega:", e);
    } finally {
        state = backupState;
    }

    document.getElementById('dettaglioTurnoCollegaModal').style.display = 'block';
}

function chiudiDettaglioTurnoCollegaModal() {
    document.getElementById('dettaglioTurnoCollegaModal').style.display = 'none';
}

function chiudiCalendarioCollegaModal() {
    document.getElementById('calendarioCollegaModal').style.display = 'none';
}

function apriMansioneModal() {
    chiudiMenuDestro();
    const curMan = getMansioneAttiva();
    const sel = document.getElementById('selectMansioneProfilo');
    if (sel) sel.value = curMan || "";
    document.getElementById('mansioneModal').style.display = 'block';
}

function chiudiMansioneModal() {
    document.getElementById('mansioneModal').style.display = 'none';
}

function chiudiMansioneSeSfondo(event) {
    if (event.target.id === 'mansioneModal') chiudiMansioneModal();
}

function salvaMansione() {
    const sel = document.getElementById('selectMansioneProfilo');
    if (sel) {
        state.mansione = sel.value;
    }
    chiudiMansioneModal();
    salvaERicarica();
}

// --- GESTIONE FERIE PROGRAMMATE ---
let tempFerieColore = "";

function aggiornaSelezioneColoreFerie() {
    document.querySelectorAll('#ferieColoreContainer .color-circle').forEach(c => {
        c.classList.toggle('selected', (c.getAttribute('data-color') || "") === tempFerieColore);
    });
}

function selezionaColoreFerie(hex, el) {
    tempFerieColore = hex || "";
    aggiornaSelezioneColoreFerie();
}

function eventoFerie(titolo, dStr) {
    let colore = state.ferie && state.ferie.colore;
    if (!colore) return { title: titolo, start: dStr, allDay: true, className: 'bg-ferie', myOrder: 1 };
    return {
        title: titolo, start: dStr, allDay: true, className: 'bg-ferie-custom', myOrder: 1,
        backgroundColor: colore, borderColor: colore,
        textColor: (colore === '#f1c40f') ? '#32325d' : '#ffffff'
    };
}

function apriFerieModal() {
    chiudiMenuDestro();
    let estSelect = document.getElementById('ferieEstiveBase');
    let invSelect = document.getElementById('ferieInvernaliBase');
    let estScambio = document.getElementById('ferieEstiveScambio');
    let invScambio = document.getElementById('ferieInvernaliScambio');

    if(estSelect.options.length <= 1) {
        ROT_FERIE_EST.forEach((f, i) => {
            estSelect.innerHTML += `<option value="${i}">${f.n}</option>`;
            estScambio.innerHTML += `<option value="${i}">${f.n}</option>`;
        });
        ROT_FERIE_INV.forEach((f, i) => {
            invSelect.innerHTML += `<option value="${i}">${f.n}</option>`;
            invScambio.innerHTML += `<option value="${i}">${f.n}</option>`;
        });
    }

    let currYear = new Date().getFullYear();
    document.getElementById('ferieAnnoBase').value = state.ferie?.baseAnno || currYear;
    document.getElementById('ferieEstiveBase').value = state.ferie?.baseEstiva ?? -1;
    document.getElementById('ferieInvernaliBase').value = state.ferie?.baseInvernale ?? -1;
    
    document.getElementById('ferieScambioAnno').value = currYear;
    aggiornaScambiUI(currYear);

    document.getElementById('ferieScambioAnno').addEventListener('change', (e) => aggiornaScambiUI(e.target.value));
    
    tempFerieColore = state.ferie?.colore || "";
    aggiornaSelezioneColoreFerie();

    switchFerieTab('base');
    document.getElementById('ferieModal').style.display = 'block';
}

function switchFerieTab(tab) {
    if(tab === 'base') {
        document.getElementById('ferieBaseSection').style.display = 'block';
        document.getElementById('ferieScambioSection').style.display = 'none';
        document.getElementById('btnTabFerieBase').style.background = '#20c997';
        document.getElementById('btnTabFerieBase').style.color = 'white';
        document.getElementById('btnTabFerieScambio').style.background = 'var(--surface)';
        document.getElementById('btnTabFerieScambio').style.color = '#20c997';
    } else {
        document.getElementById('ferieBaseSection').style.display = 'none';
        document.getElementById('ferieScambioSection').style.display = 'block';
        document.getElementById('btnTabFerieScambio').style.background = '#20c997';
        document.getElementById('btnTabFerieScambio').style.color = 'white';
        document.getElementById('btnTabFerieBase').style.background = 'var(--surface)';
        document.getElementById('btnTabFerieBase').style.color = '#20c997';
    }
}

function chiudiFerieModal() {
    document.getElementById('ferieModal').style.display = 'none';
}

function aggiornaScambiUI(year) {
    if (!state.ferie || !state.ferie.scambi || !state.ferie.scambi[year]) {
        document.getElementById('ferieEstiveScambio').value = -1;
        document.getElementById('ferieInvernaliScambio').value = -1;
    } else {
        document.getElementById('ferieEstiveScambio').value = state.ferie.scambi[year].estiva ?? -1;
        document.getElementById('ferieInvernaliScambio').value = state.ferie.scambi[year].invernale ?? -1;
    }
}

function salvaFerie() {
    if (!state.ferie) {
        state.ferie = { version: VERSIONE_FERIE, scambi: {} };
    }
    state.ferie.version = VERSIONE_FERIE; 
    
    let annoBase = parseInt(document.getElementById('ferieAnnoBase').value);
    if (!annoBase) { 
        alert("Inserisci un anno di base valido."); 
        return; 
    }
    
    state.ferie.baseAnno = annoBase;
    state.ferie.baseEstiva = parseInt(document.getElementById('ferieEstiveBase').value);
    state.ferie.baseInvernale = parseInt(document.getElementById('ferieInvernaliBase').value);
    if (tempFerieColore) state.ferie.colore = tempFerieColore; else delete state.ferie.colore;

    let annoScambio = document.getElementById('ferieScambioAnno').value;
    if (annoScambio) {
        let sEst = parseInt(document.getElementById('ferieEstiveScambio').value);
        let sInv = parseInt(document.getElementById('ferieInvernaliScambio').value);
        
        if (sEst !== -1 || sInv !== -1) {
            if (!state.ferie.scambi) state.ferie.scambi = {};
            if (!state.ferie.scambi[annoScambio]) state.ferie.scambi[annoScambio] = {};
            
            if (sEst !== -1) state.ferie.scambi[annoScambio].estiva = sEst;
            if (sInv !== -1) state.ferie.scambi[annoScambio].invernale = sInv;
        }
    }
    
    salvaERicarica();
}

function resetFerie() {
    if(confirm("Vuoi cancellare tutte le tue configurazioni delle Ferie Programmate (incluse quelle di scambio)?")) {
        state.ferie = { version: VERSIONE_FERIE, scambi: {} };
        let boost = new Date().getTime() + 5000;
        salvaERicarica(boost);
    }
}


function getFerieGiorno(dStr) {
    return ferieDelGiorno(state, dStr, { inv: ROT_FERIE_INV, est: ROT_FERIE_EST });
}

async function elaboraPdfBibbia(event) {
    const file = event.target.files[0];
    if (!file) return;
    chiudiMenuDestro();
    
    try {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
        
        let fullText = "";
        let righeTesto = []; 

        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            
            let righeY = {};
            textContent.items.forEach(item => {
                fullText += item.str + " ";
                let y = Math.round(item.transform[5]); 
                if (!righeY[y]) righeY[y] = [];
                righeY[y].push(item.str.trim());
            });
            
            let yKeys = Object.keys(righeY).sort((a, b) => b - a);
            yKeys.forEach(y => righeTesto.push(righeY[y].join(" ")));
        }

        const mesiMap = { "gennaio": 1, "febbraio": 2, "marzo": 3, "aprile": 4, "maggio": 5, "giugno": 6, "luglio": 7, "agosto": 8, "settembre": 9, "ottobre": 10, "novembre": 11, "dicembre": 12 };
        let monthMatch = fullText.match(/mese di ([a-z]+) (\d{4})/i);
        
        if (!monthMatch) {
            alert("Impossibile trovare il mese e l'anno di riferimento nel PDF. Verifica il file.");
            event.target.value = ""; 
            return;
        }
        
        let mese = mesiMap[monthMatch[1].toLowerCase()];
        let anno = parseInt(monthMatch[2]);
        
        let knownShifts = new Set(["DISP", "RI", "AL", "FER", "FEP", "FES", "MAL", "PERM", "KMAL"]);
        Object.values(state.dbCache || {}).forEach(db => {
            Object.keys(db).forEach(k => knownShifts.add(k.split('_')[0]));
        });
        let sortedShifts = Array.from(knownShifts).sort((a, b) => b.length - a.length);

        let turniLetti = {};
        
        righeTesto.forEach(testoRiga => {
            let matchGiorno = testoRiga.match(/(?:^|\s)(\d{2})\s(?:lun|mar|mer|gio|ven|sab|dom)(?:\s|$)/i);
            if (matchGiorno) {
                let giornoNum = matchGiorno[1];
                let dStr = `${anno}-${String(mese).padStart(2, '0')}-${String(giornoNum).padStart(2, '0')}`;
                
                let turnoTrovato = null;
                for (let code of sortedShifts) {
                    let regex = new RegExp(`\\b${code}\\b`, 'i');
                    if (regex.test(testoRiga)) {
                        turnoTrovato = code.toUpperCase();
                        break;
                    }
                }
                if (turnoTrovato) {
                    turniLetti[dStr] = turnoTrovato;
                }
            }
        });

        // Ottimizzazione: calcoliamo i turni solo per il mese interessato dal PDF
        let dStart = new Date(anno, mese - 1, 1);
        let dEnd = new Date(anno, mese, 1);
        try { await assicuraRotazioniPeriodo(dStart, dEnd); } catch(e) { console.error(e); }
        let turniAttuali = calcolaTurni(dStart, dEnd);
        
        window.pendingPdfChanges = [];
        
        for (let dStr in turniLetti) {
            let turnoLetto = turniLetti[dStr];
            let [dAnno, dMese, dGiorno] = dStr.split('-');
            if (parseInt(dAnno) !== anno || parseInt(dMese) !== mese) continue;

            let turnoEsistenteObj = turniAttuali.find(e => e.start === dStr && !e.title.includes('FERIE') && e.title !== 'FEP');
            let turnoEsistentePulito = turnoEsistenteObj ? turnoEsistenteObj.title.replace(/<i[^>]*><\/i>/g, '').replace(/\(Sospeso\)/g, '').trim().toUpperCase() : "";
            
            if (turnoEsistentePulito !== turnoLetto) {
                window.pendingPdfChanges.push({
                    date: dStr,
                    giornoTesto: `${parseInt(dGiorno)} ${monthMatch[1].toLowerCase()}`,
                    oldShift: turnoEsistentePulito || "Nessuno",
                    newShift: turnoLetto
                });
            }
        }
        
        event.target.value = "";
        
        if (window.pendingPdfChanges.length === 0) {
            alert(`Sincronizzazione completata!\n\nMese analizzato: ${monthMatch[1].toUpperCase()} ${anno}\nNessuna modifica necessaria, il calendario è già allineato al PDF.`);
            return;
        }
        
        let listHtml = "";
        window.pendingPdfChanges.forEach((change, idx) => {
            listHtml += `
                <label style="display: flex; align-items: center; justify-content: space-between; padding: 12px 5px; border-bottom: 1px solid var(--border-color); cursor: pointer;">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <input type="checkbox" id="pdfSyncCheck_${idx}" checked style="width: 20px; height: 20px; margin: 0; accent-color: #e83e8c;">
                        <span style="font-size: 15px; color: var(--text); font-weight: bold; text-transform: capitalize;">${change.giornoTesto}</span>
                    </div>
                    <div style="font-size: 14px; color: var(--text-muted); text-align: right;">
                        <span style="text-decoration: line-through; color: #adb5bd; margin-right: 5px;">${change.oldShift}</span> 
                        <span style="font-weight: bold; color: #5e72e4;">➔ ${change.newShift}</span>
                    </div>
                </label>
            `;
        });
        
        document.getElementById('pdfSyncList').innerHTML = listHtml;
        document.getElementById('pdfSyncModal').style.display = 'block';

    } catch (error) {
        console.error("Errore lettura PDF:", error);
        alert("Si è verificato un errore durante l'elaborazione del PDF.");
        event.target.value = "";
    }
}

function chiudiPdfSyncModal() {
    document.getElementById('pdfSyncModal').style.display = 'none';
    window.pendingPdfChanges = [];
}

function applicaModifichePdf() {
    let applicate = 0;
    if (window.pendingPdfChanges) {
        window.pendingPdfChanges.forEach((change, idx) => {
            let checkbox = document.getElementById(`pdfSyncCheck_${idx}`);
            if (checkbox && checkbox.checked) {
                state.variazioni[change.date] = change.newShift;
                applicate++;
            }
        });
    }
    
    chiudiPdfSyncModal();
    alert(`Sincronizzazione applicata!\nModifiche registrate: ${applicate}`);
    salvaERicarica();
}

let tempColoriRotazione = {};

function apriColoriRotazione() {
    chiudiMenuDestro();
    tempColoriRotazione = { ...(state.coloriRotazione || {}) };
    
    const giorniDaColorare = ['riposo', 1, 2, 3, 4, 5, 6];
    for(let i of giorniDaColorare) {
        let container = document.querySelector('#coloriRotazioneModal .day-' + i);
        if(container) {
            container.querySelectorAll('.color-circle').forEach(c => {
                c.classList.remove('selected');
                let cColor = c.getAttribute('data-color') || "";
                let targetColor = tempColoriRotazione[i] || "";
                if (cColor === targetColor) {
                    c.classList.add('selected');
                }
            });
        }
    }
    document.getElementById('coloriRotazioneModal').style.display = 'block';
}

function chiudiColoriRotazione() {
    document.getElementById('coloriRotazioneModal').style.display = 'none';
}

function selezionaColoreRotazione(giorno, hex, el) {
    if (hex) {
        tempColoriRotazione[giorno] = hex;
    } else {
        delete tempColoriRotazione[giorno];
    }
    
    let container = document.querySelector('#coloriRotazioneModal .day-' + giorno);
    if(container) {
        container.querySelectorAll('.color-circle').forEach(c => c.classList.remove('selected'));
    }
    if(el) el.classList.add('selected');
}

function salvaColoriRotazione() {
    if (!state.coloriRotazione) state.coloriRotazione = {};
    const giorniDaColorare = ['riposo', 1, 2, 3, 4, 5, 6];
    for(let i of giorniDaColorare) {
        if (tempColoriRotazione[i]) {
            state.coloriRotazione[i] = tempColoriRotazione[i];
        } else {
            delete state.coloriRotazione[i];
        }
    }
    salvaERicarica();
}

function salvaModificaMultipla() {
    const startDateStr = document.getElementById('multiStart').value;
    const endDateStr = document.getElementById('multiEnd').value;
    const turnoVal = document.getElementById('multiTurno').value.trim().toUpperCase();
    const escludiRiposi = document.getElementById('checkEscludiRiposi').checked;

    if (!startDateStr || !endDateStr) { alert("Seleziona entrambe le date."); return; }
    if (startDateStr > endDateStr) { alert("La data di inizio deve essere precedente o uguale a quella di fine."); return; }
    
    if (!turnoVal) { 
        if(!confirm("Hai lasciato il campo vuoto. Vuoi CANCELLARE le modifiche per questo periodo e ripristinare i turni base?")) return; 
    }

    let currentDate = creaDataSicura(startDateStr);
    let endDate = creaDataSicura(endDateStr);

    while (currentDate <= endDate) {
        let dStr = dateToLocalISO(currentDate);
        
        let saltaGiorno = false;
        if (escludiRiposi) {
            let varCorrente = state.variazioni[dStr];
            let eRiposoManual = (varCorrente === "RI" || varCorrente === "RIPOSO" || varCorrente === "AL");
            let eRiposoStrutturale = (!varCorrente && isGiornoRiposo(dStr));
            if (eRiposoManual || eRiposoStrutturale) {
                saltaGiorno = true;
            }
        }

        if (!saltaGiorno) {
            if (!turnoVal) {
                delete state.variazioni[dStr]; 
            } else {
                state.variazioni[dStr] = turnoVal; 
            }
        }
        
        currentDate.setDate(currentDate.getDate() + 1);
    }

    salvaERicarica();
}

function apriPdfTipo2Modal() {
    chiudiMenuDestro();
    let currDate = new Date();
    document.getElementById('pdfTipo2Mese').value = String(currDate.getMonth() + 1).padStart(2, '0');
    document.getElementById('pdfTipo2Anno').value = currDate.getFullYear();
    document.getElementById('pdfTipo2Modal').style.display = 'block';
}

function chiudiPdfTipo2Modal() {
    document.getElementById('pdfTipo2Modal').style.display = 'none';
}

async function generaPdfTipo2() {
    let mese = document.getElementById('pdfTipo2Mese').value;
    let anno = document.getElementById('pdfTipo2Anno').value;
    let meseNome = new Date(anno, parseInt(mese)-1, 1).toLocaleDateString('it-IT', { month: 'long' });
    meseNome = meseNome.charAt(0).toUpperCase() + meseNome.slice(1);

    let html = `
    <div style="font-family: Arial, sans-serif; font-size: 12px; padding: 10px; color: #000; background: white; width: 100%; box-sizing: border-box;">
        <h2 style="margin-bottom: 15px; text-align: center; font-size: 18px;">Bibbia ${meseNome} ${anno}</h2>
        <table style="width: 100%; border-collapse: collapse; text-align: left;">
            <thead>
                <tr style="border-bottom: 2px solid #000; background-color: #f8f9fa;">
                    <th style="padding: 6px 8px;">Data</th>
                    <th style="padding: 6px 8px;">Turno</th>
                    <th style="padding: 6px 8px;">Loc. Monta</th>
                    <th style="padding: 6px 8px;">Dalle</th>
                    <th style="padding: 6px 8px;">Alle</th>
                    <th style="padding: 6px 8px;">Note</th>
                </tr>
            </thead>
            <tbody>
    `;

    // Ottimizzazione: Calcoliamo solo il mese di interesse
    let dStart = new Date(anno, parseInt(mese)-1, 1);
    let dEnd = new Date(anno, parseInt(mese), 1);
    try { await assicuraRotazioniPeriodo(dStart, dEnd); } catch(e) { console.error(e); }
    const turni = calcolaTurni(dStart, dEnd);
    
    const dateChiavi = Object.keys(state.dbCache || {}).sort();
    const giorniInMese = new Date(anno, mese, 0).getDate();
    const giorniSettimana = ["Dom", "Lun", "Mar", "Mer", "Gio", "Ven", "Sab"];

    for (let d = 1; d <= giorniInMese; d++) {
        let dStr = `${anno}-${mese}-${String(d).padStart(2, '0')}`;
        let dObj = new Date(anno, parseInt(mese)-1, d);
        let giornoNome = giorniSettimana[dObj.getDay()];
        let ev = turni.find(t => t.start === dStr && !t.title.includes('FERIE') && t.title !== 'FEP');
        
        let titolo = ev ? ev.title.replace(/<i[^>]*><\/i>/g, '').replace(/\(Sospeso\)/g, '').trim() : "";
        let codiceBase = titolo.toUpperCase();

        let locMonta = "", dalle = "", alle = "", note = "";

        if (state.note[dStr]) note = state.note[dStr].substring(0, 30) + (state.note[dStr].length > 30 ? "..." : "");

        if (codiceBase !== "RI" && codiceBase !== "RIPOSO" && codiceBase !== "AL" && codiceBase !== "DISP" && codiceBase !== "") {
            let dbCorrente = {};
            const dSelezionataNum = stringToNum(dStr);
            for (let i = dateChiavi.length - 1; i >= 0; i--) { 
                if (dSelezionataNum >= stringToNum(dateChiavi[i])) { 
                    dbCorrente = state.dbCache[dateChiavi[i]]; 
                    break; 
                } 
            }
            
            let chiaveTrovata = trovaChiaveEsatta(dbCorrente, codiceBase, dStr);
            let dettagli = dbCorrente[chiaveTrovata];

            if (dettagli) {
                locMonta = dettagli.luogoInizio || "";
                dalle = dettagli.inizio || "";
                alle = dettagli.fine || "";
                if (dettagli.inizio2 && dettagli.fine2) {
                    alle += ` (Ripr: ${dettagli.inizio2}-${dettagli.fine2})`;
                }
            }
        }

        let bg = dObj.getDay() === 0 ? "background-color: #f9f9f9;" : "";

        html += `
        <tr style="border-bottom: 1px solid #ddd; ${bg} page-break-inside: avoid;">
            <td style="padding: 5px 8px;">${String(d).padStart(2, '0')} ${giornoNome}</td>
            <td style="padding: 5px 8px; font-weight: bold;">${titolo}</td>
            <td style="padding: 5px 8px;">${locMonta}</td>
            <td style="padding: 5px 8px;">${dalle}</td>
            <td style="padding: 5px 8px;">${alle}</td>
            <td style="padding: 5px 8px; font-size: 10px;">${note}</td>
        </tr>`;
    }

    html += `
            </tbody>
        </table>
    </div>`;

    let wrapper = document.createElement('div');
    wrapper.innerHTML = html;

    chiudiPdfTipo2Modal();

    const opt = {
        margin:       10,
        filename:     `Bibbia_${meseNome}_${anno}.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak:    { mode: ['avoid-all', 'css', 'legacy'] }
    };

    html2pdf().set(opt).from(wrapper).save();
}

function apriCambioBibbia() {
    chiudiMenuDestro();
    document.getElementById('cambioBibbiaModal').style.display = 'block';
}

function chiudiCambioBibbia() {
    document.getElementById('cambioBibbiaModal').style.display = 'none';
}

function confermaCambioBibbia() {
    state.depositoAttivo = null;
    delete state.riposoStart;
    delete state.rotazioneStart;
    delete state.turnoIndex;
    delete state.history;
    delete state.futureConfig;
    delete state.baseDataFutura;
    delete state.tcPattern;
    state.cfgSegmenti = null;
    state.setupStep = 0;
    
    let boost = new Date().getTime() + 5000;
    salvaERicarica(boost);
}

function saltaConfigurazione() {
    document.getElementById('welcomeModal').style.display = 'none';
    state.setupSkipped = true;
    salvaLocal();
    controllaEmptyState();
}

function controllaEmptyState() {
    if (!state.depositoAttivo && state.setupSkipped) {
        document.getElementById('calendar').style.display = 'none';
        document.getElementById('empty-state-calendario').style.display = 'block';
    } else {
        document.getElementById('calendar').style.display = 'block';
        document.getElementById('empty-state-calendario').style.display = 'none';
    }
}

function initProfili() {
    if (!state.profiliSalvati) {
        state.profiliSalvati = {};
        state.profiloAttivoId = "default";
        
        if (state.depositoAttivo) {
            salvaStatoInProfilo("default", "I Miei Turni");
        } else {
            state.profiliSalvati["default"] = { 
                nome: "I Miei Turni", mansione: state.mansione || getMansioneAttiva() || "", variazioni: {}, note: {}, colori: {}, ferie: {}, 
                version: state.version || "0", setupStep: 0, setupSkipped: false 
            };
        }
    }
    renderizzaProfiliUI();
}

function salvaStatoInProfilo(id, nome) {
    let datiProfilo = {
        nome: nome,
        mansione: state.mansione || "",
        depositoAttivo: state.depositoAttivo,
        riposoStart: state.riposoStart,
        rotazioneStart: state.rotazioneStart,
        turnoIndex: state.turnoIndex,
        tcPattern: state.tcPattern,
        history: state.history,
        futureConfig: state.futureConfig,
        cfgSegmenti: state.cfgSegmenti || null,
        cfgPrecedente: state.cfgPrecedente || null,
        baseDataFutura: state.baseDataFutura,
        variazioni: state.variazioni || {},
        note: state.note || {},
        colori: state.colori || {},
        ferie: state.ferie || {},
        nebbia: state.nebbia || {},
        straordinario: state.straordinario || {},
        sospesoRiposo: state.sospesoRiposo || {},
        buonoPasto: state.buonoPasto || {},
        permessoSP: state.permessoSP || {},
        setupStep: state.setupStep,
        setupSkipped: state.setupSkipped,
        version: state.version || "0" 
    };
    state.profiliSalvati[id] = datiProfilo;
}

function cambiaProfilo(idSelezionato) {
    if (state.profiloAttivoId === idSelezionato) return; 
    
    let nomeAttuale = state.profiliSalvati[state.profiloAttivoId] ? state.profiliSalvati[state.profiloAttivoId].nome : "Profilo";
    salvaStatoInProfilo(state.profiloAttivoId, nomeAttuale);
    
    let nuovoProfilo = state.profiliSalvati[idSelezionato];
    state.profiloAttivoId = idSelezionato;
    
    state.mansione = nuovoProfilo.mansione || "";
    state.depositoAttivo = nuovoProfilo.depositoAttivo;
    state.riposoStart = nuovoProfilo.riposoStart;
    state.rotazioneStart = nuovoProfilo.rotazioneStart;
    state.turnoIndex = nuovoProfilo.turnoIndex;
    state.tcPattern = nuovoProfilo.tcPattern;
    state.history = nuovoProfilo.history;
    state.cfgSegmenti = nuovoProfilo.cfgSegmenti || null;
    state.cfgPrecedente = nuovoProfilo.cfgPrecedente || null;
    state.futureConfig = nuovoProfilo.futureConfig;
    state.baseDataFutura = nuovoProfilo.baseDataFutura;
    state.variazioni = nuovoProfilo.variazioni || {};
    state.note = nuovoProfilo.note || {};
    state.colori = nuovoProfilo.colori || {};
    state.ferie = nuovoProfilo.ferie || {};
    state.nebbia = nuovoProfilo.nebbia || {};
    state.straordinario = nuovoProfilo.straordinario || {};
    state.sospesoRiposo = nuovoProfilo.sospesoRiposo || {};
    state.buonoPasto = nuovoProfilo.buonoPasto || {};
    state.permessoSP = nuovoProfilo.permessoSP || {};
    state.setupStep = nuovoProfilo.setupStep || 0;
    state.setupSkipped = nuovoProfilo.setupSkipped || false;
    state.version = nuovoProfilo.version || "0"; 
    
    chiudiMenuDestro();
    salvaERicarica();
}

function avviaNuovoProfilo() {
    let nome = prompt("Inserisci un nome per questo nuovo profilo (es. Moglie, Collega):");
    if (!nome || nome.trim() === "") return;
    
    let nuovoId = "prof_" + new Date().getTime();
    
    let nomeAttuale = state.profiliSalvati[state.profiloAttivoId] ? state.profiliSalvati[state.profiloAttivoId].nome : "I Miei Turni";
    salvaStatoInProfilo(state.profiloAttivoId, nomeAttuale);
    
    state.profiliSalvati[nuovoId] = { 
        nome: nome.trim(), mansione: "", variazioni: {}, note: {}, colori: {}, ferie: {},
        nebbia: {}, straordinario: {}, sospesoRiposo: {}, buonoPasto: {}, permessoSP: {},
        setupStep: 0, setupSkipped: false, version: "0" 
    };
    state.profiloAttivoId = nuovoId;
    
    state.mansione = "";
    state.depositoAttivo = null;
    state.riposoStart = null;
    state.rotazioneStart = null;
    state.turnoIndex = null;
    state.history = null;
    state.cfgSegmenti = null;
    state.cfgPrecedente = null;
    state.futureConfig = null;
    state.variazioni = {};
    state.note = {};
    state.colori = {};
    state.ferie = {};
    state.nebbia = {};
    state.straordinario = {};
    state.sospesoRiposo = {};
    state.buonoPasto = {};
    state.permessoSP = {};
    state.setupStep = 0;
    state.setupSkipped = false;
    state.version = "0"; 
    
    chiudiMenuDestro();
    salvaERicarica();
}

function rinominaProfilo(id) {
    let p = state.profiliSalvati[id];
    let nuovoNome = prompt("Rinomina il profilo:", p.nome);
    if (nuovoNome && nuovoNome.trim() !== "") {
        p.nome = nuovoNome.trim();
        if (id === state.profiloAttivoId) {
            salvaStatoInProfilo(id, p.nome);
        }
        salvaERicarica(); 
    }
}

function eliminaProfilo(id) {
    let p = state.profiliSalvati[id];
    let numProfili = Object.keys(state.profiliSalvati).length;
    
    if (numProfili <= 1) {
        alert("Non puoi eliminare l'unico profilo rimasto. Usa 'Reset Totale' se vuoi cancellare tutto.");
        return;
    }

    if (confirm(`Sei sicuro di voler eliminare il profilo "${p.nome}" e tutti i suoi turni?`)) {
        if (id === state.profiloAttivoId) {
            let altriIds = Object.keys(state.profiliSalvati).filter(k => k !== id);
            let idFallback = altriIds[0];
            let fallback = state.profiliSalvati[idFallback];
            
            state.profiloAttivoId = idFallback;
            state.depositoAttivo = fallback.depositoAttivo;
            state.riposoStart = fallback.riposoStart;
            state.rotazioneStart = fallback.rotazioneStart;
            state.turnoIndex = fallback.turnoIndex;
            state.tcPattern = fallback.tcPattern;
            state.history = fallback.history;
            state.cfgSegmenti = fallback.cfgSegmenti || null;
            state.cfgPrecedente = fallback.cfgPrecedente || null;
            state.futureConfig = fallback.futureConfig;
            state.variazioni = fallback.variazioni || {};
            state.note = fallback.note || {};
            state.colori = fallback.colori || {};
            state.ferie = fallback.ferie || {};
            state.nebbia = fallback.nebbia || {};
            state.straordinario = fallback.straordinario || {};
            state.sospesoRiposo = fallback.sospesoRiposo || {};
            state.buonoPasto = fallback.buonoPasto || {};
            state.permessoSP = fallback.permessoSP || {};
            state.setupStep = fallback.setupStep || 0;
            state.setupSkipped = fallback.setupSkipped || false;
            state.version = fallback.version || "0";
        }
        delete state.profiliSalvati[id];
        chiudiMenuDestro();
        salvaERicarica();
    }
}

function renderizzaProfiliUI() {
    let container = document.getElementById('lista-profili-dinamica');
    if (!container || !state.profiliSalvati) return;
    
    let html = "";
    let numProfili = Object.keys(state.profiliSalvati).length;

    for (let id in state.profiliSalvati) {
        let p = state.profiliSalvati[id];
        let isAttivo = (id === state.profiloAttivoId);
        
        let bg = isAttivo ? 'var(--turno)' : 'var(--bg)';
        let color = isAttivo ? 'white' : 'var(--text)';
        let icona = isAttivo ? '<i class="fa-solid fa-circle-dot"></i>' : '<i class="fa-regular fa-circle"></i>';
        let border = isAttivo ? '2px solid var(--turno)' : '1px solid var(--border-color)';
        
        let mansioneBadge = p.mansione ? ` <span style="font-size: 12px; opacity: 0.85; font-weight: normal;">(${p.mansione})</span>` : "";
        html += `
        <div style="border: ${border}; border-radius: 12px; overflow: hidden; margin-bottom: 10px; background: ${bg}; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
            <button class="btn btn-reset" style="background: transparent; color: ${color}; border: none; border-radius: 0; text-align: left; margin: 0; padding: 12px 15px; width: 100%; font-weight: bold; font-size: 16px; display: block;" onclick="cambiaProfilo('${id}')">
                ${icona} ${p.nome}${mansioneBadge}
            </button>
            <div style="display: flex; border-top: 1px solid rgba(0,0,0,0.05); background: ${isAttivo ? 'rgba(255,255,255,0.1)' : 'transparent'};">
                <button class="btn btn-reset" style="background: transparent; color: ${isAttivo ? 'white' : 'var(--text-muted)'}; border: none; border-radius: 0; border-right: 1px solid rgba(0,0,0,0.05); margin: 0; padding: 8px; flex: 1; font-size: 13px;" onclick="rinominaProfilo('${id}')"><i class="fa-solid fa-pen"></i> Rinomina</button>
                ${numProfili > 1 ? `
                <button class="btn btn-reset" style="background: transparent; color: ${isAttivo ? '#ffc9c9' : '#f5365c'}; border: none; border-radius: 0; margin: 0; padding: 8px; flex: 1; font-size: 13px;" onclick="eliminaProfilo('${id}')"><i class="fa-solid fa-trash-can"></i> Elimina</button>
                ` : `<div style="flex:1;"></div>`}
            </div>
        </div>`;
    }
    container.innerHTML = html;
}


function formattaData(d) { 
    let dataObj = new Date(d); 
    let mese = dataObj.toLocaleDateString('it-IT', { month: 'long' }); 
    return dataObj.getDate() + ' ' + mese.charAt(0).toUpperCase() + mese.slice(1); 
}

function salvaLocal(timestampManuale = null, saltaBackupModifica = false) { 
    state.lastUpdate = timestampManuale || new Date().getTime();
    
    if (state.profiloAttivoId && state.profiliSalvati) {
        let nomeAttuale = state.profiliSalvati[state.profiloAttivoId] ? state.profiliSalvati[state.profiloAttivoId].nome : "I Miei Turni";
        salvaStatoInProfilo(state.profiloAttivoId, nomeAttuale);
    }

    let copiaDati = JSON.parse(JSON.stringify(state)); 
    delete copiaDati.dbCache; 
    delete copiaDati.rotCache; 
    delete copiaDati.dispCache; 
    
    localStorage.setItem('myTurniApp', JSON.stringify(copiaDati)); 

    if (typeof window.syncToCloud === 'function') { 
        window.syncToCloud(copiaDati); 
    }

    if (!saltaBackupModifica) {
        eseguiBackupAutomaticoSeNecessario('modifica');
    }
}

function salvaERicarica(timestampManuale = null) {
    state.lastUpdate = timestampManuale || new Date().getTime();
    
    if (state.profiloAttivoId && state.profiliSalvati) {
        let nomeAttuale = state.profiliSalvati[state.profiloAttivoId] ? state.profiliSalvati[state.profiloAttivoId].nome : "I Miei Turni";
        salvaStatoInProfilo(state.profiloAttivoId, nomeAttuale);
    }

    let copiaDati = JSON.parse(JSON.stringify(state));
    delete copiaDati.dbCache;
    delete copiaDati.rotCache;
    delete copiaDati.dispCache;

    localStorage.setItem('myTurniApp', JSON.stringify(copiaDati));
    document.body.style.opacity = '0.6';

    if (typeof window.syncToCloud === 'function' && window.utenteLoggato) {
        Promise.race([
            Promise.allSettled([window.syncToCloud(copiaDati), eseguiBackupAutomaticoSeNecessario('modifica')]),
            new Promise(resolve => setTimeout(resolve, 2500))
        ]).then(() => {
            location.reload();
        });
    } else {
            Promise.race([
                eseguiBackupAutomaticoSeNecessario('modifica'),
                new Promise(resolve => setTimeout(resolve, 2500))
            ]).then(() => {
                location.reload();
            });
    }
}

// Scarica (se non ci sono gia') le versioni della rotazione di cfg che servono per mostrare il periodo [dStart, dEnd].
// Le versioni piu' vecchie o piu' nuove di quelle che servono non vengono scaricate.
async function assicuraRotazioniPeriodo(dStart, dEnd, cfg = state) {
    if (!datiTurni || !cfg || !cfg.depositoAttivo) return;
    const aStr = (x) => (typeof x === 'string') ? x : dateToLocalISO(x);
    const key = cfg.depositoAttivo;
    const necessarie = versioniNecessarie(cfg, rotazioniMeta, aStr(dStart), aStr(dEnd));
    if (versioniMancanti(datiTurni, key, necessarie).length === 0) return;
    await caricaVersioniRotazione(datiTurni, key, necessarie);
    versioniMancanti(datiTurni, key, necessarie).forEach(d => rotazioniFallite.add(key + '|' + d));
    state.rotCache = datiTurni.rot;
    if (stateCollega) stateCollega.rotCache = datiTurni.rot;
}

// Scarica la versione della rotazione in vigore in un giorno (serve per mostrare l'elenco dei turni tra cui scegliere)
async function assicuraVersioneInVigore(dStr) {
    if (!datiTurni || !state.depositoAttivo) return;
    const v = versioneInVigore(rotazioniMeta, state.depositoAttivo, dStr);
    if (!v) return;
    await caricaVersioniRotazione(datiTurni, state.depositoAttivo, [v]);
    state.rotCache = datiTurni.rot;
}

function getRotazionePerData(dateStr) {
    return cachePerData(datiTurni ? datiTurni.rot : state.rotCache, dateStr);
}

function getDispPerData(dateStr) {
    return cachePerData(state.dispCache, dateStr);
}

function trovaDataCambioProssimo(dataRifStr) {
    const rif = stringToNum(dataRifStr);
    const dateChiavi = Object.keys(state.rotCache || {}).sort();
    const futura = dateChiavi.find(d => stringToNum(d) > rif);
    return futura || null;
}

function scaricaPDF() {
    chiudiMenuDestro();
    const element = document.getElementById('calendar');
    let titleEl = document.querySelector('.fc-toolbar-title');
    let meseTesto = titleEl ? titleEl.innerText.replace(/ /g, "_") : "Calendario";
    const originalWidth = element.style.width;
    
    element.style.width = '700px';
    calendar.setOption('height', 960); 
    calendar.updateSize();
    
    const opt = {
        margin: [10, 5, 10, 5], 
        filename: `Turni_${meseTesto}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, windowWidth: 800 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    
    const buttons = document.querySelectorAll('.fc-button'); 
    buttons.forEach(b => b.style.display = 'none');
    
    setTimeout(() => {
        html2pdf().set(opt).from(element).save().then(() => {
            buttons.forEach(b => b.style.display = ''); 
            element.style.width = originalWidth;
            calendar.setOption('height', 'auto'); 
            calendar.updateSize();
        });
    }, 300);
}

async function caricaDatiEsterniDinamici() {
    try {
        // un solo scaricamento condiviso con dashboard e gps (vedi turni-core.js)
        // lazy: solo indice e metadati; le versioni delle rotazioni si scaricano quando servono per il periodo mostrato
        const dati = await caricaDatiTurni({ lazy: true });
        datiTurni = dati;

        if (dati.ferie.versione) VERSIONE_FERIE = dati.ferie.versione;
        ROT_FERIE_INV = dati.ferie.inv;
        ROT_FERIE_EST = dati.ferie.est;
        if (AVVISO_VARIANTI) variantiData = dati.varianti;

        state.dbCache = dati.db;
        state.rotCache = dati.rot;
        rotazioniMeta = dati.meta || {};
        datiRotazioniOk = !dati.incompleto && Object.keys(rotazioniMeta).length > 0;
        state.dispCache = dati.disp;
    } catch (e) { console.error("Errore caricamento dinamico", e); }
}

async function inizializzaApp() {
    await caricaDatiEsterniDinamici();

    initProfili();

    if (!state.ferie) {
        state.ferie = { version: VERSIONE_FERIE, scambi: {} };
    } else if (state.ferie.version !== VERSIONE_FERIE) {
        let avevaConfigurato = state.ferie.baseAnno !== undefined;
        let coloreFerieSalvato = state.ferie.colore;
        state.ferie = { version: VERSIONE_FERIE, scambi: {} };
        if (coloreFerieSalvato) state.ferie.colore = coloreFerieSalvato;
        let boost = new Date().getTime() + 5000;
        salvaLocal(boost);
        if (avevaConfigurato) {
            alert("⚠️ Aggiornamento Rotazione Ferie: Le sequenze delle ferie programmate sono state modificate in una nuova versione. È necessario reinserire il gruppo base e gli eventuali scambi.");
        }
    }
    
    const imgElem = document.getElementById('turnoImage');
    if (typeof Panzoom !== 'undefined') {
        pzInstance = Panzoom(imgElem, { maxScale: 5, minScale: 1 });
        document.getElementById('imageFlexContainer').addEventListener('wheel', pzInstance.zoomWithWheel);
        
        function eseguiZoomToggle(e) {
            if (!pzInstance) return;
            let currentScale = pzInstance.getScale();
            if (currentScale < 1.1) { 
                pzInstance.zoom(1.75, { animate: true }); 
            } else { 
                pzInstance.reset({ animate: true }); 
            }
        }
        
        let lastTap = 0; 
        let isPinching = false;
        imgElem.addEventListener('touchstart', function(e) { 
            if (e.touches.length > 1) { isPinching = true; } 
        });
        imgElem.addEventListener('touchend', function(e) {
            if (isPinching) { 
                if (e.touches.length === 0) { setTimeout(() => isPinching = false, 300); } 
                return; 
            }
            let currentTime = new Date().getTime(); 
            let tapLength = currentTime - lastTap;
            if (tapLength < 300 && tapLength > 0) { 
                eseguiZoomToggle(e); 
                if (e.cancelable) e.preventDefault(); 
            }
            lastTap = currentTime;
        });
        imgElem.addEventListener('dblclick', function(e) { eseguiZoomToggle(e); });
    }

    if (!state.depositoAttivo) { 
        if (state.setupSkipped) {
            controllaEmptyState();
            aggiornaUI();
        } else {
            document.getElementById('welcomeModal').style.display = 'block'; 
        }
    } else if (configDaRifare()) {
        mostraModaleRiconfigurazione();
    } else {
        sincronizzaCampiLegacy();
        aggiornaUI(); 
        controllaEmptyState(); 
        inizializzaCalendario(); 
        checkGuida();
        controllaAggiornamentoRotazione();
        
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('oggi') === 'true') {
            let dObj = new Date(); 
            let todayStr = dateToLocalISO(dObj);
            setTimeout(() => gestisciInterazione(todayStr), 300);
            
            const newUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
            window.history.replaceState({path: newUrl}, '', newUrl);
        }
    }
    
    let btnConfRot = document.getElementById('depotSelectMain');
    if (btnConfRot) {
        btnConfRot.addEventListener('change', () => {
            document.getElementById('btnConfRot').disabled = false; 
            document.getElementById('btnConfRot').style.background = 'var(--turno)';
            document.getElementById('btnConfRot').style.color = '#fff';
        });
    }
    const selManMain = document.getElementById('mansioneSelectMain');
    if (selManMain) {
        selManMain.value = getMansioneAttiva() || "";
    }

    eseguiBackupAutomaticoSeNecessario('apertura');
    aggiornaBadgeRichieste();
}

function confermaRotazione() {
    const selMan = document.getElementById('mansioneSelectMain')?.value;
    if (selMan) {
        state.mansione = selMan;
    }

    // riconfigurazione una tantum dei turni (modale mostrato da mostraModaleRiconfigurazione)
    if (modaleWelcomeModo === 'riconfigura') {
        document.getElementById('welcomeModal').style.display = 'none';
        avviaRiconfigurazioneCompleta();
        return;
    }

    if (!state.depositoAttivo) { 
        state.depositoAttivo = document.getElementById('depotSelectMain').value; 
        state.setupStep = 1; 
        state.setupSkipped = false;
    }
    
    document.getElementById('welcomeModal').style.display = 'none';
    
    aggiornaUI(); 
    controllaEmptyState();
    inizializzaCalendario(); 
    checkGuida(); 
    let boost = new Date().getTime() + 5000;
    salvaLocal(boost); 
}

function tornaAllaRotazione() { 
    state.setupStep = 0; 
    state.depositoAttivo = null; 
    salvaERicarica(); 
}

function checkGuida() {
    if (state.setupStep === 1) {
        document.getElementById('stepTitle').innerText = "Passo 2"; 
        document.getElementById('stepDesc').innerText = "Seleziona nel calendario uno dei tuoi riposi singoli";
        document.getElementById('btnConfirmDate').style.display = "none"; 
        document.getElementById('btnBackStep').style.display = "block"; 
        document.getElementById('btnCloseStep').style.display = "block"; 
        document.getElementById('btnCloseStep').innerText = "Seleziona";
        document.getElementById('stepModal').style.display = 'block';
    }
}

function abilitaSalvataggio() { 
    document.getElementById('btnSalvaCambio').disabled = false; 
}

async function gestisciInterazione(date) {
    selectedDate = date;
    if (state.setupStep === 1) {
        document.getElementById('stepDateDisplay').innerText = formattaData(date); 
        document.getElementById('stepDesc').innerText = "È un tuo giorno di riposo?";
        document.getElementById('btnConfirmDate').style.display = "block"; 
        document.getElementById('btnBackStep').style.display = "none"; 
        document.getElementById('btnCloseStep').style.display = "block"; 
        document.getElementById('btnCloseStep').innerText = "Chiudi";
        document.getElementById('stepModal').style.display = 'block';
    } else {
        document.getElementById('modalDate').innerText = formattaData(date);
        let areaVarianti = document.getElementById('avvisoVariantiArea'); 
        areaVarianti.style.display = 'none'; 
        
        if (AVVISO_VARIANTI && variantiData && variantiData.hasOwnProperty(date)) {
            let lineeData = variantiData[date];
            let isEmpty = (Array.isArray(lineeData) && lineeData.length === 0) || (typeof lineeData === 'string' && lineeData.trim() === '') || !lineeData;
            
            if (isEmpty) { 
                areaVarianti.innerHTML = "⚠️ Attenzione: nella data selezionata sono presenti varianti per il servizio, verificare le DDS su spriss."; 
            } else { 
                let linee = Array.isArray(lineeData) ? lineeData.join(", ") : lineeData; 
                areaVarianti.innerHTML = "⚠️ Attenzione: nella data selezionata sono presenti varianti per le linee: " + linee; 
            }
            areaVarianti.style.display = 'block';
        }
        
        let infoArea = document.getElementById('infoTurniArea'); 
        
        // Ottimizzazione: Calcoliamo solo per la singola data selezionata
        let dateObj = creaDataSicura(date);
        let endDateObj = new Date(dateObj);
        endDateObj.setDate(endDateObj.getDate() + 1);
        
        let turniCalc = calcolaTurni(dateObj, endDateObj);
        let turnoCorrenteObj = turniCalc.find(e => e.start === date && !e.title.includes('FERIE') && e.title !== 'FEP');
        let nomeTurnoCompleto = turnoCorrenteObj ? turnoCorrenteObj.title : "Nessun turno";
        let nomeTurnoPulito = nomeTurnoCompleto.replace(/<i[^>]*><\/i>/g, '').replace(/\(Sospeso\)/g, '').trim();
        let codiceBase = nomeTurnoPulito.toUpperCase();
        
        document.getElementById('singleTurnoSelect').style.display = 'block';
        let htmlInfo = `<strong>Turno attuale:</strong> ${nomeTurnoPulito} ${state.variazioni[date] ? '(Modificato)' : ''}`;

        try {
            const ddsList = await new Promise((resolve) => {
                const reqDB = indexedDB.open("UtilityDB");
                reqDB.onsuccess = (e) => {
                    const db = e.target.result; 
                    if (!db.objectStoreNames.contains("archivio_dds")) { 
                        db.close(); 
                        resolve([]); 
                        return; 
                    }
                    const tx = db.transaction("archivio_dds", "readonly"); 
                    const store = tx.objectStore("archivio_dds");
                    const reqAll = store.getAll(); 
                    reqAll.onsuccess = () => { 
                        const res = reqAll.result; 
                        db.close(); 
                        resolve(res); 
                    };
                    reqAll.onerror = () => { 
                        db.close(); 
                        resolve([]); 
                    };
                };
                reqDB.onerror = () => resolve([]);
            });
            
            const validDDS = ddsList.filter(item => item.dateValidita && item.dateValidita.includes(date));
            validDDS.forEach(item => { 
                htmlInfo += `<br><span style="color: #d63384; font-weight: bold;"><i class="fa-solid fa-circle-info"></i> "${item.titolo}"</span>`; 
            });
        } catch (e) { 
            console.error("Errore lettura DDS per modal", e); 
        }
        
        if (state.variazioni[date]) {
            let tempVar = state.variazioni[date]; 
            delete state.variazioni[date];
            
            // Ottimizzazione
            let turniSenzaVariazioni = calcolaTurni(dateObj, endDateObj);
            
            let turnoOrigObj = turniSenzaVariazioni.find(e => e.start === date && !e.title.includes('FERIE') && e.title !== 'FEP');
            let origPulito = turnoOrigObj ? turnoOrigObj.title.replace(/<i[^>]*><\/i>/g, '').replace(/\(Sospeso\)/g, '').trim() : "Nessun turno";
            htmlInfo += `<br><span style="font-size: 0.9em; color: var(--text-muted);"><b>Turno original:</b> ${origPulito}</span>`;
            state.variazioni[date] = tempVar;
            
            if (localStorage.getItem('auth_rotazioni')) {
                let turnoAttualePulito = tempVar.replace(/<i[^>]*><\/i>/g, '').replace(/\(Sospeso\)/g, '').trim().toUpperCase();
                let parts = date.split('-'); 
                let anno = parts[0]; 
                let meseIdx = parseInt(parts[1], 10) - 1; 
                let giornoNum = parseInt(parts[2], 10).toString(); 
                const mesiNomi = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
                let meseNome = mesiNomi[meseIdx]; 
                
                htmlInfo += `<div id="proprietario-turno-container" style="font-size: 0.9em; color: var(--turno); margin-top: 5px;"><i class="fa-solid fa-spinner fa-spin"></i> <i>Ricerca titolare in corso...</i></div>`;
                
                leggiRotazioniDalServer(meseNome, anno).then(rotData => {
                        let trovati = [];
                        
                        let tCercatoClean = turnoAttualePulito.replace(/\s+/g, '');
                        let codiciDaCercareArray = [tCercatoClean];
                        
                        let matchB_rot = tCercatoClean.match(/^([1-9])B(\d{2})$/);
                        if (matchB_rot) {
                            let l = matchB_rot[1]; let f = matchB_rot[2];
                            let letteraPilota = (l === '1' || l === '2') ? 'C' : 'P';
                            
                            let regex = new RegExp(`^${l}[A-Z]${f}$`);
                            let dbMatches = Object.keys(dbCorrente).filter(k => regex.test(k));
                            if(dbMatches.length > 0) codiciDaCercareArray.push(...dbMatches);
                            else codiciDaCercareArray.push(`${l}${letteraPilota}${f}`, `${l}C${f}`, `${l}P${f}`);
                        } else {
                            let match50_rot = tCercatoClean.match(/^([A-Z0-9]+?)(\d{2})$/);
                            if (match50_rot) {
                                let p = match50_rot[1]; let n = parseInt(match50_rot[2], 10);
                                if (n >= 50) codiciDaCercareArray.push(p + String(n - 50).padStart(2, '0'));
                            }
                        }
                        
                        for (let rotName in rotData) {
                            let dipendenti = rotData[rotName];
                            for (let nome in dipendenti) {
                                let tAssegnato = dipendenti[nome][giornoNum];
                                if (tAssegnato) {
                                    let tClean = tAssegnato.toUpperCase().replace(/\s+/g, '');
                                    if (codiciDaCercareArray.includes(tClean)) {
                                        trovati.push(nome.split(" - ").join(" e "));
                                    }
                                }
                            }
                        }
                        
                        let container = document.getElementById('proprietario-turno-container');
                        if (container) {
                            if (trovati.length > 0) {
                                container.innerHTML = `<i class="fa-solid fa-users"></i> <b>:</b> ${trovati.join(", ")}`;
                            } else {
                                container.innerHTML = ``; 
                            }
                        }
                    }).catch(e => { 
                    let container = document.getElementById('proprietario-turno-container'); 
                    if (container) container.innerHTML = ``; 
                });
            }
        }
        
        const dateChiavi = Object.keys(state.dbCache || {}).sort(); 
        let dbCorrente = {}; 
        let dataAttiva = dateChiavi[0] || "2026-03-02";
        const dSelezionata = stringToNum(date);
        
        for (let i = dateChiavi.length - 1; i >= 0; i--) { 
            if (dSelezionata >= stringToNum(dateChiavi[i])) { 
                dbCorrente = state.dbCache[dateChiavi[i]]; 
                dataAttiva = dateChiavi[i]; 
                break; 
            } 
        }
        
        let chiaveTrovata = trovaChiaveEsatta(dbCorrente, codiceBase, date); 
        let dettagli = dbCorrente[chiaveTrovata];
        
        const variante = situazioneVariante(datiTurni, codiceBase, date);
        if (variante.tipo === 'turno') {
            if (variante.inizio) dettagli = variante;
            areaVarianti.textContent = `⚠️ Il tuo turno è in variante: ${variante.testo}. Sono mostrati orari e immagine della variante.`;
            areaVarianti.style.display = 'block';
        }
        
        if (dettagli) { 
            htmlInfo += `<hr style="margin:10px 0; border:0; border-top:1px solid var(--border-color);">`; 
            htmlInfo += `<b>Inizio:</b> ${dettagli.inizio} (${dettagli.luogoInizio})<br><b>Fine:</b> ${dettagli.fine} (${dettagli.luogoFine})`; 
        }
        
        if (state.nebbia[date] || state.straordinario[date] || state.sospesoRiposo[date] || state.note[date] || state.buonoPasto[date] || state.permessoSP[date]) {
            htmlInfo += `<hr style="margin:10px 0; border:0; border-top:1px solid var(--border-color);">`;
            if (state.sospesoRiposo[date]) htmlInfo += `<div style="margin-bottom: 5px;"><b>Riposo:</b> Sospeso</div>`;
            if (state.nebbia[date]) htmlInfo += `<div style="margin-bottom: 5px;"><i class="fa-solid fa-smog fa-fw"></i> <b>Indennità Nebbia:</b> Presente</div>`;
            if (state.buonoPasto[date]) htmlInfo += `<div style="margin-bottom: 5px;"><i class="fa-solid fa-utensils fa-fw"></i> <b>Buono Pasto:</b> Utilizzato</div>`;
            if (state.straordinario[date]) htmlInfo += `<div style="margin-bottom: 5px;"><i class="fa-solid fa-stopwatch fa-fw"></i> <b>Straordinario:</b> ${state.straordinario[date].ore}h ${state.straordinario[date].minuti}m</div>`;
            if (state.permessoSP[date]) htmlInfo += `<div style="margin-bottom: 5px;"><i class="fa-solid fa-money-bill-wave fa-fw"></i> <b>Perm. Senza Paga:</b> ${state.permessoSP[date].ore}h ${state.permessoSP[date].minuti}m</div>`;
            if (state.note[date]) htmlInfo += `<div style="margin-top: 5px; white-space: pre-wrap;"><i class="fa-solid fa-clipboard fa-fw"></i> <b>Note:</b><br>${state.note[date]}</div>`;
        }
        
        infoArea.innerHTML = htmlInfo; 
        infoArea.style.display = "block"; 
        popolaCambio();
        
        const azioniTurno = document.getElementById('azioniTurno'); 
        let isRiposo = (codiceBase === 'RI' || codiceBase === 'RIPOSO' || codiceBase === 'AL');
        
        if (!isRiposo && codiceBase !== 'DISP' && codiceBase !== 'NESSUN TURNO') {
            let suffix = "";
            if (chiaveTrovata && chiaveTrovata.includes('_')) {
                suffix = "_" + chiaveTrovata.split('_').slice(1).join('_');
            }
            let codiceConSuffisso = codiceBase + suffix;

            if (chiaveTrovata && chiaveTrovata !== codiceBase) { 
                currentImagePath = `turni_${dataAttiva}/${codiceConSuffisso}.jpg`; 
                imgBaseFallback = `turni_${dataAttiva}/${chiaveTrovata}.jpg`; 
            } else { 
                currentImagePath = `turni_${dataAttiva}/${codiceBase}.jpg`; 
                imgBaseFallback = ""; 
            }
            if (variante.tipo === 'turno') { currentImagePath = variante.img; imgBaseFallback = ""; }
            azioniTurno.style.display = 'flex';
            turnoViewCtx = { codice: codiceBase, data: date, variante: giornoHaVarianti(date) };
        } else { 
            currentImagePath = ""; 
            imgBaseFallback = ""; 
            azioniTurno.style.display = 'none';
            turnoViewCtx = null; 
        }
        document.getElementById('editModal').style.display = 'block';
    }
}

function apriAltroModal() {
    document.getElementById('editModal').style.display = 'none';
    
    document.getElementById('checkSospesoRiposoAltro').checked = !!state.sospesoRiposo[selectedDate];
    document.getElementById('checkNebbiaAltro').checked = !!state.nebbia[selectedDate];
    document.getElementById('checkBuonoPastoAltro').checked = !!state.buonoPasto[selectedDate];
    
    let hasStraord = !!state.straordinario[selectedDate]; 
    document.getElementById('checkStraordinarioAltro').checked = hasStraord;
    document.getElementById('straordinarioInputsAltro').style.display = hasStraord ? 'flex' : 'none';
    document.getElementById('oreStraordAltro').value = hasStraord ? state.straordinario[selectedDate].ore : '';
    document.getElementById('minutiStraordAltro').value = hasStraord ? state.straordinario[selectedDate].minuti : '';
    
    let hasPermessoSP = !!state.permessoSP[selectedDate]; 
    document.getElementById('checkPermessoSPAltro').checked = hasPermessoSP;
    document.getElementById('permessoSPInputsAltro').style.display = hasPermessoSP ? 'flex' : 'none';
    document.getElementById('orePermessoSPAltro').value = hasPermessoSP ? state.permessoSP[selectedDate].ore : '';
    document.getElementById('minutiPermessoSPAltro').value = hasPermessoSP ? state.permessoSP[selectedDate].minuti : '';
    
    document.getElementById('notaAltro').value = state.note[selectedDate] || "";
    
    tempColoreAltro = state.colori[selectedDate] || ""; 
    aggiornaSelezioneColoreUI();
    
    document.getElementById('altroModal').style.display = 'block';
}

function chiudiAltroModal() { 
    document.getElementById('altroModal').style.display = 'none'; 
    document.getElementById('editModal').style.display = 'block'; 
}

function chiudiAltroSeSfondo(event) { 
    if (event.target.id === 'altroModal') chiudiAltroModal(); 
}

function toggleStraordinarioAltro() { 
    const isChecked = document.getElementById('checkStraordinarioAltro').checked; 
    document.getElementById('straordinarioInputsAltro').style.display = isChecked ? 'flex' : 'none'; 
}

function togglePermessoSPAltro() { 
    const isChecked = document.getElementById('checkPermessoSPAltro').checked; 
    document.getElementById('permessoSPInputsAltro').style.display = isChecked ? 'flex' : 'none'; 
}

function selezionaColoreAltro(hex, el) { 
    tempColoreAltro = hex; 
    aggiornaSelezioneColoreUI(); 
}

function aggiornaSelezioneColoreUI() { 
    document.querySelectorAll('.color-circle').forEach(c => { 
        c.classList.remove('selected'); 
        if (tempColoreAltro && c.getAttribute('data-color') === tempColoreAltro) { 
            c.classList.add('selected'); 
        } 
    }); 
}

function salvaAltro() {
    if (document.getElementById('checkSospesoRiposoAltro').checked) { 
        state.sospesoRiposo[selectedDate] = true; 
    } else { 
        delete state.sospesoRiposo[selectedDate]; 
    }
    
    if (document.getElementById('checkNebbiaAltro').checked) { 
        state.nebbia[selectedDate] = true; 
    } else { 
        delete state.nebbia[selectedDate]; 
    }
    
    if (document.getElementById('checkBuonoPastoAltro').checked) { 
        state.buonoPasto[selectedDate] = true; 
    } else { 
        delete state.buonoPasto[selectedDate]; 
    }
    
    if (document.getElementById('checkStraordinarioAltro').checked) { 
        state.straordinario[selectedDate] = { 
            ore: document.getElementById('oreStraordAltro').value || "0", 
            minuti: document.getElementById('minutiStraordAltro').value || "0" 
        }; 
    } else { 
        delete state.straordinario[selectedDate]; 
    }
    
    if (document.getElementById('checkPermessoSPAltro').checked) { 
        state.permessoSP[selectedDate] = { 
            ore: document.getElementById('orePermessoSPAltro').value || "0", 
            minuti: document.getElementById('minutiPermessoSPAltro').value || "0" 
        }; 
    } else { 
        delete state.permessoSP[selectedDate]; 
    }
    
    const notaVal = document.getElementById('notaAltro').value.trim(); 
    if (notaVal) { 
        state.note[selectedDate] = notaVal; 
    } else { 
        delete state.note[selectedDate]; 
    }
    
    if (tempColoreAltro) { 
        state.colori[selectedDate] = tempColoreAltro; 
    } else { 
        delete state.colori[selectedDate]; 
    }
    
    salvaERicarica(); 
}

function giornoHaVarianti(date) {
    return !!(AVVISO_VARIANTI && variantiData && Object.prototype.hasOwnProperty.call(variantiData, date));
}

// Pulsante "lista": finestra con tutti i dati del turno; il suo pulsante immagine riusa il visualizzatore del calendario
function apriDettaglioTurnoView() {
    if (!turnoViewCtx) return;
    apriTurno({ ...turnoViewCtx, apriImmagine: apriImmagineTurno });
}

function apriImmagineTurno() { 
    if (!currentImagePath) return; 
    let imgElement = document.getElementById('turnoImage'); 
    imgElement.onerror = erroreImmagine; 
    imgElement.src = currentImagePath; 
    if (pzInstance) { pzInstance.reset(); } 
    document.getElementById('imageModal').style.display = 'block'; 
}

function chiudiImageModal() { 
    document.getElementById('imageModal').style.display = 'none'; 
    document.getElementById('turnoImage').removeAttribute('src'); 
    if (pzInstance) { pzInstance.reset(); } 
}

function chiudiSeSfondo(event) { 
    if (event.target.id === 'imageModal' || event.target.id === 'imageFlexContainer') chiudiImageModal(); 
}

function chiudiEditSeSfondo(event) { 
    if (event.target.id === 'editModal') chiudiEdit(); 
}

function erroreImmagine() { 
    let imgElement = document.getElementById('turnoImage'); 
    if (imgBaseFallback) { 
        currentImagePath = imgBaseFallback; 
        imgElement.src = imgBaseFallback; 
        imgBaseFallback = ""; 
    } else { 
        imgElement.onerror = null; 
        alert("L'immagine del turno non è stata trovata nel database."); 
        chiudiImageModal(); 
    } 
}

function scaricaImmagineTurno() { 
    if (!currentImagePath) return; 
    const a = document.createElement('a'); 
    a.href = currentImagePath; 
    a.download = currentImagePath.split('/').pop(); 
    document.body.appendChild(a); 
    a.click(); 
    document.body.removeChild(a); 
}

function apriJumpModal() {
    const yearSelect = document.getElementById('jumpYear');
    if(yearSelect.options.length === 0) { 
        let currYear = new Date().getFullYear(); 
        for(let i = currYear - 2; i <= currYear + 5; i++) { 
            let opt = document.createElement('option'); 
            opt.value = i; 
            opt.text = i; 
            if(i === currYear) opt.selected = true; 
            yearSelect.appendChild(opt); 
        } 
    }
    let currMonth = (new Date().getMonth() + 1).toString().padStart(2, '0'); 
    document.getElementById('jumpMonth').value = currMonth; 
    document.getElementById('jumpModal').style.display = 'block';
}

function chiudiJumpModal() { 
    document.getElementById('jumpModal').style.display = 'none'; 
}

function eseguiSalto() { 
    let m = document.getElementById('jumpMonth').value; 
    let y = document.getElementById('jumpYear').value; 
    calendar.gotoDate(y + '-' + m + '-01'); 
    chiudiJumpModal(); 
}

function procediConfigurazione() {
    state.riposoStart = selectedDate; 
    document.getElementById('btnBackStep').style.display = "none";
    
    if (state.depositoAttivo.startsWith('disp_')) { 
        state.setupStep = 3; 
        salvaERicarica(); 
    } else if (state.depositoAttivo.startsWith('tc_')) {
        let altText = state.depositoAttivo === 'tc_spez_lido' ? 'Alternati (es. DISP, Turno)' : 'Alternati (es. Turno, DISP)';
        document.getElementById('stepTitle').innerText = "Settimana Successiva"; 
        document.getElementById('stepDateDisplay').innerText = ""; 
        document.getElementById('stepDesc').innerHTML = `Nei 6 giorni successivi a questo riposo singolo, fai i turni doppi o quelli alternati con i DISP?`;
        
        document.getElementById('stepActionArea').innerHTML = `
            <button class="btn" style="background: var(--turno);" onclick="impostaTcPattern('doppio')">Turni Doppi (es. Turno, Turno)</button>
            <button class="btn" style="background: var(--disp); color: #fff; margin-top: 10px;" onclick="impostaTcPattern('disp')">${altText}</button>
        `;
        document.getElementById('btnConfirmDate').style.display = "none"; 
        document.getElementById('btnCloseStep').style.display = "block";
    } else { 
        avviaSelezioneTurnoIniziale(); 
    }
}

function impostaTcPattern(pattern) {
    if (!datiRotazioniOk) { alert("Dati delle rotazioni non disponibili: controlla la connessione e riprova."); return; }
    state.tcPattern = pattern; 
    state.turnoIndex = 0; 
    
    let d = creaDataSicura(selectedDate); 
    d.setDate(d.getDate() + 1); 
    state.rotazioneStart = dateToLocalISO(d);
    
    state.cfgSegmenti = [ creaSegmento({
        da: state.rotazioneStart,
        riposoStart: state.riposoStart,
        rotazioneStart: state.rotazioneStart,
        turnoIndex: 0,
        tcPattern: pattern,
        depositoAttivo: state.depositoAttivo,
        rotVersione: versioneInVigore(rotazioniMeta, state.depositoAttivo, state.rotazioneStart)
    }) ];
    state.history = null;
    state.futureConfig = null;
    state.baseDataFutura = null;
    
    state.setupStep = 3; 
    salvaERicarica(); 
}

async function avviaSelezioneTurnoIniziale() {
    state.setupStep = 2; 
    let d = creaDataSicura(selectedDate); 
    d.setDate(d.getDate() + 1); 
    tempRotDate = dateToLocalISO(d);
    try { await assicuraVersioneInVigore(tempRotDate); } catch(e) { console.error(e); }
    
    document.getElementById('btnConfirmDate').style.display = "none"; 
    document.getElementById('btnCloseStep').style.display = "none"; 
    document.getElementById('stepTitle').innerText = "Passo 3"; 
    document.getElementById('stepDateDisplay').innerText = ""; 
    document.getElementById('stepDesc').innerHTML = `Che turno hai il giorno <strong style="color: var(--turno);">${formattaData(tempRotDate)}</strong>?`;
    document.getElementById('stepActionArea').innerHTML = `<select id="tSel"><option value="" disabled selected>Seleziona turno...</option>${getOptionsTurni()}</select>`;
    document.getElementById('btnConfirmFinal').style.display = "block"; 
    document.getElementById('stepModal').style.display = 'block';
}

// Nuova versione della rotazione dell'utente: chiede solo il turno del primo giorno di lavoro dalla data di validita'.
// Aggiunge un segmento a state.cfgSegmenti: i segmenti precedenti (e quindi i giorni passati) non cambiano.
async function avviaAggiornamentoRotazione(p) {
    aggiornamentoInCorso = p;
    let d = creaDataSicura(p.valida_dal); 
    let dStr = dateToLocalISO(d);
    
    while(isGiornoRiposo(dStr)) { 
        d.setDate(d.getDate() + 1); 
        dStr = dateToLocalISO(d); 
    }
    
    tempRotDate = dStr; 
    try { await assicuraVersioneInVigore(tempRotDate); } catch(e) { console.error(e); }
    document.getElementById('stepTitle').innerText = "Nuova Rotazione"; 
    document.getElementById('stepDateDisplay').innerText = ""; 
    document.getElementById('btnConfirmDate').style.display = "none"; 
    document.getElementById('btnBackStep').style.display = "none"; 
    document.getElementById('btnCloseStep').style.display = "none"; 
    document.getElementById('stepDesc').innerHTML = `Dal <strong>${formattaData(p.valida_dal)}</strong> entra in vigore una nuova rotazione.<br>Che turno avrai il <strong style="color: var(--turno);">${formattaData(tempRotDate)}</strong>?`;
    document.getElementById('stepActionArea').innerHTML = `<select id="tSel"><option value="" disabled selected>Seleziona turno...</option>${getOptionsTurni()}</select>`;
    document.getElementById('btnConfirmFinal').style.display = "block"; 
    document.getElementById('stepModal').style.display = 'block';
}

// Il calendario ha ancora la configurazione vecchia (history/futureConfig, senza segmenti): va rifatta una volta
function configDaRifare() {
    if (!state.depositoAttivo || state.depositoAttivo.startsWith('disp_')) return false;
    if (haSegmenti(state)) return false;
    return !!(state.riposoStart && state.setupStep >= 3);
}

function mostraModaleRiconfigurazione() {
    modaleWelcomeModo = 'riconfigura';
    document.getElementById('welcomeTitle').innerText = "Aggiornamento Turni";
    document.getElementById('welcomeDesc').innerText = "Abbiamo rinnovato la gestione delle rotazioni per evitare turni sfalsati. Devi rifare una sola volta la configurazione: scegli un tuo riposo singolo e il turno del giorno dopo. Variazioni, note, ferie e tutti gli altri dati restano come sono.";
    document.getElementById('depotSelectMain').style.display = 'none';
    document.getElementById('btnConfRot').disabled = false;
    document.getElementById('btnConfRot').style.background = 'var(--turno)';
    document.getElementById('btnConfRot').style.color = '#fff';
    document.getElementById('btnConfRot').innerText = "Avvia Configurazione";
    
    const btnSalta = document.querySelector('button[onclick="saltaConfigurazione()"]');
    if (btnSalta) btnSalta.style.display = 'none';
    
    document.getElementById('welcomeModal').style.display = 'block';
}

// Azzera SOLO la configurazione dei turni (riposo, ancora della rotazione, indice, segmenti) e riparte dal "Passo 2".
// Variazioni, note, colori, ferie, straordinari, buoni pasto, profili e mansione non vengono toccati.
// La configurazione vecchia resta salvata in state.cfgPrecedente.
function avviaRiconfigurazioneCompleta() {
    if (!datiRotazioniOk) { 
        alert("Dati delle rotazioni non disponibili: controlla la connessione e riprova.");
        mostraModaleRiconfigurazione();
        return; 
    }
    if (!state.cfgPrecedente) {
        state.cfgPrecedente = {
            riposoStart: state.riposoStart || null,
            rotazioneStart: state.rotazioneStart || null,
            turnoIndex: (state.turnoIndex === undefined) ? null : state.turnoIndex,
            tcPattern: state.tcPattern || null,
            history: state.history || null,
            futureConfig: state.futureConfig || null,
            salvatoIl: new Date().toISOString()
        };
    }
    state.riposoStart = null;
    state.rotazioneStart = null;
    state.turnoIndex = null;
    state.tcPattern = null;
    state.history = null;
    state.futureConfig = null;
    state.baseDataFutura = null;
    state.cfgSegmenti = null;
    state.setupStep = 1;
    state.setupSkipped = false;
    modaleWelcomeModo = 'nuovo';
    salvaERicarica();
}

// I campi "vecchi" (riposoStart, rotazioneStart, turnoIndex, tcPattern) restano allineati al segmento in vigore oggi,
// cosi' il codice che li legge direttamente continua a funzionare. history/futureConfig non servono piu'.
function sincronizzaCampiLegacy() {
    if (!haSegmenti(state)) return;
    const s = trovaSegmento(state, dateToLocalISO(new Date()));
    state.riposoStart = s.riposoStart;
    state.rotazioneStart = s.rotazioneStart;
    state.turnoIndex = s.turnoIndex;
    state.tcPattern = s.tcPattern;
    state.history = null;
    state.futureConfig = null;
    state.baseDataFutura = null;
}

// C'e' una nuova versione della MIA rotazione (in vigore o in arrivo entro 30 giorni) che non ho ancora configurato?
// Le altre rotazioni non c'entrano: un file nuovo di un'altra rotazione non chiede nulla.
function controllaAggiornamentoRotazione() {
    if (!haSegmenti(state) || !datiRotazioniOk || aggiornamentoInCorso) return;
    const pend = aggiornamentiPendenti(state, rotazioniMeta, dateToLocalISO(new Date()));
    if (pend.length === 0) return;

    if (state.depositoAttivo.startsWith('tc_')) {
        // i turni "tc_" non hanno un turno da scegliere: stessa posizione nel ciclo, nuova lista
        let segmenti = state.cfgSegmenti;
        pend.forEach(p => {
            const prec = trovaSegmento({ cfgSegmenti: segmenti }, p.valida_dal);
            segmenti = aggiungiSegmento(segmenti, creaSegmento({
                da: p.valida_dal, riposoStart: prec.riposoStart, rotazioneStart: prec.rotazioneStart, turnoIndex: 0,
                tcPattern: prec.tcPattern, depositoAttivo: state.depositoAttivo, rotVersione: p.valida_dal
            }));
        });
        state.cfgSegmenti = segmenti;
        sincronizzaCampiLegacy();
        salvaLocal();
        if (calendar) calendar.refetchEvents();
        return;
    }
    avviaAggiornamentoRotazione(pend[0]);
}

function isGiornoRiposo(dStr) { 
    if (state.variazioni[dStr] === "RI" || state.variazioni[dStr] === "RIPOSO" || state.variazioni[dStr] === "AL") return true; 
    return isGiornoRiposoBase(stringToNum(dStr), cfgBasePerGiorno(state, dStr)); 
}

async function attivaRotazioneFinale() {
    const valStr = document.getElementById('tSel').value; 
    if (!valStr) return;
    try { await assicuraVersioneInVigore(tempRotDate); } catch(e) { console.error(e); }
    
    let isSkipDay = false;
    
    if (valStr === "RIPOSO") { 
        isSkipDay = true; 
    } else {
        const val = parseInt(valStr); 
        if(isNaN(val)) return;
        
        const currentRotRules = getRotazionePerData(tempRotDate);
        if (currentRotRules && currentRotRules[state.depositoAttivo]) { 
            if (currentRotRules[state.depositoAttivo][val] && currentRotRules[state.depositoAttivo][val].toUpperCase() === "DISP") { 
                isSkipDay = true; 
            } 
        }
    }
    
    if (isSkipDay) {
        let d = creaDataSicura(tempRotDate); 
        d.setDate(d.getDate() + 1); 
        let dStr = dateToLocalISO(d); 
        
        while(isGiornoRiposo(dStr)) { 
            d.setDate(d.getDate() + 1); 
            dStr = dateToLocalISO(d); 
        }
        
        tempRotDate = dStr; 
        try { await assicuraVersioneInVigore(tempRotDate); } catch(e) { console.error(e); }
        document.getElementById('stepDateDisplay').innerText = ""; 
        document.getElementById('stepDesc').innerHTML = `Che turno avrai il <strong style="color: var(--turno);">${formattaData(tempRotDate)}</strong>?`;
        document.getElementById('stepActionArea').innerHTML = `<select id="tSel"><option value="" disabled selected>Seleziona turno...</option>${getOptionsTurni()}</select>`; 
        return; 
    }
    
    const val = parseInt(valStr); 
    if(isNaN(val)) return;

    if (!datiRotazioniOk) { 
        alert("Dati delle rotazioni non disponibili: controlla la connessione e riprova."); 
        return; 
    }
    
    if (aggiornamentoInCorso) {
        // nuova versione della rotazione: si aggiunge un segmento, quelli precedenti restano com'erano
        const p = aggiornamentoInCorso;
        const prec = trovaSegmento(state, p.valida_dal);
        state.cfgSegmenti = aggiungiSegmento(state.cfgSegmenti, creaSegmento({
            da: p.valida_dal,
            riposoStart: prec.riposoStart,
            rotazioneStart: tempRotDate,
            turnoIndex: val,
            tcPattern: prec.tcPattern,
            depositoAttivo: state.depositoAttivo,
            rotVersione: p.valida_dal
        }));
        aggiornamentoInCorso = null;
    } else {
        // prima configurazione (nuovo utente, riconfigurazione o cambio bibbia)
        state.turnoIndex = val; 
        state.rotazioneStart = tempRotDate; 
        state.cfgSegmenti = [ creaSegmento({
            da: tempRotDate,
            riposoStart: state.riposoStart,
            rotazioneStart: tempRotDate,
            turnoIndex: val,
            tcPattern: state.tcPattern,
            depositoAttivo: state.depositoAttivo,
            rotVersione: versioneInVigore(rotazioniMeta, state.depositoAttivo, tempRotDate)
        }) ];
    }
    
    sincronizzaCampiLegacy();
    state.setupStep = 3; 
    salvaERicarica(); 
}

// --- OTTIMIZZAZIONE LAZY LOADING IMPLEMENTATA QUI ---
function calcolaTurni(vistaStartObj = null, vistaEndObj = null) {
    if (!state.riposoStart) return [];
    let evs = []; 
    
    // Default: se non vengono passate date (es. da alcune funzioni esterne), prendiamo da -60gg a +365gg
    let start = vistaStartObj ? new Date(vistaStartObj) : new Date();
    if (!vistaStartObj) start.setDate(start.getDate() - 60);

    let end = vistaEndObj ? new Date(vistaEndObj) : new Date();
    if (!vistaEndObj) end.setDate(end.getDate() + 365);

    start.setHours(12, 0, 0, 0);
    end.setHours(12, 0, 0, 0);
    
    // rete di sicurezza: se per il periodo mancano versioni di rotazione non scaricate (chiamate non passate da
    // assicuraRotazioniPeriodo) le scarica e ridisegna il calendario appena arrivano
    if (datiTurni && state.depositoAttivo) {
        const mancanti = versioniMancanti(datiTurni, state.depositoAttivo, versioniNecessarie(state, rotazioniMeta, dateToLocalISO(start), dateToLocalISO(end)))
            .filter(d => !rotazioniFallite.has(state.depositoAttivo + '|' + d));
        if (mancanti.length > 0) {
            assicuraRotazioniPeriodo(new Date(start), new Date(end), state).then(() => { if (calendar) calendar.refetchEvents(); });
        }
    }
    
    let today = new Date(); 
    today.setHours(12, 0, 0, 0); 
    let todayNum = stringToNum(dateToLocalISO(today)); 
    
    // Calcoliamo i limiti solo per evitare rendering infiniti, ma usiamo il ciclo While tra Start e End
    let limitTurniNum = todayNum + 365; 
    // l'orizzonte si estende fino a un anno oltre la distanza di oggi dall'ancora di ogni segmento
    const ancoreRotazione = haSegmenti(state) ? state.cfgSegmenti.map(sg => sg.rotazioneStart) : [state.rotazioneStart];
    ancoreRotazione.forEach(anc => {
        if (!anc) return;
        let distDaOggi = Math.abs(todayNum - stringToNum(anc));
        if (todayNum + distDaOggi + 365 > limitTurniNum) limitTurniNum = todayNum + distDaOggi + 365;
    });
    if (state.futureConfig && state.futureConfig.dataInizio) { 
        let distFutura = Math.abs(todayNum - stringToNum(state.futureConfig.dataInizio)); 
        if (todayNum + distFutura + 365 > limitTurniNum) limitTurniNum = todayNum + distFutura + 365; 
    }
    
    let processati = new Set(); 
    let dObj = new Date(start);

    // Cicliamo SOLO all'interno della finestra temporale richiesta dal FullCalendar
    while (dObj < end) {
        let dStr = dateToLocalISO(dObj); 
        let curr = stringToNum(dStr); 
        processati.add(dStr);
        
        let ferieAssegnate = getFerieGiorno(dStr); 
        if (ferieAssegnate) { 
            evs.push(eventoFerie(ferieAssegnate, dStr)); 
        }
        
        let customColor = (state.colori && state.colori[dStr]) ? state.colori[dStr] : null;
        let cfgBase = cfgBasePerGiorno(state, dStr);
        
        if (!customColor && state.coloriRotazione) {
            let isManualManual = (state.variazioni[dStr] === "RI" || state.variazioni[dStr] === "RIPOSO" || state.variazioni[dStr] === "AL");
            let isStrutturaleRest = isGiornoRiposoBase(curr, cfgBase);
            
            if (isManualManual || isStrutturaleRest) { 
                if (state.coloriRotazione['riposo']) customColor = state.coloriRotazione['riposo']; 
            } else { 
                let indiceGiornata = 1; 
                for (let k = curr - 1; k >= curr - 10; k--) { 
                    if (isGiornoRiposoBase(k, cfgBase)) break; 
                    indiceGiornata++; 
                } 
                if (indiceGiornata <= 6 && state.coloriRotazione[indiceGiornata]) { 
                    customColor = state.coloriRotazione[indiceGiornata]; 
                } 
            }
        }
        
        let tColor = (customColor === '#f1c40f') ? '#32325d' : '#ffffff';
        let titleAddon = ""; 
        
        if (state.nebbia[dStr]) titleAddon += " <i class='fa-solid fa-smog'></i>"; 
        if (state.straordinario[dStr]) titleAddon += " <i class='fa-solid fa-stopwatch'></i>"; 
        if (state.buonoPasto[dStr]) titleAddon += " <i class='fa-solid fa-utensils'></i>"; 
        if (state.sospesoRiposo[dStr]) titleAddon += " (Sospeso)"; 
        if (state.permessoSP[dStr]) titleAddon += " <i class='fa-solid fa-money-bill-wave'></i>"; 
        if (state.note[dStr]) titleAddon += " <i class='fa-solid fa-clipboard'></i>";
        
        if (state.variazioni[dStr]) {
            let ev = { title: state.variazioni[dStr] + titleAddon, start: dStr, allDay: true, myOrder: 2 };
            if (customColor) { 
                ev.backgroundColor = customColor; 
                ev.textColor = tColor; 
            } else { 
                ev.className = (state.variazioni[dStr]==='RI' || state.variazioni[dStr]==='RIPOSO' || state.variazioni[dStr]==='AL') ? 'bg-riposo' : 'bg-modificato'; 
            }
            evs.push(ev); 
            dObj.setDate(dObj.getDate() + 1);
            continue;
        }
        
        if (isGiornoRiposo(dStr)) { 
            let tituloRiposo = 'RI'; 
            if (cfgBase.riposoStart && cfgBase.depositoAttivo !== 'disp_det') { 
                let ref = stringToNum(cfgBase.riposoStart); 
                let pos = ((curr - ref + 6) % 15 + 15) % 15; 
                if (pos === 13) tituloRiposo = 'AL'; 
            }
            
            let ev = { title: tituloRiposo + titleAddon, start: dStr, allDay: true, myOrder: 2 }; 
            if (customColor) { 
                ev.backgroundColor = customColor; 
                ev.textColor = tColor; 
            } else { 
                ev.className = 'bg-riposo'; 
            }
            evs.push(ev);
            
        } else if (curr < limitTurniNum) {
            // il calcolo vero e proprio sta in turni-core.js (uguale per calendario, dashboard e gps)
            let t = calcolaTurnoBase(dStr, state, { rot: datiTurni ? datiTurni.rot : state.rotCache, disp: state.dispCache });
            if (t === "N/D") t = "";

            if (t && t !== "DISP") {
                t = convertiTurnoPerMansione(t, getMansioneAttiva());
            }
            
            if (t !== "") { 
                let ev = { title: t + titleAddon, start: dStr, allDay: true, myOrder: 2 }; 
                if (customColor) { 
                    ev.backgroundColor = customColor; 
                    ev.textColor = tColor; 
                } else { 
                    ev.className = (t==='DISP' ? 'bg-disp' : 'bg-turno'); 
                } 
                evs.push(ev); 
            }
        }
        
        dObj.setDate(dObj.getDate() + 1);
    }
    
    // Aggiungiamo eventuali manualità/variazioni inserite che si trovano nel range visibile
    let startNum = stringToNum(dateToLocalISO(start));
    let endNum = stringToNum(dateToLocalISO(end));

    let chiaviModificate = new Set([
        ...Object.keys(state.variazioni || {}), 
        ...Object.keys(state.nebbia || {}), 
        ...Object.keys(state.straordinario || {}), 
        ...Object.keys(state.sospesoRiposo || {}), 
        ...Object.keys(state.colori || {}), 
        ...Object.keys(state.note || {}), 
        ...Object.keys(state.buonoPasto || {}), 
        ...Object.keys(state.permessoSP || {})
    ]);
    
    chiaviModificate.forEach(dStr => {
        let currMod = stringToNum(dStr); 
        if (currMod >= startNum && currMod < endNum && !processati.has(dStr)) {
            let ferieAssegnate = getFerieGiorno(dStr); 
            if (ferieAssegnate) { 
                evs.push(eventoFerie(ferieAssegnate, dStr)); 
            }
            
            let customColor = (state.colori && state.colori[dStr]) ? state.colori[dStr] : null;
            let cfgBaseMod = cfgBasePerGiorno(state, dStr);
            
            if (!customColor && state.coloriRotazione) {
                let isManualManual = (state.variazioni[dStr] === "RI" || state.variazioni[dStr] === "RIPOSO" || state.variazioni[dStr] === "AL");
                let isStrutturaleRest = isGiornoRiposoBase(currMod, cfgBaseMod);
                
                if (isManualManual || isStrutturaleRest) { 
                    if (state.coloriRotazione['riposo']) customColor = state.coloriRotazione['riposo']; 
                } else { 
                    let indiceGiornata = 1; 
                    for (let k = currMod - 1; k >= currMod - 10; k--) { 
                        if (isGiornoRiposoBase(k, cfgBaseMod)) break; 
                        indiceGiornata++; 
                    } 
                    if (indiceGiornata <= 6 && state.coloriRotazione[indiceGiornata]) { 
                        customColor = state.coloriRotazione[indiceGiornata]; 
                    } 
                }
            }
            
            let tColor = (customColor === '#f1c40f') ? '#32325d' : '#ffffff';
            let titleAddon = ""; 
            if (state.nebbia[dStr]) titleAddon += " <i class='fa-solid fa-smog'></i>"; 
            if (state.straordinario[dStr]) titleAddon += " <i class='fa-solid fa-stopwatch'></i>"; 
            if (state.buonoPasto[dStr]) titleAddon += " <i class='fa-solid fa-utensils'></i>"; 
            if (state.sospesoRiposo[dStr]) titleAddon += " (Sospeso)"; 
            if (state.permessoSP[dStr]) titleAddon += " <i class='fa-solid fa-money-bill-wave'></i>"; 
            if (state.note[dStr]) titleAddon += " <i class='fa-solid fa-clipboard'></i>";
            
            let titleTxt = state.variazioni[dStr] ? state.variazioni[dStr] : "NOTA"; 
            let ev = { title: titleTxt + titleAddon, start: dStr, allDay: true, myOrder: 2 };
            
            if (customColor) { 
                ev.backgroundColor = customColor; 
                ev.textColor = tColor; 
            } else { 
                ev.className = (titleTxt==='RI' || titleTxt==='RIPOSO' || titleTxt==='AL') ? 'bg-riposo' : 'bg-modificato'; 
            }
            evs.push(ev);
        }
    });
    return evs;
}

function getOptionsTurni(includeDisp = false) {
    let d = new Date(); 
    d.setHours(12,0,0,0); 
    let referenceDate = tempRotDate || dateToLocalISO(d); 
    const rot = getRotazionePerData(referenceDate);
    
    if (!rot || !rot[state.depositoAttivo]) return ""; 
    
    let htmlDisp = "", htmlTurni = "", dispAggiunto = false;
    let htmlRiposo = `<option value="RIPOSO" style="font-weight:bold; color:var(--riposo);">RIPOSO</option>`;
    const manAttiva = getMansioneAttiva();
    
    rot[state.depositoAttivo].map((n, i) => {
        let nUpper = n.toUpperCase();
        let nVisibile = nUpper === "DISP" ? "DISP" : convertiTurnoPerMansione(nUpper, manAttiva);
        return { n: nUpper, label: nVisibile, i: i };
    })
    .sort((a, b) => a.label.localeCompare(b.label, undefined, {numeric: true}))
    .forEach(item => { 
        if (item.n === "DISP") { 
            if (!dispAggiunto) { 
                htmlDisp = `<option value="${item.i}">DISP</option>`; 
                dispAggiunto = true; 
            } 
        } else { 
            htmlTurni += `<option value="${item.i}">${item.label}</option>`; 
        } 
    });
        
    if (includeDisp && state.depositoAttivo.startsWith('tc_') && !dispAggiunto) { 
        htmlDisp = `<option value="DISP">DISP</option>`; 
    }
    
    return htmlRiposo + htmlDisp + htmlTurni;
}

function salvaCambioSingolo() { 
    const val = document.getElementById('singleTurnoSelect').value.trim().toUpperCase(); 
    if(val) { state.variazioni[selectedDate] = val; } 
    salvaERicarica(); 
}

function resetGiornoSingolo() { 
    delete state.variazioni[selectedDate]; 
    delete state.colori[selectedDate]; 
    delete state.nebbia[selectedDate]; 
    delete state.straordinario[selectedDate]; 
    delete state.sospesoRiposo[selectedDate]; 
    delete state.note[selectedDate]; 
    delete state.buonoPasto[selectedDate]; 
    delete state.permessoSP[selectedDate]; 
    salvaERicarica(); 
}

function aggiornaUI() { 
    // rimosso document.getElementById('activeDepotLabel').innerText = state.depositoAttivo || "Configurazione";
}

function apriReset() { 
    chiudiMenuDestro(); 
    document.getElementById('resetModal').style.display = 'block'; 
}

function chiudiReset() { 
    document.getElementById('resetModal').style.display = 'none'; 
}

async function confermaReset() { 
    document.body.style.opacity = "0.5";
    
    if(typeof window.deleteCloudData === 'function') {
        await window.deleteCloudData();
    }
    
    localStorage.removeItem('myTurniApp'); 
    localStorage.setItem('app_just_reset', 'true');
    
    setTimeout(() => {
        location.reload(); 
    }, 800);
}

function apriBackup() { 
    chiudiMenuDestro(); 
    popolaFormBackupAuto();
    document.getElementById('backupModal').style.display = 'block'; 
}

function chiudiBackup() { 
    document.getElementById('backupModal').style.display = 'none'; 
}

function chiudiStep() { 
    document.getElementById('stepModal').style.display = 'none'; 
}

function chiudiEdit() { 
    document.getElementById('editModal').style.display = 'none'; 
}

function esportaDatiSuFile() { 
    const data = localStorage.getItem('myTurniApp'); 
    if(!data) return; 
    const blob = new Blob([data], { type: 'application/json' }); 
    const url = URL.createObjectURL(blob); 
    const a = document.createElement('a'); 
    a.href = url; 
    a.download = `backup_turni_${new Date().toISOString().split('T')[0]}.json`; 
    a.click(); 
    URL.revokeObjectURL(url); 
}

function importaDatiDaFile(event) { 
    const file = event.target.files[0]; 
    if (!file) return; 
    const reader = new FileReader(); 
    reader.onload = function(e) { 
        try { 
            let parsed = JSON.parse(e.target.result);
            parsed.lastUpdate = new Date().getTime(); 
            localStorage.setItem('myTurniApp', JSON.stringify(parsed)); 
            alert("Backup ripristinato!"); 
            location.reload(); 
        } catch (err) { 
            alert("Errore file non valido."); 
        } 
    }; 
    reader.readAsText(file); 
}

// --- BACKUP AUTOMATICO GIORNALIERO ---
// state.backupAuto (attivo/locale/telegram) e' sincronizzato via cloud come il resto dello stato.
// Le credenziali Telegram e la data dell'ultimo backup restano SOLO su questo dispositivo.
function leggiCredenzialiTelegram() {
    try {
        return { token: '', chatId: '', ...(JSON.parse(localStorage.getItem('backupTelegramCred')) || {}) };
    } catch(e) {
        return { token: '', chatId: '' };
    }
}

function salvaCredenzialiTelegram() {
    const token = document.getElementById('backupTelegramToken')?.value.trim() || '';
    const chatId = document.getElementById('backupTelegramChatId')?.value.trim() || '';
    localStorage.setItem('backupTelegramCred', JSON.stringify({ token, chatId }));
}

function aggiornaVisibilitaBackupAuto() {
    const attivo = document.getElementById('backupAutoToggle')?.checked;
    const contOpzioni = document.getElementById('backupAutoOpzioni');
    if (contOpzioni) contOpzioni.style.display = attivo ? 'block' : 'none';

    const telegramAttivo = document.getElementById('backupAutoTelegramToggle')?.checked;
    const contTelegram = document.getElementById('backupTelegramCredenziali');
    if (contTelegram) contTelegram.style.display = (attivo && telegramAttivo) ? 'block' : 'none';
}

function popolaFormBackupAuto() {
    if (!state.backupAuto) state.backupAuto = { attivo: false, locale: true, telegram: false, frequenza: 'giornaliero' };
    if (!state.backupAuto.frequenza) state.backupAuto.frequenza = 'giornaliero';
    const elAttivo = document.getElementById('backupAutoToggle');
    const elLocale = document.getElementById('backupAutoLocaleToggle');
    const elTg = document.getElementById('backupAutoTelegramToggle');
    const elFrequenza = document.getElementById('backupAutoFrequenza');
    if (elAttivo) elAttivo.checked = !!state.backupAuto.attivo;
    if (elLocale) elLocale.checked = !!state.backupAuto.locale;
    if (elTg) elTg.checked = !!state.backupAuto.telegram;
    if (elFrequenza) elFrequenza.value = state.backupAuto.frequenza;

    const cred = leggiCredenzialiTelegram();
    const elToken = document.getElementById('backupTelegramToken');
    const elChatId = document.getElementById('backupTelegramChatId');
    if (elToken) elToken.value = cred.token;
    if (elChatId) elChatId.value = cred.chatId;

    aggiornaVisibilitaBackupAuto();
}

function toggleBackupAutomatico(checked) {
    state.backupAuto.attivo = checked;
    salvaLocal(null, true);
    aggiornaVisibilitaBackupAuto();
}

function toggleBackupAutoLocale(checked) {
    state.backupAuto.locale = checked;
    salvaLocal(null, true);
}

function toggleBackupAutoTelegram(checked) {
    state.backupAuto.telegram = checked;
    salvaLocal(null, true);
    aggiornaVisibilitaBackupAuto();
}

function cambiaFrequenzaBackupAuto(frequenza) {
    state.backupAuto.frequenza = frequenza === 'ogni_modifica' ? 'ogni_modifica' : 'giornaliero';
    salvaLocal(null, true);
}

function apriBackupTelegramInfo() {
    document.getElementById('backupTelegramInfoModal').style.display = 'block';
}

function chiudiBackupTelegramInfo() {
    document.getElementById('backupTelegramInfoModal').style.display = 'none';
}

async function inviaBackupTelegram(token, chatId, contenutoJson, nomeFile) {
    const formData = new FormData();
    formData.append('chat_id', chatId);
    const blob = new Blob([contenutoJson], { type: 'application/json' });
    formData.append('document', blob, nomeFile);
    formData.append('caption', `Backup turni - ${new Date().toLocaleDateString('it-IT')}`);
    const resp = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, { method: 'POST', body: formData });
    const result = await resp.json();
    if (!result.ok) throw new Error(result.description || 'Errore invio Telegram');
    return result;
}

async function testBackupTelegram() {
    salvaCredenzialiTelegram();
    const cred = leggiCredenzialiTelegram();
    if (!cred.token || !cred.chatId) {
        alert("Inserisci Token del bot e Chat ID prima di testare.");
        return;
    }
    const data = localStorage.getItem('myTurniApp');
    if (!data) { alert("Nessun dato da inviare."); return; }
    try {
        await inviaBackupTelegram(cred.token, cred.chatId, data, `test_backup_${new Date().toISOString().split('T')[0]}.json`);
        alert("Backup di prova inviato su Telegram!");
    } catch(e) {
        alert("Errore invio Telegram: " + e.message);
    }
}

async function eseguiBackupAutomaticoSeNecessario(motivo = 'apertura') {
    if (!state.depositoAttivo) return; // configurazione non ancora completata, niente da salvare
    if (!state.backupAuto || !state.backupAuto.attivo) return;

    const modalitaOgniModifica = state.backupAuto.frequenza === 'ogni_modifica';

    // le due modalita' hanno trigger distinti: l'apertura pagina non e' una modifica,
    // e in modalita' "ogni modifica" l'apertura pagina da sola non deve mai far scattare un backup.
    if (modalitaOgniModifica && motivo !== 'modifica') return;
    if (!modalitaOgniModifica && motivo !== 'apertura') return;

    if (!modalitaOgniModifica) {
        const oggi = new Date().toISOString().split('T')[0];
        if (localStorage.getItem('backupAutoUltimaData') === oggi) return; // gia' eseguito oggi su questo dispositivo
    }

    const data = localStorage.getItem('myTurniApp');
    if (!data) return;

    const adesso = new Date();
    const nomeFile = `backup_turni_${adesso.toISOString().split('T')[0]}_${adesso.getTime()}.json`;

    if (state.backupAuto.locale) {
        try {
            const blob = new Blob([data], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = nomeFile;
            a.click();
            URL.revokeObjectURL(url);
        } catch(e) { console.error("Errore backup automatico locale:", e); }
    }

    if (state.backupAuto.telegram) {
        const cred = leggiCredenzialiTelegram();
        if (cred.token && cred.chatId) {
            try {
                await inviaBackupTelegram(cred.token, cred.chatId, data, nomeFile);
            } catch(e) { console.error("Errore backup automatico Telegram:", e); }
        }
    }

    if (!modalitaOgniModifica) {
        localStorage.setItem('backupAutoUltimaData', new Date().toISOString().split('T')[0]);
    }
}

function popolaCambio() { 
    const input = document.getElementById('singleTurnoSelect'); 
    input.value = ''; 
    document.getElementById('btnSalvaCambio').disabled = true; 
}

function apriIcsModal() { 
    chiudiMenuDestro(); 
    document.getElementById('icsModal').style.display = 'block'; 
}

function chiudiIcsModal() { 
    document.getElementById('icsModal').style.display = 'none'; 
}

async function esportaICS() {
    const startDate = document.getElementById('icsStartDate').value; 
    const endDate = document.getElementById('icsEndDate').value;
    
    if (!startDate || !endDate) { alert("Seleziona entrambe le date."); return; } 
    if (startDate > endDate) { alert("La data di inizio deve essere precedente alla data di fine."); return; }
    
    // Ottimizzazione
    let dStart = creaDataSicura(startDate);
    let dEnd = creaDataSicura(endDate);
    dEnd.setDate(dEnd.getDate() + 1);
    try { await assicuraRotazioniPeriodo(dStart, dEnd); } catch(e) { console.error(e); }
    const turni = calcolaTurni(dStart, dEnd); 
    
    const turniFiltrati = turni.filter(t => t.start >= startDate && t.start <= endDate); 
    
    if (turniFiltrati.length === 0) { alert("Nessun turno nel periodo selezionato."); return; }
    
    let ics = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//MyTurniApp//IT\r\nCALSCALE:GREGORIAN\r\n"; 
    const dateChiavi = Object.keys(state.dbCache || {}).sort();
    
    turniFiltrati.forEach(t => {
        const dateParts = t.start.split('-'); 
        const icsDate = dateParts[0] + dateParts[1] + dateParts[2];
        let d = creaDataSicura(t.start); 
        d.setDate(d.getDate() + 1); 
        
        const nextDateStr = dateToLocalISO(d); 
        const nextParts = nextDateStr.split('-'); 
        const icsNextDate = nextParts[0] + nextParts[1] + nextParts[2];
        
        let pulitoTitle = t.title.replace(/<i[^>]*><\/i>/g, '').replace(/\(Sospeso\)/g, '').trim(); 
        const uid = t.start + "-" + pulitoTitle.replace(/\s+/g, '') + "@myturniapp"; 
        const now = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + "Z";
        
        let dbCorrente = {}; 
        const dSelezionata = stringToNum(t.start);
        for (let i = dateChiavi.length - 1; i >= 0; i--) { 
            if (dSelezionata >= stringToNum(dateChiavi[i])) { 
                dbCorrente = state.dbCache[dateChiavi[i]]; 
                break; 
            } 
        }
        
        let codiceBase = pulitoTitle.toUpperCase(); 
        let chiaveTrovata = trovaChiaveEsatta(dbCorrente, codiceBase, t.start); 
        let dettagli = dbCorrente[chiaveTrovata];
        
        let orariTitolo = ""; 
        let descrizione = ""; 
        let location = "";
        
        if (dettagli && dettagli.inizio && dettagli.fine) { 
            orariTitolo = ` (${dettagli.inizio} - ${dettagli.fine})`; 
            descrizione = `Inizio: ${dettagli.inizio} (${dettagli.luogoInizio})\\nFine: ${dettagli.fine} (${dettagli.luogoFine})`; 
            location = dettagli.luogoInizio; 
        }
        
        ics += "BEGIN:VEVENT\r\n"; 
        ics += "UID:" + uid + "\r\n"; 
        ics += "DTSTAMP:" + now + "\r\n"; 
        ics += "DTSTART;VALUE=DATE:" + icsDate + "\r\n"; 
        ics += "DTEND;VALUE=DATE:" + icsNextDate + "\r\n"; 
        ics += "SUMMARY:" + pulitoTitle + orariTitolo + "\r\n"; 
        if (descrizione) ics += "DESCRIPTION:" + descrizione + "\r\n"; 
        if (location) ics += "LOCATION:" + location + "\r\n"; 
        ics += "END:VEVENT\r\n";
    });
    
    ics += "END:VCALENDAR"; 
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' }); 
    const url = URL.createObjectURL(blob); 
    const a = document.createElement('a'); 
    a.href = url; 
    a.download = `turni_${startDate}_al_${endDate}.ics`; 
    document.body.appendChild(a); 
    a.click(); 
    URL.revokeObjectURL(url); 
    document.body.removeChild(a); 
    chiudiIcsModal();
}

function inizializzaCalendario() { 
    calendar = new FullCalendar.Calendar(document.getElementById('calendar'), { 
        initialView: 'dayGridMonth', 
        locale: 'it', 
        firstDay: 1, 
        height: 'auto', 
        eventOrder: 'myOrder', 
        buttonText: { today: 'Oggi' }, 
        customButtons: { btnSalto: { text: '\uf002', click: apriJumpModal } }, 
        headerToolbar: { left: 'prev,next', center: 'title', right: 'btnSalto today' }, 
        eventContent: function(arg) {
            return { html: arg.event.title };
        },
        dateClick: (i) => gestisciInterazione(i.dateStr),
        eventClick: (info) => gestisciInterazione(info.event.startStr),
        // Ottimizzazione Lazy Loading
        events: function(info, successCallback, failureCallback) {
            assicuraRotazioniPeriodo(info.start, info.end)
                .catch(e => console.error("Errore caricamento rotazioni", e))
                .then(() => successCallback(calcolaTurni(info.start, info.end)));
        }
    });
    calendar.render();
}

// --- ESPORTAZIONE DELLE FUNZIONI GLOBALI ---
window.apriMenuDestro = apriMenuDestro;
window.chiudiMenuDestro = chiudiMenuDestro;
window.apriMultiEdit = apriMultiEdit;
window.chiudiMultiEdit = chiudiMultiEdit;
window.apriFerieModal = apriFerieModal;
window.switchFerieTab = switchFerieTab;
window.chiudiFerieModal = chiudiFerieModal;
window.salvaFerie = salvaFerie;
window.selezionaColoreFerie = selezionaColoreFerie;
window.resetFerie = resetFerie;
window.elaboraPdfBibbia = elaboraPdfBibbia;
window.chiudiPdfSyncModal = chiudiPdfSyncModal;
window.applicaModifichePdf = applicaModifichePdf;
window.apriColoriRotazione = apriColoriRotazione;
window.chiudiColoriRotazione = chiudiColoriRotazione;
window.selezionaColoreRotazione = selezionaColoreRotazione;
window.salvaColoriRotazione = salvaColoriRotazione;
window.salvaModificaMultipla = salvaModificaMultipla;
window.apriPdfTipo2Modal = apriPdfTipo2Modal;
window.chiudiPdfTipo2Modal = chiudiPdfTipo2Modal;
window.generaPdfTipo2 = generaPdfTipo2;
window.apriCambioBibbia = apriCambioBibbia;
window.chiudiCambioBibbia = chiudiCambioBibbia;
window.confermaCambioBibbia = confermaCambioBibbia;
window.saltaConfigurazione = saltaConfigurazione;
window.avviaNuovoProfilo = avviaNuovoProfilo;
window.cambiaProfilo = cambiaProfilo;
window.rinominaProfilo = rinominaProfilo;
window.eliminaProfilo = eliminaProfilo;
window.scaricaPDF = scaricaPDF;
window.confermaRotazione = confermaRotazione;
window.tornaAllaRotazione = tornaAllaRotazione;
window.abilitaSalvataggio = abilitaSalvataggio;
window.apriAltroModal = apriAltroModal;
window.chiudiAltroModal = chiudiAltroModal;
window.chiudiAltroSeSfondo = chiudiAltroSeSfondo;
window.toggleStraordinarioAltro = toggleStraordinarioAltro;
window.togglePermessoSPAltro = togglePermessoSPAltro;
window.selezionaColoreAltro = selezionaColoreAltro;
window.salvaAltro = salvaAltro;
window.apriImmagineTurno = apriImmagineTurno;
window.apriDettaglioTurnoView = apriDettaglioTurnoView;
window.chiudiImageModal = chiudiImageModal;
window.chiudiSeSfondo = chiudiSeSfondo;
window.chiudiEditSeSfondo = chiudiEditSeSfondo;
window.scaricaImmagineTurno = scaricaImmagineTurno;
window.apriJumpModal = apriJumpModal;
window.chiudiJumpModal = chiudiJumpModal;
window.eseguiSalto = eseguiSalto;
window.procediConfigurazione = procediConfigurazione;
window.impostaTcPattern = impostaTcPattern;
window.attivaRotazioneFinale = attivaRotazioneFinale;
window.salvaCambioSingolo = salvaCambioSingolo;
window.resetGiornoSingolo = resetGiornoSingolo;
window.apriReset = apriReset;
window.chiudiReset = chiudiReset;
window.confermaReset = confermaReset;
window.apriBackup = apriBackup;
window.chiudiBackup = chiudiBackup;
window.chiudiStep = chiudiStep;
window.chiudiEdit = chiudiEdit;
window.esportaDatiSuFile = esportaDatiSuFile;
window.importaDatiDaFile = importaDatiDaFile;
window.toggleBackupAutomatico = toggleBackupAutomatico;
window.toggleBackupAutoLocale = toggleBackupAutoLocale;
window.toggleBackupAutoTelegram = toggleBackupAutoTelegram;
window.cambiaFrequenzaBackupAuto = cambiaFrequenzaBackupAuto;
window.salvaCredenzialiTelegram = salvaCredenzialiTelegram;
window.testBackupTelegram = testBackupTelegram;
window.apriBackupTelegramInfo = apriBackupTelegramInfo;
window.chiudiBackupTelegramInfo = chiudiBackupTelegramInfo;
window.apriIcsModal = apriIcsModal;
window.chiudiIcsModal = chiudiIcsModal;
window.esportaICS = esportaICS;
window.apriMansioneModal = apriMansioneModal;
window.chiudiMansioneModal = chiudiMansioneModal;
window.chiudiMansioneSeSfondo = chiudiMansioneSeSfondo;
window.salvaMansione = salvaMansione;
window.apriCondivisioneModal = apriCondivisioneModal;
window.chiudiCondivisioneModal = chiudiCondivisioneModal;
window.apriNuovaCondivisioneModal = apriNuovaCondivisioneModal;
window.chiudiNuovaCondivisioneModal = chiudiNuovaCondivisioneModal;
window.inviaRichiestaCondivisione = inviaRichiestaCondivisione;
window.apriRichiesteCondivisioneModal = apriRichiesteCondivisioneModal;
window.chiudiRichiesteCondivisioneModal = chiudiRichiesteCondivisioneModal;
window.accettaRichiestaCondivisione = accettaRichiestaCondivisione;
window.rifiutaRichiestaCondivisione = rifiutaRichiestaCondivisione;
window.annullaRichiestaInviata = annullaRichiestaInviata;
window.revocaCondivisione = revocaCondivisione;
window.apriCalendarioCollega = apriCalendarioCollega;
window.chiudiCalendarioCollegaModal = chiudiCalendarioCollegaModal;
window.apriDettaglioGiornoCollega = apriDettaglioGiornoCollega;
window.chiudiDettaglioTurnoCollegaModal = chiudiDettaglioTurnoCollegaModal;

// --- INIZIALIZZAZIONE GESTITA DA FIREBASE ---
onAuthStateChanged(auth, async (user) => {
    if (user) {
        window.utenteLoggato = user.uid;
        window.statoCloudPronto = false; // riblocca le scritture finche' anche questa esecuzione non ha completato il merge
        
        const appenaResettato = localStorage.getItem('app_just_reset') === 'true';
        if (appenaResettato) {
            localStorage.removeItem('app_just_reset'); 
        }

        try {
            const calendarioRef = doc(db, "calendario", user.uid);
            const profiloRef = doc(db, "utenti", user.uid);

            try {
                const profiloSnap = await getDoc(profiloRef);
                if (profiloSnap.exists()) {
                    window.userProfileData = profiloSnap.data();
                    try {
                        const cached = JSON.parse(localStorage.getItem('userDataCache_haze') || '{}');
                        localStorage.setItem('userDataCache_haze', JSON.stringify({ ...cached, ...window.userProfileData }));
                    } catch(e) {}
                }
            } catch(e) { console.error("Errore lettura profilo utente:", e); }

            const calendarioSnap = await getDoc(calendarioRef);
            let cloudData = null;

            if (calendarioSnap.exists() && calendarioSnap.data().migrazioneCompletata === true) {
                cloudData = calendarioSnap.data();
            } else {
                const profiloSnap = await getDoc(profiloRef);

                if (profiloSnap.exists()) {
                    const profiloData = profiloSnap.data();
                    const campiCalendario = [
                        "depositoAttivo", "riposoStart", "rotazioneStart", "turnoIndex", "tcPattern",
                        "history", "futureConfig", "baseDataFutura", "variazioni", "note", "colori",
                        "ferie", "nebbia", "straordinario", "sospesoRiposo", "buonoPasto", "permessoSP",
                        "setupStep", "setupSkipped", "version", "profiliSalvati", "coloriRotazione", "mansione"
                    ];
                    const datiCalendario = { migrazioneCompletata: true, lastUpdate: new Date().getTime() };
                    let datiMigrati = false;

                    campiCalendario.forEach((campo) => {
                        if (Object.prototype.hasOwnProperty.call(profiloData, campo)) {
                            datiCalendario[campo] = profiloData[campo];
                            datiMigrati = true;
                        }
                    });

                    await setDoc(calendarioRef, datiCalendario);

                    if (datiMigrati) {
                        const campiDaRimuovere = {};
                        campiCalendario.forEach((campo) => {
                            campiDaRimuovere[campo] = deleteField();
                        });
                        await updateDoc(profiloRef, campiDaRimuovere);
                    }

                    cloudData = datiCalendario;
                } else {
                    cloudData = { migrazioneCompletata: true, lastUpdate: new Date().getTime() };
                    await setDoc(calendarioRef, cloudData);
                }
            }

            // Da qui in poi cloudData e' definitivo: e' sicuro permettere scritture verso il cloud.
            window.statoCloudPronto = true;

            if (cloudData && !cloudData.deleted && !appenaResettato) {
                const localData = JSON.parse(localStorage.getItem('myTurniApp'));
                let usaCloud = false;

                if (!localData || Object.keys(localData).length <= 2) {
                    usaCloud = true;
                } else if (cloudData.lastUpdate && (!localData.lastUpdate || cloudData.lastUpdate > localData.lastUpdate)) {
                    usaCloud = true;
                }

                if (usaCloud) {
                    state = { ...state, ...cloudData };

                    let copiaDati = JSON.parse(JSON.stringify(state));
                    delete copiaDati.dbCache;
                    delete copiaDati.rotCache;
                    delete copiaDati.dispCache;
                    localStorage.setItem('myTurniApp', JSON.stringify(copiaDati));
                } else if (localData && (!cloudData.lastUpdate || localData.lastUpdate > cloudData.lastUpdate)) {
                    let copiaDati = JSON.parse(JSON.stringify(state));
                    delete copiaDati.dbCache;
                    delete copiaDati.rotCache;
                    delete copiaDati.dispCache;
                    window.syncToCloud(copiaDati);
                }
            }

            // Applica la mansione dal profilo legacy SOLO dopo aver unito i dati cloud reali,
            // cosi' non si rischia piu' di salvare/sincronizzare uno stato vuoto su un device nuovo.
            if (!state.mansione && window.userProfileData && window.userProfileData.mansione) {
                state.mansione = window.userProfileData.mansione;
                salvaLocal();
                if (calendar) calendar.refetchEvents();
            }
        } catch(e) {
            console.error("Errore lettura dati da Cloud:", e);
            window.statoCloudPronto = true;
        }
    } else {
        window.utenteLoggato = null;
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', inizializzaApp);
    } else {
        inizializzaApp();
    }
});
