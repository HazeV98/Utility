import { API_URL, dateToLocalISO } from "./turni-core.js";

const BACKEND_BASE = API_URL || window.URL_BACKEND || "https://utilitybe.homeserver.foo";
const COORD_VENEZIA_DEFAULT = { lat: 45.4371, lon: 12.3326, label: "Venezia (Punta della Salute)" };

const DOUGLAS_STATO_MARE = {
    0: "Calmo",
    1: "Quasi calmo",
    2: "Poco mosso",
    3: "Mosso",
    4: "Molto mosso",
    5: "Agitato",
    6: "Molto agitato",
    7: "Grosso",
    8: "Molto grosso",
    9: "Tempestoso",
};

// ==========================================
// 1. INIEZIONE UI MODULO METEO & MAREE
// ==========================================
export function initUIMeteo() {
    if (document.getElementById("modal-meteo-main")) return;

    const uiHTML = `
        <style>
        #modal-meteo-main {
            padding: calc(env(safe-area-inset-top, 0px) + 12px) 14px calc(env(safe-area-inset-bottom, 0px) + 12px);
            box-sizing: border-box;
            align-items: center;
            justify-content: center;
        }
        .meteo-modal-content {
            width: min(1080px, calc(100vw - 28px));
            max-width: 1080px !important;
            height: min(90dvh, 920px) !important;
            max-height: calc(100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px) - 24px);
            border-radius: 22px !important;
            overflow: hidden;
            box-sizing: border-box;
            display: flex;
            flex-direction: column;
            padding: 20px;
            position: relative;
        }
        .meteo-modal-close {
            position: absolute;
            top: 14px;
            right: 14px;
            z-index: 5;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 42px;
            height: 42px;
            padding: 0;
            border: 1px solid var(--border-color);
            border-radius: 50%;
            background: var(--surface);
            color: var(--text-main);
            font-size: 19px;
            cursor: pointer;
            box-shadow: var(--shadow-sm);
        }
        .meteo-modal-close:active { transform: scale(.94); }
        .meteo-modal-close:focus-visible { outline: 3px solid var(--primary); outline-offset: 2px; }

        .meteo-title-bar {
            margin-top: 0;
            color: var(--primary);
            font-weight: 800;
            margin-bottom: 12px;
            border-bottom: 1px solid var(--border-color);
            padding-bottom: 12px;
            padding-right: 48px;
            display: flex;
            align-items: center;
            gap: 10px;
        }

        .meteo-scroll-body {
            flex: 1;
            overflow-y: auto;
            display: flex;
            flex-direction: column;
            gap: 14px;
            padding: 2px 2px 14px;
        }

        .meteo-card {
            background: var(--surface);
            padding: 18px;
            border-radius: var(--radius-md);
            box-shadow: var(--shadow-sm);
            border: 1px solid var(--border-color);
            text-align: left;
        }

        .meteo-section-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            flex-wrap: wrap;
            margin-bottom: 10px;
        }
        .meteo-section-title {
            font-size: 13px;
            color: var(--text-muted);
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: .04em;
            display: flex;
            align-items: center;
            gap: 7px;
        }

        /* Navigazione data meteo */
        .meteo-date-nav {
            display: flex;
            align-items: center;
            justify-content: space-between;
            background: var(--surface-hover);
            border: 1px solid var(--border-color);
            border-radius: 12px;
            padding: 6px 10px;
            margin-bottom: 12px;
        }
        .meteo-nav-btn {
            background: var(--surface);
            border: 1px solid var(--border-color);
            color: var(--text-main);
            width: 34px;
            height: 34px;
            border-radius: 10px;
            font-size: 15px;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            justify-content: center;
        }
        .meteo-nav-btn:active { transform: scale(.95); }
        .meteo-date-center { text-align: center; flex: 1; }
        .meteo-date-dayname { font-weight: 800; color: var(--primary); font-size: 15px; text-transform: uppercase; }
        .meteo-date-fulldate { font-size: 12px; color: var(--text-muted); }
        .meteo-today-pill {
            font-size: 11px;
            font-weight: 800;
            padding: 4px 9px;
            border-radius: 999px;
            border: 1px solid var(--primary);
            background: transparent;
            color: var(--primary);
            cursor: pointer;
            margin-left: 6px;
        }

        .meteo-alert-rain {
            display: none;
            padding: 12px 14px;
            border-radius: var(--radius-sm);
            margin-bottom: 12px;
            align-items: center;
            gap: 12px;
            font-weight: 700;
            font-size: 13px;
            line-height: 1.4;
            background: rgba(220, 53, 69, 0.1);
            border-left: 5px solid var(--danger);
            color: var(--danger);
        }

        .meteo-daily-weather {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 6px 0 14px;
            border-bottom: 1px solid var(--border-color);
            margin-bottom: 12px;
        }
        .meteo-daily-main { display: flex; align-items: center; gap: 14px; }
        .meteo-daily-icon { font-size: 40px; line-height: 1; }
        .meteo-daily-desc { font-weight: 800; font-size: 17px; color: var(--text-main); }
        .meteo-daily-extra { font-size: 12px; color: var(--text-muted); margin-top: 2px; }
        .meteo-daily-temps { text-align: right; }
        .meteo-daily-temp-max { font-size: 26px; font-weight: 900; color: var(--text-main); }
        .meteo-daily-temp-min { font-size: 16px; color: var(--text-muted); font-weight: 700; }

        .meteo-hourly-strip {
            display: flex;
            overflow-x: auto;
            gap: 12px;
            padding-bottom: 4px;
        }
        .meteo-hour-card {
            min-width: 62px;
            text-align: center;
            font-size: 13px;
            background: var(--surface-hover);
            border: 1px solid var(--border-color);
            border-radius: 12px;
            padding: 8px 6px;
            flex-shrink: 0;
        }
        .meteo-hour-time { font-weight: 700; color: var(--text-main); font-size: 12px; }
        .meteo-hour-icon { font-size: 24px; margin: 6px 0; line-height: 1; }
        .meteo-hour-temp { color: var(--primary); font-weight: 800; font-size: 15px; }
        .meteo-hour-rain { font-size: 11px; color: var(--text-muted); font-weight: 700; margin-top: 2px; }

        /* Barra posizione e stato sensori */
        .meteo-loc-bar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            flex-wrap: wrap;
            background: var(--surface-hover);
            border: 1px solid var(--border-color);
            border-radius: 12px;
            padding: 9px 12px;
            margin-bottom: 12px;
            font-size: 12px;
        }
        .meteo-loc-info {
            display: flex;
            align-items: center;
            gap: 7px;
            color: var(--text-main);
            font-weight: 700;
        }
        .meteo-loc-btn {
            border: 1px solid var(--border-color);
            background: var(--surface);
            color: var(--primary);
            border-radius: 8px;
            padding: 5px 10px;
            font-size: 12px;
            font-weight: 800;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 5px;
        }
        .meteo-loc-btn:active { transform: scale(.96); }

        .meteo-tide-forecast-btn {
            width: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 9px;
            border: 0;
            border-radius: var(--radius-md);
            padding: 12px 16px;
            background: var(--primary);
            color: #fff;
            font-weight: 800;
            font-size: 14px;
            cursor: pointer;
            margin: 0 0 14px;
            box-shadow: var(--shadow-sm);
        }
        .meteo-tide-forecast-btn:active { transform: scale(.99); }

        /* Card cliccabili sensori */
        .meteo-hero-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 12px;
            margin-bottom: 12px;
        }
        .meteo-sensors-grid {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 10px;
        }
        .meteo-clickable-card {
            background: var(--surface);
            border: 1px solid var(--border-color);
            border-radius: var(--radius-md);
            padding: 13px;
            min-width: 0;
            cursor: pointer;
            text-align: left;
            transition: transform .15s ease, border-color .15s ease, box-shadow .15s ease;
            position: relative;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
        }
        .meteo-clickable-card:hover {
            border-color: var(--primary);
            box-shadow: var(--shadow-sm);
        }
        .meteo-clickable-card:active { transform: scale(.985); }
        .meteo-clickable-card.hero { padding: 15px; }
        .meteo-clickable-card.alert-fog {
            border-color: #f59e0b;
            background: rgba(245, 158, 11, 0.08);
        }

        .meteo-card-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
        }
        .meteo-card-label {
            font-size: 11px;
            font-weight: 800;
            color: var(--text-muted);
            text-transform: uppercase;
            letter-spacing: .04em;
            display: flex;
            align-items: center;
            gap: 5px;
        }
        .meteo-card-expand {
            font-size: 11px;
            color: var(--primary);
            opacity: .85;
            flex-shrink: 0;
        }

        .meteo-hero-val {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            margin: 10px 0 6px;
            font-size: clamp(24px, 4vw, 34px);
            line-height: 1.1;
            font-weight: 900;
            color: var(--text-main);
            font-variant-numeric: tabular-nums;
        }
        .meteo-sensor-val {
            font-size: clamp(18px, 2.5vw, 23px);
            font-weight: 900;
            color: var(--text-main);
            margin: 8px 0 4px;
            overflow-wrap: anywhere;
            font-variant-numeric: tabular-nums;
            display: flex;
            align-items: baseline;
            gap: 5px;
            flex-wrap: wrap;
        }
        .meteo-unit {
            font-size: 12px;
            font-weight: 700;
            color: var(--text-muted);
        }
        .meteo-arrow {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 24px;
            line-height: 1;
        }
        .meteo-arrow.up { color: #16a34a; }
        .meteo-arrow.down { color: #2563eb; }

        .meteo-card-sub {
            font-size: 12px;
            color: var(--text-main);
            font-weight: 600;
            margin-bottom: 6px;
            overflow-wrap: anywhere;
        }
        .meteo-card-footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            flex-wrap: wrap;
            font-size: 11px;
            color: var(--text-muted);
            border-top: 1px dashed var(--border-color);
            padding-top: 6px;
            margin-top: auto;
        }
        .meteo-station-name {
            font-weight: 700;
            color: var(--text-main);
            overflow-wrap: anywhere;
        }
        .meteo-badges-row {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            flex-shrink: 0;
        }
        .meteo-dist-badge {
            background: var(--surface-hover);
            border: 1px solid var(--border-color);
            color: var(--text-main);
            font-weight: 800;
            padding: 1px 6px;
            border-radius: 6px;
            font-size: 10px;
        }
        .meteo-src-badge {
            font-weight: 800;
            padding: 1px 6px;
            border-radius: 6px;
            font-size: 10px;
            text-transform: uppercase;
        }
        .meteo-src-badge.veporto { background: rgba(14, 165, 233, 0.14); color: #0284c7; }
        .meteo-src-badge.cpsm { background: rgba(99, 102, 241, 0.14); color: #4f46e5; }

        .meteo-hint-tap {
            font-size: 11px;
            color: var(--text-muted);
            margin-bottom: 10px;
            display: flex;
            align-items: center;
            gap: 6px;
        }

        /* Modali secondarie (Tutte le stazioni + Previsioni marea) */
        .meteo-submodal {
            position: fixed;
            inset: 0;
            z-index: 10060;
            display: none;
            align-items: center;
            justify-content: center;
            padding: calc(env(safe-area-inset-top, 0px) + 12px) 14px calc(env(safe-area-inset-bottom, 0px) + 12px);
            background: rgba(0, 0, 0, .62);
            box-sizing: border-box;
        }
        .meteo-submodal.open { display: flex; }
        .meteo-subpanel {
            width: min(860px, 100%);
            max-height: min(88dvh, 860px);
            display: flex;
            flex-direction: column;
            overflow: hidden;
            background: var(--background, var(--surface));
            color: var(--text-main);
            border: 1px solid var(--border-color);
            border-radius: 18px;
            padding: 18px;
            box-shadow: var(--shadow-lg, 0 20px 60px rgba(0, 0, 0, .28));
        }
        .meteo-subhead {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 12px;
            padding-bottom: 12px;
            border-bottom: 1px solid var(--border-color);
            margin-bottom: 12px;
        }
        .meteo-subclose {
            border: 1px solid var(--border-color);
            background: var(--surface);
            color: var(--text-main);
            width: 36px;
            height: 36px;
            border-radius: 50%;
            font-size: 18px;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
        }
        .meteo-stations-toolbar {
            display: flex;
            gap: 8px;
            flex-wrap: wrap;
            margin-bottom: 12px;
        }
        .meteo-stations-search {
            flex: 1;
            min-width: 170px;
            padding: 9px 12px;
            border-radius: 10px;
            border: 1px solid var(--border-color);
            background: var(--surface);
            color: var(--text-main);
            font-size: 13px;
        }
        .meteo-sort-group {
            display: inline-flex;
            gap: 5px;
        }
        .meteo-sort-btn {
            padding: 8px 11px;
            border-radius: 10px;
            border: 1px solid var(--border-color);
            background: var(--surface);
            color: var(--text-main);
            font-size: 12px;
            font-weight: 700;
            cursor: pointer;
        }
        .meteo-sort-btn.active {
            background: var(--primary);
            color: #fff;
            border-color: var(--primary);
        }
        .meteo-stations-list {
            flex: 1;
            overflow-y: auto;
            display: flex;
            flex-direction: column;
            gap: 8px;
            padding-right: 2px;
        }
        .meteo-station-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            background: var(--surface);
            border: 1px solid var(--border-color);
            border-radius: 12px;
            padding: 12px 14px;
        }
        .meteo-station-row.nearest {
            border-color: var(--primary);
            box-shadow: 0 0 0 1px var(--primary);
        }
        .meteo-station-row-left { min-width: 0; flex: 1; }
        .meteo-station-row-title {
            font-weight: 800;
            font-size: 14px;
            color: var(--text-main);
            display: flex;
            align-items: center;
            gap: 6px;
            flex-wrap: wrap;
        }
        .meteo-nearest-pill {
            background: var(--primary);
            color: #fff;
            font-size: 10px;
            font-weight: 800;
            padding: 2px 7px;
            border-radius: 999px;
            text-transform: uppercase;
        }
        .meteo-station-row-meta {
            font-size: 11px;
            color: var(--text-muted);
            margin-top: 4px;
            display: flex;
            align-items: center;
            gap: 6px;
            flex-wrap: wrap;
        }
        .meteo-station-row-right {
            text-align: right;
            flex-shrink: 0;
        }
        .meteo-station-row-val {
            font-size: 18px;
            font-weight: 900;
            color: var(--text-main);
            font-variant-numeric: tabular-nums;
        }
        .meteo-station-row-sub {
            font-size: 11px;
            color: var(--text-muted);
            margin-top: 2px;
        }

        /* Grafico previsioni marea */
        .meteo-tide-chart { width: 100%; min-height: 190px; display: block; overflow: visible; }
        .meteo-tide-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; margin-top: 14px; }
        .meteo-tide-event { border: 1px solid var(--border-color); background: var(--surface); border-radius: 10px; padding: 11px; min-width: 0; }
        .meteo-tide-event strong { display: block; font-size: 19px; margin-top: 4px; }
        .meteo-stale { color: var(--text-muted); font-size: 11px; }

        @media (min-width: 1100px) {
            .meteo-sensors-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
        }
        @media (max-width: 700px) {
            .meteo-modal-content { padding: 15px; }
            .meteo-modal-close { top: 10px; right: 10px; width: 38px; height: 38px; }
            .meteo-card { padding: 14px; }
            .meteo-hero-grid { gap: 9px; }
            .meteo-sensors-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }
            .meteo-clickable-card { padding: 11px; }
            .meteo-clickable-card.hero { padding: 12px 10px; }
            .meteo-subpanel { padding: 14px; }
        }
        @media (max-width: 380px) {
            .meteo-tide-list { grid-template-columns: 1fr; }
        }
        </style>

        <div id="modal-meteo-main" class="modal-overlay" style="display:none;" onclick="window.chiudiSuSfondo(event, 'modal-meteo-main')">
            <div class="modal-content meteo-modal-content">
                <button type="button" class="meteo-modal-close" aria-label="Chiudi Meteo e Maree" title="Chiudi" onclick="document.getElementById('modal-meteo-main').style.display='none'">
                    <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                </button>

                <h3 class="meteo-title-bar">
                    <i class="fa-solid fa-cloud-sun-rain"></i> Meteo e Maree
                </h3>

                <div class="meteo-scroll-body">
                    <!-- SEZIONE 1: METEO VENEZIA -->
                    <div class="meteo-card">
                        <div class="meteo-section-head">
                            <div class="meteo-section-title">
                                <i class="fa-solid fa-sun" style="color:#f59e0b;"></i> Previsioni Meteo · Venezia
                            </div>
                        </div>

                        <div class="meteo-date-nav">
                            <button type="button" class="meteo-nav-btn" aria-label="Giorno precedente" onclick="window.cambiaDataMeteo(-1)">
                                <i class="fa-solid fa-chevron-left"></i>
                            </button>
                            <div class="meteo-date-center">
                                <div class="meteo-date-dayname">
                                    <span id="meteo-dayname">--</span>
                                    <button type="button" id="meteo-btn-oggi" class="meteo-today-pill" style="display:none;" onclick="window.resetDataMeteoOggi()">Oggi</button>
                                </div>
                                <div id="meteo-fulldate" class="meteo-date-fulldate">--</div>
                            </div>
                            <button type="button" class="meteo-nav-btn" aria-label="Giorno successivo" onclick="window.cambiaDataMeteo(1)">
                                <i class="fa-solid fa-chevron-right"></i>
                            </button>
                        </div>

                        <div id="meteo-alert-pioggia" class="meteo-alert-rain">
                            <i class="fa-solid fa-cloud-showers-heavy" style="font-size:22px;"></i>
                            <span>Prepara la cerata, oggi è prevista pioggia!</span>
                        </div>

                        <div id="meteo-daily-container"></div>
                        <div id="meteo-hourly-container" class="meteo-hourly-strip">
                            <div style="text-align:center; width:100%; padding:14px;">
                                <i class="fa-solid fa-spinner fa-spin" style="color:var(--primary);"></i>
                            </div>
                        </div>
                    </div>

                    <!-- SEZIONE 2: MAREE E SENSORI LAGUNA (CPSM + VEPORTO) -->
                    <div class="meteo-card">
                        <div class="meteo-section-head">
                            <div class="meteo-section-title">
                                <i class="fa-solid fa-water" style="color:#0ea5e9;"></i> Maree e Sensori · Laguna di Venezia
                            </div>
                            <div id="meteo-marine-status" class="meteo-stale">Caricamento dati…</div>
                        </div>

                        <div class="meteo-loc-bar">
                            <div class="meteo-loc-info" id="meteo-loc-label">
                                <i class="fa-solid fa-location-dot" style="color:var(--primary);"></i>
                                <span>Riferimento: Venezia (Punta della Salute)</span>
                            </div>
                            <div style="display:flex; gap:6px;">
                                <button type="button" class="meteo-loc-btn" onclick="window.aggiornaPosizioneMeteo(true)" title="Usa posizione GPS attuale">
                                    <i class="fa-solid fa-location-crosshairs"></i> GPS
                                </button>
                                <button type="button" class="meteo-loc-btn" onclick="window.aggiornaDatiSensoriMeteo(true)" title="Aggiorna sensori ora">
                                    <i class="fa-solid fa-rotate"></i>
                                </button>
                            </div>
                        </div>

                        <button type="button" class="meteo-tide-forecast-btn" onclick="window.apriPrevisioniMareaModulo()">
                            <i class="fa-solid fa-chart-line"></i> Previsioni marea (Grafico ed estremali)
                        </button>

                        <div class="meteo-hint-tap">
                            <i class="fa-regular fa-hand-pointer" style="color:var(--primary);"></i>
                            <span>Valori dalla stazione più vicina · Tocca una scheda per tutte le stazioni</span>
                        </div>

                        <div id="meteo-marine-hero" class="meteo-hero-grid"></div>
                        <div id="meteo-marine-grid" class="meteo-sensors-grid"></div>
                    </div>
                </div>
            </div>
        </div>

        <!-- MODALE TUTTE LE STAZIONI PER UN SINGOLO TIPO DI SENSORE -->
        <div id="meteo-all-stations-modal" class="meteo-submodal" onclick="if(event.target===this) window.chiudiTutteStazioniMeteo()">
            <div class="meteo-subpanel" role="dialog" aria-modal="true" aria-labelledby="meteo-all-stations-title">
                <div class="meteo-subhead">
                    <div>
                        <div id="meteo-all-stations-title" style="font-size:18px; font-weight:900; color:var(--primary); display:flex; align-items:center; gap:8px;"></div>
                        <div id="meteo-all-stations-subtitle" style="font-size:12px; color:var(--text-muted); margin-top:3px;"></div>
                    </div>
                    <button type="button" class="meteo-subclose" aria-label="Chiudi elenco stazioni" onclick="window.chiudiTutteStazioniMeteo()">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <div class="meteo-stations-toolbar">
                    <input type="text" id="meteo-stations-search" class="meteo-stations-search" placeholder="Filtra stazione (es. Lido, Chioggia, Spignon…)" oninput="window.renderTutteStazioniMeteo()">
                    <div class="meteo-sort-group">
                        <button type="button" class="meteo-sort-btn active" data-sort="distanza" onclick="window.impostaOrdineStazioniMeteo('distanza')">Più vicine</button>
                        <button type="button" class="meteo-sort-btn" data-sort="valore" onclick="window.impostaOrdineStazioniMeteo('valore')">Valore</button>
                        <button type="button" class="meteo-sort-btn" data-sort="nome" onclick="window.impostaOrdineStazioniMeteo('nome')">A–Z</button>
                    </div>
                </div>

                <div id="meteo-all-stations-list" class="meteo-stations-list"></div>
            </div>
        </div>

        <!-- MODALE PREVISIONI MAREA CPSM -->
        <div id="meteo-tide-modal" class="meteo-submodal" onclick="if(event.target===this) window.chiudiPrevisioniMareaModulo()">
            <div class="meteo-subpanel" role="dialog" aria-modal="true" aria-labelledby="meteo-tide-modal-title" style="overflow-y:auto;">
                <div class="meteo-subhead">
                    <div>
                        <div id="meteo-tide-modal-title" style="font-size:19px; font-weight:900; color:var(--primary);">
                            <i class="fa-solid fa-chart-line"></i> Previsioni marea
                        </div>
                        <div style="font-size:12px; color:var(--text-muted); margin-top:3px;">CPSM · Punta della Salute</div>
                    </div>
                    <button type="button" class="meteo-subclose" aria-label="Chiudi previsioni marea" onclick="window.chiudiPrevisioniMareaModulo()">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
                <div id="meteo-tide-chart-wrap"><div class="meteo-stale">Caricamento previsioni…</div></div>
                <div id="meteo-tide-list" class="meteo-tide-list"></div>
                <div id="meteo-tide-updated" class="meteo-stale" style="margin-top:10px;"></div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML("beforeend", uiHTML);
}

// ==========================================
// 2. MOTORE LOGICO METEO, MAREE & SENSORI
// ==========================================
let motoreAvviato = false;
let statoModulo = {
    dataMeteo: new Date(),
    refCoords: { ...COORD_VENEZIA_DEFAULT, isGps: false },
    payloadSensori: null,
    sensoriNormalizzati: {},
    ultimoFetchSensori: 0,
    fetchInCorso: false,
    categoriaModaleAperta: null,
    ordineStazioni: "distanza",
};

function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (c) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    }[c]));
}

function num(value, decimali = 1, mostraSegno = false) {
    if (value === null || value === undefined || value === "" || !Number.isFinite(Number(value))) return "—";
    const n = Number(value);
    const formatted = n.toLocaleString("it-IT", {
        maximumFractionDigits: decimali,
        minimumFractionDigits: 0,
    });
    if (mostraSegno && n > 0) return `+${formatted}`;
    return formatted;
}

function direzioneCardinale(gradi) {
    if (!Number.isFinite(Number(gradi))) return null;
    const g = Number(gradi);
    const direzioni = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
    return direzioni[Math.round((((g % 360) + 360) % 360) / 22.5) % 16];
}

function haversineKm(lat1, lon1, lat2, lon2) {
    if (![lat1, lon1, lat2, lon2].every((x) => x !== null && x !== undefined && Number.isFinite(Number(x)))) {
        return Infinity;
    }
    const rad = (x) => (Number(x) * Math.PI) / 180;
    const dLat = rad(lat2 - lat1);
    const dLon = rad(lon2 - lon1);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.asin(Math.sqrt(h));
}

function formattaDistanza(km) {
    if (!Number.isFinite(km)) return "dist. n/d";
    if (km < 1) return `${Math.round(km * 1000)} m`;
    return `${km.toLocaleString("it-IT", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km`;
}

function formattaDataOra(value) {
    if (!value) return "";
    const d = new Date(String(value).replace(" ", "T"));
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleString("it-IT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function formattaVisibilita(metri) {
    if (!Number.isFinite(Number(metri))) return { principale: "—", unita: "", stato: "Dato non disponibile", allerta: false };
    const m = Number(metri);
    if (m < 500) {
        return { principale: `${Math.round(m)}`, unita: "m", stato: "Nebbia fitta", allerta: true };
    }
    if (m < 1000) {
        return { principale: `${Math.round(m)}`, unita: "m", stato: "Nebbia", allerta: true };
    }
    if (m < 10000) {
        return {
            principale: (m / 1000).toLocaleString("it-IT", { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
            unita: "km",
            stato: `${Math.round(m).toLocaleString("it-IT")} m · Foschia leggera`,
            allerta: false,
        };
    }
    return {
        principale: `${Math.round(m / 1000)}`,
        unita: "km",
        stato: m >= 35000 ? "Visibilità ottima" : `${Math.round(m).toLocaleString("it-IT")} m · Buona`,
        allerta: false,
    };
}

// ==========================================
// 3. NORMALIZZAZIONE UNIFICATA CPSM + VEPORTO
// ==========================================
const CATALOGO_SENSORI = [
    { key: "marea", titolo: "Livello Marea", icona: "fa-solid fa-water", hero: true },
    { key: "vento", titolo: "Vento", icona: "fa-solid fa-wind", hero: true },
    { key: "visibilita", titolo: "Visibilità", icona: "fa-solid fa-eye-low-vision", hero: false },
    { key: "corrente", titolo: "Corrente", icona: "fa-solid fa-arrows-left-right", hero: false },
    { key: "ondeLaguna", titolo: "Onde Laguna / Bocche", icona: "fa-solid fa-water", hero: false },
    { key: "ondeMare", titolo: "Onde in Mare", icona: "fa-solid fa-ship", hero: false },
    { key: "temperaturaAria", titolo: "Temperatura Aria", icona: "fa-solid fa-temperature-half", hero: false },
    { key: "temperaturaAcqua", titolo: "Temperatura Acqua", icona: "fa-solid fa-temperature-low", hero: false },
    { key: "pressione", titolo: "Pressione", icona: "fa-solid fa-gauge-high", hero: false },
    { key: "umidita", titolo: "Umidità", icona: "fa-solid fa-droplet", hero: false },
    { key: "radiazione", titolo: "Radiazione Solare", icona: "fa-solid fa-sun", hero: false },
];

function costruisciIndiceSensori(payload) {
    const out = Object.fromEntries(CATALOGO_SENSORI.map((c) => [c.key, []]));
    if (!payload) return out;

    const ref = statoModulo.refCoords;
    const dist = (lat, lon) => haversineKm(ref.lat, ref.lon, lat, lon);

    // 1) Stazioni CPSM
    const stazioniCpsm = Array.isArray(payload.stazioni) ? payload.stazioni : [];
    for (const st of stazioniCpsm) {
        const d = st.dati || {};
        const base = {
            fonte: "CPSM",
            stazione: st.nome || st.nomeAbbreviato || `Stazione ${st.id}`,
            lat: st.latitudine,
            lon: st.longitudine,
            distanzaKm: dist(st.latitudine, st.longitudine),
        };

        if (d.livello && d.livello.valoreCm !== null && d.livello.valoreCm !== undefined) {
            out.marea.push({
                ...base,
                id: `cpsm-livello-${st.id}`,
                data: d.livello.data,
                valoreNumerico: Number(d.livello.valoreCm),
                valoreCm: Number(d.livello.valoreCm),
                andamento: st.andamentoMarea || null,
            });
        }

        if (d.vento && (d.vento.velocitaMs !== null || d.vento.direzioneGradi !== null)) {
            const ms = d.vento.velocitaMs !== null ? Number(d.vento.velocitaMs) : null;
            const maxMs = d.vento.velocitaMassimaMs !== null ? Number(d.vento.velocitaMassimaMs) : null;
            const kn = ms !== null ? ms * 1.943844 : null;
            const kmh = ms !== null ? ms * 3.6 : null;
            const dir = d.vento.direzioneGradi !== null ? Number(d.vento.direzioneGradi) : null;
            out.vento.push({
                ...base,
                id: `cpsm-vento-${st.id}`,
                data: d.vento.data,
                valoreNumerico: kn !== null ? kn : -1,
                velocitaKn: kn,
                velocitaKmh: kmh,
                rafficaKn: maxMs !== null ? maxMs * 1.943844 : null,
                rafficaKmh: maxMs !== null ? maxMs * 3.6 : null,
                direzioneGradi: dir,
                direzioneCardinale: d.vento.direzioneCardinale || direzioneCardinale(dir),
            });
        }

        if (d.ondeLaguna && (d.ondeLaguna.ondaSignificativaM !== null || d.ondeLaguna.ondaMassimaM !== null)) {
            const sig = d.ondeLaguna.ondaSignificativaM !== null ? Number(d.ondeLaguna.ondaSignificativaM) : null;
            out.ondeLaguna.push({
                ...base,
                id: `cpsm-ondelag-${st.id}`,
                data: d.ondeLaguna.data,
                valoreNumerico: sig !== null ? sig : -1,
                altezzaM: sig,
                massimaM: d.ondeLaguna.ondaMassimaM !== null ? Number(d.ondeLaguna.ondaMassimaM) : null,
                periodoS: null,
                direzioneGradi: null,
                statoMare: null,
            });
        }

        if (d.ondeMare && (d.ondeMare.ondaSignificativaM !== null || d.ondeMare.ondaMassimaM !== null)) {
            const sig = d.ondeMare.ondaSignificativaM !== null ? Number(d.ondeMare.ondaSignificativaM) : null;
            out.ondeMare.push({
                ...base,
                id: `cpsm-ondemare-${st.id}`,
                data: d.ondeMare.data,
                valoreNumerico: sig !== null ? sig : -1,
                altezzaM: sig,
                massimaM: d.ondeMare.ondaMassimaM !== null ? Number(d.ondeMare.ondaMassimaM) : null,
            });
        }

        if (d.temperaturaAria && d.temperaturaAria.valore !== null && d.temperaturaAria.valore !== undefined) {
            out.temperaturaAria.push({
                ...base,
                id: `cpsm-temparia-${st.id}`,
                data: d.temperaturaAria.data,
                valoreNumerico: Number(d.temperaturaAria.valore),
                valore: Number(d.temperaturaAria.valore),
            });
        }

        if (d.temperaturaAcqua && d.temperaturaAcqua.valore !== null && d.temperaturaAcqua.valore !== undefined) {
            out.temperaturaAcqua.push({
                ...base,
                id: `cpsm-tempacqua-${st.id}`,
                data: d.temperaturaAcqua.data,
                valoreNumerico: Number(d.temperaturaAcqua.valore),
                valore: Number(d.temperaturaAcqua.valore),
            });
        }

        if (d.pressione && d.pressione.valore !== null && d.pressione.valore !== undefined) {
            out.pressione.push({
                ...base,
                id: `cpsm-press-${st.id}`,
                data: d.pressione.data,
                valoreNumerico: Number(d.pressione.valore),
                valore: Number(d.pressione.valore),
            });
        }

        if (d.umidita && d.umidita.valore !== null && d.umidita.valore !== undefined) {
            out.umidita.push({
                ...base,
                id: `cpsm-umid-${st.id}`,
                data: d.umidita.data,
                valoreNumerico: Number(d.umidita.valore),
                valore: Number(d.umidita.valore),
            });
        }

        if (d.radiazione && d.radiazione.valore !== null && d.radiazione.valore !== undefined) {
            out.radiazione.push({
                ...base,
                id: `cpsm-rad-${st.id}`,
                data: d.radiazione.data,
                valoreNumerico: Number(d.radiazione.valore),
                valore: Number(d.radiazione.valore),
            });
        }
    }

    // 2) Stazioni VePorto
    const stazioniVp = Array.isArray(payload.veporto?.stazioni) ? payload.veporto.stazioni : [];
    stazioniVp.forEach((st, idx) => {
        const base = {
            fonte: "VePorto",
            stazione: st.nome || `VePorto #${idx + 1}`,
            lat: st.latitudine,
            lon: st.longitudine,
            distanzaKm: dist(st.latitudine, st.longitudine),
            data: st.ultimoDato || null,
        };
        const details = Array.isArray(st.meterDetails) ? st.meterDetails : [];

        details.forEach((md, mIdx) => {
            if (!md || !md.tipo) return;
            const tipo = String(md.tipo).toUpperCase();

            if (tipo === "TIDEMETER" && md.altezza !== null && md.altezza !== undefined) {
                out.marea.push({
                    ...base,
                    id: `vp-tide-${idx}-${mIdx}`,
                    valoreNumerico: Number(md.altezza),
                    valoreCm: Number(md.altezza),
                    andamento: null,
                });
            } else if (tipo === "ANEMOMETER" && (md.velocita !== null || md.direzione !== null)) {
                const kn = md.velocita !== null && md.velocita !== undefined ? Number(md.velocita) : null;
                const rafficaKn = md.raffica !== null && md.raffica !== undefined ? Number(md.raffica) : null;
                const dir = md.direzione !== null && md.direzione !== undefined ? Number(md.direzione) : null;
                out.vento.push({
                    ...base,
                    id: `vp-wind-${idx}-${mIdx}`,
                    valoreNumerico: kn !== null ? kn : -1,
                    velocitaKn: kn,
                    velocitaKmh: kn !== null ? kn * 1.852 : null,
                    rafficaKn,
                    rafficaKmh: rafficaKn !== null ? rafficaKn * 1.852 : null,
                    direzioneGradi: dir,
                    direzioneCardinale: direzioneCardinale(dir),
                });
            } else if (tipo === "VISIBILIMETER" && md.visibilita !== null && md.visibilita !== undefined) {
                out.visibilita.push({
                    ...base,
                    id: `vp-vis-${idx}-${mIdx}`,
                    valoreNumerico: Number(md.visibilita),
                    visibilitaM: Number(md.visibilita),
                });
            } else if (tipo === "CURRENTMETER" && (md.velocita !== null || md.direzione !== null)) {
                const vel = md.velocita !== null && md.velocita !== undefined ? Number(md.velocita) : null;
                const dir = md.direzione !== null && md.direzione !== undefined ? Number(md.direzione) : null;
                out.corrente.push({
                    ...base,
                    id: `vp-curr-${idx}-${mIdx}`,
                    valoreNumerico: vel !== null ? Math.abs(vel) : -1,
                    velocitaKn: vel,
                    direzioneGradi: dir,
                    direzioneCardinale: direzioneCardinale(dir),
                });
            } else if (tipo === "WAVEMETER" && md.altezza !== null && md.altezza !== undefined) {
                const alt = Number(md.altezza);
                const dir = md.direzione !== null && md.direzione !== undefined ? Number(md.direzione) : null;
                out.ondeLaguna.push({
                    ...base,
                    id: `vp-wave-${idx}-${mIdx}`,
                    valoreNumerico: alt,
                    altezzaM: alt,
                    massimaM: null,
                    periodoS: md.periodo !== null && md.periodo !== undefined ? Number(md.periodo) : null,
                    direzioneGradi: dir,
                    direzioneCardinale: direzioneCardinale(dir),
                    statoMare: md.statoMare !== null && md.statoMare !== undefined ? Number(md.statoMare) : null,
                });
            } else if (tipo === "AIRTHERMOMETER" && md.temperatura !== null && md.temperatura !== undefined) {
                out.temperaturaAria.push({
                    ...base,
                    id: `vp-air-${idx}-${mIdx}`,
                    valoreNumerico: Number(md.temperatura),
                    valore: Number(md.temperatura),
                });
            }
        });
    });

    // Ordina ogni categoria dalla stazione più vicina alla più lontana
    for (const key of Object.keys(out)) {
        out[key].sort((a, b) => {
            if (a.distanzaKm !== b.distanzaKm) return a.distanzaKm - b.distanzaKm;
            return (a.stazione || "").localeCompare(b.stazione || "", "it");
        });
    }

    return out;
}

// ==========================================
// 4. RENDER CARD SENSORI PIÙ VICINI
// ==========================================
function formattaDettaglioRecord(tipo, rec) {
    if (!rec) return { principale: "—", unita: "", sub: "Nessuna stazione attiva", allerta: false };

    switch (tipo) {
        case "marea": {
            const trend = rec.andamento;
            const hasDelta = trend && Number.isFinite(Number(trend.deltaCm)) && trend.direzione !== "non disponibile";
            let trendTxt = "";
            if (hasDelta) {
                const arrow = trend.deltaCm > 0.05 ? "↑" : trend.deltaCm < -0.05 ? "↓" : "→";
                trendTxt = `${arrow} ${trend.direzione} (${num(trend.deltaCm, 1, true)} cm)`;
            } else {
                trendTxt = rec.fonte === "VePorto" ? "Livellometro VePorto" : "Andamento in rilevamento";
            }
            return {
                principale: num(rec.valoreCm, 1, true),
                unita: "cm",
                sub: trendTxt,
                allerta: Number(rec.valoreCm) >= 80,
            };
        }
        case "vento": {
            const dirTxt = rec.direzioneGradi !== null
                ? `${rec.direzioneCardinale || ""} (${Math.round(rec.direzioneGradi)}°)`
                : "Dir. n/d";
            const kmhTxt = rec.velocitaKmh !== null ? `${num(rec.velocitaKmh, 1)} km/h` : "";
            const rafficaTxt = rec.rafficaKn !== null ? ` · raffica ${num(rec.rafficaKn, 1)} kn` : "";
            return {
                principale: num(rec.velocitaKn, 1),
                unita: "kn",
                sub: `${dirTxt}${kmhTxt ? ` · ${kmhTxt}` : ""}${rafficaTxt}`,
                allerta: Number(rec.velocitaKn) >= 20,
            };
        }
        case "visibilita": {
            const vis = formattaVisibilita(rec.visibilitaM);
            return {
                principale: vis.principale,
                unita: vis.unita,
                sub: vis.stato,
                allerta: vis.allerta,
            };
        }
        case "corrente": {
            const v = rec.velocitaKn;
            if (v === null || v === undefined || !Number.isFinite(Number(v))) {
                return { principale: "—", unita: "", sub: "Dato non disponibile", allerta: false };
            }
            const absV = Math.abs(Number(v));
            const verso = absV < 0.05 ? "Stanca" : Number(v) < 0 ? "Uscente" : "Entrante";
            const dirTxt = rec.direzioneGradi !== null ? ` · ${Math.round(rec.direzioneGradi)}° ${rec.direzioneCardinale || ""}` : "";
            return {
                principale: num(absV, 2),
                unita: "kn",
                sub: `${verso}${dirTxt}`,
                allerta: false,
            };
        }
        case "ondeLaguna": {
            const parts = [];
            if (rec.periodoS !== null && rec.periodoS !== undefined) parts.push(`T ${num(rec.periodoS, 1)} s`);
            if (rec.direzioneGradi !== null && rec.direzioneGradi !== undefined) parts.push(`${Math.round(rec.direzioneGradi)}° ${rec.direzioneCardinale || ""}`);
            if (rec.statoMare !== null && rec.statoMare !== undefined) {
                const desc = DOUGLAS_STATO_MARE[rec.statoMare] || `Grado ${rec.statoMare}`;
                parts.push(`${desc} (${rec.statoMare})`);
            }
            if (!parts.length && rec.massimaM !== null && rec.massimaM !== undefined) {
                parts.push(`Onda max ${num(rec.massimaM, 2)} m`);
            }
            return {
                principale: num(rec.altezzaM, 2),
                unita: "m",
                sub: parts.length ? parts.join(" · ") : "Altezza significativa",
                allerta: Number(rec.altezzaM) >= 0.8,
            };
        }
        case "ondeMare": {
            return {
                principale: num(rec.altezzaM, 2),
                unita: "m",
                sub: rec.massimaM !== null && rec.massimaM !== undefined
                    ? `Significativa · max ${num(rec.massimaM, 2)} m`
                    : "Altezza significativa",
                allerta: Number(rec.altezzaM) >= 1.5,
            };
        }
        case "temperaturaAria":
            return { principale: num(rec.valore, 1), unita: "°C", sub: "Temperatura esterna", allerta: false };
        case "temperaturaAcqua":
            return { principale: num(rec.valore, 1), unita: "°C", sub: "Temperatura superficiale", allerta: false };
        case "pressione":
            return { principale: num(rec.valore, 1), unita: "hPa", sub: "Pressione atmosferica", allerta: false };
        case "umidita":
            return { principale: num(rec.valore, 0), unita: "%", sub: "Umidità relativa", allerta: false };
        case "radiazione":
            return { principale: num(rec.valore, 0), unita: "W/m²", sub: "Irraggiamento solare", allerta: false };
        default:
            return { principale: "—", unita: "", sub: "", allerta: false };
    }
}

function renderSensoriPrincipali() {
    const statusEl = document.getElementById("meteo-marine-status");
    const heroEl = document.getElementById("meteo-marine-hero");
    const gridEl = document.getElementById("meteo-marine-grid");
    if (!statusEl || !heroEl || !gridEl) return;

    const payload = statoModulo.payloadSensori;
    if (!payload) {
        statusEl.textContent = "Dati sensori non disponibili.";
        heroEl.innerHTML = "";
        gridEl.innerHTML = "";
        return;
    }

    const idx = statoModulo.sensoriNormalizzati;

    // Hero 1: Marea più vicina
    const recMarea = (idx.marea || [])[0] || null;
    const detMarea = formattaDettaglioRecord("marea", recMarea);
    let arrowMareaHtml = "";
    if (recMarea?.andamento && Number.isFinite(Number(recMarea.andamento.deltaCm)) && recMarea.andamento.direzione !== "non disponibile") {
        const up = recMarea.andamento.deltaCm > 0.05;
        const down = recMarea.andamento.deltaCm < -0.05;
        arrowMareaHtml = `<span class="meteo-arrow ${up ? "up" : down ? "down" : ""}">${up ? "↑" : down ? "↓" : "→"}</span>`;
    }

    // Hero 2: Vento più vicino
    const recVento = (idx.vento || [])[0] || null;
    const detVento = formattaDettaglioRecord("vento", recVento);
    const dirVento = recVento?.direzioneGradi;
    const arrowVentoHtml = Number.isFinite(Number(dirVento))
        ? `<span class="meteo-arrow" style="transform:rotate(${Number(dirVento)}deg); color:#0ea5e9;" title="Direzione ${esc(recVento.direzioneCardinale || "")}">↑</span>`
        : "";

    const renderFooter = (rec) => {
        if (!rec) return `<div class="meteo-card-footer"><span>Nessuna stazione</span></div>`;
        const srcClass = rec.fonte === "VePorto" ? "veporto" : "cpsm";
        const ora = formattaDataOra(rec.data);
        return `
            <div class="meteo-card-footer">
                <div>
                    <div class="meteo-station-name">${esc(rec.stazione)}</div>
                    ${ora ? `<div>${esc(ora)}</div>` : ""}
                </div>
                <div class="meteo-badges-row">
                    <span class="meteo-dist-badge">${esc(formattaDistanza(rec.distanzaKm))}</span>
                    <span class="meteo-src-badge ${srcClass}">${esc(rec.fonte)}</span>
                </div>
            </div>
        `;
    };

    heroEl.innerHTML = `
        <button type="button" class="meteo-clickable-card hero" onclick="window.apriTutteStazioniMeteo('marea')">
            <div class="meteo-card-top">
                <span class="meteo-card-label"><i class="fa-solid fa-water" style="color:#0ea5e9;"></i> Livello Marea</span>
                <span class="meteo-card-expand">${(idx.marea || []).length} staz. <i class="fa-solid fa-chevron-right"></i></span>
            </div>
            <div class="meteo-hero-val">
                ${arrowMareaHtml}
                <span>${detMarea.principale} <small style="font-size:15px; font-weight:700; color:var(--text-muted);">${detMarea.unita}</small></span>
            </div>
            <div class="meteo-card-sub" style="text-align:center;">${esc(detMarea.sub)}</div>
            ${renderFooter(recMarea)}
        </button>

        <button type="button" class="meteo-clickable-card hero" onclick="window.apriTutteStazioniMeteo('vento')">
            <div class="meteo-card-top">
                <span class="meteo-card-label"><i class="fa-solid fa-wind" style="color:#0ea5e9;"></i> Vento</span>
                <span class="meteo-card-expand">${(idx.vento || []).length} staz. <i class="fa-solid fa-chevron-right"></i></span>
            </div>
            <div class="meteo-hero-val">
                ${arrowVentoHtml}
                <span>${detVento.principale} <small style="font-size:15px; font-weight:700; color:var(--text-muted);">${detVento.unita}</small></span>
            </div>
            <div class="meteo-card-sub" style="text-align:center;">${esc(detVento.sub)}</div>
            ${renderFooter(recVento)}
        </button>
    `;

    // Tutti gli altri sensori
    const altriSensori = CATALOGO_SENSORI.filter((c) => !c.hero);
    gridEl.innerHTML = altriSensori.map((cat) => {
        const lista = idx[cat.key] || [];
        const rec = lista[0] || null;
        const det = formattaDettaglioRecord(cat.key, rec);
        const fogClass = det.allerta ? " alert-fog" : "";
        return `
            <button type="button" class="meteo-clickable-card${fogClass}" onclick="window.apriTutteStazioniMeteo('${cat.key}')">
                <div class="meteo-card-top">
                    <span class="meteo-card-label"><i class="${cat.icona}"></i> ${esc(cat.titolo)}</span>
                    <span class="meteo-card-expand">${lista.length} <i class="fa-solid fa-chevron-right"></i></span>
                </div>
                <div class="meteo-sensor-val">
                    <span>${det.principale}</span>
                    ${det.unita ? `<span class="meteo-unit">${esc(det.unita)}</span>` : ""}
                </div>
                <div class="meteo-card-sub">${esc(det.sub)}</div>
                ${renderFooter(rec)}
            </button>
        `;
    }).join("");

    const updCpsm = payload.stato?.ultimoAggiornamento
        ? new Date(payload.stato.ultimoAggiornamento).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })
        : null;
    const updVp = payload.veporto?.aggiornato
        ? new Date(payload.veporto.aggiornato).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })
        : null;
    const orarioStr = updVp || updCpsm || "—";
    const totCpsm = Array.isArray(payload.stazioni) ? payload.stazioni.length : 0;
    const totVp = Number(payload.veporto?.numeroStazioni || 0);
    statusEl.textContent = `CPSM (${totCpsm}) + VePorto (${totVp}) · agg. ${orarioStr}`;
}

// ==========================================
// 5. FINESTRA TUTTE LE STAZIONI PER TIPO
// ==========================================
window.apriTutteStazioniMeteo = function (categoriaKey) {
    statoModulo.categoriaModaleAperta = categoriaKey;
    statoModulo.ordineStazioni = "distanza";

    const searchInput = document.getElementById("meteo-stations-search");
    if (searchInput) searchInput.value = "";

    document.querySelectorAll("#meteo-all-stations-modal .meteo-sort-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.sort === "distanza");
    });

    window.renderTutteStazioniMeteo();
    const modal = document.getElementById("meteo-all-stations-modal");
    if (modal) modal.classList.add("open");
};

window.chiudiTutteStazioniMeteo = function () {
    const modal = document.getElementById("meteo-all-stations-modal");
    if (modal) modal.classList.remove("open");
    statoModulo.categoriaModaleAperta = null;
};

window.impostaOrdineStazioniMeteo = function (ordine) {
    statoModulo.ordineStazioni = ordine;
    document.querySelectorAll("#meteo-all-stations-modal .meteo-sort-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.sort === ordine);
    });
    window.renderTutteStazioniMeteo();
};

window.renderTutteStazioniMeteo = function () {
    const key = statoModulo.categoriaModaleAperta;
    if (!key) return;

    const cat = CATALOGO_SENSORI.find((c) => c.key === key);
    const titleEl = document.getElementById("meteo-all-stations-title");
    const subEl = document.getElementById("meteo-all-stations-subtitle");
    const listEl = document.getElementById("meteo-all-stations-list");
    const searchEl = document.getElementById("meteo-stations-search");
    if (!titleEl || !subEl || !listEl) return;

    const tutte = [...(statoModulo.sensoriNormalizzati[key] || [])];
    const nearestId = tutte.length ? tutte[0].id : null;

    titleEl.innerHTML = `<i class="${cat ? cat.icona : "fa-solid fa-satellite-dish"}"></i> ${esc(cat ? cat.titolo : key)} (${tutte.length})`;
    subEl.textContent = statoModulo.refCoords.isGps
        ? "Distanze calcolate dalla tua posizione GPS attuale"
        : `Distanze calcolate da ${statoModulo.refCoords.label}`;

    const filtro = (searchEl?.value || "").trim().toUpperCase();
    let filtrate = filtro
        ? tutte.filter((r) => `${r.stazione} ${r.fonte}`.toUpperCase().includes(filtro))
        : tutte;

    if (statoModulo.ordineStazioni === "valore") {
        // Per visibilità ordina dal valore più basso (nebbia prima), per gli altri dal più alto
        const asc = key === "visibilita";
        filtrate.sort((a, b) => asc ? a.valoreNumerico - b.valoreNumerico : b.valoreNumerico - a.valoreNumerico);
    } else if (statoModulo.ordineStazioni === "nome") {
        filtrate.sort((a, b) => (a.stazione || "").localeCompare(b.stazione || "", "it"));
    } else {
        filtrate.sort((a, b) => a.distanzaKm - b.distanzaKm);
    }

    if (!filtrate.length) {
        listEl.innerHTML = `<div class="meteo-stale" style="text-align:center; padding:24px;">Nessuna stazione disponibile per questo filtro.</div>`;
        return;
    }

    listEl.innerHTML = filtrate.map((rec) => {
        const det = formattaDettaglioRecord(key, rec);
        const isNearest = rec.id === nearestId;
        const srcClass = rec.fonte === "VePorto" ? "veporto" : "cpsm";
        const ora = formattaDataOra(rec.data);
        const dirArrow = (key === "vento" || key === "corrente" || key === "ondeLaguna") && Number.isFinite(Number(rec.direzioneGradi))
            ? `<span style="display:inline-block; transform:rotate(${Number(rec.direzioneGradi)}deg); color:#0ea5e9; margin-right:4px;">↑</span>`
            : "";

        return `
            <div class="meteo-station-row${isNearest ? " nearest" : ""}">
                <div class="meteo-station-row-left">
                    <div class="meteo-station-row-title">
                        <span>${esc(rec.stazione)}</span>
                        ${isNearest ? `<span class="meteo-nearest-pill">Più vicina</span>` : ""}
                    </div>
                    <div class="meteo-station-row-meta">
                        <span class="meteo-src-badge ${srcClass}">${esc(rec.fonte)}</span>
                        <span class="meteo-dist-badge">${esc(formattaDistanza(rec.distanzaKm))}</span>
                        ${ora ? `<span>· ${esc(ora)}</span>` : ""}
                    </div>
                </div>
                <div class="meteo-station-row-right">
                    <div class="meteo-station-row-val">
                        ${dirArrow}${esc(det.principale)} ${det.unita ? `<span class="meteo-unit">${esc(det.unita)}</span>` : ""}
                    </div>
                    <div class="meteo-station-row-sub">${esc(det.sub)}</div>
                </div>
            </div>
        `;
    }).join("");
};

// ==========================================
// 6. PREVISIONI MAREA CPSM (GRAFICO + LISTA)
// ==========================================
function formattaDataPrevisione(ts, completa = false, dataOra = null) {
    const d = dataOra ? new Date(String(dataOra).replace(" ", "T")) : (ts ? new Date(ts) : null);
    if (!d || Number.isNaN(d.getTime())) return "Data non disponibile";
    return d.toLocaleString(
        "it-IT",
        completa
            ? { weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }
            : { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }
    );
}

function renderPrevisioniMareaModulo() {
    const wrap = document.getElementById("meteo-tide-chart-wrap");
    const list = document.getElementById("meteo-tide-list");
    const updated = document.getElementById("meteo-tide-updated");
    if (!wrap || !list || !updated || !statoModulo.payloadSensori) return;

    const previsioni = (statoModulo.payloadSensori.previsioni || [])
        .filter((p) => Number.isFinite(Number(p.valoreCm)) && Number.isFinite(Number(p.timestamp)))
        .sort((a, b) => a.timestamp - b.timestamp);

    if (!previsioni.length) {
        wrap.innerHTML = `<div class="meteo-stale">Previsioni non disponibili al momento.</div>`;
        list.innerHTML = "";
        return;
    }

    const W = 820, H = 240, L = 48, R = 18, T = 18, B = 38;
    const vals = previsioni.map((p) => Number(p.valoreCm));
    const min = Math.min(0, ...vals) - 5;
    const max = Math.max(...vals) + 5;
    const span = Math.max(1, max - min);
    const x = (i) => L + (previsioni.length === 1 ? 0 : (i * (W - L - R)) / (previsioni.length - 1));
    const y = (v) => T + ((max - v) * (H - T - B)) / span;
    const points = previsioni.map((p, i) => `${x(i).toFixed(1)},${y(Number(p.valoreCm)).toFixed(1)}`).join(" ");

    const ticks = [min, (min + max) / 2, max]
        .map((v) => `<g><line x1="${L}" y1="${y(v)}" x2="${W - R}" y2="${y(v)}" stroke="var(--border-color)" stroke-dasharray="4 5"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" fill="var(--text-muted)" font-size="11">${Math.round(v)}</text></g>`)
        .join("");

    const circles = previsioni
        .map((p, i) => `<circle cx="${x(i)}" cy="${y(Number(p.valoreCm))}" r="5" fill="${String(p.tipoEstremale).toLowerCase().includes("min") ? "#0ea5e9" : "#f59e0b"}"><title>${formattaDataPrevisione(p.timestamp, true, p.dataOra)} · ${num(p.valoreCm, 0)} cm</title></circle>`)
        .join("");

    const labels = previsioni
        .map((p, i) => (i === 0 || i === previsioni.length - 1 || i % Math.ceil(previsioni.length / 6) === 0
            ? `<text x="${x(i)}" y="${H - 9}" text-anchor="middle" fill="var(--text-muted)" font-size="10">${new Date(String(p.dataOra || "").replace(" ", "T") || p.timestamp).toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit" })}</text>`
            : ""))
        .join("");

    wrap.innerHTML = `
        <div style="font-size:12px; color:var(--text-muted); margin-bottom:5px;">Altezza prevista in centimetri</div>
        <svg class="meteo-tide-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafico delle previsioni di marea">
            ${ticks}
            <polyline points="${points}" fill="none" stroke="var(--primary)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            ${circles}
            ${labels}
        </svg>
        <div style="display:flex; gap:15px; flex-wrap:wrap; font-size:11px; color:var(--text-muted);">
            <span>🟠 Alta marea</span>
            <span>🔵 Bassa marea</span>
        </div>
    `;

    list.innerHTML = previsioni
        .map((p) => `
            <div class="meteo-tide-event">
                <div style="font-size:11px; font-weight:800; color:var(--text-muted); text-transform:uppercase;">${esc(p.tipoEstremale || "Previsione")}</div>
                <strong>${num(p.valoreCm, 0, true)} cm</strong>
                <div style="font-size:12px; color:var(--text-muted); margin-top:3px;">${esc(formattaDataPrevisione(p.timestamp, true, p.dataOra))}</div>
            </div>
        `)
        .join("");

    updated.textContent = `Previsioni pubblicate: ${previsioni[0].dataPrevisione || "—"} · Fonte: CPSM Comune di Venezia`;
}

window.apriPrevisioniMareaModulo = function () {
    const modal = document.getElementById("meteo-tide-modal");
    if (modal) modal.classList.add("open");
    window.aggiornaDatiSensoriMeteo(false);
    renderPrevisioniMareaModulo();
};

window.chiudiPrevisioniMareaModulo = function () {
    const modal = document.getElementById("meteo-tide-modal");
    if (modal) modal.classList.remove("open");
};

// ==========================================
// 7. POSIZIONE GPS & FETCH DATI BACKEND
// ==========================================
function aggiornaEtichettaPosizione(testoExtra = null) {
    const labelEl = document.getElementById("meteo-loc-label");
    if (!labelEl) return;
    if (testoExtra) {
        labelEl.innerHTML = `<i class="fa-solid fa-spinner fa-spin" style="color:var(--primary);"></i><span>${esc(testoExtra)}</span>`;
        return;
    }
    if (statoModulo.refCoords.isGps) {
        labelEl.innerHTML = `<i class="fa-solid fa-location-dot" style="color:var(--success);"></i><span>Posizione GPS attuale</span>`;
    } else {
        labelEl.innerHTML = `<i class="fa-solid fa-location-dot" style="color:var(--primary);"></i><span>Riferimento: ${esc(statoModulo.refCoords.label)}</span>`;
    }
}

window.aggiornaPosizioneMeteo = function (mostraStato = false) {
    if (!("geolocation" in navigator)) {
        statoModulo.refCoords = { ...COORD_VENEZIA_DEFAULT, isGps: false };
        aggiornaEtichettaPosizione();
        return;
    }
    if (mostraStato) aggiornaEtichettaPosizione("Rilevamento posizione GPS…");

    navigator.geolocation.getCurrentPosition(
        (pos) => {
            statoModulo.refCoords = {
                lat: pos.coords.latitude,
                lon: pos.coords.longitude,
                label: "Posizione GPS",
                isGps: true,
            };
            aggiornaEtichettaPosizione();
            if (statoModulo.payloadSensori) {
                statoModulo.sensoriNormalizzati = costruisciIndiceSensori(statoModulo.payloadSensori);
                renderSensoriPrincipali();
                if (statoModulo.categoriaModaleAperta) window.renderTutteStazioniMeteo();
            }
        },
        () => {
            statoModulo.refCoords = { ...COORD_VENEZIA_DEFAULT, isGps: false };
            aggiornaEtichettaPosizione();
        },
        { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 }
    );
};

window.aggiornaDatiSensoriMeteo = async function (forza = false) {
    if (statoModulo.fetchInCorso) return;
    if (!forza && statoModulo.payloadSensori && Date.now() - statoModulo.ultimoFetchSensori < 3 * 60 * 1000) {
        return;
    }

    statoModulo.fetchInCorso = true;
    const statusEl = document.getElementById("meteo-marine-status");
    if (statusEl && !statoModulo.payloadSensori) statusEl.textContent = "Caricamento CPSM e VePorto…";

    try {
        const res = await fetch(`${BACKEND_BASE}/api/meteomarino`, { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        statoModulo.payloadSensori = data;
        statoModulo.ultimoFetchSensori = Date.now();
        statoModulo.sensoriNormalizzati = costruisciIndiceSensori(data);
        renderSensoriPrincipali();
        renderPrevisioniMareaModulo();
        if (statoModulo.categoriaModaleAperta) window.renderTutteStazioniMeteo();
    } catch (err) {
        console.warn("Modulo Meteo: errore caricamento dati sensori:", err.message);
        if (statusEl && !statoModulo.payloadSensori) {
            statusEl.textContent = "Impossibile caricare i dati dai sensori.";
        }
    } finally {
        statoModulo.fetchInCorso = false;
    }
};

// ==========================================
// 8. METEO PREVISIONI VENEZIA (OPEN-METEO)
// ==========================================
window.cambiaDataMeteo = function (giorni) {
    statoModulo.dataMeteo.setDate(statoModulo.dataMeteo.getDate() + giorni);
    aggiornaVistaMeteo();
};

window.resetDataMeteoOggi = function () {
    statoModulo.dataMeteo = new Date();
    aggiornaVistaMeteo();
};

function iconaEDescrizioneWmo(code) {
    if (code >= 1 && code <= 3) return { icona: "⛅", desc: "Nuvoloso" };
    if (code >= 45 && code <= 48) return { icona: "🌫️", desc: "Nebbia" };
    if (code >= 51 && code <= 67) return { icona: "🌧️", desc: "Pioggia" };
    if (code >= 71 && code <= 77) return { icona: "❄️", desc: "Neve" };
    if (code >= 80 && code <= 82) return { icona: "🌦️", desc: "Rovescio" };
    if (code >= 95) return { icona: "⛈️", desc: "Temporale" };
    return { icona: "☀️", desc: "Sereno" };
}

async function aggiornaVistaMeteo() {
    const dStr = dateToLocalISO(statoModulo.dataMeteo);
    const oggiStr = dateToLocalISO(new Date());

    const dayEl = document.getElementById("meteo-dayname");
    const fullEl = document.getElementById("meteo-fulldate");
    const btnOggi = document.getElementById("meteo-btn-oggi");
    if (dayEl) dayEl.textContent = statoModulo.dataMeteo.toLocaleDateString("it-IT", { weekday: "long" });
    if (fullEl) fullEl.textContent = statoModulo.dataMeteo.toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });
    if (btnOggi) btnOggi.style.display = dStr === oggiStr ? "none" : "inline-block";

    const alertDiv = document.getElementById("meteo-alert-pioggia");
    const dailyContainer = document.getElementById("meteo-daily-container");
    const hourlyContainer = document.getElementById("meteo-hourly-container");
    if (!alertDiv || !dailyContainer || !hourlyContainer) return;

    alertDiv.style.display = "none";
    dailyContainer.innerHTML = "";
    hourlyContainer.innerHTML = `<div style="text-align:center; width:100%; padding:14px;"><i class="fa-solid fa-spinner fa-spin" style="color:var(--primary);"></i></div>`;

    try {
        const lat = statoModulo.refCoords.lat || COORD_VENEZIA_DEFAULT.lat;
        const lon = statoModulo.refCoords.lon || COORD_VENEZIA_DEFAULT.lon;
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,precipitation_probability,weathercode&daily=weathercode,temperature_2m_max,temperature_2m_min,windspeed_10m_max&timezone=Europe%2FRome&start_date=${dStr}&end_date=${dStr}`;
        const res = await fetch(url);
        const data = await res.json();

        if (data.daily) {
            const wCode = data.daily.weathercode[0];
            const maxT = Math.round(data.daily.temperature_2m_max[0]);
            const minT = Math.round(data.daily.temperature_2m_min[0]);
            const maxWind = data.daily.windspeed_10m_max ? Math.round(data.daily.windspeed_10m_max[0]) : null;
            const { icona, desc } = iconaEDescrizioneWmo(wCode);

            dailyContainer.innerHTML = `
                <div class="meteo-daily-weather">
                    <div class="meteo-daily-main">
                        <div class="meteo-daily-icon">${icona}</div>
                        <div>
                            <div class="meteo-daily-desc">${desc}</div>
                            ${maxWind !== null ? `<div class="meteo-daily-extra"><i class="fa-solid fa-wind"></i> Raffica max prevista ${maxWind} km/h</div>` : ""}
                        </div>
                    </div>
                    <div class="meteo-daily-temps">
                        <span class="meteo-daily-temp-max">${maxT}°</span>
                        <span class="meteo-daily-temp-min">/ ${minT}°</span>
                    </div>
                </div>
            `;
        }

        const isToday = dStr === oggiStr;
        const currentHour = new Date().getHours();
        let ciSaraPioggia = false;
        let maxFutureProb = 0;

        for (let i = 0; i <= 23; i++) {
            if (!isToday || i >= currentHour) {
                const wCode = data.hourly.weathercode[i];
                const precProb = data.hourly.precipitation_probability[i];
                if ((wCode >= 51 && wCode <= 67) || (wCode >= 80 && wCode <= 82) || wCode >= 95) {
                    ciSaraPioggia = true;
                }
                if (precProb > maxFutureProb) maxFutureProb = precProb;
            }
        }

        let htmlOrario = "";
        for (let i = 5; i <= 23; i += 2) {
            const temp = Math.round(data.hourly.temperature_2m[i]);
            const precProb = data.hourly.precipitation_probability[i];
            const wCode = data.hourly.weathercode[i];
            const timeStr = `${String(i).padStart(2, "0")}:00`;
            const { icona } = iconaEDescrizioneWmo(wCode);

            htmlOrario += `
                <div class="meteo-hour-card">
                    <div class="meteo-hour-time">${timeStr}</div>
                    <div class="meteo-hour-icon">${icona}</div>
                    <div class="meteo-hour-temp">${temp}°</div>
                    <div class="meteo-hour-rain">${precProb}% <i class="fa-solid fa-droplet" style="color:#3498db;"></i></div>
                </div>
            `;
        }

        hourlyContainer.innerHTML = htmlOrario;
        if (ciSaraPioggia || maxFutureProb > 40) alertDiv.style.display = "flex";
    } catch (e) {
        hourlyContainer.innerHTML = `<div style="color:var(--danger); font-size:13px; text-align:center; width:100%; padding:10px;">Errore caricamento previsioni meteo.</div>`;
    }
}

// ==========================================
// 9. ENTRYPOINT MOTORE MODULO
// ==========================================
export function avviaMotoreMeteo() {
    initUIMeteo();

    // Richiede posizione GPS in background (usa subito Venezia come fallback immediato)
    window.aggiornaPosizioneMeteo(false);

    // Aggiorna meteo giornaliero/orario e sensori CPSM + VePorto
    aggiornaVistaMeteo();
    window.aggiornaDatiSensoriMeteo(false);

    if (!motoreAvviato) {
        motoreAvviato = true;
        setInterval(() => {
            const modale = document.getElementById("modal-meteo-main");
            if (modale && getComputedStyle(modale).display !== "none") {
                window.aggiornaDatiSensoriMeteo(false);
            }
        }, 5 * 60 * 1000);
    }
}
