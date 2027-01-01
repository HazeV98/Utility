import { collection, getDocs, addDoc, doc, updateDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// ==========================================================================================
// MODULO LINK (unione di ui_link.js + link.js)
// - initUILink(): inietta l'HTML/CSS delle modali
// - avviaMotoreLink(db, auth): logica (funzioni esposte su window)
// ==========================================================================================

// ==========================================
// PARTE UI (ex ui_link.js)
// ==========================================
export function initUILink() {
    if (document.getElementById('modal-link-main')) return;

    const uiHTML = `
    <!-- MODALE LINK PRINCIPALE -->
    <div id="modal-link-main" class="modal-overlay" onclick="window.chiudiSuSfondo(event, 'modal-link-main')">
        <div class="modal-content" style="max-width: 440px; height: 85vh; display: flex; flex-direction: column; padding: 20px; position: relative;">
            <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 20px; top: 20px; font-size: 24px; cursor: pointer; color: var(--text-muted); transition: 0.2s;" onmouseover="this.style.color='var(--danger)'" onmouseout="this.style.color='var(--text-muted)'" onclick="window.chiudiModal('modal-link-main')"></i>
            
            <h3 style="margin-top: 0; margin-bottom: 15px; color: var(--primary); font-weight: 800; border-bottom: 1px solid var(--border-color); padding-bottom: 15px; display:flex; align-items:center; justify-content: space-between;">
                <div style="display:flex; align-items:center; gap:10px;"><i class="fa-solid fa-link"></i> Link Utili</div>
                <button id="btn-add-link" style="display:none; background: var(--success); color: white; border: none; border-radius: 8px; width: 34px; height: 34px; cursor: pointer; margin-right: 30px; align-items:center; justify-content:center; box-shadow: var(--shadow-sm); transition: 0.2s;" onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'" onclick="window.apriFormNuovoLink()"><i class="fa-solid fa-plus"></i></button>
            </h3>

            <!-- BARRA DI RICERCA -->
            <div style="margin-bottom: 15px; position: relative;">
                <i class="fa-solid fa-magnifying-glass" style="position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: var(--text-muted);"></i>
                <input type="text" id="ricerca-link" placeholder="Cerca nome o URL..." style="width: 100%; padding: 12px 12px 12px 40px; border: 2px solid var(--border-color); border-radius: 8px; background: var(--surface-hover); color: var(--text-main); box-sizing: border-box; font-family: inherit; font-size: 14px; transition: 0.2s; outline: none;" onfocus="this.style.borderColor='var(--primary)'" onblur="this.style.borderColor='var(--border-color)'">
            </div>

            <div id="link-content-area" style="flex: 1; min-height: 0; overflow-y: auto; padding-right: 5px; display: flex; flex-direction: column; gap: 14px;">
            </div>
        </div>
    </div>

    <!-- MODALE SCHEDA DETTAGLIO LINK -->
    <div id="modal-scheda-link" class="modal-overlay" style="z-index: 9000; display: none;" onclick="window.chiudiSuSfondo(event, 'modal-scheda-link')">
        <div class="modal-content" style="max-width: 340px; padding: 24px; display: flex; flex-direction: column; gap: 20px; position: relative;">
            <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 16px; top: 16px; font-size: 20px; cursor: pointer; color: var(--text-muted);" onclick="window.chiudiModal('modal-scheda-link')"></i>

            <div style="display: flex; flex-direction: column; align-items: center; text-align: center; gap: 12px; margin-top: 10px;">
                <div id="scheda-link-icona" style="display: flex; align-items: center; justify-content: center; width: 64px; height: 64px; background: var(--surface-hover); border-radius: 16px; box-shadow: var(--shadow-sm);"></div>
                <h3 id="scheda-link-nome" style="margin: 0; color: var(--text-main); font-size: 20px; font-weight: 800; word-break: break-word;"></h3>
            </div>

            <div style="background: var(--surface-hover); padding: 12px; border-radius: 8px; border: 1px solid var(--border-color); max-height: 90px; overflow-y: auto;">
                <div style="font-size: 11px; font-weight: 700; color: var(--text-muted); margin-bottom: 4px;"><i class="fa-solid fa-globe"></i> INDIRIZZO WEB</div>
                <div id="scheda-link-url" style="font-size: 13px; color: var(--text-main); word-break: break-all; font-family: monospace;"></div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                <a id="btn-scheda-apri" class="btn-modal" style="background: var(--primary); color: white; margin: 0; padding: 12px; text-decoration: none; display: flex; justify-content: center; align-items: center; gap: 8px;" target="_blank"><i class="fa-solid fa-arrow-up-right-from-square"></i> Apri</a>
                <button id="btn-scheda-copia" class="btn-modal" style="background: var(--surface); color: var(--text-main); border: 1px solid var(--border-color); margin: 0; padding: 12px; display: flex; justify-content: center; align-items: center; gap: 8px;"><i class="fa-regular fa-copy"></i> Copia</button>
                <button id="btn-scheda-qr" class="btn-modal" style="background: var(--surface); color: var(--text-main); border: 1px solid var(--border-color); margin: 0; padding: 12px; display: flex; justify-content: center; align-items: center; gap: 8px; grid-column: span 2;"><i class="fa-solid fa-qrcode"></i> Mostra QR Code</button>
                
                <!-- Tasto Modifica Admin -->
                <button id="btn-scheda-modifica" class="btn-modal" style="background: transparent; color: var(--primary); border: 1px dashed var(--primary); margin: 0; margin-top: 5px; padding: 12px; display: none; justify-content: center; align-items: center; gap: 8px; grid-column: span 2;"><i class="fa-solid fa-pen"></i> Modifica Link (Admin)</button>
            </div>
        </div>
    </div>

    <!-- MODALE AGGIUNGI/MODIFICA LINK (SOLO ADMIN) -->
    <div id="modal-aggiungi-link" class="modal-overlay" style="z-index: 9500;" onclick="window.chiudiSuSfondo(event, 'modal-aggiungi-link')">
        <div class="modal-content" style="max-width: 360px;">
            <h3 id="titolo-modal-link" style="margin-top: 0; color: var(--primary); border-bottom: 1px solid var(--border-color); padding-bottom: 15px;"><i class="fa-solid fa-plus"></i> Nuovo Link</h3>
            
            <input type="hidden" id="edit-link-id" value="">
            
            <label style="font-size:12px; color:var(--text-muted); font-weight:700; display:block; margin-bottom:6px;">NOME / DESCRIZIONE *</label>
            <input type="text" id="nuovo-link-nome" class="input-field" placeholder="Es. Portale Dipendenti">
            
            <label style="font-size:12px; color:var(--text-muted); font-weight:700; display:block; margin-bottom:6px; margin-top:10px;">CATEGORIA *</label>
            <select id="nuovo-link-categoria-select" class="input-field" style="cursor: pointer;" onchange="window.toggleNuovaCategoriaLink(this.value)">
                <!-- Opzioni popolate via JS -->
            </select>
            <input type="text" id="nuovo-link-categoria-nuova" class="input-field" placeholder="Nome nuova categoria..." style="display:none; margin-top:5px;">
            
            <label style="font-size:12px; color:var(--text-main); font-weight:700; display:block; margin-bottom:6px; margin-top:10px;">URL (Indirizzo Web) *</label>
            <input type="url" id="nuovo-link-url" class="input-field" placeholder="Es. https://www.azienda.it">
            
            <div style="display:flex; gap:10px; margin-top:20px;">
                <button class="btn-modal" style="background:var(--success); color:white; flex:1; margin-top:0; padding:10px;" onclick="window.salvaNuovoLink()"><i class="fa-solid fa-check"></i> Salva</button>
                <button id="btn-elimina-link" class="btn-modal" style="background:var(--danger); color:white; flex:1; margin-top:0; display:none; padding:10px;" onclick="window.eliminaLink()"><i class="fa-solid fa-trash"></i> Elimina</button>
                <button class="btn-modal" style="background:transparent; color:var(--text-muted); border:2px solid var(--border-color); flex:1; margin-top:0; padding:10px;" onclick="window.chiudiModal('modal-aggiungi-link')">Annulla</button>
            </div>
        </div>
    </div>

    <!-- MODALE QR CODE -->
    <div id="modal-qr-main" class="modal-overlay" onclick="window.chiudiSuSfondo(event, 'modal-qr-main')" style="display: none; z-index: 10000;">
        <div class="modal-content" style="max-width: 320px; padding: 20px; text-align: center; display: flex; flex-direction: column; align-items: center;">
            <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 20px; top: 20px; font-size: 24px; cursor: pointer; color: var(--text-muted); transition: 0.2s;" onmouseover="this.style.color='var(--danger)'" onmouseout="this.style.color='var(--text-muted)'" onclick="window.chiudiModal('modal-qr-main')"></i>
            <h3 style="margin-top: 0; color: var(--primary); font-weight: 800; border-bottom: 1px solid var(--border-color); padding-bottom: 15px; width: 100%; display: flex; align-items: center; justify-content: center; gap: 10px;">
                <i class="fa-solid fa-qrcode"></i> QR Code
            </h3>
            <img id="qr-code-img" src="" alt="QR Code Link" style="width: 200px; height: 200px; margin-top: 15px; border-radius: 8px; border: 1px solid var(--border-color); padding: 10px; background: white;">
        </div>
    </div>
    `;
    document.body.insertAdjacentHTML('beforeend', uiHTML);
}

// ==========================================
// PARTE LOGICA (ex link.js)
// ==========================================
let datiLinkCache = null; 
let firestoreDB = null;
let isAdminSession = false;
const MIO_ID_ADMIN = "xm1LR5TeiKgBfuo0Htt6q3G1LdU2";

// ==========================================
// COPIA SUL SERVER (in background: non blocca il salvataggio su Firebase)
// ==========================================
async function salvaSulServer(metodo, id, dati) {
    try {
        if (!window.ottieniTokenServer || !window.URL_BACKEND) throw new Error("collegamento al server non disponibile");
        const token = await window.ottieniTokenServer();
        const res = await fetch(`${window.URL_BACKEND}/api/dati/link/${encodeURIComponent(id)}`, {
            method: metodo,
            headers: { 'Authorization': 'Bearer ' + token, ...(dati ? { 'Content-Type': 'application/json' } : {}) },
            body: dati ? JSON.stringify(dati) : undefined
        });
        if (!res.ok) throw new Error('errore ' + res.status);
    } catch (e) {
        console.error("Copia link sul server non riuscita:", e);
        alert("Salvato su Firebase, ma non sul server (" + e.message + ").\nPer riallineare usa Admin > Dati sul Server > Copia Dati sul Server.");
    }
}

export async function avviaMotoreLink(db, auth) {
    firestoreDB = db; 
    
    const area = document.getElementById('link-content-area');
    if (!area) return;

    const btnAdd = document.getElementById('btn-add-link');
    if (btnAdd) {
        if (auth && auth.currentUser && auth.currentUser.uid === MIO_ID_ADMIN) {
            isAdminSession = true;
            btnAdd.style.display = 'flex';
        } else {
            isAdminSession = false;
            btnAdd.style.display = 'none';
        }
    }

    area.innerHTML = `<div class="status-message"><i class="fa-solid fa-circle-notch fa-spin" style="font-size:24px; color:var(--primary);"></i> Caricamento link...</div>`;

    await caricaLinkDaFirebase();
}

async function caricaLinkDaFirebase() {
    const area = document.getElementById('link-content-area');
    
    try {
        const querySnapshot = await getDocs(collection(firestoreDB, "link"));
        const tempMap = {};
        
        querySnapshot.forEach((documento) => {
            const data = documento.data();
            const cat = data.categoria || "Generale";
            if (!tempMap[cat]) tempMap[cat] = [];
            tempMap[cat].push({ id: documento.id, ...data });
        });

        datiLinkCache = {
            link: Object.keys(tempMap).sort().map(cat => ({
                categoria: cat,
                elementi: tempMap[cat].sort((a,b) => a.nome.localeCompare(b.nome))
            }))
        };
        
        const searchInput = document.getElementById('ricerca-link');
        if (searchInput) {
            searchInput.value = ""; 
            searchInput.oninput = (e) => {
                renderizzaLink(e.target.value);
            };
        }

        renderizzaLink("");

    } catch (error) {
        console.error("Errore Firebase link:", error);
        area.innerHTML = `<div class="status-message" style="color:var(--danger); border-color:var(--danger-border); background:var(--danger-light);"><i class="fa-solid fa-triangle-exclamation" style="font-size:24px;"></i> Errore caricamento dal database.</div>`;
    }
}

function renderizzaLink(filtroTestuale) {
    const area = document.getElementById('link-content-area');
    if (!area || !datiLinkCache) return;

    area.innerHTML = "";

    if (!datiLinkCache.link || datiLinkCache.link.length === 0) {
        area.innerHTML = `<div class="status-message"><i class="fa-regular fa-folder-open" style="font-size:24px;"></i> Nessun link presente.</div>`;
        return;
    }

    const termineRicerca = filtroTestuale.toLowerCase().trim();
    let linkTrovati = 0;

    datiLinkCache.link.forEach(categoriaObj => {
        const elementiFiltrati = categoriaObj.elementi.filter(l => {
            if (!termineRicerca) return true;
            const matchNome = (l.nome || "").toLowerCase().includes(termineRicerca);
            const matchUrl = (l.url || "").toLowerCase().includes(termineRicerca);
            return matchNome || matchUrl;
        });

        if (elementiFiltrati.length === 0) return; 
        linkTrovati += elementiFiltrati.length;

        // Blocco Categoria Collassabile
        const block = document.createElement('div');
        block.className = "category-block";
        block.style.flexShrink = "0"; 
        block.style.background = "var(--surface)";
        block.style.border = "1px solid var(--border-color)";
        block.style.borderRadius = "var(--radius-md)";
        block.style.overflow = "hidden";
        block.style.boxShadow = "var(--shadow-sm)";

        const titolo = document.createElement('div');
        titolo.className = "category-title";
        titolo.style.margin = "0";
        titolo.style.padding = "14px 16px";
        titolo.style.cursor = "pointer";
        titolo.style.background = "var(--surface-hover)";
        titolo.style.justifyContent = "space-between";
        titolo.style.userSelect = "none";
        
        const isOpenDefault = termineRicerca !== "";
        
        titolo.innerHTML = `
            <div style="display:flex; align-items:center; gap:10px;">
                <i class="fa-solid fa-bookmark" style="color:var(--primary); font-size:16px;"></i>
                <span style="font-size:14px; color:var(--text-main); font-weight:700;">${categoriaObj.categoria}</span>
            </div>
            <i class="fa-solid ${isOpenDefault ? 'fa-chevron-down' : 'fa-chevron-right'} chevron-icon" style="color:var(--text-muted); transition: transform 0.2s;"></i>
        `;
        
        const elementsContainer = document.createElement('div');
        elementsContainer.style.display = isOpenDefault ? "flex" : "none";
        elementsContainer.style.flexDirection = "column";
        
        titolo.onclick = () => {
            const isClosed = elementsContainer.style.display === "none";
            elementsContainer.style.display = isClosed ? "flex" : "none";
            const icon = titolo.querySelector('.chevron-icon');
            if (icon) {
                icon.className = isClosed ? "fa-solid fa-chevron-down chevron-icon" : "fa-solid fa-chevron-right chevron-icon";
            }
            titolo.style.borderBottom = isClosed ? "1px solid var(--border-color)" : "none";
        };

        if(isOpenDefault) titolo.style.borderBottom = "1px solid var(--border-color)";
        block.appendChild(titolo);

        elementiFiltrati.forEach((l, index) => {
            
            const row = document.createElement('div');
            row.style.display = "flex";
            row.style.alignItems = "center";
            row.style.gap = "14px";
            row.style.padding = "12px 16px";
            row.style.cursor = "pointer";
            row.style.transition = "background 0.2s";
            row.style.borderBottom = (index < elementiFiltrati.length - 1) ? "1px solid var(--border-color)" : "none";
            row.onmouseover = () => row.style.background = "var(--surface-hover)";
            row.onmouseout = () => row.style.background = "transparent";

            let urlClean = l.url;
            if (!urlClean.startsWith('http')) urlClean = 'https://' + urlClean;
            
            // NUOVO MOTORE: API Favicon V2 (legge l'intero URL e fornisce fallback grafici)
            let faviconHtml = `<img src="https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(urlClean)}&size=64" style="width:24px; height:24px; border-radius:6px; background:white;">`;

            row.innerHTML = `
                <div style="display:flex; align-items:center; justify-content:center; width:32px; height:32px; background:var(--surface); border-radius:8px; box-shadow:var(--shadow-sm); border:1px solid var(--border-color);">
                    ${faviconHtml}
                </div>
                <div style="font-weight:700; font-size:14px; color:var(--text-main); flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${l.nome}</div>
                <i class="fa-solid fa-chevron-right" style="color:var(--text-muted); font-size:12px; opacity:0.5;"></i>
            `;

            row.onclick = () => window.apriSchedaLink(l.id, l.nome, categoriaObj.categoria, urlClean);
            
            elementsContainer.appendChild(row);
        });

        block.appendChild(elementsContainer);
        area.appendChild(block);
    });

    if (linkTrovati === 0) {
        area.innerHTML = `<div class="status-message" style="text-align:center; padding:20px; color:var(--text-muted);">Nessun risultato per "<b>${filtroTestuale}</b>"</div>`;
    }
}

// ============================================================================
// LOGICA SCHEDA LINK E FUNZIONI GLOBALI ESISTENTI
// ============================================================================

window.apriSchedaLink = (id, nome, categoria, url) => {
    
    // NUOVO MOTORE: Icona grande per la scheda modale
    let faviconHtml = `<img src="https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(url)}&size=128" style="width:40px; height:40px; border-radius:8px; background:white;">`;

    document.getElementById('scheda-link-icona').innerHTML = faviconHtml;
    document.getElementById('scheda-link-nome').textContent = nome;
    document.getElementById('scheda-link-url').textContent = url;

    // Assegna il link al bottone "Apri"
    document.getElementById('btn-scheda-apri').href = url;

    // Gestione Copia
    const btnCopia = document.getElementById('btn-scheda-copia');
    btnCopia.onclick = (e) => { 
        e.preventDefault(); 
        window.copiaTestoPulsante(url, btnCopia, "<i class='fa-regular fa-copy'></i> Copia"); 
    };

    // Gestione QR
    document.getElementById('btn-scheda-qr').onclick = () => window.mostraQR(url);

    // Gestione Edit per Admin
    const btnModifica = document.getElementById('btn-scheda-modifica');
    if (isAdminSession) {
        btnModifica.style.display = "flex";
        btnModifica.onclick = () => {
            window.chiudiModal('modal-scheda-link');
            window.apriFormModificaLink(id, nome, categoria, url);
        };
    } else {
        btnModifica.style.display = "none";
    }

    window.apriModal('modal-scheda-link');
};

// Funzione helper per il tasto copia della scheda
window.copiaTestoPulsante = (testo, btn, htmlOriginale) => {
    navigator.clipboard.writeText(testo).then(() => {
        btn.innerHTML = "<i class='fa-solid fa-check'></i> Copiato!"; 
        btn.style.color = "white";
        btn.style.backgroundColor = "var(--success)";
        btn.style.borderColor = "var(--success)";
        
        setTimeout(() => { 
            btn.innerHTML = htmlOriginale; 
            btn.style.color = ""; 
            btn.style.backgroundColor = "";
            btn.style.borderColor = "";
        }, 1500);
    });
};

window.mostraQR = (url) => {
    const qrImg = document.getElementById('qr-code-img');
    const modalQR = document.getElementById('modal-qr-main');
    
    if (qrImg && modalQR) {
        qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(url)}`;
        
        if (typeof window.apriModal === 'function') {
            window.apriModal('modal-qr-main');
        } else {
            modalQR.style.display = 'flex';
        }
    }
};

// ============================================================================
// FUNZIONI FORM ADMIN (AGGIUNGI, MODIFICA, ELIMINA)
// ============================================================================
window.apriFormNuovoLink = () => {
    document.getElementById('titolo-modal-link').innerHTML = '<i class="fa-solid fa-plus"></i> Nuovo Link';
    
    const select = document.getElementById('nuovo-link-categoria-select');
    select.innerHTML = '<option value="">-- Seleziona Categoria --</option>';
    if (datiLinkCache && datiLinkCache.link) {
        datiLinkCache.link.forEach(c => { select.innerHTML += `<option value="${c.categoria}">${c.categoria}</option>`; });
    }
    select.innerHTML += '<option value="_nuova_">+ Aggiungi Nuova Categoria...</option>';
    
    document.getElementById('edit-link-id').value = ""; 
    document.getElementById('nuovo-link-nome').value = "";
    document.getElementById('nuovo-link-url').value = "";
    document.getElementById('nuovo-link-categoria-nuova').value = "";
    document.getElementById('nuovo-link-categoria-nuova').style.display = "none";
    
    document.getElementById('btn-elimina-link').style.display = "none"; 
    
    window.apriModal('modal-aggiungi-link');
};

window.apriFormModificaLink = (id, nome, categoria, url) => {
    document.getElementById('titolo-modal-link').innerHTML = '<i class="fa-solid fa-pen"></i> Modifica Link';
    
    const select = document.getElementById('nuovo-link-categoria-select');
    select.innerHTML = '<option value="">-- Seleziona Categoria --</option>';
    if (datiLinkCache && datiLinkCache.link) {
        datiLinkCache.link.forEach(c => { select.innerHTML += `<option value="${c.categoria}">${c.categoria}</option>`; });
    }
    select.innerHTML += '<option value="_nuova_">+ Aggiungi Nuova Categoria...</option>';
    
    document.getElementById('edit-link-id').value = id;
    document.getElementById('nuovo-link-nome').value = nome;
    document.getElementById('nuovo-link-categoria-select').value = categoria;
    document.getElementById('nuovo-link-url').value = url;
    document.getElementById('nuovo-link-categoria-nuova').style.display = "none";
    
    document.getElementById('btn-elimina-link').style.display = "block"; 
    
    window.apriModal('modal-aggiungi-link');
};

window.toggleNuovaCategoriaLink = (val) => {
    const inputNuova = document.getElementById('nuovo-link-categoria-nuova');
    inputNuova.style.display = (val === '_nuova_') ? "block" : "none";
};

window.salvaNuovoLink = async () => {
    if (!firestoreDB) { alert("Errore database."); return; }
    
    const id = document.getElementById('edit-link-id').value;
    const nome = document.getElementById('nuovo-link-nome').value.trim();
    const selectCat = document.getElementById('nuovo-link-categoria-select').value;
    const catNuova = document.getElementById('nuovo-link-categoria-nuova').value.trim();
    const url = document.getElementById('nuovo-link-url').value.trim();
    
    if (!nome || !url || !selectCat) { alert("Compila tutti i campi obbligatori!"); return; }

    const categoriaFinale = (selectCat === '_nuova_') ? catNuova : selectCat;
    if (!categoriaFinale) { alert("Inserisci il nome della categoria!"); return; }
    
    const btnSalva = event.currentTarget;
    const originalText = btnSalva.innerHTML;
    btnSalva.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
    btnSalva.disabled = true;

    try {
        if (id) {
            await updateDoc(doc(firestoreDB, "link", id), {
                nome: nome,
                categoria: categoriaFinale,
                url: url
            });
            salvaSulServer('PUT', id, { nome, categoria: categoriaFinale, url });
        } else {
            const nuovo = await addDoc(collection(firestoreDB, "link"), {
                nome: nome,
                categoria: categoriaFinale,
                url: url
            });
            salvaSulServer('PUT', nuovo.id, { nome, categoria: categoriaFinale, url });
        }
        
        window.chiudiModal('modal-aggiungi-link');
        await caricaLinkDaFirebase(); 
        
    } catch (error) {
        console.error("Errore salvataggio:", error);
        alert("Errore nel salvataggio.");
    } finally {
        btnSalva.innerHTML = originalText;
        btnSalva.disabled = false;
    }
};

window.eliminaLink = async () => {
    const id = document.getElementById('edit-link-id').value;
    if (!id || !firestoreDB) return;
    
    if (!confirm("Sei sicuro di voler eliminare definitivamente questo link?")) return;
    
    const btn = document.getElementById('btn-elimina-link');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
    btn.disabled = true;

    try {
        await deleteDoc(doc(firestoreDB, "link", id));
        salvaSulServer('DELETE', id);
        window.chiudiModal('modal-aggiungi-link');
        await caricaLinkDaFirebase();
    } catch(e) {
        alert("Errore durante l'eliminazione.");
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
};
0
