// Genera rotazioni_turni/indice.json leggendo la struttura delle cartelle:
//   rotazioni_turni/<rotazione>/<YYYY_MM_DD>.json
// Va rilanciato ogni volta che si aggiunge, si toglie o si rinomina un file di rotazione.
//
// Uso (dalla radice del repo):   node strumenti/genera_indice_rotazioni.cjs [cartella]
const fs = require('fs');
const path = require('path');

function generaIndice(cartella) {
    const rotazioni = {};
    for (const rot of fs.readdirSync(cartella, { withFileTypes: true })) {
        if (!rot.isDirectory()) continue;
        const date = fs.readdirSync(path.join(cartella, rot.name))
            .map(f => f.match(/^(\d{4})_(\d{2})_(\d{2})\.json$/))
            .filter(Boolean)
            .map(m => `${m[1]}-${m[2]}-${m[3]}`)
            .sort();
        if (date.length) rotazioni[rot.name] = date;
    }
    const indice = { generato: new Date().toISOString(), rotazioni };
    fs.writeFileSync(path.join(cartella, 'indice.json'), JSON.stringify(indice, null, 2) + '\n');
    return indice;
}

module.exports = { generaIndice };

if (require.main === module) {
    const cartella = process.argv[2] || 'rotazioni_turni';
    const indice = generaIndice(cartella);
    const nFile = Object.values(indice.rotazioni).reduce((n, l) => n + l.length, 0);
    console.log(`indice.json creato: ${Object.keys(indice.rotazioni).length} rotazioni, ${nFile} file`);
}
