// Converte i vecchi file rotazioni_YYYY-MM-DD.json (tutte le rotazioni in un file) nella nuova struttura:
//   rotazioni_turni/<rotazione>/<YYYY_MM_DD>.json   con   { rotazione, valida_dal, versione, turni }
// Un file per una rotazione viene creato solo quando il suo contenuto cambia rispetto alla data precedente
// (una rotazione invariata non genera un nuovo file e quindi non chiede nessun aggiornamento agli utenti).
// I file gia' presenti non vengono sovrascritti, a meno di --forza.
//
// Uso (dalla radice del repo):   node strumenti/migra_rotazioni.cjs [cartella_dei_vecchi_file] [--forza]
const fs = require('fs');
const path = require('path');
const { generaIndice } = require('./genera_indice_rotazioni.cjs');

const args = process.argv.slice(2);
const forza = args.includes('--forza');
const sorgente = args.find(a => !a.startsWith('--')) || '.';
const dest = path.join(sorgente, 'rotazioni_turni');

const vecchi = fs.readdirSync(sorgente)
    .map(f => ({ f, m: f.match(/^rotazioni_(\d{4}-\d{2}-\d{2})\.json$/) }))
    .filter(x => x.m)
    .map(x => ({ file: x.f, data: x.m[1] }))
    .sort((a, b) => a.data.localeCompare(b.data));

if (!vecchi.length) { console.error('Nessun file rotazioni_YYYY-MM-DD.json trovato in ' + path.resolve(sorgente)); process.exit(1); }

const ultimo = {};   // rotazione -> ultimo contenuto scritto
const versione = {}; // rotazione -> numero versione
let creati = 0, saltati = 0;

for (const { file, data } of vecchi) {
    const tutte = JSON.parse(fs.readFileSync(path.join(sorgente, file), 'utf8'));
    for (const key of Object.keys(tutte)) {
        const turni = tutte[key];
        if (ultimo[key] && JSON.stringify(ultimo[key]) === JSON.stringify(turni)) continue; // invariata
        ultimo[key] = turni;
        versione[key] = (versione[key] || 0) + 1;
        const cartella = path.join(dest, key);
        const nomeFile = path.join(cartella, data.replace(/-/g, '_') + '.json');
        if (fs.existsSync(nomeFile) && !forza) { saltati++; continue; }
        fs.mkdirSync(cartella, { recursive: true });
        fs.writeFileSync(nomeFile, JSON.stringify({ rotazione: key, valida_dal: data, versione: String(versione[key]), turni }, null, 2) + '\n');
        creati++;
    }
}
generaIndice(dest);
console.log(`file creati: ${creati}, gia' presenti (non toccati): ${saltati}. indice.json aggiornato.`);
