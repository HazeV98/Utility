// calendario_uty.js — applica le modifiche al calendario chieste a Uty, dopo la conferma.
// Salva come calendario.js: telefono (myTurniApp), Firebase e copia sul server.
import { getFirestore, doc, setDoc, getDocFromServer } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";

const CAMPI = ['variazioni', 'note', 'nebbia', 'straordinario', 'sospesoRiposo', 'buonoPasto', 'permessoSP', 'colori'];
const num = (s) => Math.floor(Date.parse(`${s}T12:00:00Z`) / 86400000);

// riposo di quel giorno, come in calendario.js
function eRiposo(stato, data) {
    const v = stato.variazioni?.[data];
    if (v) return ['RI', 'RIPOSO', 'AL'].includes(v);
    const n = num(data);
    let cfg = stato.history && n < num('2026-03-02') ? stato.history : stato;
    const segs = stato.cfgSegmenti;
    if (Array.isArray(segs) && segs.length) {
        const ordinati = [...segs].sort((a, b) => num(a.da) - num(b.da));
        const s = ordinati.filter((x) => num(x.da) <= n).pop() || ordinati[0];
        cfg = { riposoStart: s.riposoStart, depositoAttivo: s.depositoAttivo || stato.depositoAttivo };
    }
    if (!cfg?.riposoStart) return false;
    const d = n - num(cfg.riposoStart);
    if (cfg.depositoAttivo === 'disp_det') return ((d % 6) + 6) % 6 === 0;
    return [6, 13, 14].includes((((d + 6) % 15) + 15) % 15);
}

// saldo dei buoni: come il tasto + / - del modulo Buoni Pasto
export async function applicaBuoni(delta) {
    const utente = getAuth().currentUser;
    if (!utente) throw new Error('Devi aver effettuato l’accesso.');
    if (!Number.isInteger(delta) || !delta || Math.abs(delta) > 99) throw new Error('Numero di buoni non valido.');
    const rif = doc(getFirestore(), 'calendario', utente.uid);
    let cloud;
    try {
        const snap = await getDocFromServer(rif);
        cloud = snap.exists() ? snap.data() : null;
    } catch (_) {
        throw new Error('Serve la connessione per modificare i buoni. Riprova.');
    }
    if (!cloud) throw new Error('Apri prima il modulo Buoni Pasto.');
    const pid = cloud.profiloAttivoId || 'default';
    const dati = { [`buoni_pasto_totali_${pid}`]: (Number(cloud[`buoni_pasto_totali_${pid}`]) || 0) + delta };
    localStorage.setItem(`buoni_salvati_${pid}`, dati[`buoni_pasto_totali_${pid}`]);
    // con il calcolo automatico il saldo è base + maturati: si sposta la base
    if (cloud[`buoni_base_data_${pid}`]) {
        dati[`buoni_base_saldo_${pid}`] = (Number(cloud[`buoni_base_saldo_${pid}`]) || 0) + delta;
        dati[`buoni_base_data_${pid}`] = cloud[`buoni_base_data_${pid}`];
        localStorage.setItem(`buoni_base_saldo_${pid}`, dati[`buoni_base_saldo_${pid}`]);
        localStorage.setItem(`buoni_base_data_${pid}`, dati[`buoni_base_data_${pid}`]);
    }
    if (window.URL_BACKEND && window.ottieniTokenServer) {
        window.ottieniTokenServer().then((token) => fetch(`${window.URL_BACKEND}/api/dati/buoni`, {
            method: 'PUT', keepalive: true,
            headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
            body: JSON.stringify(dati),
        })).catch((e) => console.error('Buoni, copia sul server:', e));
    }
    const scrittura = setDoc(rif, dati, { merge: true }).then(() => true);
    return { confermato: await Promise.race([scrittura, new Promise((ok) => setTimeout(() => ok(false), 6000))]) };
}

export async function applicaAlCalendario(azione, { escludiRiposi = azione.escludiRiposi } = {}) {
    const utente = getAuth().currentUser;
    if (!utente) throw new Error('Devi aver effettuato l’accesso.');
    const rif = doc(getFirestore(), 'calendario', utente.uid);
    // senza il calendario aggiornato dal cloud non si scrive: si rischierebbe di cancellare modifiche di un altro dispositivo
    let cloud;
    try {
        const snap = await getDocFromServer(rif);
        cloud = snap.exists() ? snap.data() : null;
    } catch (_) {
        throw new Error('Serve la connessione per modificare il calendario. Riprova.');
    }
    if (!cloud || cloud.deleted) throw new Error('Apri prima il Calendario e configuralo.');
    const locale = JSON.parse(localStorage.getItem('myTurniApp') || 'null');
    // vale la versione più recente, come all'apertura del calendario
    const usaLocale = locale && Object.keys(locale).length > 2 && Number(locale.lastUpdate) > Number(cloud.lastUpdate || 0);
    const stato = { ...(locale || {}), ...(usaLocale ? locale : cloud) };

    const giorni = azione.date.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !(escludiRiposi && eRiposo(stato, d)));
    const cambiati = new Set(), giorniCambiati = new Set();
    for (const { campo, valore, aggiungi, solo } of azione.operazioni) {
        if (!CAMPI.includes(campo)) continue;
        const mappa = { ...(stato[campo] || {}) };
        for (const d of giorni) {
            const prima = JSON.stringify(mappa[d] ?? null);
            if (valore === null) {
                if (!solo || String(mappa[d] || '').toUpperCase() === solo) delete mappa[d];
            } else {
                mappa[d] = campo === 'note' && aggiungi && mappa[d] ? `${mappa[d]}\n${valore}` : valore;
            }
            if (JSON.stringify(mappa[d] ?? null) !== prima) { giorniCambiati.add(d); cambiati.add(campo); }
        }
        stato[campo] = mappa;
    }
    if (!giorniCambiati.size) return { giorni: 0 };

    stato.lastUpdate = Date.now();
    const pid = stato.profiloAttivoId;
    if (pid && stato.profiliSalvati?.[pid]) {
        const profilo = { ...stato.profiliSalvati[pid] };
        for (const c of CAMPI) if (cambiati.has(c)) profilo[c] = stato[c];
        stato.profiliSalvati = { ...stato.profiliSalvati, [pid]: profilo };
    }

    const { dbCache, rotCache, dispCache, ...completo } = stato;
    localStorage.setItem('myTurniApp', JSON.stringify(completo));
    // al cloud vanno solo le parti toccate (o tutto, se il telefono aveva modifiche non ancora inviate)
    const chiavi = usaLocale ? Object.keys(completo) : [...cambiati, 'lastUpdate', ...(completo.profiliSalvati ? ['profiliSalvati'] : [])];
    const dati = Object.fromEntries(chiavi.filter((k) => !k.startsWith('buoni_') && completo[k] !== undefined).map((k) => [k, completo[k]]));

    if (window.URL_BACKEND && window.ottieniTokenServer) {
        window.ottieniTokenServer().then((token) => fetch(`${window.URL_BACKEND}/api/dati/calendario`, {
            method: 'PUT', keepalive: true,
            headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
            body: JSON.stringify(dati),
        })).catch((e) => console.error('Calendario, copia sul server:', e));
    }
    const scrittura = setDoc(rif, dati, { mergeFields: Object.keys(dati) }).then(() => true);
    const confermato = await Promise.race([scrittura, new Promise((ok) => setTimeout(() => ok(false), 6000))]);
    return { giorni: giorniCambiati.size, confermato };
}
