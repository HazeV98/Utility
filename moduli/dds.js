import { doc, setDoc, collection } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// ==========================================================================================
// MODULO DDS (unione di ui_dds.js + dds.js)
// - initUIDDS(): inietta l'HTML/CSS delle modali
// - avviaMotoreDDS(db, auth): logica (funzioni esposte su window)
// ==========================================================================================

// ==========================================
// PARTE UI (ex ui_dds.js)
// ==========================================
export function initUIDDS() {
    if (document.getElementById('modal-dds-main')) return;

    // Iniezione librerie Flatpickr (se non già presenti da admin.html)
    if (!document.querySelector('link[href*="flatpickr"]')) {
        const flatCss = document.createElement('link');
        flatCss.rel = "stylesheet";
        flatCss.href = "https://cdn.jsdelivr.net/npm/flatpickr/dist/flatpickr.min.css";
        document.head.appendChild(flatCss);
    }
    if (!document.querySelector('script[src*="flatpickr"]')) {
        const flatJs = document.createElement('script');
        flatJs.src = "https://cdn.jsdelivr.net/npm/flatpickr";
        document.head.appendChild(flatJs);
        
        flatJs.onload = () => {
            const flatLang = document.createElement('script');
            flatLang.src = "https://npmcdn.com/flatpickr/dist/l10n/it.js";
            document.head.appendChild(flatLang);
        };
    }

    // Iniezione CSS specifico
    const style = document.createElement('style');
    style.innerHTML = `
        /* Rimosso il CSS che forzava lo schermo intero (wrapper e padding: 0) */

        /* CARD DDS */
        .dds-card { background: var(--surface); padding: 20px; border-radius: var(--radius-md); box-shadow: var(--shadow-sm); display: flex; flex-direction: column; gap: 12px; border-left: 6px solid var(--primary); transition: transform 0.2s, box-shadow 0.2s; flex-shrink: 0; }
        .dds-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
        .dds-title { font-weight: 700; font-size: 16px; color: var(--primary); display: flex; align-items: center; gap: 8px; line-height: 1.4; }
        .dds-date { font-size: 13px; color: var(--text-muted); display: flex; align-items: center; gap: 6px; font-weight: 500;}
        
        .dds-btn-group { display: flex; gap: 10px; margin-top: 5px; }
        .dds-btn-open { background-color: var(--primary); color: white; border: none; padding: 12px; border-radius: 10px; font-weight: 600; font-size: 14px; flex: 1; cursor: pointer; display: flex; justify-content: center; align-items: center; gap: 6px; transition: all 0.2s; }
        .dds-btn-open:active { transform: scale(0.97); }
        .dds-btn-delete { background-color: var(--surface); color: var(--danger); border: 1px solid var(--danger); padding: 12px; border-radius: 10px; font-weight: 600; font-size: 14px; cursor: pointer; display: flex; justify-content: center; align-items: center; gap: 6px; transition: all 0.2s; }
        .dds-btn-delete:active { background-color: var(--danger-light); transform: scale(0.97); }

        .dds-btn-add-main { background-color: var(--success); color: white; border: none; padding: 16px; font-size: 15px; font-weight: 700; border-radius: var(--radius-md); cursor: pointer; box-shadow: 0 4px 12px rgba(15,157,88,0.2); width: 100%; display: flex; justify-content: center; align-items: center; gap: 10px; transition: all 0.2s; flex-shrink: 0;}
        .dds-btn-add-main:hover { transform: translateY(-2px); filter: brightness(1.05); }
        .dds-btn-add-main:active { transform: translateY(1px); box-shadow: none; }
        
        .dds-backup-group { display: flex; gap: 12px; width: 100%; flex-shrink: 0;}
        .dds-btn-outline { background-color: var(--surface); color: var(--text-main); border: 1px solid var(--border-color); padding: 14px; font-size: 14px; font-weight: 600; border-radius: 12px; cursor: pointer; flex: 1; text-align: center; display: flex; justify-content: center; align-items: center; gap: 8px; box-shadow: var(--shadow-sm); transition: all 0.2s; }
        .dds-btn-outline:active { background-color: var(--surface-hover); transform: scale(0.97); }

        /* SOTTOMODALE */
        .dds-input-group { display: flex; flex-direction: column; gap: 8px; margin-bottom: 20px; flex-shrink: 0;}
        .dds-input-group label { font-size: 12px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; }
        .dds-input-field, .dds-input-group input[type="text"], .dds-input-group input[type="file"], .dds-input-group input[type="time"] { padding: 14px; border: 2px solid var(--border-color); border-radius: var(--radius-md); font-size: 15px; width: 100%; box-sizing: border-box; font-family: inherit; background-color: var(--surface); color: var(--text-main); transition: all 0.2s; }
        .dds-input-field:focus, .dds-input-group input[type="text"]:focus, .dds-input-group input[type="time"]:focus { border-color: var(--primary); outline: none; box-shadow: 0 0 0 4px var(--primary-glow); }
        
        /* Classe per il fix calendario Flatpickr */
        .input-with-icon { padding-left: 42px !important; background-color: var(--surface) !important; }

        .dds-checkbox-group { display: flex; flex-direction: column; gap: 12px; background: var(--surface-hover); padding: 16px; border-radius: var(--radius-md); border: 1px solid var(--border-color); }
        .dds-checkbox-label { display: flex; align-items: center; gap: 10px; font-size: 14px; font-weight: 500; color: var(--text-main); cursor: pointer; }
        .dds-checkbox-label input[type="checkbox"] { width: 18px; height: 18px; cursor: pointer; margin: 0; accent-color: var(--primary); }

        .dds-btn-esegui { background-color: var(--success); color: white; border: none; padding: 16px; font-size: 15px; font-weight: 700; border-radius: 12px; cursor: pointer; width: 100%; margin-top: 10px; margin-bottom: 12px; display: flex; justify-content: center; align-items: center; gap: 8px; transition: all 0.2s; flex-shrink: 0;}
        .dds-btn-esegui:active { transform: scale(0.98); }
        
        .dds-btn-chiudi { background-color: transparent; color: var(--text-muted); border: 1px solid var(--border-color); padding: 14px; font-size: 15px; font-weight: 600; border-radius: 12px; cursor: pointer; width: 100%; text-align: center; transition: all 0.2s; flex-shrink: 0;}
        .dds-btn-chiudi:active { background-color: var(--surface-hover); }
        
        .dds-empty-state { text-align: center; padding: 40px 20px; color: var(--text-muted); font-size: 15px; font-weight: 500; background: var(--surface-hover); border-radius: var(--radius-md); border: 1px dashed var(--border-color); flex-shrink: 0;}
    `;
    document.head.appendChild(style);

    // Iniezione HTML Principale (Corretto per aprirsi in una finestra scrollabile)
    const container = document.createElement('div');
    container.id = 'modal-dds-main';
    container.className = 'modal-overlay';
    // Permette di chiudere la finestra cliccando fuori
    container.onclick = (e) => { window.chiudiSuSfondo(e, 'modal-dds-main') };

    container.innerHTML = `
        <div class="modal-content" style="max-width: 500px; height: 85vh; display: flex; flex-direction: column; padding: 20px; position: relative;">
            
            <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 20px; top: 20px; font-size: 24px; cursor: pointer; color: var(--text-muted); transition: 0.2s;" onmouseover="this.style.color='var(--danger)'" onmouseout="this.style.color='var(--text-muted)'" onclick="window.chiudiModal('modal-dds-main')"></i>
            
            <h3 style="margin-top: 0; color: var(--primary); font-weight: 800; border-bottom: 1px solid var(--border-color); padding-bottom: 15px; flex-shrink: 0; display:flex; align-items:center; gap:10px;">
                <i class="fa-solid fa-box-archive"></i> Archivio DDS
            </h3>

            <!-- Area scrollabile -->
            <div style="flex: 1; min-height: 0; overflow-y: auto; padding-right: 10px; display: flex; flex-direction: column; gap: 20px; padding-bottom: 20px; margin-top: 10px;">
                
                <button class="dds-btn-add-main" onclick="window.apriModaleAggiungiDDS()"><i class="fa-solid fa-file-circle-plus"></i> Carica Nuova DDS</button>
                
                <div class="dds-backup-group">
                    <button class="dds-btn-outline" onclick="window.esportaDDS()"><i class="fa-solid fa-download"></i> Esporta</button>
                    <button class="dds-btn-outline" onclick="document.getElementById('importa-file-dds').click()"><i class="fa-solid fa-upload"></i> Importa</button>
                    <input type="file" id="importa-file-dds" style="display: none;" accept=".json" onchange="window.importaDDS(event)">
                </div>

                <div id="dds-list" style="display: flex; flex-direction: column; gap: 16px;"></div>
            </div>
        </div>

        <!-- Sottomodale per aggiungere una DDS -->
        <div id="modal-aggiungi-dds" class="modal-overlay" style="z-index: 7500; display: none;" onclick="window.chiudiSuSfondo(event, 'modal-aggiungi-dds')">
            <div class="modal-content" style="max-width: 500px; height: 85vh; display: flex; flex-direction: column; padding: 20px; position: relative;">
                
                <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 20px; top: 20px; font-size: 24px; cursor: pointer; color: var(--text-muted); transition: 0.2s;" onmouseover="this.style.color='var(--danger)'" onmouseout="this.style.color='var(--text-muted)'" onclick="window.chiudiModal('modal-aggiungi-dds')"></i>
                
                <h3 style="margin-top: 0; color: var(--text-main); border-bottom: 1px solid var(--border-color); padding-bottom: 15px; font-weight: 800; flex-shrink: 0; display:flex; align-items:center; gap:10px;">
                    <i class="fa-solid fa-folder-plus" style="color:var(--primary);"></i> Nuova DDS
                </h3>
                
                <!-- Area scrollabile per la sottomodale in caso di schermi piccoli -->
                <div style="flex: 1; min-height: 0; overflow-y: auto; padding-right: 10px; display: flex; flex-direction: column; padding-bottom: 20px; margin-top: 10px;">
                    <div class="dds-input-group">
                        <label>TITOLO</label>
                        <input type="text" id="dds-titolo" placeholder="Inserisci il titolo della DDS...">
                    </div>

                    <div class="dds-input-group">
                        <label>GIORNI DI VALIDITÀ (Tocca per scegliere)</label>
                        <div style="position: relative;">
                            <i class="fa-regular fa-calendar" style="position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: var(--text-muted); z-index: 5;"></i>
                            <input type="text" id="dds-date-picker" class="input-with-icon" placeholder="Seleziona le date..." readonly>
                        </div>
                    </div>

                    <div class="dds-input-group">
                        <label>FILE PDF</label>
                        <input type="file" id="dds-file" accept="application/pdf" style="padding: 10px; background: var(--surface-hover);">
                    </div>

                    <div class="dds-input-group">
                        <label>AVVISI SUL CALENDARIO (All'avvio):</label>
                        <div class="dds-checkbox-group">
                            <label class="dds-checkbox-label"><input type="checkbox" value="day_before" class="rem-checkbox"> Il giorno prima</label>
                            <label class="dds-checkbox-label"><input type="checkbox" value="first_day" class="rem-checkbox"> Il primo giorno</label>
                            <label class="dds-checkbox-label"><input type="checkbox" value="all_days" class="rem-checkbox" checked> Tutti i giorni</label>
                        </div>
                    </div>

                    <div class="dds-input-group" id="dds-time-picker-group" style="display: none; background: var(--surface-hover); padding: 16px; border-radius: var(--radius-md); border: 1px solid var(--border-color);">
                        <label style="color: var(--primary);"><i class="fa-solid fa-bell"></i> ORARIO NOTIFICA PUSH APP</label>
                        <input type="time" id="dds-orario" style="background: var(--surface); border: 2px solid var(--border-color); border-radius: 10px; padding: 12px; font-size: 15px; width: 100%; box-sizing: border-box; font-family: inherit; color: var(--text-main);">
                        <div style="font-size: 12px; color: var(--text-muted); margin-top: 8px; font-weight: 500;">Seleziona un orario per ricevere una notifica push nei giorni di validità.</div>
                    </div>

                    <div class="dds-input-group" style="background: var(--danger-light); padding: 16px; border-radius: var(--radius-md); border: 1px dashed var(--danger-border);">
                        <label class="dds-checkbox-label" style="font-weight: 700; color: var(--danger);">
                            <input type="checkbox" id="banner-attiva" style="accent-color: var(--danger);"> Mostra banner in Home Page
                        </label>
                        <div style="font-size: 12px; color: var(--text-main); margin-top: 8px;">Se attivo, vedrai un avviso rosso nella Home Page per tutta la durata dei giorni validi.</div>
                    </div>

                    <button id="btn-salva-dds" class="dds-btn-esegui" onclick="window.salvaDDS()"><i class="fa-solid fa-floppy-disk"></i> Salva DDS</button>
                    <button class="dds-btn-chiudi" onclick="window.chiudiModal('modal-aggiungi-dds')">Annulla</button>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(container);
}

// ==========================================
// PARTE LOGICA (ex dds.js)
// ==========================================
export function avviaMotoreDDS(db, auth) {
    let fpInstance;
    const dbName = "UtilityDB";
    const storeName = "archivio_dds";
    let localDb;

    // ==========================================
    // INIZIALIZZAZIONE INDEXED DB
    // ==========================================
    const request = indexedDB.open(dbName, 3);
    request.onupgradeneeded = function(event) {
        localDb = event.target.result;
        if (!localDb.objectStoreNames.contains(storeName)) { 
            localDb.createObjectStore(storeName, { keyPath: "id", autoIncrement: true }); 
        }
    };
    request.onsuccess = function(event) { 
        localDb = event.target.result; 
        window.caricaListaDDS(); 
    };

    // ==========================================
    // FUNZIONI GLOBALI ESPOSIZIONE UI
    // ==========================================

    window.apriModaleAggiungiDDS = () => {
        document.getElementById('dds-titolo').value = '';
        document.getElementById('dds-file').value = '';
        document.getElementById('banner-attiva').checked = false;
        document.getElementById('dds-orario').value = '';

        // Logica per mostrare o nascondere l'input notifiche (App vs Web)
        const isNative = window.Capacitor && window.Capacitor.isNativePlatform();
        const isWeb = 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
        
        if (isNative || isWeb) {
            document.getElementById('dds-time-picker-group').style.display = 'flex';
        } else {
            document.getElementById('dds-time-picker-group').style.display = 'none';
        }
        
        // Inizializza flatpickr in sicurezza se la libreria è pronta
        if (!fpInstance && window.flatpickr) {
            fpInstance = window.flatpickr("#dds-date-picker", { 
                mode: "multiple", 
                dateFormat: "Y-m-d", 
                locale: "it", 
                altInput: true, 
                altFormat: "d/m/Y", 
                conjunction: ", ",
                onReady: function(selectedDates, dateStr, instance) {
                    const btnContainer = document.createElement("div");
                    btnContainer.style.padding = "12px";
                    btnContainer.style.borderTop = "1px solid var(--border-color)";
                    btnContainer.style.backgroundColor = "var(--surface)";
                    
                    const btn = document.createElement("button");
                    btn.innerHTML = "<i class='fa-solid fa-check'></i> Fatto";
                    btn.style.backgroundColor = "var(--primary)";
                    btn.style.color = "white";
                    btn.style.border = "none";
                    btn.style.padding = "12px";
                    btn.style.borderRadius = "10px";
                    btn.style.fontWeight = "bold";
                    btn.style.cursor = "pointer";
                    btn.style.width = "100%";
                    btn.style.fontSize = "15px";
                    
                    btn.onclick = function() {
                        instance.close();
                    };
                    
                    btnContainer.appendChild(btn);
                    instance.calendarContainer.appendChild(btnContainer);
                }
            });
        }
        
        if (fpInstance) fpInstance.clear();
        document.querySelectorAll('.rem-checkbox').forEach(cb => cb.checked = (cb.value === 'all_days'));
        window.apriModal('modal-aggiungi-dds');
    };

    window.salvaDDS = () => {
        if (!localDb) return;
        const btn = document.getElementById('btn-salva-dds');
        const titolo = document.getElementById('dds-titolo').value.trim();
        const fileInput = document.getElementById('dds-file');
        
        if (!fpInstance || !fpInstance.selectedDates) {
            return alert("Errore nel caricamento del calendario.");
        }

        const selectedDates = fpInstance.selectedDates.map(d => {
            const offset = d.getTimezoneOffset() * 60000;
            return new Date(d.getTime() - offset).toISOString().split('T')[0];
        }).sort();

        const selectedReminders = Array.from(document.querySelectorAll('.rem-checkbox:checked')).map(cb => cb.value);

        if (!titolo || selectedDates.length === 0 || fileInput.files.length === 0) {
            return alert("Compila Titolo, seleziona date e scegli un File PDF.");
        }

        const file = fileInput.files[0];
        btn.innerHTML = "<i class='fa-solid fa-spinner fa-spin'></i> Salvataggio..."; 
        btn.disabled = true;

        const reader = new FileReader();
        reader.onload = function(e) {
            const nuovaDDS = { 
                titolo: titolo, 
                dateValidita: selectedDates, 
                reminder: selectedReminders, 
                fileData: e.target.result, 
                fileName: file.name 
            };
            
            const tx = localDb.transaction(storeName, "readwrite");
            const reqAdd = tx.objectStore(storeName).add(nuovaDDS);

            reqAdd.onsuccess = async function() {
                const bannerAttiva = document.getElementById('banner-attiva').checked;
                const orarioPush = document.getElementById('dds-orario').value;
                
                const isNative = window.Capacitor && window.Capacitor.isNativePlatform();
                const isWeb = 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;

                if (auth.currentUser && (bannerAttiva || (orarioPush && (isNative || isWeb)))) {
                    try {
                        const noteRef = doc(collection(db, "utenti", auth.currentUser.uid, "notifiche_programmate"));
                        let payloadProgrammata = {
                            titolo: "DDS: " + titolo,
                            date: selectedDates,
                            tipo: bannerAttiva ? "DDS_BANNER" : "DDS_PUSH",
                            timestamp_creazione: Date.now()
                        };

                        if (orarioPush) {
                            payloadProgrammata.orario = orarioPush;
                        }

                        await setDoc(noteRef, payloadProgrammata);
                    } catch(err) { console.error("Errore salvataggio programmazione:", err); }
                }

                alert("✅ DDS salvata con successo!");
                window.chiudiModal('modal-aggiungi-dds');
                window.caricaListaDDS();
                btn.innerHTML = "<i class='fa-solid fa-floppy-disk'></i> Salva DDS"; 
                btn.disabled = false;
            };
        };
        reader.readAsDataURL(file);
    };

    window.caricaListaDDS = () => {
        if (!localDb) return;
        const listContainer = document.getElementById('dds-list');
        listContainer.innerHTML = '';
        
        const tx = localDb.transaction(storeName, "readonly");
        const reqGetAll = tx.objectStore(storeName).getAll();

        reqGetAll.onsuccess = function() {
            let ddsArray = reqGetAll.result.filter(dds => !dds.isPromemoria);
            ddsArray.sort((a, b) => new Date(b.dateValidita[0]) - new Date(a.dateValidita[0]));

            if (ddsArray.length === 0) { 
                listContainer.innerHTML = '<div class="dds-empty-state"><i class="fa-solid fa-folder-open" style="font-size:32px; color:var(--border-color); display:block; margin-bottom:10px;"></i> Nessuna DDS archiviata.</div>'; 
                return; 
            }

            ddsArray.forEach(dds => {
                const card = document.createElement('div'); 
                card.className = 'dds-card';
                card.innerHTML = `
                    <div class="dds-title"><i class="fa-solid fa-file-pdf" style="color:var(--danger);"></i> ${dds.titolo}</div>
                    <div class="dds-date"><i class="fa-regular fa-calendar-check"></i> Validità: ${dds.dateValidita.length} giorni</div>
                    <div class="dds-btn-group">
                        <button class="dds-btn-open" onclick="window.apriPDFDDS(${dds.id})"><i class="fa-solid fa-eye"></i> Apri PDF</button>
                        <button class="dds-btn-delete" onclick="window.eliminaDDS(${dds.id})"><i class="fa-solid fa-trash-can"></i> Elimina</button>
                    </div>`;
                listContainer.appendChild(card);
            });
        };
    };

    window.apriPDFDDS = (id) => {
        localDb.transaction(storeName, "readonly").objectStore(storeName).get(id).onsuccess = function(e) {
            const dds = e.target.result;
            if (dds && dds.fileData) {
                const a = document.createElement('a'); 
                a.href = dds.fileData; 
                a.target = "_blank";
                document.body.appendChild(a); 
                a.click(); 
                document.body.removeChild(a);
            }
        };
    };

    window.eliminaDDS = (id) => { 
        if (confirm("Sei sicuro di voler eliminare questa DDS?")) { 
            localDb.transaction(storeName, "readwrite").objectStore(storeName).delete(id).onsuccess = window.caricaListaDDS; 
        } 
    };

    window.esportaDDS = () => {
        localDb.transaction(storeName, "readonly").objectStore(storeName).getAll().onsuccess = function(e) {
            const blob = new Blob([JSON.stringify(e.target.result)], { type: "application/json" });
            const a = document.createElement('a'); 
            a.href = URL.createObjectURL(blob);
            a.download = `backup_dds_${new Date().toISOString().split('T')[0]}.json`;
            a.click();
        };
    };

    window.importaDDS = (event) => {
        const file = event.target.files[0]; 
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = function(e) {
            const data = JSON.parse(e.target.result);
            const tx = localDb.transaction(storeName, "readwrite");
            data.forEach(item => { 
                delete item.id; 
                tx.objectStore(storeName).add(item); 
            });
            tx.oncomplete = () => { 
                alert("Backup importato con successo!"); 
                window.caricaListaDDS(); 
            };
        };
        reader.readAsText(file);
        event.target.value = ''; // Resetta l'input file per permettere un'altra importazione
    };
}
