// ==========================================================================================
// VARIANTI (backend): condivisione dei turni tra colleghi, tutto sul server (senza Firebase lato app).
// Si aggancia a server.js con una riga:   require('./varianti_server')(app);
// Usa i dati copiati da Firestore con dati.js (tabella fs_documenti): utenti e calendario.
// Lo stato di condivisione (accettata, revoche, blocco) vive in una tabella propria, varianti_stato: cosi' una nuova
// importazione di "utenti" da Firestore non lo sovrascrive. Alla prima partenza la tabella si riempie da sola con i campi
// condivisioneVarianti, revocheCondivisione e bannatoVarianti che gli utenti avevano su Firestore.
//
// Rotte (login Firebase, tutte per l'utente che le chiama):
//   GET  /api/varianti/stato        {condivisione, bannato, calendarioOk}
//   POST /api/varianti/attiva       accetta di condividere i propri turni (non se bloccato)
//   POST /api/varianti/annulla      annulla la condivisione; alla seconda revoca l'accesso viene bloccato
//   GET  /api/varianti/giorno?data=YYYY-MM-DD   colleghi che condividono, con i dati del calendario utili a calcolare il turno
//                                               di quel giorno (solo per chi condivide a sua volta)
// Rotte solo per l'admin (varianti_admin.js):
//   GET  /api/varianti/gestione/giorno?data=YYYY-MM-DD   tutti i calendari (anche di chi non condivide) con il turno del giorno
//   GET  /api/varianti/gestione/revoche                  utenti con revoche o bloccati
//   POST /api/varianti/gestione/:uid/sblocca             azzera le revoche e toglie il blocco
// ==========================================================================================
const express = require('express');
const db = require('./db');
const { autenticato, soloAdmin } = require('./auth_firebase');
const { leggiDocumento } = require('./dati');

db.exec(`
CREATE TABLE IF NOT EXISTS varianti_stato (
    uid TEXT PRIMARY KEY,
    condivisione INTEGER NOT NULL DEFAULT 0,
    revoche INTEGER NOT NULL DEFAULT 0,
    bannato INTEGER NOT NULL DEFAULT 0,
    aggiornato INTEGER NOT NULL
);
`);

// Riempimento iniziale dai profili copiati da Firestore (non tocca chi ha gia' una riga)
function importaStatoDaProfili() {
    return db.prepare(`
        INSERT OR IGNORE INTO varianti_stato (uid, condivisione, revoche, bannato, aggiornato)
        SELECT id,
               COALESCE(json_extract(dati, '$.condivisioneVarianti'), 0) = 1,
               COALESCE(json_extract(dati, '$.revocheCondivisione'), 0),
               COALESCE(json_extract(dati, '$.bannatoVarianti'), 0) = 1,
               ?
        FROM fs_documenti
        WHERE collezione = 'utenti'
          AND (json_extract(dati, '$.condivisioneVarianti') = 1
               OR json_extract(dati, '$.bannatoVarianti') = 1
               OR COALESCE(json_extract(dati, '$.revocheCondivisione'), 0) > 0)
    `).run(Date.now()).changes;
}
// Utenti non ancora migrati: revoche e blocco potevano stare nel calendario (condivisione no: la decideva il profilo)
function importaBlocchiDaCalendari() {
    return db.prepare(`
        INSERT OR IGNORE INTO varianti_stato (uid, condivisione, revoche, bannato, aggiornato)
        SELECT id, 0, COALESCE(json_extract(dati, '$.revocheCondivisione'), 0), COALESCE(json_extract(dati, '$.bannatoVarianti'), 0) = 1, ?
        FROM fs_documenti
        WHERE collezione = 'calendario'
          AND (json_extract(dati, '$.bannatoVarianti') = 1 OR COALESCE(json_extract(dati, '$.revocheCondivisione'), 0) > 0)
    `).run(Date.now()).changes;
}
try {
    const n = importaStatoDaProfili() + importaBlocchiDaCalendari();
    if (n) console.log(`👥 Varianti: stato di condivisione copiato dai profili (${n} utenti)`);
} catch (err) { console.error('❌ Varianti: copia dello stato dai profili non riuscita:', err.message); }

const leggiStato = (uid) => db.prepare('SELECT condivisione, revoche, bannato FROM varianti_stato WHERE uid = ?').get(uid);
// Chi non ha ancora una riga si legge una volta dal profilo (es. utente importato dopo la prima partenza), altrimenti e' "non ha mai deciso"
function statoDi(uid) {
    const r = leggiStato(uid);
    if (r) return { condivisione: !!r.condivisione, revoche: r.revoche, bannato: !!r.bannato };
    const p = leggiDocumento('utenti', uid) || {};
    const s = { condivisione: p.condivisioneVarianti === true, revoche: Number(p.revocheCondivisione) || 0, bannato: p.bannatoVarianti === true };
    if (s.condivisione || s.bannato || s.revoche) scriviStato(uid, s);
    return s;
}
function scriviStato(uid, s) {
    db.prepare(`INSERT INTO varianti_stato (uid, condivisione, revoche, bannato, aggiornato) VALUES (?, ?, ?, ?, ?)
                ON CONFLICT (uid) DO UPDATE SET condivisione = excluded.condivisione, revoche = excluded.revoche,
                                                bannato = excluded.bannato, aggiornato = excluded.aggiornato`)
        .run(uid, s.condivisione ? 1 : 0, s.revoche, s.bannato ? 1 : 0, Date.now());
}

// Dal calendario di un altro utente non escono mai dati personali: vanno solo quelli che servono a calcolare i turni
// (stesso elenco di rotazioni_server.js; le variazioni non escono mai in blocco: se ne manda solo una, quella del giorno scelto)
const ESCLUSI_ESATTI = new Set(['variazioni', 'note', 'colori', 'nebbia', 'straordinario', 'sospesoRiposo', 'buonoPasto', 'permessoSP', 'ferie',
    'coloriRotazione', 'backupAuto', 'profiliSalvati', 'nome', 'cognome', 'telefono', 'email', 'matricola', 'soprannome', 'progressivo', 'mansione']);
const ESCLUSI_SCHEMA = /^(last_|ultimo_|buoni_|fcm|notifiche|preferenze|device|condivisioni|abilitato_|stato_richiesta|rotazione_richiesta|permessi_)|(_access|_default)$/;
function cfgPubblico(calendario) {
    const out = {};
    for (const [k, v] of Object.entries(calendario)) if (!ESCLUSI_ESATTI.has(k) && !ESCLUSI_SCHEMA.test(k)) out[k] = v;
    return out;
}

// Calendario "impostato": rotazione scelta e un punto di partenza del riposo (o i segmenti del sistema nuovo).
// Senza questi dati il turno non si puo' calcolare: chi non li ha non puo' usare le varianti e non compare nelle liste dei colleghi.
function calendarioConfigurato(cal) {
    if (!cal || cal.deleted === true) return false;
    if (typeof cal.depositoAttivo !== 'string' || !cal.depositoAttivo) return false;
    const seg = cal.segmenti;
    const conSegmenti = Array.isArray(seg) ? seg.length > 0 : !!seg && typeof seg === 'object' && Object.keys(seg).length > 0;
    return !!cal.riposoStart || conSegmenti;
}

// Limite semplice di richieste per utente
const finestre = new Map();
function limita(uid, chiave, max, ms) {
    const k = uid + ':' + chiave, ora = Date.now();
    const lista = (finestre.get(k) || []).filter((t) => ora - t < ms);
    if (lista.length >= max) { finestre.set(k, lista); return false; }
    lista.push(ora); finestre.set(k, lista);
    return true;
}
setInterval(() => { const ora = Date.now(); for (const [k, l] of finestre) if (!l.some((t) => ora - t < 3600 * 1000)) finestre.delete(k); }, 3600 * 1000).unref();

const DATA_VALIDA = /^\d{4}-\d{2}-\d{2}$/;

module.exports = (app) => {
    const router = express.Router();

    router.get('/stato', autenticato, (req, res) => {
        const s = statoDi(req.utente.uid);
        const calendarioOk = calendarioConfigurato(leggiDocumento('calendario', req.utente.uid));
        res.json({ condivisione: s.condivisione && !s.bannato, bannato: s.bannato, calendarioOk });
    });

    router.post('/attiva', autenticato, (req, res) => {
        const uid = req.utente.uid;
        if (!limita(uid, 'stato', 20, 60 * 1000)) return res.status(429).json({ errore: 'Troppe richieste' });
        db.transaction(() => {
            const s = statoDi(uid);
            if (s.bannato) return res.status(403).json({ errore: 'Accesso bloccato' });
            if (!calendarioConfigurato(leggiDocumento('calendario', uid))) return res.status(403).json({ errore: 'Imposta prima la rotazione nel calendario' });
            scriviStato(uid, { ...s, condivisione: true });
            res.json({ ok: true });
        })();
    });

    router.post('/annulla', autenticato, (req, res) => {
        const uid = req.utente.uid;
        if (!limita(uid, 'stato', 20, 60 * 1000)) return res.status(429).json({ errore: 'Troppe richieste' });
        db.transaction(() => {
            const s = statoDi(uid);
            if (s.bannato || !s.condivisione) return res.json({ ok: true, bannato: s.bannato });   // niente da annullare: non conta come revoca
            const revoche = s.revoche + 1;
            const bannato = revoche >= 2;
            scriviStato(uid, { condivisione: false, revoche, bannato });
            console.log(`👥 Varianti: ${req.utente.email} ha annullato la condivisione (revoca ${revoche}${bannato ? ', accesso bloccato' : ''})`);
            res.json({ ok: true, bannato });
        })();
    });

    // Colleghi che condividono, con il calendario "pubblico" e l'eventuale variazione di quel solo giorno
    router.get('/giorno', autenticato, (req, res) => {
        const uid = req.utente.uid;
        const data = String(req.query.data || '');
        if (!DATA_VALIDA.test(data)) return res.status(400).json({ errore: 'Data non valida' });
        if (!limita(uid, 'giorno', 60, 60 * 1000)) return res.status(429).json({ errore: 'Troppe richieste' });
        const mio = statoDi(uid);
        if (mio.bannato || !mio.condivisione) return res.status(403).json({ errore: 'Per vedere i turni dei colleghi devi condividere i tuoi' });
        if (!calendarioConfigurato(leggiDocumento('calendario', uid))) return res.status(403).json({ errore: 'Imposta prima la rotazione nel calendario' });

        const utenti = [];
        for (const r of db.prepare('SELECT uid FROM varianti_stato WHERE condivisione = 1 AND bannato = 0').all()) {
            const profilo = leggiDocumento('utenti', r.uid) || {};
            if (!profilo.cognome) continue;
            const cal = leggiDocumento('calendario', r.uid) || {};
            if (!calendarioConfigurato(cal)) continue;   // senza calendario impostato il turno sarebbe N/D: non si mostra
            const v = cal.variazioni && cal.variazioni[data];
            utenti.push({
                uid: r.uid,
                nome: profilo.nome || '',
                cognome: profilo.cognome,
                progressivo: profilo.progressivo || '',
                matricola: profilo.matricola || '',
                mansione: profilo.mansione || '',
                calendario: cfgPubblico(cal),
                variazione: v === undefined || v === null || v === '' ? null : String(v),
            });
        }
        res.json({ utenti });
    });

    // ---------- Solo admin ----------
    // Tutti i calendari esistenti (non eliminati), con i nomi dal profilo o, se manca, da quelli pubblici del calendario
    router.get('/gestione/giorno', autenticato, soloAdmin, (req, res) => {
        const data = String(req.query.data || '');
        if (!DATA_VALIDA.test(data)) return res.status(400).json({ errore: 'Data non valida' });
        const utenti = [];
        for (const r of db.prepare("SELECT id FROM fs_documenti WHERE collezione = 'calendario'").all()) {
            const cal = leggiDocumento('calendario', r.id) || {};
            if (cal.deleted === true) continue;
            const profilo = leggiDocumento('utenti', r.id) || {};
            const v = cal.variazioni && cal.variazioni[data];
            utenti.push({
                uid: r.id,
                nome: profilo.nome || cal.nomePubblico || 'Utente',
                cognome: profilo.cognome || cal.cognomePubblico || `(${r.id.substring(0, 4)}) Sconosciuto`,
                progressivo: profilo.progressivo || cal.omonimiaPubblico || '',
                matricola: profilo.matricola || cal.matricolaPubblico || 'N/D',
                mansione: profilo.mansione || '',
                calendario: cfgPubblico(cal),
                variazione: v === undefined || v === null || v === '' ? null : String(v),
            });
        }
        res.json({ utenti });
    });

    router.get('/gestione/revoche', autenticato, soloAdmin, (req, res) => {
        const utenti = db.prepare('SELECT uid, revoche, bannato FROM varianti_stato WHERE revoche > 0 OR bannato = 1').all().map((r) => {
            const profilo = leggiDocumento('utenti', r.uid) || {};
            const cal = leggiDocumento('calendario', r.uid) || {};
            return {
                uid: r.uid,
                nome: profilo.nome || cal.nomePubblico || 'Utente',
                cognome: profilo.cognome || cal.nomePubblico || 'Sconosciuto',
                matricola: profilo.matricola || cal.matricolaPubblico || 'N/D',
                revoche: r.revoche,
                bannato: !!r.bannato,
            };
        });
        res.json({ utenti });
    });

    router.post('/gestione/:uid/sblocca', autenticato, soloAdmin, (req, res) => {
        const uid = String(req.params.uid);
        const s = leggiStato(uid);
        if (s) scriviStato(uid, { condivisione: !!s.condivisione, revoche: 0, bannato: false });
        console.log(`👥 Varianti: ${req.utente.email} ha sbloccato ${uid}`);
        res.json({ ok: true });
    });

    app.use('/api/varianti', router);
};
