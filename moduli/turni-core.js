// ==========================================
// TURNI-CORE — logica dei turni condivisa da calendario.js, dashboard.js e gps.js
//
// Qui c'e' UNA sola copia di: calcolo del turno di un giorno, regole DISP per giorno della settimana,
// ferie da rotazione, conversione per mansione, ricerca del codice nel libro turni, unione dei rebecchini
// e caricamento dei file JSON (rotazioni, disponibilita', libro turni, varianti, ferie).
//
// Le funzioni di calcolo sono pure: ricevono tutto quello che serve come parametro e non toccano
// DOM, localStorage o variabili globali.
//
// IMPORTANTE: tutti i moduli devono importarlo con lo STESSO percorso, per esempio sempre
//     import { ... } from "./turni-core.js";
// Con un percorso diverso (anche solo "?v=123") il browser crea una seconda copia del modulo, con una
// cache dei dati tutta sua.
// ==========================================

export const API_URL = 'https://utilitybe.homeserver.foo';

// SOLO COMPATIBILITA': serve ai calendari non ancora migrati (stato con history/futureConfig e senza cfgSegmenti).
// Il nuovo sistema non usa piu' una data globale: ogni rotazione ha il suo file con la sua data di validita'
// (cartella rotazioni_turni) e ogni utente ha i suoi segmenti di configurazione (state.cfgSegmenti).
export const DATA_INIZIO_NUOVI_TURNI = "2026-12-01";

// Quanti giorni prima della data di validita' di una nuova versione di rotazione l'app chiede l'aggiornamento
export const GIORNI_ANTICIPO_AGGIORNAMENTO = 30;

// Codici di turno che non hanno corse da mostrare
export const TURNI_SENZA_CORSE = ["RIPOSO", "RI", "DISP", "NPL", "AL", "FER", "FEP", "FES", "PRT", "KINF", "KMAL", "KNOP", "AVIS"];

export const ACTV_COLORS = {
    '1': { bg: '#ffffff', text: '#000000', border: '#000000' },
    '2': { bg: '#e3001b', text: '#ffffff', border: '#e3001b' },
    '2/': { bg: '#e3001b', text: '#ffffff', border: '#e3001b' },
    '3': { bg: '#ff8c00', text: '#000000', border: '#ff8c00' },
    '4.1': { bg: '#bd429b', text: '#ffffff', border: '#bd429b' },
    '4.2': { bg: '#bd429b', text: '#ffffff', border: '#bd429b' },
    '5.1': { bg: '#60b9a6', text: '#000000', border: '#60b9a6' },
    '5.2': { bg: '#60b9a6', text: '#000000', border: '#60b9a6' },
    '6': { bg: '#0070bc', text: '#ffffff', border: '#0070bc' },
    'N': { bg: '#1c355e', text: '#ffffff', border: '#1c355e' },
    '11': { bg: '#f49ab4', text: '#000000', border: '#f49ab4' }
};

// ==========================================
// 1. UTILITA' DI DATA E TESTO
// ==========================================
export function dateToLocalISO(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, '0') + "-" + String(d.getDate()).padStart(2, '0');
}

export function stringToNum(s) {
    if (!s) return 0;
    let p = s.split('-');
    return Math.floor(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000);
}

export function creaDataSicura(dataStr) {
    if (!dataStr) return new Date();
    let p = dataStr.split('-');
    return new Date(p[0], p[1] - 1, p[2], 12, 0, 0);
}

export function estraiDataDaNome(nome) {
    const match = String(nome).match(/\d{4}-\d{2}-\d{2}/);
    return match ? match[0] : null;
}

// Come estraiDataDaNome ma accetta anche 2026_12_01 (cartella rotazioni_turni). Restituisce sempre YYYY-MM-DD.
export function dataDaNomeFile(nome) {
    const m = String(nome).match(/(\d{4})[-_](\d{2})[-_](\d{2})/);
    return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

export function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function getLineStyle(linea) {
    const c = ACTV_COLORS[linea] || { bg: '#ffffff', text: '#000000', border: '#333333' };
    return `background-color: ${c.bg}; color: ${c.text}; border-color: ${c.border};`;
}

// ==========================================
// 2. MANSIONE E CODICI TURNO
// ==========================================
export function convertiTurnoPerMansione(turno, mansione) {
    if (!turno || !mansione) return turno;
    let t = String(turno).toUpperCase();
    let m = String(mansione).toLowerCase();
    let isMarinaio = m.includes('marinaio') || m.includes('timoniere');

    if (isMarinaio) {
        let matchP = t.match(/^([1-9])[CP](\d{2})$/);
        if (matchP) return `${matchP[1]}B${matchP[2]}`;
    } else {
        let matchB = t.match(/^([1-9])B(\d{2})$/);
        if (matchB) {
            let l = matchB[1]; let f = matchB[2];
            let letPilota = (l === '1' || l === '2') ? 'C' : 'P';
            return `${l}${letPilota}${f}`;
        }
    }
    return t;
}

// Trova nel libro turni (info_turni) la chiave giusta per un codice e un giorno della settimana
export function trovaChiaveEsatta(db, codiceBase, dateStr) {
    if (!db || !codiceBase) return codiceBase;

    let codiciDaCercare = [codiceBase];

    let matchB = codiceBase.match(/^([1-9])B(\d{2})$/);
    if (matchB) {
        let linea = matchB[1];
        let finale = matchB[2];
        let letteraPilota = (linea === '1' || linea === '2') ? 'C' : 'P';

        let regex = new RegExp(`^${linea}[A-Z]${finale}$`);
        let trovati = Object.keys(db).filter(k => regex.test(k));
        if (trovati.length > 0) {
            codiciDaCercare.push(...trovati);
        } else {
            codiciDaCercare.push(`${linea}${letteraPilota}${finale}`);
        }
    } else {
        let match50 = codiceBase.match(/^([A-Z0-9]+?)(\d{2})$/);
        if (match50) {
            let pref = match50[1];
            let num = parseInt(match50[2], 10);
            if (num >= 50) {
                let numPilota = String(num - 50).padStart(2, '0');
                codiciDaCercare.push(pref + numPilota);
            }
        }
    }

    let giornoIdx = creaDataSicura(dateStr).getDay();
    let targetDay = giornoIdx === 0 ? 7 : giornoIdx;
    const dayMap = { "LUN": 1, "MAR": 2, "MER": 3, "GIO": 4, "VEN": 5, "SAB": 6, "DOM": 7 };

    for (let codCercato of codiciDaCercare) {
        let keys = Object.keys(db).filter(k => k === codCercato || k.startsWith(codCercato + "_"));

        let exactMatch = null;
        let genericMatch = null;

        for (let k of keys) {
            if (k === codCercato) {
                genericMatch = k;
                continue;
            }

            let suffix = k.substring(codCercato.length + 1);

            if (suffix.includes("-")) {
                let parts = suffix.split("-");
                if (parts.length === 2 && dayMap[parts[0]] && dayMap[parts[1]]) {
                    let start = dayMap[parts[0]];
                    let end = dayMap[parts[1]];

                    if (start <= end) {
                        if (targetDay >= start && targetDay <= end) exactMatch = k;
                    } else {
                        if (targetDay >= start || targetDay <= end) exactMatch = k;
                    }
                }
            } else {
                if (dayMap[suffix] && dayMap[suffix] === targetDay) {
                    exactMatch = k;
                }
            }
        }
        if (exactMatch) return exactMatch;
        if (genericMatch) return genericMatch;
    }

    return codiceBase;
}

// Due corse consecutive "... -> MUSEO" e "MUSEO -> ..." con lo stesso orario diventano un'unica attivita' "rebecchino"
export function unisciRebecchini(corse) {
    const ordinate = [...(corse || [])].sort((a, b) => a.ordine - b.ordine);
    const risultato = [];
    for (let i = 0; i < ordinate.length; i++) {
        const corrente = ordinate[i];
        const successiva = ordinate[i + 1];
        const eRebecchino = successiva && String(corrente.a || "").trim().toUpperCase() === "MUSEO" &&
            String(successiva.da || "").trim().toUpperCase() === "MUSEO" && String(corrente.arrivo || "") === String(successiva.partenza || "");

        if (eRebecchino) {
            risultato.push({
                ...corrente, a: successiva.a, arrivo: successiva.arrivo, arrivo_min: successiva.arrivo_min,
                durata_min: (corrente.durata_min || 0) + (successiva.durata_min || 0),
                tipo_attivita: "rebecchino", note: [...(corrente.note || []), ...(successiva.note || [])],
                consegna: successiva.consegna || corrente.consegna || null,
                rebecchino_prima_corsa: corrente, rebecchino_seconda_corsa: successiva
            });
            i++;
        } else { risultato.push(corrente); }
    }
    return risultato;
}

// ==========================================
// 3. CALCOLO DEL TURNO DI UN GIORNO
// ==========================================
export function isGiornoRiposoBase(curr, cfg) {
    if (!cfg.riposoStart) return false;
    let ref = stringToNum(cfg.riposoStart);
    if (cfg.depositoAttivo === 'disp_det') return (((curr - ref) % 6 + 6) % 6 === 0);
    let pos = ((curr - ref + 6) % 15 + 15) % 15;
    return (pos === 6 || pos === 13 || pos === 14);
}

// Tra le versioni di una cache indicizzata per data di inizio ("2026-10-01": {...}) sceglie quella in vigore.
// Prima della prima data vale la prima versione.
export function cachePerData(cache, dateStr) {
    const dSelezionata = stringToNum(dateStr);
    const dateChiavi = Object.keys(cache || {}).sort();
    if (dateChiavi.length === 0) return null;

    let corrente = cache[dateChiavi[0]];
    for (let i = dateChiavi.length - 1; i >= 0; i--) {
        if (dSelezionata >= stringToNum(dateChiavi[i])) {
            corrente = cache[dateChiavi[i]];
            break;
        }
    }
    return corrente;
}

// ------------------------------------------
// SEGMENTI DI CONFIGURAZIONE
// ------------------------------------------
// Ogni utente ha state.cfgSegmenti: una lista di segmenti, uno per ogni versione di rotazione che ha configurato.
//   { da, riposoStart, rotazioneStart, turnoIndex, tcPattern?, depositoAttivo, rotVersione }
//   da            = da quando vale il segmento (i giorni prima del primo segmento usano il primo)
//   rotVersione   = data di validita' (YYYY-MM-DD) della versione di rotazione che il segmento usa
// Un aggiornamento aggiunge un segmento e non tocca i precedenti: nessuno storico da sovrascrivere.
export function haSegmenti(cfg) {
    return !!(cfg && Array.isArray(cfg.cfgSegmenti) && cfg.cfgSegmenti.length > 0);
}

// Segmento in vigore in un giorno: quello con "da" piu' grande tra quelli <= giorno; prima del primo vale il primo
export function trovaSegmento(cfg, dStr) {
    if (!haSegmenti(cfg)) return null;
    const curr = stringToNum(dStr);
    let scelto = null, primo = null;
    for (const s of cfg.cfgSegmenti) {
        const n = stringToNum(s.da);
        if (!primo || n < stringToNum(primo.da)) primo = s;
        if (n <= curr && (!scelto || n >= stringToNum(scelto.da))) scelto = s;
    }
    return scelto || primo;
}

// Configurazione "di base" valida in un giorno (riposo, ancora della rotazione, rotazione, versione).
// Con i segmenti e' quella del segmento; per gli stati vecchi (history) mantiene il comportamento di prima.
export function cfgBasePerGiorno(cfgData, dStr) {
    if (haSegmenti(cfgData)) {
        const s = trovaSegmento(cfgData, dStr);
        return {
            riposoStart: s.riposoStart, rotazioneStart: s.rotazioneStart, turnoIndex: s.turnoIndex,
            tcPattern: s.tcPattern, depositoAttivo: s.depositoAttivo || cfgData.depositoAttivo,
            rotVersione: s.rotVersione || null, da: s.da
        };
    }
    const curr = stringToNum(dStr);
    return (cfgData && cfgData.history && curr < stringToNum(DATA_INIZIO_NUOVI_TURNI)) ? cfgData.history : cfgData;
}

export function creaSegmento(p) {
    const s = {
        da: p.da, riposoStart: p.riposoStart, rotazioneStart: p.rotazioneStart, turnoIndex: p.turnoIndex,
        depositoAttivo: p.depositoAttivo, rotVersione: p.rotVersione || null
    };
    if (p.tcPattern) s.tcPattern = p.tcPattern; // niente undefined: Firestore lo rifiuta
    return s;
}

// Aggiunge (o sostituisce, se c'e' gia' un segmento con la stessa data "da") e restituisce la lista ordinata
export function aggiungiSegmento(segmenti, nuovo) {
    const l = (segmenti || []).filter(s => s.da !== nuovo.da);
    l.push(nuovo);
    return l.sort((a, b) => stringToNum(a.da) - stringToNum(b.da));
}

// ------------------------------------------
// VERSIONI DELLE ROTAZIONI (una lista per ogni rotazione)
// ------------------------------------------
// rotazioni = { rot_fnove: [ { valida_dal: "2026-11-01", versione: "1", turni: [...] }, ... ], ... }
export function versioniRotazione(rotazioni, key) {
    const l = (rotazioni && rotazioni[key]) || [];
    return [...l].sort((a, b) => stringToNum(a.valida_dal) - stringToNum(b.valida_dal));
}

// valida_dal della versione in vigore in un giorno (prima della prima data vale la prima versione); null se non esiste
export function versioneInVigore(rotazioni, key, dStr) {
    const v = versioniRotazione(rotazioni, key);
    if (v.length === 0) return null;
    const d = stringToNum(dStr);
    let r = v[0];
    for (const x of v) if (stringToNum(x.valida_dal) <= d) r = x;
    return r.valida_dal;
}

// Versioni della rotazione dell'utente che l'utente non ha ancora configurato e che sono gia' in vigore
// o lo saranno entro GIORNI_ANTICIPO_AGGIORNAMENTO giorni. In ordine di data.
export function aggiornamentiPendenti(cfgData, rotazioni, oggiStr) {
    if (!haSegmenti(cfgData) || !cfgData.depositoAttivo) return [];
    let ultima = null;
    for (const s of cfgData.cfgSegmenti) {
        if (s.rotVersione && (!ultima || stringToNum(s.rotVersione) > stringToNum(ultima))) ultima = s.rotVersione;
    }
    if (!ultima) return []; // segmento senza versione (dati non caricati quando e' stato creato): meglio non chiedere nulla
    const limite = stringToNum(oggiStr) + GIORNI_ANTICIPO_AGGIORNAMENTO;
    return versioniRotazione(rotazioni, cfgData.depositoAttivo)
        .filter(v => stringToNum(v.valida_dal) <= limite && stringToNum(v.valida_dal) > stringToNum(ultima));
}

// Versioni (valida_dal) della rotazione dell'utente che servono per mostrare il periodo [daStr, aStr].
//   Con i segmenti: solo quelle che usano i segmenti che toccano il periodo (rotVersione). Le versioni nuove, che
//   l'utente non ha ancora configurato, non servono: si scaricano quando conferma l'aggiornamento.
//   Senza segmenti (calendari non migrati, configurazione in corso): quella in vigore al primo giorno e le
//   eventuali versioni che iniziano dentro il periodo.
// meta = { rot_fnove: [ { valida_dal } ] } (elenco di tutte le versioni, anche non scaricate)
export function versioniNecessarie(cfgData, meta, daStr, aStr) {
    const key = cfgData && cfgData.depositoAttivo;
    if (!key) return [];
    const v = versioniRotazione(meta, key);
    if (v.length === 0) return [];
    const da = stringToNum(daStr), a = stringToNum(aStr);
    const set = new Set();
    if (haSegmenti(cfgData)) {
        const segs = [...cfgData.cfgSegmenti].sort((x, y) => stringToNum(x.da) - stringToNum(y.da));
        segs.forEach((sg, i) => {
            const inizio = (i === 0) ? -Infinity : stringToNum(sg.da);
            const fine = (i + 1 < segs.length) ? stringToNum(segs[i + 1].da) : Infinity;
            // se il file della versione non esiste piu' vale quella che il calcolo usa al suo posto (la piu' vicina)
            if (inizio <= a && fine > da) set.add(versioneInVigore(meta, key, sg.rotVersione || sg.da));
        });
    } else {
        set.add(versioneInVigore(meta, key, daStr));
        for (const x of v) {
            const n = stringToNum(x.valida_dal);
            if (n > da && n <= a) set.add(x.valida_dal);
        }
    }
    return [...set].filter(Boolean).sort();
}

// Tra le date indicate, quelle di cui il file non e' ancora stato scaricato
export function versioniMancanti(dati, key, date) {
    const caricate = (dati && dati.rotazioni && dati.rotazioni[key]) || [];
    return date.filter(d => !caricate.some(x => x.valida_dal === d));
}

// ------------------------------------------
// CALCOLO
// ------------------------------------------
function _titoloRiposo(curr, cfgBase) {
    let titolo = 'RI';
    if (cfgBase.riposoStart && cfgBase.depositoAttivo !== 'disp_det') {
        let ref = stringToNum(cfgBase.riposoStart);
        let pos = ((curr - ref + 6) % 15 + 15) % 15;
        if (pos === 13) titolo = 'AL';
    }
    return titolo;
}

// Disponibilita' per giorno della settimana (file turni_disp_*.json): il turno diventa DISP in quei giorni
function _applicaDisp(t, dStr, disp) {
    const regoleDisp = cachePerData(disp, dStr);
    if (regoleDisp) {
        const mapG = ["DOMENICA", "LUNEDI", "MARTEDI", "MERCOLEDI", "GIOVEDI", "VENERDI", "SABATO"];
        const giorno = creaDataSicura(dStr).getDay();
        let nomeG = mapG[giorno];
        let rGiorno = regoleDisp[nomeG] || regoleDisp[nomeG.toLowerCase()] || regoleDisp[nomeG.charAt(0) + nomeG.slice(1).toLowerCase()] || regoleDisp[giorno.toString()];

        if (rGiorno && Array.isArray(rGiorno)) {
            if (rGiorno.map(x => x.toUpperCase()).includes(t)) {
                t = "DISP";
            }
        }
    }
    return t;
}

// Cuore del calcolo: dato il giorno, il riposo/ancora in uso (cfgBase), l'ancora della rotazione (activeCfg) e la lista dei turni
function _turnoDaLista(curr, cfgBase, activeCfg, rotList) {
    let refRot = stringToNum(activeCfg.start), w = 0;
    if (curr >= refRot) { for (let j = refRot; j < curr; j++) { if (!isGiornoRiposoBase(j, cfgBase)) w++; } }
    else { for (let j = refRot; j > curr; j--) { if (!isGiornoRiposoBase(j, cfgBase)) w--; } }

    let refRip = stringToNum(cfgBase.riposoStart);
    let startPos = ((refRot - refRip + 6) % 15 + 15) % 15;
    let offset = [1, 3, 5, 8, 10, 12].includes(startPos) ? 1 : 0;

    let t;
    if (cfgBase.depositoAttivo.startsWith('tc_')) {
        let currPos = ((curr - refRip + 6) % 15 + 15) % 15;
        let isBlock2 = (currPos >= 7 && currPos <= 12);
        let k = isBlock2 ? (currPos - 7) : currPos;
        let patternDopoSingolo = activeCfg.tcPattern || cfgBase.tcPattern || 'doppio';
        let isAlternato = (patternDopoSingolo === 'disp') ? isBlock2 : !isBlock2;
        let idx = Math.floor(k / 2);

        if (idx >= rotList.length) idx = rotList.length - 1;
        t = rotList[idx].toUpperCase();

        if (isAlternato) {
            let dispOnEven = (cfgBase.depositoAttivo === 'tc_spez_lido');
            if (dispOnEven && k % 2 === 0) t = "DISP";
            if (!dispOnEven && k % 2 !== 0) t = "DISP";
        }
    } else {
        let expandedRotList = [];
        let originalToExpanded = [];

        for (let j = 0; j < rotList.length; j++) {
            originalToExpanded[j] = expandedRotList.length;
            let currentTurn = rotList[j].toUpperCase();

            if (currentTurn.includes('+')) {
                let parts = currentTurn.split('+');
                expandedRotList.push(parts[0].trim());
                if (parts.length > 1) {
                    expandedRotList.push(parts[1].trim());
                }
            } else {
                expandedRotList.push(currentTurn);
                expandedRotList.push(currentTurn);
            }
        }

        let L_exp = expandedRotList.length;
        let baseExpIdx = originalToExpanded[activeCfg.idx];
        if (baseExpIdx === undefined) return "N/D"; // indice fuori dalla lista: configurazione da rifare
        let blockStartIdx = baseExpIdx - (baseExpIdx % 2);
        let idxExp = (blockStartIdx + w + offset) % L_exp;

        if (idxExp < 0) idxExp += L_exp;
        t = expandedRotList[idxExp];
    }
    return t;
}

// Turno "di base" (cioe' senza le variazioni manuali) di un giorno.
//   cfgData = lo stato dell'utente (state del calendario, anche quello di un collega)
//   dati    = { rot, disp } cache delle rotazioni e delle disponibilita' per giorno della settimana
// Restituisce "RI", "AL", "DISP", un codice di turno, oppure "N/D" se non si puo' calcolare.
// NON applica la conversione per mansione (vedi turnoEffettivo).
// Con state.cfgSegmenti usa il segmento in vigore nel giorno; senza (calendari non ancora migrati) usa il vecchio calcolo.
export function calcolaTurnoBase(dStr, cfgData, dati) {
    if (haSegmenti(cfgData)) return _calcolaDaSegmenti(dStr, cfgData, dati);
    return _calcolaVecchio(dStr, cfgData, dati);
}

function _calcolaDaSegmenti(dStr, cfgData, dati) {
    const cfg = cfgBasePerGiorno(cfgData, dStr);
    if (!cfg.depositoAttivo || !cfg.riposoStart) return "N/D";
    const rot = (dati && dati.rot) || {};
    const disp = (dati && dati.disp) || {};
    const curr = stringToNum(dStr);

    if (isGiornoRiposoBase(curr, cfg)) return _titoloRiposo(curr, cfg);
    if (cfg.depositoAttivo.startsWith('disp_')) return "DISP";
    if (!cfg.rotazioneStart) return "N/D";

    // la lista dei turni e' quella della versione che il segmento usa, non quella "del giorno":
    // cosi' indice e lista restano sempre della stessa versione
    const rotVersione = cachePerData(rot, cfg.rotVersione || cfg.da || dStr);
    const rotList = (rotVersione && rotVersione[cfg.depositoAttivo]) ? rotVersione[cfg.depositoAttivo] : [];
    if (rotList.length === 0) return "N/D";

    let t = _turnoDaLista(curr, cfg, { start: cfg.rotazioneStart, idx: cfg.turnoIndex, tcPattern: cfg.tcPattern }, rotList);
    if (t === "N/D") return t;
    return _applicaDisp(t, dStr, disp);
}

// Calcolo precedente (history + futureConfig), solo per gli stati senza cfgSegmenti
function _calcolaVecchio(dStr, cfgData, dati) {
    if (!cfgData || !cfgData.depositoAttivo || !cfgData.riposoStart) return "N/D";
    const rot = (dati && dati.rot) || {};
    const disp = (dati && dati.disp) || {};
    let curr = stringToNum(dStr);
    let isPastUpdate = (cfgData.history && curr < stringToNum(DATA_INIZIO_NUOVI_TURNI));
    let cfgBase = isPastUpdate ? cfgData.history : cfgData;

    if (isGiornoRiposoBase(curr, cfgBase)) return _titoloRiposo(curr, cfgBase);

    if (cfgBase.depositoAttivo.startsWith('disp_')) return "DISP";
    if (!cfgBase.rotazioneStart) return "N/D";

    const fcInizio = cfgData.futureConfig ? stringToNum(cfgData.futureConfig.dataInizio) : null;
    const fcSuperata = !!(cfgData.history && !isPastUpdate && fcInizio !== null && fcInizio < stringToNum(DATA_INIZIO_NUOVI_TURNI));
    let activeCfg = (cfgData.futureConfig && !fcSuperata && curr >= fcInizio)
        ? { start: cfgData.futureConfig.dataInizio, idx: cfgData.futureConfig.turnoIndex, tcPattern: cfgData.futureConfig.tcPattern }
        : { start: cfgBase.rotazioneStart, idx: cfgBase.turnoIndex, tcPattern: cfgBase.tcPattern };

    const rotCorrente = cachePerData(rot, dStr);
    const rotList = (rotCorrente && rotCorrente[cfgBase.depositoAttivo]) ? rotCorrente[cfgBase.depositoAttivo] : [];
    if (rotList.length === 0) return "N/D";

    let t = _turnoDaLista(curr, cfgBase, activeCfg, rotList);
    if (t === "N/D") return t;
    return _applicaDisp(t, dStr, disp);
}

// Turno che l'utente ha davvero in quel giorno: variazione manuale se c'e', altrimenti il turno di base
// convertito per la mansione. Non considera le ferie (vedi ferieDelGiorno).
export function turnoEffettivo(dStr, state, dati, mansione) {
    const variazione = state && state.variazioni && state.variazioni[dStr];
    if (variazione) return variazione;
    return convertiTurnoPerMansione(calcolaTurnoBase(dStr, state, dati), mansione);
}

// ==========================================
// 4. FERIE DA ROTAZIONE
// ==========================================
function dentroIntervallo(dStr, startStr, endStr, year) {
    let d = new Date(year, parseInt(dStr.split('-')[1]) - 1, parseInt(dStr.split('-')[2]));
    let s = new Date(year, parseInt(startStr.split('-')[0]) - 1, parseInt(startStr.split('-')[1]));
    let e = new Date(year, parseInt(endStr.split('-')[0]) - 1, parseInt(endStr.split('-')[1]));
    return d >= s && d <= e;
}

// "FEP" se il giorno cade in un periodo di ferie previsto dalla rotazione ferie dell'utente, altrimenti null.
//   ferie = { inv: [...], est: [...] } come restituito da caricaDatiTurni().ferie
export function ferieDelGiorno(state, dStr, ferie) {
    if (!state || !state.ferie || !state.ferie.baseAnno) return null;
    const ROT_INV = (ferie && ferie.inv) || [];
    const ROT_EST = (ferie && ferie.est) || [];
    let year = parseInt(dStr.split('-')[0]);
    let r = [];

    let iEst = state.ferie.baseEstiva;
    if (iEst !== -1 && iEst !== null && iEst !== undefined && ROT_EST.length > 0) {
        let idxEst = (iEst + (year - state.ferie.baseAnno)) % ROT_EST.length;
        if (idxEst < 0) idxEst += ROT_EST.length;

        if (state.ferie.scambi && state.ferie.scambi[year] && state.ferie.scambi[year].estiva !== undefined) {
            idxEst = state.ferie.scambi[year].estiva;
        }
        let pEst = ROT_EST[idxEst];
        if (pEst && dentroIntervallo(dStr, pEst.s, pEst.e, year)) r.push("FEP");
    }

    let iInv = state.ferie.baseInvernale;
    if (iInv !== -1 && iInv !== null && iInv !== undefined && ROT_INV.length > 0) {
        let idxInv = (iInv + (year - state.ferie.baseAnno)) % ROT_INV.length;
        if (idxInv < 0) idxInv += ROT_INV.length;

        if (state.ferie.scambi && state.ferie.scambi[year] && state.ferie.scambi[year].invernale !== undefined) {
            idxInv = state.ferie.scambi[year].invernale;
        }
        let pInv = ROT_INV[idxInv];
        if (pInv && dentroIntervallo(dStr, pInv.s, pInv.e, year)) r.push("FEP");
    }

    let uniqueR = [...new Set(r)];
    return uniqueR.length > 0 ? uniqueR.join(" + ") : null;
}

// ==========================================
// 5. CARICAMENTO DATI (una sola volta, condiviso)
// ==========================================
let _promessaDati = null;

// Scarica una volta sola (anche se chiamata da piu' moduli contemporaneamente) tutti i file dell'albero:
//   { albero, rot, rotazioni, meta, disp, db, varianti, ferie: { versione, inv, est }, incompleto }
// rot/disp/db sono indicizzati per data di inizio del file ("2026-10-01").
// meta = { rot_fnove: [ { valida_dal } ] }: elenco di TUTTE le versioni di ogni rotazione (da rotazioni_turni/indice.json).
// rotazioni = { rot_fnove: [ { valida_dal, versione, turni } ] }: le versioni di cui il file e' stato scaricato.
// rot e' derivato da rotazioni (per ogni data, la versione in vigore di ogni rotazione).
// Senza opzioni scarica TUTTE le versioni (come prima: dashboard, gps, ...). Con { lazy: true } scarica solo
// l'indice e i metadati; le versioni servono poi caricaVersioniRotazione() e versioniNecessarie().
// Se qualche file non si scarica, "incompleto" e' true e alla chiamata successiva si riprova.
// Con forza = true si riscarica tutto.
export function caricaDatiTurni({ forza = false, lazy = false } = {}) {
    if (!_promessaDati || forza) {
        const p = _scarica().then((dati) => {
            if (dati.incompleto && _promessaDati === p) _promessaDati = null;
            return dati;
        }, (e) => {
            if (_promessaDati === p) _promessaDati = null;
            throw e;
        });
        _promessaDati = p;
    }
    const base = _promessaDati;
    if (lazy) return base; // solo indice e metadati: i file delle rotazioni si scaricano quando servono (caricaVersioniRotazione)
    return base.then(async (dati) => { await _caricaTutteLeVersioni(dati); return dati; });
}

// Scarica le versioni indicate di UNA rotazione (solo quelle non ancora scaricate) e ricostruisce dati.rot.
// Chiamate contemporanee sulla stessa versione condividono lo stesso download. Se un file non si scarica
// resta "mancante" e la prossima chiamata riprova.
export async function caricaVersioniRotazione(dati, key, date) {
    const meta = (dati.meta && dati.meta[key]) || [];
    const daFare = versioniMancanti(dati, key, date).filter(d => meta.some(m => m.valida_dal === d));
    if (daFare.length === 0) return false;
    await Promise.all(daFare.map((d) => {
        const id = key + "|" + d;
        if (!dati._inVolo[id]) {
            const file = "rotazioni_turni/" + key + "/" + d.replace(/-/g, "_") + ".json";
            dati._inVolo[id] = fetch(file + dati._nocache)
                .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
                .then((f) => {
                    const lista = (dati.rotazioni[key] = dati.rotazioni[key] || []);
                    if (!lista.some(v => v.valida_dal === d)) lista.push({ valida_dal: d, versione: String(f.versione || "1"), turni: f.turni || [] });
                })
                .catch((e) => { console.error("Errore caricamento " + file, e); })
                .finally(() => { delete dati._inVolo[id]; });
        }
        return dati._inVolo[id];
    }));
    dati.rotazioni[key] = versioniRotazione(dati.rotazioni, key);
    dati.rot = costruisciRot(dati.rotazioni);
    return true;
}

// Per chi mostra un solo giorno o un periodo breve (dashboard, gps, rotazioni): scarica le versioni che servono
// alla configurazione cfgData per [daStr, aStr]. Restituisce true se ha scaricato qualcosa.
export async function assicuraRotazioniPerCfg(dati, cfgData, daStr, aStr) {
    if (!dati || !dati.meta || !cfgData || !cfgData.depositoAttivo) return false;
    const necessarie = versioniNecessarie(cfgData, dati.meta, daStr, aStr);
    if (versioniMancanti(dati, cfgData.depositoAttivo, necessarie).length === 0) return false;
    return caricaVersioniRotazione(dati, cfgData.depositoAttivo, necessarie);
}

async function _caricaTutteLeVersioni(dati) {
    for (const key of Object.keys(dati.meta || {})) {
        await caricaVersioniRotazione(dati, key, dati.meta[key].map(m => m.valida_dal));
        if (versioniMancanti(dati, key, dati.meta[key].map(m => m.valida_dal)).length > 0) {
            dati.incompleto = true;
            _promessaDati = null; // alla prossima chiamata si riprova
        }
    }
}

// Dalle versioni di ogni rotazione costruisce la cache "per data" usata dal calcolo e dagli altri moduli:
//   { "2026-11-01": { rot_fnove: [...], rot_linea12: [...], ... }, "2026-12-01": { ... } }
// Per ogni data e per ogni rotazione c'e' la versione in vigore (prima della sua prima data vale la prima versione).
export function costruisciRot(rotazioni) {
    const date = new Set();
    for (const key of Object.keys(rotazioni)) for (const v of rotazioni[key]) date.add(v.valida_dal);
    const rot = {};
    for (const d of [...date].sort()) {
        rot[d] = {};
        for (const key of Object.keys(rotazioni)) {
            const lista = versioniRotazione(rotazioni, key);
            let scelta = lista[0];
            for (const v of lista) if (stringToNum(v.valida_dal) <= stringToNum(d)) scelta = v;
            if (scelta) rot[d][key] = scelta.turni;
        }
    }
    return rot;
}

// Percorso inverso, solo per il vecchio formato (un file rotazioni_YYYY-MM-DD.json con tutte le rotazioni):
// una nuova versione per ogni rotazione solo quando il contenuto cambia
function _rotazioniDaRot(rot) {
    const rotazioni = {};
    for (const d of Object.keys(rot).sort()) {
        for (const key of Object.keys(rot[d] || {})) {
            const lista = (rotazioni[key] = rotazioni[key] || []);
            const prec = lista[lista.length - 1];
            if (!prec || JSON.stringify(prec.turni) !== JSON.stringify(rot[d][key])) {
                lista.push({ valida_dal: d, versione: String(lista.length + 1), turni: rot[d][key] });
            }
        }
    }
    return rotazioni;
}

async function _scarica() {
    const nocache = "?v=" + Date.now();
    const resMappa = await fetch("mappa_file.json" + nocache);
    if (!resMappa.ok) throw new Error("mappa_file.json non disponibile");
    const mappa = await resMappa.json();
    const albero = mappa.albero || [];

    // rot = cache per data (compatibile con dashboard, gps e il vecchio codice); rotazioni = versioni di ogni rotazione
    // meta = elenco di tutte le versioni di ogni rotazione (dall'indice); rotazioni/rot = solo quelle gia' scaricate
    const dati = { albero, rot: {}, rotazioni: {}, meta: {}, disp: {}, db: {}, varianti: {}, variantiTurni: { eventi: {} }, ferie: { versione: null, inv: [], est: [] }, incompleto: false, _nocache: nocache, _inVolo: {} };
    const lavori = [];
    const scarica = (file, dest) => lavori.push(
        fetch(file + nocache)
            .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
            .then(dest)
            .catch((e) => { dati.incompleto = true; console.error("Errore caricamento " + file, e); })
    );

    // Nuovo formato: cartella rotazioni_turni/<rotazione>/<YYYY_MM_DD>.json elencata in rotazioni_turni/indice.json
    let indice = null;
    try {
        const resIdx = await fetch("rotazioni_turni/indice.json" + nocache);
        if (resIdx.ok) indice = await resIdx.json();
    } catch (e) { console.error("indice rotazioni non disponibile", e); }

    const rotVecchie = {}; // solo se manca l'indice: vecchi file rotazioni_YYYY-MM-DD.json
    if (indice && indice.rotazioni) {
        for (const key of Object.keys(indice.rotazioni)) {
            dati.meta[key] = indice.rotazioni[key].map(d => ({ valida_dal: d })).sort((x, y) => stringToNum(x.valida_dal) - stringToNum(y.valida_dal));
        }
    }

    if (albero.includes("rotazione_ferie.json")) {
        scarica("rotazione_ferie.json", (f) => {
            if (f.versione) dati.ferie.versione = f.versione;
            dati.ferie.inv = f.invernali || [];
            dati.ferie.est = f.estive || [];
        });
    }
    if (albero.includes("presenza_varianti.json")) {
        scarica("presenza_varianti.json", (v) => { dati.varianti = v || {}; });
    }
    if (albero.includes("varianti_turni.json")) {
        scarica("varianti_turni.json", (v) => { dati.variantiTurni = (v && v.eventi) ? v : { eventi: {} }; });
    }
    for (const file of albero) {
        const data = estraiDataDaNome(file);
        if (!data) continue;
        if (file.startsWith("info_turni_")) scarica(file, (d) => { dati.db[data] = d; });
        else if (file.startsWith("rotazioni_") && !indice) scarica(file, (d) => { rotVecchie[data] = d; });
        else if (file.startsWith("turni_disp_")) scarica(file, (d) => { dati.disp[data] = d; });
    }
    await Promise.all(lavori);

    if (!(indice && indice.rotazioni)) {
        // vecchio formato: i file con tutte le rotazioni sono gia' stati scaricati per intero
        dati.rot = rotVecchie;
        dati.rotazioni = _rotazioniDaRot(rotVecchie);
        for (const key of Object.keys(dati.rotazioni)) dati.meta[key] = dati.rotazioni[key].map(v => ({ valida_dal: v.valida_dal, versione: v.versione }));
    }
    return dati;
}

// Il giorno ha varianti di servizio? (true anche se l'elenco delle linee e' vuoto: vuol dire "verificare le DDS")
export function haVarianti(dati, dStr) {
    return !!(dati && dati.varianti && dati.varianti[dStr]);
}

// ==========================================
// 6. VARIANTI AI TURNI (varianti_turni.json, generato da admin > Gestione Turni > Varianti)
// ==========================================
// Linea senza direzione: "4.1" e "4P03" -> "4". La "2/" resta diversa dalla 2.
function _lineaBase(l) {
    return String(l || "").toUpperCase().replace(/^\s*(LINEE|LINEA|L\.)\s*/, "").trim().split(".")[0];
}

export function lineaDaCodice(codice) {
    const c = String(codice || "").trim().toUpperCase().split("_")[0];
    const lettera = c.match(/^([1-9])[A-Z]\d{2}$/);
    if (lettera) return lettera[1];
    const m = c.match(/^([A-Z0-9/]+?)(\d{2})$/);
    if (!m) return null;
    return m[1].replace(/^(\d+)[A-Z]+$/, "$1"); // 17SN -> 17
}

// Cosa succede al turno "codice" nel giorno dStr. Restituisce { tipo, ... }:
//   nessuna        giorno senza varianti
//   turno          il turno e' nel libro varianti: { evento, testo, img, inizio, luogoInizio, fine, luogoFine }
//   altra_linea    le varianti non riguardano la linea del turno: vale il turno normale
//   non_nel_libro  la linea ha varianti ma questo turno non e' nel libro: turno normale, con avviso
//   da_verificare  varianti segnalate per la linea (o generiche) senza libro caricato
export function situazioneVariante(dati, codice, dStr) {
    const cod = String(codice || "").trim().toUpperCase().split("_")[0];
    const eventi = Object.entries((dati && dati.variantiTurni && dati.variantiTurni.eventi) || {})
        .filter(([, ev]) => (ev.date || []).includes(dStr))
        .sort((a, b) => (b[1].aggiornato || 0) - (a[1].aggiornato || 0)); // il piu' recente vince
    const avviso = dati && dati.varianti ? dati.varianti[dStr] : undefined;
    if (!eventi.length && avviso === undefined) return { tipo: "nessuna" };

    const codici = [cod];
    const m = cod.match(/^([A-Z0-9]+?)(\d{2})$/);
    if (m && Number(m[2]) >= 50) codici.push(m[1] + String(Number(m[2]) - 50).padStart(2, "0"));
    const giorno = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"][creaDataSicura(dStr).getDay()];

    for (const c of codici) {
        for (const [nome, ev] of eventi) {
            const v = ((ev.turni || {})[c] || []).find(x => !x.giorni || x.giorni.includes(giorno));
            if (v) return { ...v, tipo: "turno", evento: nome, testo: ev.testo || nome.replace(/_/g, " "), img: `${ev.cartella}/${v.img}` };
        }
    }

    const linea = lineaDaCodice(cod);
    if (eventi.some(([, ev]) => (ev.linee || []).some(l => _lineaBase(l) === linea))) return { tipo: "non_nel_libro" };

    // avviso scritto a mano (presenza_varianti.json): elenco vuoto o testo non riconosciuto = prudenza
    if (avviso !== undefined) {
        const linee = (Array.isArray(avviso) ? avviso : String(avviso || "").split(","))
            .flatMap(x => String(x).split(/,|-|\se\s/i)).map(_lineaBase).filter(Boolean);
        if (!linee.length) return eventi.length ? { tipo: "altra_linea" } : { tipo: "da_verificare" };
        if (linee.includes(linea) || linee.some(l => !/^([0-9]+\/?|M\d|N|NM|PO|PT|AG|AD|AT|AF|AC|PR)$/.test(l))) return { tipo: "da_verificare" };
    }
    return { tipo: "altra_linea" };
}
