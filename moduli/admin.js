// ==========================================================================================
// MODULO ADMIN (unione di ui_admin.js + admin.js)
// - initUIAdmin(): inietta CSS, HTML del pannello e librerie esterne
// - avviaMotoreAdmin(): logica del pannello (funzioni esposte su window)
// ==========================================================================================

// ==========================================
// PARTE UI (ex ui_admin.js)
// ==========================================
export function initUIAdmin() {
    if (document.getElementById('modal-admin-main')) return;

    // 1. Iniezione librerie esterne necessarie per l'Admin
    if (!document.querySelector('script[src*="jszip"]')) {
        const jsZip = document.createElement('script');
        jsZip.src = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js";
        document.head.appendChild(jsZip);
    }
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

    // 2. Iniezione CSS specifico per l'area Admin
    const style = document.createElement('style');
    style.innerHTML = `
        /* FIX FORZATO: Modale a finestra al centro dello schermo (anche per la sottomodale di eliminazione) */
        #modal-admin-main, #modal-delete-confirm {
            background-color: rgba(0, 0, 0, 0.5) !important;
            align-items: center !important;
            justify-content: center !important;
            padding: 0 !important;
        }

        .admin-card-panel {
            background-color: var(--surface);
            padding: 24px;
            border-radius: var(--radius-lg);
            width: 100%;
            box-shadow: var(--shadow-md);
            border: 1px solid var(--border-color);
            box-sizing: border-box;
            /* opacity: 0 rimosso per far comparire i pannelli */
            flex-shrink: 0; /* Impedisce che il pannello si schiacci quando ce ne sono tanti */
        }

        .admin-card-panel h3 {
            margin-top: 0;
            font-size: 18px;
            color: var(--text-main);
            border-bottom: 1px solid var(--border-color);
            padding-bottom: 15px;
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            gap: 10px;
        }

        input[type="file"].admin-input-field {
            padding: 10px;
            background: var(--surface-hover);
        }

        .admin-checkbox-container {
            display: flex;
            align-items: center;
            font-size: 14px;
            margin-bottom: 20px;
            color: var(--text-muted);
            cursor: pointer;
            font-weight: 500;
        }

        .admin-checkbox-container input {
            margin-right: 10px;
            width: 18px;
            height: 18px;
            accent-color: var(--primary);
        }

        .status-log { 
            font-size: 14px; 
            color: var(--text-muted); 
            margin-top: 15px; 
            text-align: center; 
            min-height: 15px; 
            font-weight: 600; 
            background: var(--surface-hover);
            padding: 10px;
            border-radius: 8px;
            border: 1px solid var(--border-color);
        }

        .switch-cal { position: relative; display: inline-block; width: 44px; height: 24px; margin-left: auto; }
        .switch-cal input { opacity: 0; width: 0; height: 0; }
        .slider-cal { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: var(--border-color); transition: .3s; border-radius: 24px; }
        .slider-cal:before { position: absolute; content: ""; height: 18px; width: 18px; left: 3px; bottom: 3px; background-color: white; transition: .3s; border-radius: 50%; box-shadow: var(--shadow-sm); }
        .switch-cal input:checked + .slider-cal { background-color: var(--success); }
        .switch-cal input:checked + .slider-cal:before { transform: translateX(20px); }
        .reset-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; font-size: 14px; border-bottom: 1px solid var(--border-color); padding-bottom: 10px; color: var(--text-main); font-weight: 500;}
        .reset-row:last-child { border-bottom: none; margin-bottom: 0; padding-bottom: 0; }

        .folder-group { margin-bottom: 10px; background: var(--surface-hover); border-radius: 10px; overflow: hidden; border: 1px solid var(--border-color); }
        .folder-header { display: flex; align-items: center; padding: 14px; cursor: pointer; background: var(--surface); font-weight: 600; font-size: 14px; color: var(--text-main); border-bottom: 1px solid var(--border-color); }
        .folder-header:hover { background: var(--surface-hover); }
        .folder-toggle-icon { width: 24px; text-align: center; margin-right: 5px; user-select: none; color: var(--primary); }
        .folder-checkbox { margin-right: 12px; width: 18px; height: 18px; cursor: pointer; accent-color: var(--danger); }
        .folder-content { padding: 10px 15px; background: var(--surface-hover); }
        .file-item { display: flex; align-items: center; margin-bottom: 10px; font-size: 13px; color: var(--text-muted); padding: 6px 0; border-bottom: 1px solid var(--border-color);}
        .file-item:last-child { margin-bottom: 0; border-bottom: none; }
        .file-checkbox { margin-right: 12px; width: 16px; height: 16px; cursor: pointer; accent-color: var(--danger); }

        .gt-barra { height: 8px; background: var(--border-color); border-radius: 8px; overflow: hidden; margin-top: 15px; display: none; }
        .gt-barra > div { height: 100%; width: 0%; background: var(--success); transition: width .4s; }
        .gt-log { display: none; max-height: 260px; overflow-y: auto; margin-top: 12px; padding: 10px; background: var(--bg-color); border: 1px solid var(--border-color); border-radius: 8px; font: 12px/1.45 ui-monospace, Menlo, Consolas, monospace; white-space: pre-wrap; word-break: break-word; color: var(--text-main); }

        #delete-confirm-list { list-style: none; padding: 0; margin: 15px 0; max-height: 200px; overflow-y: auto; background: var(--surface-hover); border: 1px solid var(--border-color); border-radius: 8px; font-size: 13px; color: var(--text-muted); }
        #delete-confirm-list li { padding: 10px; border-bottom: 1px solid var(--border-color); word-break: break-all; }
        #delete-confirm-list li:last-child { border-bottom: none; }
    `;
    document.head.appendChild(style);

    // 3. Iniezione dell'HTML Principale
    const container = document.createElement('div');
    container.id = 'modal-admin-main';
    container.className = 'modal-overlay';
    // Chiusura al click sullo sfondo
    container.onclick = (e) => { window.chiudiSuSfondo(e, 'modal-admin-main') };

    container.innerHTML = `
        <div class="modal-content" style="max-width: 500px; height: 85vh; display: flex; flex-direction: column; padding: 20px; position: relative;">
            
            <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 20px; top: 20px; font-size: 24px; cursor: pointer; color: var(--text-muted); transition: 0.2s;" onmouseover="this.style.color='var(--danger)'" onmouseout="this.style.color='var(--text-muted)'" onclick="window.chiudiModal('modal-admin-main')"></i>
            
            <h3 style="margin-top: 0; color: var(--danger); font-weight: 800; border-bottom: 1px solid var(--border-color); padding-bottom: 15px; flex-shrink: 0; display:flex; align-items:center; gap:10px;">
                <i class="fa-solid fa-lock"></i> Admin Panel
            </h3>

            <!-- Area scrollabile -->
            <div style="flex: 1; min-height: 0; overflow-y: auto; padding-right: 10px; display: flex; flex-direction: column; gap: 20px; padding-bottom: 20px;">

                <div class="admin-card-panel animate-pop" style="animation-delay: 0s;">
                    <h3><i class="fa-brands fa-github" style="color:var(--text-main);"></i> Credenziali Repository</h3>
                    <input type="text" id="gh-owner" class="input-field" placeholder="Username GitHub" value="HazeV98">
                    <input type="text" id="gh-repo" class="input-field" placeholder="Nome Repository" value="Utility">
                    <input type="password" id="gh-token" class="input-field" placeholder="Token GitHub (PAT)">
                    <label class="admin-checkbox-container">
                        <input type="checkbox" id="remember-token"> Ricorda Token su questo dispositivo
                    </label>
                </div>

                <div class="admin-card-panel animate-pop" style="animation-delay: 0.1s;">
                    <h3><i class="fa-solid fa-calendar-check" style="color:var(--primary);"></i> Gestione Calendario</h3>
                    <p style="font-size: 13px; color: var(--text-muted); margin-top: 0; line-height: 1.5; margin-bottom: 20px;">
                        Carica la configurazione base del calendario per aggiornare versione, date di transizione e impostazioni di reset dei dati salvati.
                    </p>

                    <button class="btn-action" onclick="window.caricaDatiCalendario()"><i class="fa-solid fa-cloud-arrow-down"></i> Scarica Configurazione</button>
                    
                    <div id="calendario-editor" style="display: none; margin-top: 20px; border-top: 1px dashed var(--border-color); padding-top: 20px;">
                        
                        <label class="editor-label">Versione App:</label>
                        <input type="text" id="cal-versione" class="input-field" placeholder="Es. 1.0.1">
                        
                        <label class="editor-label">Data Inizio Nuovi Turni:</label>
                        <input type="date" id="cal-data" class="input-field">
                        
                        <label class="editor-label" style="margin-top: 20px; margin-bottom: 10px;">Interruttori Reset post Aggiornamento:</label>
                        <div id="cal-reset-switches" style="max-height: 250px; overflow-y: auto; background: var(--surface-hover); padding: 15px; border-radius: var(--radius-md); border: 1px solid var(--border-color); margin-bottom: 20px;">
                        </div>
                        
                        <button class="btn-action btn-success" onclick="window.salvaDatiCalendario()"><i class="fa-solid fa-cloud-arrow-up"></i> Salva su GitHub</button>
                    </div>

                    <div id="status-log-cal" class="status-log">In attesa...</div>
                </div>

                <div class="admin-card-panel animate-pop" style="animation-delay: 0.2s;">
                    <h3><i class="fa-solid fa-file-zipper" style="color:#6f42c1;"></i> Uploader ZIP</h3>
                    <p style="font-size: 13px; color: var(--text-muted); margin-top: 0; line-height: 1.5; margin-bottom: 20px;">
                        Comprimi la cartella in <b>.zip</b> per caricare turni e rotazioni in un unico passaggio.
                    </p>
                    <input type="file" id="zip-file" class="input-field admin-input-field" accept=".zip">
                    <button class="btn-action" style="background-color: #6f42c1;" onclick="window.caricaZip()"><i class="fa-solid fa-box-open"></i> Estrai e Sincronizza</button>
                    <div id="status-log-zip" class="status-log">In attesa...</div>
                </div>
                
                <div class="admin-card-panel animate-pop" style="animation-delay: 0.3s;">
                    <h3><i class="fa-solid fa-rotate" style="color:var(--warning);"></i> Sincronizzazione Mappa</h3>
                    <p style="font-size: 13px; color: var(--text-muted); margin-top: 0; line-height: 1.5; margin-bottom: 20px;">
                        Rigenera l'indice globale del database. Da usare se l'app non visualizza file caricati di recente.
                    </p>
                    <button class="btn-action btn-warning" onclick="window.forzaMappa()"><i class="fa-solid fa-tower-broadcast"></i> Forza Creazione Mappa</button>
                    <div id="status-log-map" class="status-log">In attesa...</div>
                </div>

                <div class="admin-card-panel animate-pop" style="animation-delay: 0.4s;">
                    <h3><i class="fa-solid fa-trash-can" style="color:var(--danger);"></i> Pulizia Repository</h3>
                    <p style="font-size: 13px; color: var(--text-muted); margin-top: 0; line-height: 1.5; margin-bottom: 20px;">
                        Il server aggiorna la repository (pull) e te ne mostra file e cartelle. Le eliminazioni restano in attesa finché non premi Push: un solo commit e un solo push, con la mappa aggiornata.
                    </p>

                    <label class="editor-label">Token dashboard del server:</label>
                    <input type="password" id="pr-token" class="input-field" placeholder="DASHBOARD_TOKEN (si ricorda con la spunta in alto)" autocomplete="off" oninput="window.sincronizzaTokenDash('pr-token','gt-token')">

                    <button class="btn-action" id="pr-carica" style="background-color: #343a40;" onclick="window.caricaElencoFile()"><i class="fa-solid fa-cloud-arrow-down"></i> Carica Dati Repository</button>

                    <div id="file-manager-container" style="display: none; margin-top: 20px; border-top: 1px dashed var(--border-color); padding-top: 20px;">
                        <input type="text" id="ricerca-file" class="input-field" placeholder="🔍 Cerca per nome (es. turni_2025)..." oninput="window.filtraElencoFile()" style="margin-bottom: 15px;">
                        
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                            <div style="display: flex; gap: 8px;">
                                <button class="btn-action" style="background-color: var(--surface-hover); color: var(--text-main); border: 1px solid var(--border-color); padding: 8px 12px; font-size: 12px; width: auto; box-shadow:none;" onclick="window.selezionaTuttiFile(true)">Seleziona Tutti</button>
                                <button class="btn-action" style="background-color: var(--surface-hover); color: var(--text-main); border: 1px solid var(--border-color); padding: 8px 12px; font-size: 12px; width: auto; box-shadow:none;" onclick="window.selezionaTuttiFile(false)">Deseleziona</button>
                            </div>
                            <div style="font-size: 13px; color: var(--text-muted);">
                                <span id="contatore-selezione" style="font-weight: 700; color: var(--danger); font-size: 15px;">0</span> selezionati
                            </div>
                        </div>

                        <div id="file-list" style="max-height: 350px; overflow-y: auto; background: var(--bg-color); padding: 10px; border-radius: var(--radius-md); margin-bottom: 15px; border: 1px solid var(--border-color);">
                        </div>
                        
                        <button class="btn-action btn-danger" id="pr-elimina" onclick="window.preparaEliminazione()"><i class="fa-solid fa-eraser"></i> Elimina Selezionati</button>

                        <div style="margin-top: 20px; padding: 14px; border: 1px dashed var(--border-color); border-radius: var(--radius-md);">
                            <div style="font-size: 13px; color: var(--text-muted); margin-bottom: 12px;">
                                <span id="pr-pendenti-n" style="font-weight: 700; color: var(--warning); font-size: 15px;">0</span> file eliminati in attesa di Push
                            </div>
                            <button class="btn-action btn-success" id="pr-push" onclick="window.pubblicaPulizia()"><i class="fa-solid fa-cloud-arrow-up"></i> Push (aggiorna mappa e pubblica)</button>
                            <button class="btn-action" id="pr-annulla" style="background-color: transparent; border: 2px solid var(--border-color); color: var(--text-main); box-shadow: none; margin-top: 10px;" onclick="window.annullaPulizia()"><i class="fa-solid fa-rotate-left"></i> Annulla eliminazioni in attesa</button>
                        </div>
                    </div>

                    <div id="status-log-delete" class="status-log">In attesa...</div>
                </div>

                <div class="admin-card-panel animate-pop" style="animation-delay: 0.5s;">
                    <h3><i class="fa-solid fa-code-merge" style="color:#0dcaf0;"></i> Varianti Servizio</h3>
                    <p style="font-size: 13px; color: var(--text-muted); margin-top: 0; line-height: 1.5; margin-bottom: 20px;">
                        Aggiungi o rimuovi comunicazioni sulle varianti di servizio aggiornando il file <b>presenza_varianti.json</b>
                    </p>
                    
                    <div style="display: flex; gap: 10px; margin-bottom: 20px;">
                        <button class="btn-action" id="btn-mode-singola" style="padding: 12px; font-size: 14px;" onclick="window.setVariantiMode('multiple')">Singola/Multiple</button>
                        <button class="btn-action" id="btn-mode-multipla" style="background-color: var(--surface-hover); color: var(--text-main); border: 1px solid var(--border-color); box-shadow: none; padding: 12px; font-size: 14px;" onclick="window.setVariantiMode('range')">Range Date</button>
                    </div>
                    
                    <label class="editor-label">Date interessate:</label>
                    <input type="text" id="var-date" class="input-field" placeholder="Clicca per selezionare..." readonly style="cursor: pointer;">
                    
                    <label class="editor-label">Linee (separa con virgola):</label>
                    <input type="text" id="var-linee" class="input-field" placeholder="Es. Linea 1, Linea 12" style="margin-bottom: 8px;">
                    <p style="font-size: 12px; color: var(--text-muted); margin-top: 0; margin-bottom: 20px;">Lascia vuoto per creare una nota generica.</p>
                    
                    <label class="admin-checkbox-container">
                        <input type="checkbox" id="var-pulisci" checked> Auto-pulisci date antecedenti ad oggi
                    </label>
                    
                    <button class="btn-action btn-success" onclick="window.salvaVarianti()"><i class="fa-solid fa-paper-plane"></i> Invia Varianti</button>
                    <div id="status-log-var" class="status-log">In attesa...</div>
                </div>

                <div class="admin-card-panel animate-pop" style="animation-delay: 0.55s;">
                    <h3><i class="fa-solid fa-database" style="color:var(--primary);"></i> Dati sul Server</h3>
                    <p style="font-size: 13px; color: var(--text-muted); margin-top: 0; line-height: 1.5; margin-bottom: 20px;">
                        Copia in un colpo solo utenti, calendari e permessi rotazioni da Firebase al database del server. Usa circa <b>1.400 letture</b> di Firebase (una per documento): da fare solo quando serve.
                    </p>
                    <button class="btn-action" style="background-color: var(--text-muted);" onclick="window.statoDatiServer()"><i class="fa-solid fa-circle-info"></i> Aggiorna Stato</button>
                    <button class="btn-action btn-success" onclick="window.copiaDatiSulServer()"><i class="fa-solid fa-cloud-arrow-down"></i> Copia Dati sul Server</button>
                    <div id="status-log-dati" class="status-log">In attesa...</div>
                </div>

                <div class="admin-card-panel animate-pop" style="animation-delay: 0.6s;">
                    <h3><i class="fa-solid fa-toolbox" style="color:#ff4b4b;"></i> Gestione Turni</h3>
                    <p style="font-size: 13px; color: var(--text-muted); margin-top: 0; line-height: 1.5; margin-bottom: 20px;">
                        Carica il PDF dei turni: il server lo elabora, aggiorna la repository (pull, file, mappa, push) e salva il JSON del parser nei dati del server. I file già presenti non vengono eliminati.
                    </p>

                    <div style="display: flex; gap: 10px; margin-bottom: 20px;">
                        <button class="btn-action" id="btn-gt-normale" style="padding: 12px; font-size: 14px;" onclick="window.setModoGestioneTurni('normale')">Normale</button>
                        <button class="btn-action" id="btn-gt-varianti" style="background-color: var(--surface-hover); color: var(--text-main); border: 1px solid var(--border-color); box-shadow: none; padding: 12px; font-size: 14px;" onclick="window.setModoGestioneTurni('varianti')">Varianti</button>
                    </div>

                    <label class="editor-label">File PDF:</label>
                    <input type="file" id="gt-pdf" class="input-field admin-input-field" accept="application/pdf,.pdf">

                    <div id="gt-campi-normale">
                        <label class="editor-label">Data validità:</label>
                        <input type="text" id="gt-data" class="input-field" placeholder="Es. 01032026 oppure 01-03-2026" inputmode="numeric" autocomplete="off">
                    </div>
                    <div id="gt-campi-varianti" style="display: none;">
                        <label class="editor-label">Nome evento:</label>
                        <input type="text" id="gt-evento" class="input-field" placeholder="Es. Redentore" autocomplete="off">
                        <label class="editor-label">Testo da inserire in nome.txt:</label>
                        <input type="text" id="gt-testo" class="input-field" placeholder="Testo mostrato nell'app per questa variante" autocomplete="off">
                    </div>

                    <label class="editor-label">Nota PDF (opzionale):</label>
                    <input type="text" id="gt-nota" class="input-field" placeholder="Es. Invernale" autocomplete="off">

                    <label class="admin-checkbox-container">
                        <input type="checkbox" id="gt-nascondi"> Non aggiungere i giorni al nome delle immagini esportate
                    </label>

                    <label class="editor-label">Token dashboard del server:</label>
                    <input type="password" id="gt-token" class="input-field" placeholder="DASHBOARD_TOKEN (si ricorda con la spunta in alto)" autocomplete="off" oninput="window.sincronizzaTokenDash('gt-token','pr-token')">

                    <button class="btn-action btn-success" id="gt-avvia" onclick="window.avviaGestioneTurni()"><i class="fa-solid fa-gears"></i> Elabora e Pubblica</button>
                    <div class="gt-barra" id="gt-barra"><div id="gt-barra-riempimento"></div></div>
                    <div id="status-log-gt" class="status-log">In attesa...</div>
                    <div class="gt-log" id="gt-log"></div>
                </div>

            </div>
        </div>
    `;
    document.body.appendChild(container);

    // 4. Iniezione Modale di Conferma Eliminazione (Separata per evitare conflitti grafici)
    if (!document.getElementById('modal-delete-confirm')) {
        const deleteContainer = document.createElement('div');
        deleteContainer.id = 'modal-delete-confirm';
        deleteContainer.className = 'modal-overlay';
        deleteContainer.style.display = 'none'; // Nascosta di default
        deleteContainer.innerHTML = `
            <div class="modal-content" style="max-width: 440px; position: relative; padding: 20px;">
                <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 20px; top: 20px; font-size: 24px; cursor: pointer; color: var(--text-muted); transition: 0.2s;" onmouseover="this.style.color='var(--danger)'" onmouseout="this.style.color='var(--text-muted)'" onclick="window.chiudiModalElimina()"></i>
                <h3 style="margin-top:0; color:var(--danger); border-bottom: 1px solid var(--border-color); padding-bottom: 15px; display:flex; align-items:center; gap:10px;"><i class="fa-solid fa-triangle-exclamation"></i> Conferma Azione</h3>
                <p style="font-size: 14px; color: var(--text-main); margin-bottom: 15px; line-height: 1.5;">Stai per rimuovere <b id="delete-count-display" style="color:var(--danger); font-size:16px;"></b> file dalla repository sul server. Verranno eliminati da GitHub solo premendo <b>Push</b>: fino ad allora puoi annullare.</p>
                
                <ul id="delete-confirm-list"></ul>
                
                <div style="display: flex; flex-direction: column; gap: 10px; margin-top: 20px;">
                    <button class="btn-action btn-danger" onclick="window.confermaEliminazione()"><i class="fa-solid fa-trash-can"></i> Conferma Eliminazione</button>
                    <button class="btn-action" style="background-color: transparent; border: 2px solid var(--border-color); color: var(--text-main); box-shadow: none;" onclick="window.chiudiModalElimina()">Annulla</button>
                </div>
            </div>
        `;
        document.body.appendChild(deleteContainer);
    }
}


// ==========================================
// PARTE LOGICA (ex admin.js)
// ==========================================
export function avviaMotoreAdmin() {

    // ==========================================================================================
    // DATI SUL SERVER: copia di utenti, calendari e permessi rotazioni da Firebase al database del mini PC
    // ==========================================================================================
    const chiamaServerDati = async (metodo, percorso, corpo) => {
        if (!window.ottieniTokenServer || !window.URL_BACKEND) throw new Error("Collegamento al server non disponibile: aggiorna l'app.");
        const token = await window.ottieniTokenServer();
        const res = await fetch(window.URL_BACKEND + percorso, {
            method: metodo,
            headers: { 'Authorization': 'Bearer ' + token, ...(corpo ? { 'Content-Type': 'application/json' } : {}) },
            body: corpo ? JSON.stringify(corpo) : undefined
        });
        let dati = null;
        try { dati = await res.json(); } catch (_) { /* risposta senza corpo */ }
        if (!res.ok) throw new Error((dati && dati.errore) || ('Errore ' + res.status));
        return dati;
    };
    const quandoDati = (ms) => (ms ? new Date(ms).toLocaleString('it-IT') : 'mai');

    window.statoDatiServer = async () => {
        const box = document.getElementById('status-log-dati');
        if (!box) return;
        box.style.color = 'var(--text-muted)';
        box.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Controllo...';
        try {
            const r = await chiamaServerDati('GET', '/api/dati/stato');
            box.style.color = 'var(--text-main)';
            box.innerHTML = r.collezioni.map((c) => `${c.collezione}: <b>${c.documenti}</b> documenti, ultima copia: ${quandoDati(c.ultima_importazione)}`).join('<br>')
                + (r.importazione_in_corso ? '<br>⏳ Copia in corso...' : '');
        } catch (e) {
            box.style.color = 'var(--danger)';
            box.textContent = 'Errore: ' + e.message;
        }
    };

    window.copiaDatiSulServer = async () => {
        if (!confirm('Copiare utenti, calendari e permessi rotazioni da Firebase al server?\n\nUsa circa 1.400 letture di Firebase (una per documento): fallo solo quando serve.')) return;
        const box = document.getElementById('status-log-dati');
        if (!box) return;
        box.style.color = 'var(--text-muted)';
        box.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Copia in corso, può servire qualche secondo...';
        try {
            const r = await chiamaServerDati('POST', '/api/dati/importa', {});
            box.style.color = 'var(--success)';
            box.innerHTML = `✅ Copia completata in ${r.secondi} s<br>` + r.risultati.map((x) =>
                `${x.collezione}: ${x.letti} letti, ${x.inseriti} nuovi, ${x.aggiornati} aggiornati, ${x.invariati} invariati${x.saltati ? `, ${x.saltati} saltati (più recenti sul server)` : ''}`).join('<br>');
        } catch (e) {
            box.style.color = 'var(--danger)';
            box.textContent = 'Errore: ' + e.message;
        }
    };
    
    // Variabili di stato interne
    let calendarioSha = "";
    let calendarioContent = "";
    let resetKeysOrder = [];
    let cacheFileAlbero = [];
    let variantiFp = null;

    // ==========================================
    // FUNZIONI GLOBALI (esposte su window)
    // ==========================================

    window.gestisciMemoriaToken = (token, remember) => {
        if (remember) localStorage.setItem('gh_admin_token', token);
        else localStorage.removeItem('gh_admin_token');
    };

    window.aggiornaMappaFiles = async (owner, repo, token) => {
        try {
            let listaRotazioni = [];
            try {
                const urlRot = `https://api.github.com/repos/${owner}/${repo}/contents/rotazioni`;
                const resRot = await fetch(urlRot, { headers: { "Authorization": `token ${token}` } });
                if (resRot.ok) {
                    const filesRot = await resRot.json();
                    listaRotazioni = filesRot.filter(f => f.type === "file").map(f => f.name);
                }
            } catch(e) {}

            let alberoCompleto = [];
            try {
                const resRepo = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers: { "Authorization": `token ${token}` } });
                if (resRepo.ok) {
                    const repoData = await resRepo.json();
                    const urlTree = `https://api.github.com/repos/${owner}/${repo}/git/trees/${repoData.default_branch}?recursive=1`;
                    const resTree = await fetch(urlTree, { headers: { "Authorization": `token ${token}` } });
                    if (resTree.ok) {
                        const treeData = await resTree.json();
                        alberoCompleto = treeData.tree.map(f => f.path);
                    }
                }
            } catch(e) {}

            const mappaGlobale = { rotazioni: listaRotazioni, albero: alberoCompleto };
            const urlMappa = `https://api.github.com/repos/${owner}/${repo}/contents/mappa_file.json`;
            
            let shaMappa = null;
            try {
                const rM = await fetch(urlMappa, { headers: { "Authorization": `token ${token}` } });
                if (rM.ok) { const dM = await rM.json(); shaMappa = dM.sha; }
            } catch(e) {}

            await fetch(urlMappa, {
                method: "PUT",
                headers: { "Authorization": `token ${token}` },
                body: JSON.stringify({
                    message: "Update mappa globale per indicizzazione Firebase",
                    content: btoa(unescape(encodeURIComponent(JSON.stringify(mappaGlobale)))),
                    sha: shaMappa
                })
            });
        } catch (e) { console.error("Errore creazione mappa globale:", e); }
    };

    window.forzaMappa = async () => {
        const owner = document.getElementById('gh-owner').value.trim();
        const repo = document.getElementById('gh-repo').value.trim();
        const token = document.getElementById('gh-token').value.trim();
        const statusLog = document.getElementById('status-log-map');

        if (!owner || !repo || !token) {
            statusLog.innerHTML = "<i class='fa-solid fa-triangle-exclamation'></i> Compila Username, Repo e Token.";
            statusLog.style.color = "var(--danger)";
            return;
        }

        statusLog.innerHTML = "<i class='fa-solid fa-spinner fa-spin'></i> Rigenerazione mappa globale...";
        statusLog.style.color = "var(--text-main)";
        
        try {
            await window.aggiornaMappaFiles(owner, repo, token);
            statusLog.innerHTML = "<i class='fa-solid fa-circle-check'></i> Mappa rigenerata con successo!";
            statusLog.style.color = "var(--success)";
        } catch (e) {
            statusLog.innerHTML = "<i class='fa-solid fa-triangle-exclamation'></i> Errore rigenerazione mappa.";
            statusLog.style.color = "var(--danger)";
        }
    };

    window.caricaDatiCalendario = async () => {
        const owner = document.getElementById('gh-owner').value.trim();
        const repo = document.getElementById('gh-repo').value.trim();
        const token = document.getElementById('gh-token').value.trim();
        const statusLog = document.getElementById('status-log-cal');

        if (!owner || !repo || !token) {
            statusLog.innerHTML = "<i class='fa-solid fa-triangle-exclamation'></i> Compila Username, Repo e Token.";
            statusLog.style.color = "var(--danger)";
            return;
        }
        
        window.gestisciMemoriaToken(token, document.getElementById('remember-token').checked);
        statusLog.innerHTML = "<i class='fa-solid fa-spinner fa-spin'></i> Download configurazione...";
        statusLog.style.color = "var(--text-main)";

        const url = `https://api.github.com/repos/${owner}/${repo}/contents/moduli/calendario.js?t=${new Date().getTime()}`;
        
        try {
            let response = await fetch(url, { headers: { 'Authorization': `token ${token}` } });
            if (!response.ok) throw new Error("Errore: Impossibile scaricare calendario.js");
            
            const data = await response.json();
            calendarioSha = data.sha;
            calendarioContent = decodeURIComponent(escape(atob(data.content))); 
            
            const reVersion = /const VERSIONE_TURNI\s*=\s*"([^"]+)";/;
            const reDate = /const DATA_INIZIO_NUOVI_TURNI\s*=\s*"([^"]+)";/;
            const reReset = /const RESET_DOPO_AGGIORNAMENTO\s*=\s*(\{[\s\S]*?\});/;

            document.getElementById('cal-versione').value = (calendarioContent.match(reVersion) || [])[1] || "";
            document.getElementById('cal-data').value = (calendarioContent.match(reDate) || [])[1] || "";
            
            let resetMatch = calendarioContent.match(reReset);
            let switchesHtml = "";
            resetKeysOrder = [];
            if(resetMatch && resetMatch[1]) {
                let pairs = resetMatch[1].match(/(\w+):\s*(true|false)/g);
                if(pairs) {
                    pairs.forEach(p => {
                        let [k, v] = p.split(':');
                        k = k.trim();
                        v = v.trim() === 'true';
                        resetKeysOrder.push(k);
                        
                        switchesHtml += `
                            <div class="reset-row">
                                <span>${k}</span>
                                <label class="switch-cal">
                                    <input type="checkbox" id="reset_${k}" ${v ? 'checked' : ''}>
                                    <span class="slider-cal"></span>
                                </label>
                            </div>
                        `;
                    });
                }
            }
            document.getElementById('cal-reset-switches').innerHTML = switchesHtml;
            
            document.getElementById('calendario-editor').style.display = 'block';
            statusLog.innerHTML = "<i class='fa-solid fa-circle-check'></i> Editor pronto.";
            statusLog.style.color = "var(--success)";
            
        } catch (error) {
            statusLog.innerHTML = `<i class='fa-solid fa-triangle-exclamation'></i> ${error.message}`;
            statusLog.style.color = "var(--danger)";
        }
    };

    window.salvaDatiCalendario = async () => {
        const owner = document.getElementById('gh-owner').value.trim();
        const repo = document.getElementById('gh-repo').value.trim();
        const token = document.getElementById('gh-token').value.trim();
        const statusLog = document.getElementById('status-log-cal');

        statusLog.innerHTML = "<i class='fa-solid fa-spinner fa-spin'></i> Salvataggio modifiche...";
        statusLog.style.color = "var(--text-main)";

        let vVersione = document.getElementById('cal-versione').value.trim();
        let vData = document.getElementById('cal-data').value;
        
        let resetStrs = [];
        resetKeysOrder.forEach(k => {
            let isChecked = document.getElementById(`reset_${k}`).checked;
            resetStrs.push(`\n        ${k}: ${isChecked}`);
        });
        let vReset = `{${resetStrs.join(',')}\n    }`;

        let newContent = calendarioContent;
        newContent = newContent.replace(/const VERSIONE_TURNI\s*=\s*"([^"]*)";/, `const VERSIONE_TURNI = "${vVersione}";`);
        newContent = newContent.replace(/const DATA_INIZIO_NUOVI_TURNI\s*=\s*"([^"]*)";/, `const DATA_INIZIO_NUOVI_TURNI = "${vData}";`);
        newContent = newContent.replace(/const RESET_DOPO_AGGIORNAMENTO\s*=\s*(\{[\s\S]*?\});/, `const RESET_DOPO_AGGIORNAMENTO = ${vReset};`);

        const url = `https://api.github.com/repos/${owner}/${repo}/contents/moduli/calendario.js`;
        try {
            const b64Content = btoa(unescape(encodeURIComponent(newContent)));
            
            const putRes = await fetch(url, {
                method: 'PUT',
                headers: { 'Authorization': `token ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: `Aggiornamento config calendario via Admin a v${vVersione}`,
                    content: b64Content,
                    sha: calendarioSha
                })
            });

            if (putRes.ok) {
                const updatedData = await putRes.json();
                calendarioSha = updatedData.content.sha; 
                calendarioContent = newContent;
                
                statusLog.innerHTML = "<i class='fa-solid fa-spinner fa-spin'></i> Sincronizzazione Mappa...";
                await window.aggiornaMappaFiles(owner, repo, token);
                
                statusLog.innerHTML = "<i class='fa-solid fa-circle-check'></i> Configurazione aggiornata!";
                statusLog.style.color = "var(--success)";
            } else {
                throw new Error("Impossibile caricare il file modificato.");
            }
        } catch (error) {
            statusLog.innerHTML = `<i class='fa-solid fa-triangle-exclamation'></i> ${error.message}`;
            statusLog.style.color = "var(--danger)";
        }
    };

    window.caricaZip = async () => {
        const owner = document.getElementById('gh-owner').value.trim(); 
        const repo = document.getElementById('gh-repo').value.trim(); 
        const token = document.getElementById('gh-token').value.trim();
        const fileInput = document.getElementById('zip-file'); 
        const statusLog = document.getElementById('status-log-zip');

        if (!owner || !repo || !token) { 
            statusLog.innerHTML = "<i class='fa-solid fa-triangle-exclamation'></i> Compila credenziali."; 
            statusLog.style.color = "var(--danger)"; return; 
        }
        if (fileInput.files.length === 0) { 
            statusLog.innerHTML = "<i class='fa-solid fa-triangle-exclamation'></i> Seleziona un file .zip"; 
            statusLog.style.color = "var(--danger)"; return; 
        }

        window.gestisciMemoriaToken(token, document.getElementById('remember-token').checked);
        statusLog.innerHTML = "<i class='fa-solid fa-spinner fa-spin'></i> Lettura struttura ZIP..."; 
        statusLog.style.color = "var(--text-main)";

        try {
            const zip = await window.JSZip.loadAsync(fileInput.files[0]);
            const filesToUpload = []; const allPaths = [];

            zip.forEach((relPath, zipEntry) => { if (!zipEntry.dir && !relPath.includes('__MACOSX') && !relPath.includes('.DS_Store')) { filesToUpload.push(zipEntry); allPaths.push(relPath); } });
            if (filesToUpload.length === 0) { statusLog.innerHTML = "<i class='fa-solid fa-circle-info'></i> ZIP vuoto o non valido."; statusLog.style.color = "var(--warning)"; return; }

            let rootFolder = "";
            if (allPaths[0].split('/').length > 1) {
                let possibleRoot = allPaths[0].split('/')[0] + '/';
                if (allPaths.every(p => p.startsWith(possibleRoot))) rootFolder = possibleRoot;
            }

            let successCount = 0; let errorCount = 0;

            for (let i = 0; i < filesToUpload.length; i++) {
                const zipEntry = filesToUpload[i];
                let pathInRepo = zipEntry.name;
                if (rootFolder && pathInRepo.startsWith(rootFolder)) pathInRepo = pathInRepo.substring(rootFolder.length);
                
                statusLog.innerHTML = `<i class='fa-solid fa-spinner fa-spin'></i> Upload ${i + 1}/${filesToUpload.length}...`;
                // I file delle rotazioni mensili (cartella rotazioni/) non vanno piu' su GitHub: si caricano sul server
                // (si guarda il percorso originale nello ZIP: anche uno ZIP con dentro solo la cartella rotazioni viene riconosciuto)
                const fileRotazione = zipEntry.name.match(/(?:^|\/)rotazioni\/([^/]+\.(json|pdf|xlsx|xls))$/i);
                if (fileRotazione) {
                    try {
                        const blob = await zipEntry.async('blob');
                        const tokenServer = await window.ottieniTokenServer();
                        const fd = new FormData();
                        fd.append('nome', fileRotazione[1]);
                        fd.append('file', blob, fileRotazione[1]);
                        const r = await fetch(window.URL_BACKEND + '/api/rotazioni/gestione/file', { method: 'POST', headers: { 'Authorization': 'Bearer ' + tokenServer }, body: fd });
                        if (r.ok) successCount++; else errorCount++;
                    } catch (e) { errorCount++; }
                    continue;
                }

                const base64Data = await zipEntry.async("base64");
                const url = `https://api.github.com/repos/${owner}/${repo}/contents/${pathInRepo}`;

                let sha = undefined;
                try { const checkRes = await fetch(url, { headers: { 'Authorization': `token ${token}` } }); if (checkRes.ok) { sha = (await checkRes.json()).sha; } } catch(e) {} 

                const putRes = await fetch(url, { method: 'PUT', headers: { 'Authorization': `token ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ message: `Admin: ${pathInRepo}`, content: base64Data, sha: sha }) });
                if (putRes.ok) successCount++; else errorCount++;
            }

            statusLog.innerHTML = `<i class='fa-solid fa-spinner fa-spin'></i> Aggiornamento Mappa...`;
            await window.aggiornaMappaFiles(owner, repo, token);
            
            if (errorCount === 0) { 
                statusLog.innerHTML = `<i class='fa-solid fa-circle-check'></i> ${successCount} file caricati!`; 
                statusLog.style.color = "var(--success)"; 
                fileInput.value = ""; 
            } else { 
                statusLog.innerHTML = `<i class='fa-solid fa-triangle-exclamation'></i> ${successCount} ok, ${errorCount} errori.`; 
                statusLog.style.color = "var(--warning)"; 
            }

        } catch (error) { statusLog.innerHTML = "<i class='fa-solid fa-triangle-exclamation'></i> Errore ZIP."; statusLog.style.color = "var(--danger)"; }
    };

    // ==========================================================================================
    // PULIZIA REPOSITORY via server: pull, elimina in locale, un solo commit + push
    // ==========================================================================================
    let prInCorso = false;

    window.sincronizzaTokenDash = (da, a) => {
        const x = document.getElementById(da), y = document.getElementById(a);
        if (x && y) y.value = x.value;
    };

    window.chiamaPulizia = async (azione, body) => {
        const token = (document.getElementById('pr-token').value || document.getElementById('gt-token').value || '').trim();
        if (!window.URL_BACKEND) throw new Error("Collegamento al server non disponibile: aggiorna l'app.");
        if (!token) throw new Error('Inserisci il token dashboard del server.');
        if (document.getElementById('remember-token').checked) localStorage.setItem('dash_admin_token', token);
        else localStorage.removeItem('dash_admin_token');
        const res = await fetch(window.URL_BACKEND + '/api/admin/repo-pulizia/' + azione, {
            method: 'POST',
            headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
            body: JSON.stringify(body || {})
        });
        let j = null;
        try { j = await res.json(); } catch (_) { /* risposta senza corpo */ }
        if (!res.ok) throw new Error((j && j.errore) || ('Errore ' + res.status));
        return j;
    };

    // Aggiorna elenco e contatore con lo stato restituito dal server
    window.applicaStatoPulizia = (j) => {
        if (j.file) cacheFileAlbero = j.file.map((p) => ({ path: p, sha: '' }));
        document.getElementById('pr-pendenti-n').innerText = (j.pendenti || []).length;
        window.filtraElencoFile();
    };

    // Esegue un'operazione alla volta, con messaggio di attesa e blocco dei pulsanti
    window.eseguiPulizia = async (attesa, lavoro) => {
        if (prInCorso) return;
        const statusLog = document.getElementById('status-log-delete');
        const ids = ['pr-carica', 'pr-elimina', 'pr-push', 'pr-annulla'];
        prInCorso = true;
        ids.forEach((id) => { const b = document.getElementById(id); if (b) b.disabled = true; });
        statusLog.innerHTML = `<i class='fa-solid fa-spinner fa-spin'></i> ${attesa}`;
        statusLog.style.color = 'var(--text-main)';
        try {
            const r = await lavoro();
            statusLog.innerHTML = `<i class='fa-solid fa-circle-check'></i> ${r.messaggio}`;
            statusLog.style.color = r.avviso ? 'var(--warning)' : 'var(--success)';
        } catch (e) {
            statusLog.innerHTML = `<i class='fa-solid fa-triangle-exclamation'></i> ${e.message}`;
            statusLog.style.color = 'var(--danger)';
        } finally {
            prInCorso = false;
            ids.forEach((id) => { const b = document.getElementById(id); if (b) b.disabled = false; });
        }
    };

    window.caricaElencoFile = () => window.eseguiPulizia('Aggiornamento della repository sul server (pull)...', async () => {
        const j = await window.chiamaPulizia('carica');
        window.applicaStatoPulizia(j);
        document.getElementById('ricerca-file').value = '';
        window.filtraElencoFile();
        document.getElementById('file-manager-container').style.display = 'block';
        if (j.pullFatto) return { messaggio: `Repository aggiornata: ${j.file.length} file.` };
        return { messaggio: `${j.file.length} file. Ci sono eliminazioni in attesa: pull non eseguito, pubblicale o annullale per aggiornare.`, avviso: true };
    });

    window.disegnaElencoFile = (lista, isSearch = false) => {
        const container = document.getElementById('file-list');
        container.innerHTML = "";
        
        if (lista.length === 0) {
            container.innerHTML = "<div style='text-align:center; color:var(--text-muted); font-size:13px; padding: 20px;'><i class='fa-regular fa-folder-open'></i> Nessun file trovato.</div>";
            window.aggiornaContatoreSelezione();
            return;
        }

        if (isSearch) {
            lista.forEach((file, index) => {
                let icona = "<i class='fa-regular fa-file-lines'></i>";
                if (file.path.endsWith('.json')) icona = "<i class='fa-solid fa-file-code' style='color:#f57c00;'></i>";
                if (file.path.endsWith('.png') || file.path.endsWith('.jpg')) icona = "<i class='fa-regular fa-image' style='color:#0dcaf0;'></i>";
                if (file.path.endsWith('.html')) icona = "<i class='fa-brands fa-html5' style='color:#e34f26;'></i>";

                const row = document.createElement('div');
                row.className = "file-item";

                row.innerHTML = `
                    <input type="checkbox" id="chk_s_${index}" class="chk-file-delete file-checkbox" data-path="${file.path}" data-sha="${file.sha}" onchange="window.aggiornaContatoreSelezione()">
                    <label for="chk_s_${index}" style="word-break: break-all; cursor:pointer; flex: 1; display:flex; gap:8px; align-items:center;">${icona} ${file.path}</label>
                `;
                container.appendChild(row);
            });
        } else {
            let folders = {};
            lista.forEach(file => {
                let parts = file.path.split('/');
                let fileName = parts.pop();
                let dirName = parts.join('/') || '/ (Root)';
                if(!folders[dirName]) folders[dirName] = [];
                folders[dirName].push({name: fileName, path: file.path, sha: file.sha});
            });

            Object.keys(folders).sort().forEach((dir, dirIndex) => {
                const group = document.createElement('div');
                group.className = "folder-group";
                
                const header = document.createElement('div');
                header.className = "folder-header";
                header.innerHTML = `
                    <span class="folder-toggle-icon" id="icon_folder_${dirIndex}" onclick="window.toggleFolderVisibility('folder_${dirIndex}')"><i class="fa-solid fa-folder"></i></span>
                    <input type="checkbox" class="folder-checkbox" onchange="window.toggleFolderCheck('folder_${dirIndex}', this.checked)">
                    <span onclick="window.toggleFolderVisibility('folder_${dirIndex}')" style="flex: 1;">${dir}</span>
                `;
                
                const content = document.createElement('div');
                content.className = "folder-content";
                content.id = `folder_${dirIndex}`;
                content.style.display = "none";

                folders[dir].forEach((file, fileIndex) => {
                    let icona = "<i class='fa-regular fa-file-lines'></i>";
                    if (file.name.endsWith('.json')) icona = "<i class='fa-solid fa-file-code' style='color:#f57c00;'></i>";
                    if (file.name.endsWith('.png') || file.name.endsWith('.jpg')) icona = "<i class='fa-regular fa-image' style='color:#0dcaf0;'></i>";
                    if (file.name.endsWith('.html')) icona = "<i class='fa-brands fa-html5' style='color:#e34f26;'></i>";

                    const row = document.createElement('div');
                    row.className = "file-item";
                    row.innerHTML = `
                        <input type="checkbox" id="chk_f_${dirIndex}_${fileIndex}" class="chk-file-delete file-checkbox" data-path="${file.path}" data-sha="${file.sha}" onchange="window.aggiornaContatoreSelezione()">
                        <label for="chk_f_${dirIndex}_${fileIndex}" style="word-break: break-all; cursor:pointer; flex: 1; display:flex; gap:8px; align-items:center;">${icona} ${file.name}</label>
                    `;
                    content.appendChild(row);
                });

                group.appendChild(header);
                group.appendChild(content);
                container.appendChild(group);
            });
        }
        
        window.aggiornaContatoreSelezione();
    };

    window.toggleFolderVisibility = (folderId) => {
        const el = document.getElementById(folderId);
        const icon = document.getElementById('icon_' + folderId);
        if(el.style.display === 'none') {
            el.style.display = 'block';
            icon.innerHTML = '<i class="fa-regular fa-folder-open"></i>';
        } else {
            el.style.display = 'none';
            icon.innerHTML = '<i class="fa-solid fa-folder"></i>';
        }
    };

    window.toggleFolderCheck = (folderId, isChecked) => {
        const content = document.getElementById(folderId);
        const checkboxes = content.querySelectorAll('.chk-file-delete');
        checkboxes.forEach(chk => { chk.checked = isChecked; });
        window.aggiornaContatoreSelezione();
    };

    window.filtraElencoFile = () => {
        const query = document.getElementById('ricerca-file').value.toLowerCase().trim();
        if (query === "") {
            window.disegnaElencoFile(cacheFileAlbero, false); 
        } else {
            const filtrati = cacheFileAlbero.filter(f => f.path.toLowerCase().includes(query));
            window.disegnaElencoFile(filtrati, true); 
        }
    };

    window.selezionaTuttiFile = (seleziona) => {
        const checkboxes = document.querySelectorAll('.chk-file-delete');
        checkboxes.forEach(chk => chk.checked = seleziona);
        
        const folderCheckboxes = document.querySelectorAll('.folder-checkbox');
        folderCheckboxes.forEach(chk => chk.checked = seleziona);
        
        window.aggiornaContatoreSelezione();
    };

    window.aggiornaContatoreSelezione = () => {
        const count = document.querySelectorAll('.chk-file-delete:checked').length;
        document.getElementById('contatore-selezione').innerText = count;
    };

    window.preparaEliminazione = () => {
        const checkboxes = document.querySelectorAll('.chk-file-delete:checked');
        if (checkboxes.length === 0) { alert("Nessun file selezionato per l'eliminazione!"); return; }

        document.getElementById('delete-count-display').innerText = checkboxes.length;
        
        const listC = document.getElementById('delete-confirm-list');
        listC.innerHTML = "";
        checkboxes.forEach(chk => {
            const li = document.createElement('li');
            li.innerText = chk.getAttribute('data-path');
            listC.appendChild(li);
        });

        document.getElementById('modal-delete-confirm').style.display = 'flex';
    };

    window.chiudiModalElimina = () => {
        document.getElementById('modal-delete-confirm').style.display = 'none';
    };

    window.confermaEliminazione = () => {
        window.chiudiModalElimina();
        const percorsi = [...document.querySelectorAll('.chk-file-delete:checked')].map((c) => c.getAttribute('data-path'));
        if (!percorsi.length) return;
        return window.eseguiPulizia(`Rimozione di ${percorsi.length} file in locale sul server...`, async () => {
            const j = await window.chiamaPulizia('elimina', { percorsi });
            window.applicaStatoPulizia(j);
            return { messaggio: `${percorsi.length} file rimossi in locale. Premi Push per pubblicarli su GitHub.` };
        });
    };

    window.pubblicaPulizia = () => {
        const n = Number(document.getElementById('pr-pendenti-n').innerText) || 0;
        const domanda = n > 0
            ? `Pubblicare su GitHub l'eliminazione di ${n} file con un solo commit e aggiornare la mappa?`
            : 'Nessuna eliminazione in attesa: eseguo comunque il push di eventuali commit rimasti indietro?';
        if (!confirm(domanda)) return;
        return window.eseguiPulizia('Aggiornamento mappa, commit e push in corso...', async () => {
            const j = await window.chiamaPulizia('pubblica');
            window.applicaStatoPulizia({ file: j.file, pendenti: [] });
            if (j.commit) return { messaggio: `${j.eliminati} file eliminati e pubblicati con un solo commit!` };
            return { messaggio: 'Push eseguito: nulla di nuovo da committare.' };
        });
    };

    window.annullaPulizia = () => {
        const n = Number(document.getElementById('pr-pendenti-n').innerText) || 0;
        if (n === 0) { alert('Non ci sono eliminazioni in attesa.'); return; }
        if (!confirm(`Annullare l'eliminazione di ${n} file? I file verranno ripristinati.`)) return;
        return window.eseguiPulizia('Ripristino dei file...', async () => {
            const j = await window.chiamaPulizia('annulla');
            window.applicaStatoPulizia(j);
            return { messaggio: `${j.ripristinati} file ripristinati.` };
        });
    };

    window.initVarianti = (mode = 'multiple') => {
        if(variantiFp) variantiFp.destroy();
        // Fallback per sicurezza nel caso non sia ancora caricato il flatpickr
        if (window.flatpickr) {
            variantiFp = window.flatpickr("#var-date", {
                mode: mode,
                dateFormat: "Y-m-d",
                locale: "it"
            });
        } else {
            setTimeout(() => window.initVarianti(mode), 300);
        }
    };

    window.setVariantiMode = (mode) => {
        const btnSingola = document.getElementById('btn-mode-singola');
        const btnMultipla = document.getElementById('btn-mode-multipla');
        
        if (mode === 'multiple') {
            btnSingola.style.backgroundColor = 'var(--primary)';
            btnSingola.style.color = 'white';
            btnSingola.style.border = 'none';
            
            btnMultipla.style.backgroundColor = 'var(--surface-hover)';
            btnMultipla.style.color = 'var(--text-main)';
            btnMultipla.style.border = '1px solid var(--border-color)';
        } else {
            btnMultipla.style.backgroundColor = 'var(--primary)';
            btnMultipla.style.color = 'white';
            btnMultipla.style.border = 'none';
            
            btnSingola.style.backgroundColor = 'var(--surface-hover)';
            btnSingola.style.color = 'var(--text-main)';
            btnSingola.style.border = '1px solid var(--border-color)';
        }
        
        window.initVarianti(mode);
        document.getElementById('var-date').value = "";
    };

    window.salvaVarianti = async () => {
        const owner = document.getElementById('gh-owner').value.trim();
        const repo = document.getElementById('gh-repo').value.trim();
        const token = document.getElementById('gh-token').value.trim();
        const statusLog = document.getElementById('status-log-var');

        if (!owner || !repo || !token) {
            statusLog.innerHTML = "<i class='fa-solid fa-triangle-exclamation'></i> Compila Username, Repo e Token.";
            statusLog.style.color = "var(--danger)"; return;
        }

        if (!variantiFp || variantiFp.selectedDates.length === 0) {
            statusLog.innerHTML = "<i class='fa-solid fa-triangle-exclamation'></i> Seleziona le date.";
            statusLog.style.color = "var(--danger)"; return;
        }

        window.gestisciMemoriaToken(token, document.getElementById('remember-token').checked);
        statusLog.innerHTML = "<i class='fa-solid fa-spinner fa-spin'></i> Recupero json varianti...";
        statusLog.style.color = "var(--text-main)";

        const url = `https://api.github.com/repos/${owner}/${repo}/contents/presenza_varianti.json`;
        let sha = "";
        let jsonAttuale = {};

        try {
            let response = await fetch(url + `?t=${new Date().getTime()}`, { headers: { 'Authorization': `token ${token}` } });
            if (response.ok) {
                const data = await response.json();
                sha = data.sha;
                jsonAttuale = JSON.parse(decodeURIComponent(escape(atob(data.content))));
            } else if (response.status !== 404) {
                throw new Error("Errore nel recupero del file su GitHub.");
            }

            let dates = [];
            if (variantiFp.config.mode === 'multiple') {
                dates = variantiFp.selectedDates;
            } else if (variantiFp.config.mode === 'range') {
                let start = variantiFp.selectedDates[0];
                let end = variantiFp.selectedDates[1] || start;
                if (start) {
                    let curr = new Date(start);
                    curr.setHours(12, 0, 0, 0); 
                    let endG = new Date(end);
                    endG.setHours(12, 0, 0, 0);
                    while (curr <= endG) {
                        dates.push(new Date(curr));
                        curr.setDate(curr.getDate() + 1);
                    }
                }
            }

            let dateStrs = dates.map(d => {
                let t = new Date(d);
                return t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, '0') + "-" + String(t.getDate()).padStart(2, '0');
            });

            let lineeInput = document.getElementById('var-linee').value.trim();
            let lineeArr = lineeInput ? lineeInput.split(',').map(s => s.trim()).filter(s => s) : [];

            if (document.getElementById('var-pulisci').checked) {
                let dOggi = new Date();
                let oggiStr = dOggi.getFullYear() + "-" + String(dOggi.getMonth() + 1).padStart(2, '0') + "-" + String(dOggi.getDate()).padStart(2, '0');
                for (let key in jsonAttuale) {
                    if (key < oggiStr) {
                        delete jsonAttuale[key];
                    }
                }
            }

            dateStrs.forEach(dStr => {
                jsonAttuale[dStr] = lineeArr;
            });

            statusLog.innerHTML = "<i class='fa-solid fa-spinner fa-spin'></i> Salvataggio...";
            const nuovoContenuto = btoa(unescape(encodeURIComponent(JSON.stringify(jsonAttuale, null, 2))));

            const putResponse = await fetch(url, {
                method: 'PUT',
                headers: { 'Authorization': `token ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: `Aggiornate varianti di servizio via Admin Panel`,
                    content: nuovoContenuto,
                    sha: sha || undefined
                })
            });

            if (putResponse.ok) {
                statusLog.innerHTML = "<i class='fa-solid fa-spinner fa-spin'></i> Aggiornamento Mappa...";
                await window.aggiornaMappaFiles(owner, repo, token);
                statusLog.innerHTML = "<i class='fa-solid fa-circle-check'></i> Modifiche salvate!";
                statusLog.style.color = "var(--success)";
                variantiFp.clear();
                document.getElementById('var-linee').value = "";
            } else {
                throw new Error("Impossibile salvare il file.");
            }

        } catch (error) {
            statusLog.innerHTML = `<i class='fa-solid fa-triangle-exclamation'></i> ${error.message}`;
            statusLog.style.color = "var(--danger)";
        }
    };

    // ==========================================================================================
    // GESTIONE TURNI: il server elabora il PDF (ex Toolbox), aggiorna la repository e fa il push
    // ==========================================================================================
    let gtModo = 'normale';
    let gtInCorso = false;

    window.setModoGestioneTurni = (modo) => {
        gtModo = modo === 'varianti' ? 'varianti' : 'normale';
        const attivo = (b) => { b.style.backgroundColor = 'var(--primary)'; b.style.color = 'white'; b.style.border = 'none'; };
        const spento = (b) => { b.style.backgroundColor = 'var(--surface-hover)'; b.style.color = 'var(--text-main)'; b.style.border = '1px solid var(--border-color)'; };
        const bN = document.getElementById('btn-gt-normale'), bV = document.getElementById('btn-gt-varianti');
        if (!bN || !bV) return;
        if (gtModo === 'normale') { attivo(bN); spento(bV); } else { attivo(bV); spento(bN); }
        document.getElementById('gt-campi-normale').style.display = gtModo === 'normale' ? 'block' : 'none';
        document.getElementById('gt-campi-varianti').style.display = gtModo === 'varianti' ? 'block' : 'none';
    };

    window.avviaGestioneTurni = async () => {
        if (gtInCorso) return;
        const stato = document.getElementById('status-log-gt');
        const logBox = document.getElementById('gt-log');
        const barra = document.getElementById('gt-barra');
        const riemp = document.getElementById('gt-barra-riempimento');
        const btn = document.getElementById('gt-avvia');
        const errore = (msg) => { stato.innerHTML = `<i class='fa-solid fa-triangle-exclamation'></i> ${msg}`; stato.style.color = 'var(--danger)'; };

        const file = document.getElementById('gt-pdf').files[0];
        const token = document.getElementById('gt-token').value.trim();
        const data = document.getElementById('gt-data').value.trim();
        const evento = document.getElementById('gt-evento').value.trim();
        const testo = document.getElementById('gt-testo').value.trim();
        const nota = document.getElementById('gt-nota').value.trim();
        const nascondi = document.getElementById('gt-nascondi').checked;

        if (!window.URL_BACKEND) return errore("Collegamento al server non disponibile: aggiorna l'app.");
        if (!token) return errore('Inserisci il token dashboard del server.');
        if (!file) return errore('Seleziona il file PDF.');
        if (gtModo === 'normale' && !data) return errore('Inserisci la data di validità.');
        if (gtModo === 'varianti' && !evento) return errore("Inserisci il nome dell'evento.");

        const cosa = gtModo === 'normale' ? `turni dal ${data}` : `varianti "${evento}"`;
        if (!confirm(`Elaborare "${file.name}" (${cosa}) e pubblicare sulla repository GitHub?\n\nI file già presenti non vengono eliminati.`)) return;

        if (document.getElementById('remember-token').checked) localStorage.setItem('dash_admin_token', token);
        else localStorage.removeItem('dash_admin_token');

        const qs = new URLSearchParams({ modo: gtModo, nome: file.name, nota, nascondi: nascondi ? '1' : '0' });
        if (gtModo === 'normale') qs.set('data', data); else { qs.set('evento', evento); qs.set('testo', testo); }
        const intest = { 'Authorization': 'Bearer ' + token };

        gtInCorso = true;
        btn.disabled = true;
        logBox.style.display = 'block'; logBox.textContent = '';
        barra.style.display = 'block'; riemp.style.width = '0%';
        stato.style.color = 'var(--text-main)';
        stato.innerHTML = "<i class='fa-solid fa-spinner fa-spin'></i> Invio del PDF al server...";

        const fine = () => { gtInCorso = false; btn.disabled = false; };
        try {
            const res = await fetch(window.URL_BACKEND + '/api/admin/turni-gestione/avvia?' + qs.toString(), {
                method: 'POST', headers: { ...intest, 'Content-Type': 'application/pdf' }, body: file
            });
            let r = null;
            try { r = await res.json(); } catch (_) { /* risposta senza corpo */ }
            let jobId = r && r.jobId;
            if (res.status === 409 && jobId) {
                logBox.textContent += "C'era già un'elaborazione in corso: ne mostro l'avanzamento.\n";
            } else if (!res.ok || !jobId) {
                throw new Error((r && r.errore) || ('Errore ' + res.status));
            }

            stato.innerHTML = "<i class='fa-solid fa-spinner fa-spin'></i> Elaborazione in corso sul server (può servire qualche minuto)...";
            let dopo = 0, erroriRete = 0;
            while (true) {
                await new Promise((ok) => setTimeout(ok, 1500));
                let s;
                try {
                    const rr = await fetch(window.URL_BACKEND + '/api/admin/turni-gestione/job/' + jobId + '?dopo=' + dopo, { headers: intest });
                    s = await rr.json();
                    if (!rr.ok) throw new Error(s.errore || ('Errore ' + rr.status));
                    erroriRete = 0;
                } catch (e) {
                    if (++erroriRete >= 8) throw new Error('Connessione al server persa: ' + e.message);
                    continue;
                }
                if (s.righe && s.righe.length) {
                    const staInFondo = logBox.scrollTop + logBox.clientHeight >= logBox.scrollHeight - 30;
                    logBox.textContent += s.righe.map((x) => x.msg).join('\n') + '\n';
                    if (staInFondo) logBox.scrollTop = logBox.scrollHeight;
                    dopo = s.ultimo;
                }
                riemp.style.width = Math.round((s.progresso || 0) * 100) + '%';
                if (s.stato === 'completato') {
                    riemp.style.width = '100%';
                    stato.innerHTML = "<i class='fa-solid fa-circle-check'></i> Turni elaborati e pubblicati!";
                    stato.style.color = 'var(--success)';
                    document.getElementById('gt-pdf').value = '';
                    break;
                }
                if (s.stato === 'errore') {
                    errore(s.errore || 'Elaborazione non riuscita.');
                    break;
                }
            }
        } catch (e) {
            errore(e.message);
        } finally {
            fine();
        }
    };

    // ==========================================
    // AZIONI DI AVVIO DEL MOTORE ADMIN
    // ==========================================
    setTimeout(() => {
        const savedToken = localStorage.getItem('gh_admin_token');
        if (savedToken && document.getElementById('gh-token')) {
            document.getElementById('gh-token').value = savedToken;
            document.getElementById('remember-token').checked = true;
        }
        const savedDash = localStorage.getItem('dash_admin_token');
        if (savedDash && document.getElementById('gt-token')) document.getElementById('gt-token').value = savedDash;
        if (savedDash && document.getElementById('pr-token')) document.getElementById('pr-token').value = savedDash;
        window.setModoGestioneTurni('normale');
        window.initVarianti('multiple');
    }, 500);
      } 
