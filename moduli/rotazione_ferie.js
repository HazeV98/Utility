import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where, addDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// ==========================================================================================
// MODULO ROTAZIONE FERIE (unione di ui_rotazione_ferie.js + rotazione_ferie.js)
// - initUIRotazioneFerie(): inietta l'HTML/CSS delle modali
// - avviaMotoreRotazioneFerie(db, auth): logica (funzioni esposte su window)
// ==========================================================================================

// ==========================================
// PARTE UI (ex ui_rotazione_ferie.js)
// ==========================================
export function initUIRotazioneFerie() {
    if (document.getElementById('modal-rotazione-ferie-main')) return;

    // Iniezione CSS specifico
    const style = document.createElement('style');
    style.innerHTML = `
        /* FIX FORZATO: Modale a finestra al centro dello schermo */
        #modal-rotazione-ferie-main {
            background-color: rgba(0, 0, 0, 0.5) !important;
            align-items: center !important;
            justify-content: center !important;
            padding: 0 !important;
        }

        .ferie-header {
            width: 100%;
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 20px;
            border-bottom: 1px solid var(--border-color);
            padding-bottom: 15px;
            flex-shrink: 0;
        }

        .ferie-header h2 { margin: 0; color: var(--primary); font-size: 24px; font-weight: 800; display: flex; align-items: center; gap: 8px; letter-spacing: -0.5px; }

        /* VISTE E CONTENITORI */
        .ferie-view-container { width: 100%; display: none; flex-direction: column; gap: 16px; text-align: center; }
        
        /* PULSANTI TOP BAR */
        .ferie-top-actions { width: 100%; display: flex; gap: 12px; margin-bottom: 20px; flex-shrink: 0;}
        .ferie-btn-top { flex: 1; padding: 14px 10px; font-size: 13px; font-weight: 700; border-radius: 12px; border: none; cursor: pointer; color: white; display: flex; align-items: center; justify-content: center; gap: 6px; box-shadow: var(--shadow-sm); transition: all 0.2s; }
        .ferie-btn-top:active { transform: scale(0.97); }

        /* CARDS */
        .ferie-card { background: var(--surface); padding: 24px; border-radius: var(--radius-lg); box-shadow: var(--shadow-md); text-align: left; margin-bottom: 16px; border: 1px solid var(--border-color); }
        .ferie-card-suggested { background: var(--warning-light); border: 2px solid var(--warning); padding: 24px; border-radius: var(--radius-lg); box-shadow: var(--shadow-md); text-align: left; margin-bottom: 16px; position: relative; }
        .ferie-card-suggested::before { content: "✨ MATCH IDEALE"; position: absolute; top: -12px; right: 20px; background: var(--warning); color: #fff; font-size: 11px; font-weight: 800; padding: 4px 10px; border-radius: 12px; letter-spacing: 0.5px; box-shadow: 0 2px 5px rgba(242, 166, 0, 0.3); }

        /* PULSANTI GENERALI */
        .ferie-btn-action { background-color: var(--success); color: white; border: none; padding: 16px; font-size: 15px; font-weight: 700; border-radius: var(--radius-md); cursor: pointer; width: 100%; transition: all 0.2s; margin-top: 10px; display: flex; justify-content: center; align-items: center; gap: 8px; box-shadow: 0 4px 12px rgba(15,157,88,0.2); flex-shrink: 0;}
        .ferie-btn-action:hover { transform: translateY(-2px); filter: brightness(1.05); }
        .ferie-btn-action:active { transform: translateY(1px); box-shadow: none; }
        
        /* FORM ELEMENTS */
        .ferie-input-field { width: 100%; padding: 14px; margin-bottom: 16px; border: 2px solid var(--border-color); border-radius: var(--radius-md); box-sizing: border-box; font-size: 15px; background-color: var(--surface); color: var(--text-main); font-family: inherit; transition: all 0.2s;}
        .ferie-input-field:focus { border-color: var(--primary); outline: none; box-shadow: 0 0 0 4px var(--primary-glow); }
        
        .ferie-warning-box { background: var(--warning-light); color: var(--warning); padding: 16px; border-radius: var(--radius-md); font-size: 14px; text-align: left; margin-bottom: 20px; border: 1px dashed var(--warning-border); display: flex; gap: 10px; align-items: flex-start; }
        .ferie-section-title { font-size: 12px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; margin: 24px 0 10px 0; border-bottom: 2px solid var(--border-color); padding-bottom: 6px; letter-spacing: 0.5px; }

        /* TABS */
        .ferie-tabs { display: flex; background: var(--surface-hover); border-radius: var(--radius-md); overflow: hidden; margin-bottom: 20px; width: 100%; border: 1px solid var(--border-color); padding: 4px; flex-shrink: 0;}
        .ferie-tab-btn { flex: 1; padding: 12px; text-align: center; font-weight: 600; color: var(--text-muted); cursor: pointer; background: transparent; border: none; border-radius: 10px; transition: all 0.2s; font-size: 15px; display: flex; align-items: center; justify-content: center; gap: 8px; }
        .ferie-tab-btn.active { background: var(--surface); color: var(--primary); box-shadow: var(--shadow-sm); }

        /* CHECKBOXES E BADGES */
        .ferie-checkbox-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 20px; }
        .ferie-checkbox-label { display: flex; align-items: center; gap: 10px; font-size: 14px; font-weight: 500; background: var(--surface-hover); padding: 12px; border-radius: 10px; border: 1px solid var(--border-color); cursor: pointer; color: var(--text-main); }
        .ferie-checkbox-label input[type="checkbox"] { width: 18px; height: 18px; margin: 0; accent-color: var(--primary); cursor: pointer; }
        
        .badge-estivo { background: #fff3e0; color: #e65100; padding: 6px 12px; border-radius: 14px; font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; gap: 6px; margin-bottom: 6px; border: 1px solid #ffe0b2;}
        .badge-invernale { background: #e3f2fd; color: #0d47a1; padding: 6px 12px; border-radius: 14px; font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; gap: 6px; margin-bottom: 6px; border: 1px solid #bbdefb;}
        .badge-cerco { background: var(--surface-hover); color: var(--text-muted); padding: 6px 12px; border-radius: 14px; font-size: 12px; font-weight: 600; display: inline-flex; align-items: center; gap: 6px; border: 1px dashed var(--border-color);}
        .badge-scambiato { background: var(--danger-light); color: var(--danger); padding: 2px 8px; border-radius: 6px; font-size: 10px; margin-left: 8px; border: 1px solid var(--danger-border); }
        
        .ferie-action-icon { background: var(--surface-hover); border: 1px solid var(--border-color); border-radius: 50%; width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; text-decoration: none; font-size: 20px; color: var(--text-main); cursor: pointer; transition: all 0.2s; box-shadow: var(--shadow-sm); flex-shrink: 0;}
        .ferie-action-icon:active { transform: scale(0.95); background: var(--border-color); }
        .ferie-action-icon.btn-wa { background: #25D366; border-color: #25D366; color: white; }
        .ferie-action-icon.btn-wa:active { background: #128C7E; border-color: #128C7E; }

        .ferie-contact-actions { display: flex; flex-direction: column; justify-content: center; gap: 10px; padding-left: 15px; border-left: 1px dashed var(--border-color); }
        .ferie-result-banner { text-align: center; margin-bottom: 20px; font-size: 15px; font-weight: 600; background: var(--surface); color: var(--text-main); padding: 14px; border-radius: var(--radius-md); box-shadow: var(--shadow-sm); border: 1px solid var(--border-color); }
    `;
    document.head.appendChild(style);

    // Iniezione HTML Principale - Modale Finestra
    const container = document.createElement('div');
    container.id = 'modal-rotazione-ferie-main';
    container.className = 'modal-overlay';
    container.onclick = (e) => { window.chiudiSuSfondo(e, 'modal-rotazione-ferie-main') };

    container.innerHTML = `
        <div class="modal-content" style="max-width: 500px; height: 85vh; display: flex; flex-direction: column; padding: 20px; position: relative;">
            
            <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 20px; top: 20px; font-size: 24px; cursor: pointer; color: var(--text-muted); transition: 0.2s;" onmouseover="this.style.color='var(--danger)'" onmouseout="this.style.color='var(--text-muted)'" onclick="window.chiudiModal('modal-rotazione-ferie-main')"></i>
            
            <div class="ferie-header" style="border: none; margin-bottom: 10px; padding-bottom: 0;">
                <h2 style="margin-top: 0; border-bottom: 1px solid var(--border-color); padding-bottom: 15px; width: 100%;">
                    <i class="fa-solid fa-umbrella-beach"></i> Ferie
                </h2>
            </div>

            <!-- Area scrollabile -->
            <div style="flex: 1; min-height: 0; overflow-y: auto; padding-right: 10px; display: flex; flex-direction: column; padding-bottom: 20px;">
                
                <div id="ferie-top-actions-bar" style="display: none; flex-direction: column; gap: 12px; margin-bottom: 20px; width: 100%; flex-shrink: 0;">
                    <div class="ferie-top-actions" style="margin-bottom: 0;">
                        <button class="ferie-btn-top" style="background: var(--primary);" onclick="window.apriModaleCondivisioneFerie()"><i class="fa-solid fa-pen-to-square"></i> I Tuoi Dati</button>
                        <button class="ferie-btn-top" style="background: var(--danger);" onclick="window.revocaCondivisioneFerie()"><i class="fa-solid fa-user-slash"></i> Annulla Condivisione</button>
                    </div>
                    <button class="ferie-btn-action" style="margin-top: 0; background-color: var(--success);" onclick="window.mostraMieFerie()"><i class="fa-solid fa-calendar-days"></i> Le mie ferie</button>
                </div>


                <div id="ferie-view-no-auth" class="ferie-view-container">
                    <div class="ferie-card" style="text-align: center;">
                        <i class="fa-solid fa-lock" style="font-size: 48px; color: var(--text-muted); margin-bottom: 16px;"></i>
                        <h3 style="color: var(--text-main); margin-top: 0; font-weight: 800;">Accesso Richiesto</h3>
                        <p style="color: var(--text-muted); font-size: 15px; margin-bottom: 24px;">Devi aver effettuato l'accesso per entrare in questa sezione.</p>
                        <button class="ferie-btn-action" style="background-color: var(--primary); margin: 0 auto;" onclick="window.chiudiModal('modal-rotazione-ferie-main')"><i class="fa-solid fa-house"></i> Torna alla Home</button>
                    </div>
                </div>

                <div id="ferie-view-opt-in" class="ferie-view-container">
                    <div class="ferie-card" style="text-align: center;">
                        <i class="fa-solid fa-handshake" style="font-size: 48px; color: var(--primary); margin-bottom: 16px;"></i>
                        <h3 style="color: var(--primary); margin-top: 0; font-weight: 800;">Condividi per accedere</h3>
                        <p style="color: var(--text-main); font-size: 15px; margin-bottom: 24px;">Solo chi condivide le proprie ferie può cercare e proporre scambi agli altri colleghi.</p>
                        
                        <div id="ferie-strike-warning" class="ferie-warning-box">
                            <i class="fa-solid fa-triangle-exclamation" style="font-size: 24px;"></i>
                            <div>
                                <strong style="display:block; margin-bottom:4px;">Regola Anti-Furbetti</strong>
                                Se revochi ripetutamente la condivisione per "sbirciare" senza farti vedere, l'accesso a questa sezione verrà bloccato permanentemente.
                            </div>
                        </div>
                        
                        <button class="ferie-btn-action" onclick="window.apriModaleCondivisioneFerie()"><i class="fa-solid fa-share-nodes"></i> Inserisci le tue ferie</button>
                    </div>
                </div>

                <div id="ferie-view-blocked" class="ferie-view-container">
                    <div class="ferie-card" style="text-align: center; background: var(--danger-light); border-color: var(--danger-border);">
                        <i class="fa-solid fa-ban" style="font-size: 48px; color: var(--danger); margin-bottom: 16px;"></i>
                        <h3 style="color: var(--danger); margin-top: 0; font-weight: 800;">Accesso Bloccato</h3>
                        <p style="color: var(--text-main); font-size: 15px; margin-bottom: 24px;">Hai superato il limite massimo di 3 revoche. L'accesso alla sezione ferie è stato disabilitato per il tuo account.</p>
                        <button class="ferie-btn-action" style="background-color: var(--text-muted); margin: 0 auto;" onclick="window.chiudiModal('modal-rotazione-ferie-main')"><i class="fa-solid fa-house"></i> Chiudi</button>
                    </div>
                </div>

                <div id="ferie-view-main" class="ferie-view-container">
                    <div class="ferie-tabs">
                        <button id="ferie-tab-cerca" class="ferie-tab-btn active" onclick="window.switchTabFerie('cerca')"><i class="fa-solid fa-magnifying-glass"></i> Ricerca</button>
                        <button id="ferie-tab-bacheca" class="ferie-tab-btn" onclick="window.switchTabFerie('bacheca')"><i class="fa-solid fa-thumbtack"></i> Bacheca</button>
                    </div>

                    <div id="ferie-panel-cerca">
                        <div class="ferie-card" style="padding: 20px;">
                            <label style="font-size: 12px; font-weight: 700; color: var(--text-muted); display: block; margin-bottom: 8px;">ANNO RICERCA</label>
                            <input type="number" id="ferie-searchAnno" class="ferie-input-field" onchange="window.eseguiRicercaFerie()">
                            
                            <label style="font-size: 12px; font-weight: 700; color: var(--text-muted); display: block; margin-bottom: 8px;">FILTRO MANSIONE</label>
                            <select id="ferie-searchMansione" class="ferie-input-field" onchange="window.eseguiRicercaFerie()">
                                <option value="Tutte">Tutte le mansioni</option>
                                <option value="Marinaio">Marinaio</option>
                                <option value="Preposto al comando">Preposto al comando</option>
                                <option value="Comandante">Comandante</option>
                                <option value="Timoniere">Timoniere</option>
                                <option value="Marinaio polivalente">Marinaio polivalente</option>
                                <option value="Direttore di macchina">Direttore di macchina</option>
                            </select>
                            
                            <label style="font-size: 12px; font-weight: 700; color: var(--text-muted); display: block; margin-bottom: 8px;">FILTRO PERIODO</label>
                            <select id="ferie-searchPeriodo" class="ferie-input-field" style="margin-bottom: 0;" onchange="window.eseguiRicercaFerie()">
                                <option value="">Tutti i periodi</option>
                                <optgroup label="Ferie Estive" id="ferie-optgroup-estive-ricerca"></optgroup>
                                <optgroup label="Ferie Invernali" id="ferie-optgroup-invernali-ricerca"></optgroup>
                            </select>
                        </div>
                        
                        <div class="ferie-result-banner">
                            Risultati Ferie Anno: <span id="ferie-span-anno-ricerca" style="font-size: 18px; color: var(--primary); font-weight: 800; margin-left: 5px;"></span>
                        </div>

                        <div id="ferie-suggeriti-ricerca-container" style="display: none; margin-bottom: 20px;"><div id="ferie-suggeriti-ricerca"></div></div>
                        <div id="ferie-risultati-ricerca"></div>
                    </div>

                    <div id="ferie-panel-bacheca" style="display: none;">
                        <button class="ferie-btn-action" style="margin-top: 0; margin-bottom: 20px;" onclick="window.apriModaleAnnuncioFerie()"><i class="fa-solid fa-plus"></i> Inserisci Annuncio</button>
                        
                        <div class="ferie-card" style="padding: 20px; margin-bottom: 20px;">
                            <label style="font-size: 12px; font-weight: 700; color: var(--text-muted); display: block; margin-bottom: 8px;">FILTRA ANNUNCI PER MANSIONE</label>
                            <select id="ferie-filtroMansioneBacheca" class="ferie-input-field" style="margin-bottom: 0;" onchange="window.caricaBachecaFerie()">
                                <option value="Tutte">Tutte le mansioni</option>
                                <option value="Marinaio">Marinaio</option>
                                <option value="Preposto al comando">Preposto al comando</option>
                                <option value="Comandante">Comandante</option>
                                <option value="Timoniere">Timoniere</option>
                                <option value="Marinaio polivalente">Marinaio polivalente</option>
                                <option value="Direttore di macchina">Direttore di macchina</option>
                            </select>
                        </div>

                        <div id="ferie-suggeriti-bacheca-container" style="display: none; margin-bottom: 20px;"><div id="ferie-suggeriti-bacheca"></div></div>
                        <div id="ferie-lista-annunci"></div>
                    </div>
                </div>
            </div>
        </div>

        <!-- MODALE SECONDARIA: CONDIVISIONE FERIE -->
        <div id="modal-condivisione-ferie" class="modal-overlay" style="z-index: 7500; display: none;" onclick="window.chiudiSuSfondo(event, 'modal-condivisione-ferie')">
            <div class="modal-content" style="max-width: 500px; height: 85vh; display: flex; flex-direction: column; padding: 20px; position: relative;">
                <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 20px; top: 20px; font-size: 24px; cursor: pointer; color: var(--text-muted); transition: 0.2s;" onmouseover="this.style.color='var(--danger)'" onmouseout="this.style.color='var(--text-muted)'" onclick="window.chiudiModal('modal-condivisione-ferie')"></i>
                
                <h3 style="text-align: center; margin-top: 0; margin-bottom: 20px; color: var(--text-main); font-weight: 800; border-bottom: 1px solid var(--border-color); padding-bottom: 15px; flex-shrink: 0;"><i class="fa-solid fa-clipboard-user" style="color: var(--primary);"></i> Le mie Ferie</h3>

                <div style="flex: 1; min-height: 0; overflow-y: auto; padding-right: 10px; display: flex; flex-direction: column;">
                    <div class="ferie-section-title">DATI PERSONALI</div>
                    <input type="text" id="ferie-regNome" class="ferie-input-field" placeholder="Nome *">
                    <input type="text" id="ferie-regCognome" class="ferie-input-field" placeholder="Cognome *">
                    <input type="text" id="ferie-regProgressivo" class="ferie-input-field" placeholder="Numero omonimia es. 02 (Opzionale)">
                    <input type="text" id="ferie-regMatricola" class="ferie-input-field" placeholder="Matricola *">
                    <input type="tel" id="ferie-regTelefono" class="ferie-input-field" placeholder="Telefono *">
                    
                    <label style="font-size: 12px; font-weight: 700; color: var(--text-muted); display: block; margin-bottom: 8px;">MANSIONE *</label>
                    <select id="ferie-regMansione" class="ferie-input-field">
                        <option value="Marinaio">Marinaio</option>
                        <option value="Preposto al comando">Preposto al comando</option>
                        <option value="Comandante">Comandante</option>
                        <option value="Timoniere">Timoniere</option>
                        <option value="Marinaio polivalente">Marinaio polivalente</option>
                        <option value="Direttore di macchina">Direttore di macchina</option>
                    </select>

                    <div class="ferie-section-title">FERIE ASSEGNATE ALL'ASSUNZIONE</div>
                    <label style="font-size: 12px; font-weight: 700; color: var(--text-muted); display: block; margin-bottom: 8px;">ANNO DI RIFERIMENTO *</label>
                    <input type="number" id="ferie-regAnno" class="ferie-input-field" placeholder="Es. 2024">
                    
                    <div style="display: flex; gap: 12px;">
                        <div style="flex: 1;">
                            <label style="font-size: 11px; font-weight: 700; color: var(--text-muted); display: block; margin-bottom: 8px;">PERIODO ESTIVO *</label>
                            <select id="ferie-regEstive" class="ferie-input-field"></select>
                        </div>
                        <div style="flex: 1;">
                            <label style="font-size: 11px; font-weight: 700; color: var(--text-muted); display: block; margin-bottom: 8px;">PERIODO INVERNALE *</label>
                            <select id="ferie-regInvernali" class="ferie-input-field"></select>
                        </div>
                    </div>

                    <div class="ferie-section-title">FERIE ATTUALI CAMBIATE (OPZIONALE)</div>
                    <p style="font-size: 12px; color: var(--text-muted); margin-top: 0; margin-bottom: 12px; line-height: 1.4;">Compila solo se nel tempo hai cambiato gruppo ferie rispetto a quello assegnato all'assunzione.</p>
                    <div style="display: flex; gap: 12px;">
                        <div style="flex: 1;">
                            <label style="font-size: 11px; font-weight: 700; color: var(--text-muted); display: block; margin-bottom: 8px;">NUOVO ESTIVO</label>
                            <select id="ferie-currEstive" class="ferie-input-field"></select>
                        </div>
                        <div style="flex: 1;">
                            <label style="font-size: 11px; font-weight: 700; color: var(--text-muted); display: block; margin-bottom: 8px;">NUOVO INVERNALE</label>
                            <select id="ferie-currInvernali" class="ferie-input-field"></select>
                        </div>
                    </div>

                    <button id="ferie-btnSalvaFerie" class="ferie-btn-action" onclick="window.salvaFerie()" style="margin-bottom: 20px;"><i class="fa-solid fa-floppy-disk"></i> Salva Dati Profilo</button>
                </div>
            </div>
        </div>

        <!-- MODALE SECONDARIA: NUOVO ANNUNCIO -->
        <div id="modal-annuncio-ferie" class="modal-overlay" style="z-index: 7500; display: none;" onclick="window.chiudiSuSfondo(event, 'modal-annuncio-ferie')">
            <div class="modal-content" style="max-width: 500px; height: 85vh; display: flex; flex-direction: column; padding: 20px; position: relative;">
                <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 20px; top: 20px; font-size: 24px; cursor: pointer; color: var(--text-muted); transition: 0.2s;" onmouseover="this.style.color='var(--danger)'" onmouseout="this.style.color='var(--text-muted)'" onclick="window.chiudiModal('modal-annuncio-ferie')"></i>
                
                <h3 id="ferie-titoloModalAnnuncio" style="margin-top: 0; margin-bottom: 20px; color: var(--text-main); font-weight: 800; border-bottom: 1px solid var(--border-color); padding-bottom: 15px; flex-shrink: 0;"><i class="fa-solid fa-bullhorn" style="color: var(--primary);"></i> Nuovo Annuncio</h3>
                
                <div style="flex: 1; min-height: 0; overflow-y: auto; padding-right: 10px; display: flex; flex-direction: column;">
                    <input type="hidden" id="ferie-editAdId">

                    <label style="font-size: 12px; font-weight: 700; color: var(--text-muted); display: block; margin-bottom: 8px;">TIPO FERIE DA SCAMBIARE *</label>
                    <select id="ferie-adTipoFerie" class="ferie-input-field" onchange="window.aggiornaFormAnnuncioFerie()">
                        <option value="estive">☀️ Estive</option>
                        <option value="invernali">❄️ Invernali</option>
                    </select>
                    
                    <label style="font-size: 12px; font-weight: 700; color: var(--text-muted); display: block; margin-bottom: 8px;">ANNO DI RIFERIMENTO DELLO SCAMBIO *</label>
                    <input type="number" id="ferie-adAnnoRiferimento" class="ferie-input-field" placeholder="Es. 2026">

                    <div style="background: var(--surface-hover); padding: 16px; border-radius: var(--radius-md); border: 1px dashed var(--border-color); margin-bottom: 16px;">
                        <label style="font-size: 12px; font-weight: 800; color: var(--primary); display: block; margin-bottom: 10px;"><i class="fa-solid fa-arrow-right-from-bracket"></i> CEDO IL PERIODO:</label>
                        <select id="ferie-adPeriodoOfferto" class="ferie-input-field" style="margin-bottom: 0; border-color: var(--primary);"></select>
                    </div>
                    
                    <div style="background: var(--surface-hover); padding: 16px; border-radius: var(--radius-md); border: 1px dashed var(--border-color); margin-bottom: 16px;">
                        <label style="font-size: 12px; font-weight: 800; color: var(--success); display: block; margin-bottom: 10px;"><i class="fa-solid fa-arrow-right-to-bracket"></i> IN CAMBIO CERCO:</label>
                        <select id="ferie-adCercoTipo" class="ferie-input-field" onchange="window.aggiornaFormAnnuncioFerie()">
                            <option value="mesi">Mesi Generici (Es. Agosto o Luglio)</option>
                            <option value="periodo">Un Periodo Specifico Esatto</option>
                        </select>
                        
                        <div id="ferie-cerco-mesi-container"><div id="ferie-checkboxes-mesi" class="ferie-checkbox-grid" style="margin-bottom:0;"></div></div>
                        <div id="ferie-cerco-periodo-container" style="display:none;"><select id="ferie-adPeriodoCercato" class="ferie-input-field" style="margin-bottom: 0; border-color: var(--success);"></select></div>
                    </div>
                    
                    <button id="ferie-btnSalvaAnnuncio" class="ferie-btn-action" onclick="window.pubblicaAnnuncioFerie()" style="margin-bottom: 20px;"><i class="fa-solid fa-paper-plane"></i> Pubblica Annuncio</button>
                </div>
            </div>
        </div>

                <!-- MODALE SECONDARIA: LE MIE FERIE -->
        <div id="modal-mie-ferie" class="modal-overlay" style="z-index: 7500; display: none;" onclick="window.chiudiSuSfondo(event, 'modal-mie-ferie')">
            <div class="modal-content" style="max-width: 500px; height: 85vh; display: flex; flex-direction: column; padding: 20px; position: relative;">
                <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 20px; top: 20px; font-size: 24px; cursor: pointer; color: var(--text-muted); transition: 0.2s;" onmouseover="this.style.color='var(--danger)'" onmouseout="this.style.color='var(--text-muted)'" onclick="window.chiudiModal('modal-mie-ferie')"></i>
                
                <h3 style="text-align: center; margin-top: 0; margin-bottom: 20px; color: var(--text-main); font-weight: 800; border-bottom: 1px solid var(--border-color); padding-bottom: 15px; flex-shrink: 0;"><i class="fa-solid fa-calendar-days" style="color: var(--success);"></i> Prospetto Ferie</h3>

                <div id="lista-mie-ferie-container" style="flex: 1; min-height: 0; overflow-y: auto; padding-right: 10px; display: flex; flex-direction: column; gap: 12px; padding-bottom: 20px;">
                </div>
            </div>
        </div>

    `;
    document.body.appendChild(container);
}

// ==========================================
// PARTE LOGICA (ex rotazione_ferie.js)
// ==========================================
export function avviaMotoreRotazioneFerie(db, auth) {
    
    // Variabili di stato interne (Closures)
    let currentUser = auth.currentUser;
    let userDataPrivate = {};
    let myFerieData = null;
    let myAnnunciAttivi = [];
    let jsonFerie = { estive: [], invernali: [] };
    let bachecaAdsCache = {}; 
    const isAdmin = localStorage.getItem('dev_mode_active') === 'true';

    const mesiEstivi = ["Giugno", "Luglio", "Agosto", "Settembre"];
    const mesiInvernali = ["Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Ottobre", "Novembre", "Dicembre"];

    // ==========================================
    // FUNZIONI DI INIZIALIZZAZIONE E STATO
    // ==========================================
    
    const nascondiTuttoFerie = () => { 
        document.querySelectorAll('.ferie-view-container').forEach(e => e.style.display='none'); 
    };

    const loadJSONFerie = async () => {
        try {
            const res = await fetch('rotazione_ferie.json');
            jsonFerie = await res.json();
            const pop = (el, arr, sub = false) => {
                if(!el) return; el.innerHTML = sub ? '' : '<option value="">-- Seleziona --</option>';
                arr.forEach(i => { const o = document.createElement('option'); o.value = i.n; o.innerText = i.n; el.appendChild(o); });
            };
            const lists = [document.getElementById('ferie-regEstive'), document.getElementById('ferie-regInvernali'), document.getElementById('ferie-currEstive'), document.getElementById('ferie-currInvernali')];
            pop(lists[0], jsonFerie.estive); pop(lists[1], jsonFerie.invernali); pop(lists[2], jsonFerie.estive); pop(lists[3], jsonFerie.invernali);
            pop(document.getElementById('ferie-optgroup-estive-ricerca'), jsonFerie.estive, true); pop(document.getElementById('ferie-optgroup-invernali-ricerca'), jsonFerie.invernali, true);
        } catch (e) {
            console.error("Errore nel caricamento del JSON ferie:", e);
        }
    };

    window.checkStatoFerie = async () => {
        currentUser = auth.currentUser;
        if (!currentUser) {
            nascondiTuttoFerie(); 
            document.getElementById('ferie-view-no-auth').style.display = 'flex';
            return;
        }

        try {
            const utenteRef = doc(db, "utenti", currentUser.uid);
            const utenteSnap = await getDoc(utenteRef);
            userDataPrivate = utenteSnap.data() || {};
            
            if (userDataPrivate.revoche_ferie >= 3 && !isAdmin) {
                nascondiTuttoFerie(); 
                document.getElementById('ferie-view-blocked').style.display = 'flex'; 
                return;
            }
            if(isAdmin) document.getElementById('ferie-strike-warning').style.display = 'none';

            const ferieRef = doc(db, "ferie_condivise", currentUser.uid);
            const ferieSnap = await getDoc(ferieRef);
            
            if (ferieSnap.exists()) {
                myFerieData = ferieSnap.data();

                // AUTO-SYNC PROGRESSIVO DA UTENTI A FERIE
                let updateNeeded = false;
                let updates = {};
                if (userDataPrivate.progressivo !== undefined && myFerieData.progressivo !== userDataPrivate.progressivo) {
                    updates.progressivo = userDataPrivate.progressivo;
                    updateNeeded = true;
                }
                
                if (updateNeeded) {
                    await setDoc(ferieRef, updates, { merge: true });
                    myFerieData.progressivo = userDataPrivate.progressivo;
                }

                document.getElementById('ferie-searchAnno').value = new Date().getFullYear();
                document.getElementById('ferie-searchMansione').value = myFerieData.mansione;
                document.getElementById('ferie-filtroMansioneBacheca').value = myFerieData.mansione;
                document.getElementById('ferie-top-actions-bar').style.display = 'flex';

                // --- LOGICA PULIZIA AMMINISTRATIVA / PERSONALE ---
                let qCleanup = isAdmin ? collection(db, "bacheca_ferie") : query(collection(db, "bacheca_ferie"), where("uid", "==", currentUser.uid));
                const adsSnap = await getDocs(qCleanup);
                myAnnunciAttivi = [];
                const oggi = new Date();
                const mesiMap = { "gennaio":0, "febbraio":1, "marzo":2, "aprile":3, "maggio":4, "giugno":5, "luglio":6, "agosto":7, "settembre":8, "ottobre":9, "novembre":10, "dicembre":11 };

                adsSnap.forEach(d => {
                    const a = d.data(); let scaduto = false;
                    const dataPub = new Date(a.timestamp);
                    const mesePub = dataPub.getMonth();
                    
                    let baseAnnoT = a.anno_riferimento ? parseInt(a.anno_riferimento) : dataPub.getFullYear();

                    if (a.cerco_tipo === 'mesi' && a.cerco_valori?.length > 0) {
                        let maxIdx = -1;
                        a.cerco_valori.forEach(m => {
                            let idx = mesiMap[m.toLowerCase()];
                            if (idx !== undefined) {
                                let idxRel = (idx <= mesePub - 1) ? idx + 12 : idx;
                                if (idxRel > maxIdx) maxIdx = idxRel;
                            }
                        });
                        if (maxIdx !== -1) {
                            let aTarget = baseAnnoT; let mTarget = maxIdx;
                            if (mTarget >= 12) { aTarget++; mTarget -= 12; }
                            if (oggi > new Date(aTarget, mTarget + 1, 1)) scaduto = true;
                        }
                    } else {
                        let aTarget = baseAnnoT;
                        if (a.tipo_ferie === 'estive') { if (mesePub > 8) aTarget++; if (oggi > new Date(aTarget, 9, 1)) scaduto = true; }
                        else { if (mesePub > 4) aTarget++; if (oggi > new Date(aTarget, 5, 1)) scaduto = true; }
                    }

                    if (!scaduto) { if (a.uid === currentUser.uid) myAnnunciAttivi.push(a); }
                    else { deleteDoc(doc(db, "bacheca_ferie", d.id)).catch(e => {}); }
                });

                nascondiTuttoFerie(); 
                document.getElementById('ferie-view-main').style.display = 'flex';
                window.eseguiRicercaFerie(); 
                window.caricaBachecaFerie();
            } else {
                nascondiTuttoFerie(); 
                document.getElementById('ferie-top-actions-bar').style.display = 'none';
                document.getElementById('ferie-view-opt-in').style.display = 'flex';
            }
        } catch (error) { 
            console.error("Errore in checkStatoFerie:", error); 
        }
    };


    // ==========================================
    // FUNZIONI GLOBALI ESPOSIZIONE UI (PROFILO FERIE)
    // ==========================================

    window.apriModaleCondivisioneFerie = () => {
        document.getElementById('ferie-regNome').value = userDataPrivate.nome || "";
        document.getElementById('ferie-regCognome').value = userDataPrivate.cognome || "";
        document.getElementById('ferie-regProgressivo').value = userDataPrivate.progressivo || "";
        document.getElementById('ferie-regMatricola').value = userDataPrivate.matricola || "";
        document.getElementById('ferie-regTelefono').value = userDataPrivate.telefono || "";
        document.getElementById('ferie-regMansione').value = userDataPrivate.mansione || "";
        if(myFerieData) {
            document.getElementById('ferie-regAnno').value = myFerieData.anno_base;
            document.getElementById('ferie-regEstive').value = myFerieData.periodo_estivo;
            document.getElementById('ferie-regInvernali').value = myFerieData.periodo_invernale;
            document.getElementById('ferie-currEstive').value = myFerieData.est_attuale || myFerieData.periodo_estivo;
            document.getElementById('ferie-currInvernali').value = myFerieData.inv_attuale || myFerieData.periodo_invernale;
        } else {
            document.getElementById('ferie-regAnno').value = new Date().getFullYear();
        }
        window.apriModal('modal-condivisione-ferie');
    };

    window.salvaFerie = async () => {
        const btn = document.getElementById('ferie-btnSalvaFerie');
        const n = document.getElementById('ferie-regNome').value.trim();
        const c = document.getElementById('ferie-regCognome').value.trim();
        const p = document.getElementById('ferie-regProgressivo').value.trim();
        const mat = document.getElementById('ferie-regMatricola').value.trim();
        const tel = document.getElementById('ferie-regTelefono').value.trim();
        const man = document.getElementById('ferie-regMansione').value;
        const anno = parseInt(document.getElementById('ferie-regAnno').value);
        const est = document.getElementById('ferie-regEstive').value;
        const inv = document.getElementById('ferie-regInvernali').value;

        if(!n || !c || !mat || !tel || !anno || !man || !est || !inv) return alert("Compila tutti i campi obbligatori (*)");

        btn.innerHTML = "<i class='fa-solid fa-spinner fa-spin'></i> Salvataggio..."; 
        btn.disabled = true;

        const payloadFerie = { 
            uid: currentUser.uid, 
            nome: n, 
            cognome: c, 
            progressivo: p, 
            matricola: mat, 
            telefono: tel, 
            mansione: man, 
            anno_base: anno, 
            periodo_estivo: est, 
            periodo_invernale: inv, 
            est_attuale: document.getElementById('ferie-currEstive').value, 
            inv_attuale: document.getElementById('ferie-currInvernali').value 
        };
        const payloadUtente = { nome: n, cognome: c, progressivo: p, matricola: mat, telefono: tel, mansione: man };

        try {
            await setDoc(doc(db, "ferie_condivise", currentUser.uid), payloadFerie);
            await setDoc(doc(db, "utenti", currentUser.uid), payloadUtente, { merge: true });
            
            // SPA Upgrade: invece del reload, aggiorno lo stato UI
            btn.innerHTML = "<i class='fa-solid fa-floppy-disk'></i> Salva Dati Profilo"; 
            btn.disabled = false;
            window.chiudiModal('modal-condivisione-ferie');
            window.checkStatoFerie(); 
            
        } catch (e) {
            alert("Errore durante il salvataggio.");
            btn.innerHTML = "<i class='fa-solid fa-floppy-disk'></i> Salva Dati Profilo"; 
            btn.disabled = false;
        }
    };

    window.revocaCondivisioneFerie = async () => {
        if(isAdmin) { 
            await deleteDoc(doc(db, "ferie_condivise", currentUser.uid)); 
            window.checkStatoFerie(); // SPA Upgrade
            return; 
        }
        
        let r = userDataPrivate.revoche_ferie || 0;
        if(confirm(`Attenzione! Ti rimangono ${2-r} tentativi prima del blocco permanente dell'accesso.\nSei sicuro di voler annullare la condivisione?`)) {
            await deleteDoc(doc(db, "ferie_condivise", currentUser.uid));
            await setDoc(doc(db, "utenti", currentUser.uid), { revoche_ferie: r + 1 }, { merge: true });
            window.checkStatoFerie(); // SPA Upgrade
        }
    };

        window.mostraMieFerie = () => {
        if (!myFerieData) return;
        const container = document.getElementById('lista-mie-ferie-container');
        let currYear = new Date().getFullYear();
        let html = '';
        
        // Calcolo lunghezza massima del ciclo (minimo comune multiplo o max iters) per evitare loop infiniti
        const lenE = jsonFerie.estive.length || 1;
        const lenI = jsonFerie.invernali.length || 1;
        const maxIters = lenE * lenI;
        
        // Funzione per ricavare la ferie originale della rotazione (ignorando scambi correnti)
        const getBase = (type, ar) => {
            const arr = type === 'est' ? jsonFerie.estive : jsonFerie.invernali;
            const baseP = type === 'est' ? myFerieData.periodo_estivo : myFerieData.periodo_invernale;
            const idx = arr.findIndex(o => o.n === baseP);
            if (idx === -1) return "N/D";
            return arr[(((idx + (ar - myFerieData.anno_base)) % arr.length) + arr.length) % arr.length].n;
        };

        const baseStartE = getBase('est', currYear);
        const baseStartI = getBase('inv', currYear);

        for (let i = 0; i <= maxIters; i++) {
            let y = currYear + i;
            let e = calc_ferie(myFerieData, 'est', y);
            let inv = calc_ferie(myFerieData, 'inv', y);
            
            html += `
                <div class="ferie-card" style="padding:15px; margin-bottom:0; display:flex; flex-direction:column; gap:8px;">
                    <div style="font-weight:800; color:var(--text-main); font-size:16px;">Anno ${y} ${i === 0 ? '<span style="color:var(--success); font-size:12px; margin-left:8px;">(Corrente)</span>' : ''}</div>
                    <div>
                        <span class="badge-estivo"><i class="fa-solid fa-sun"></i> ${e}</span>
                        <span class="badge-invernale"><i class="fa-solid fa-snowflake"></i> ${inv}</span>
                    </div>
                </div>`;
            
            // Condizione di uscita: il ciclo calcolato per l'anno base corrente ricomincia
            if (i > 0 && getBase('est', y) === baseStartE && getBase('inv', y) === baseStartI) {
                break;
            }
        }
        
        container.innerHTML = html;
        window.apriModal('modal-mie-ferie');
    };



    // ==========================================
    // FUNZIONI GLOBALI (RICERCA E TABELLE)
    // ==========================================

    const calc_ferie = (u, type, ar) => {
        const arr = type === 'est' ? jsonFerie.estive : jsonFerie.invernali;
        const baseP = type === 'est' ? u.periodo_estivo : u.periodo_invernale;
        if (ar === new Date().getFullYear()) return type === 'est' ? (u.est_attuale || baseP) : (u.inv_attuale || baseP);
        const idx = arr.findIndex(o => o.n === baseP);
        if (idx === -1) return "N/D";
        const ni = (((idx + (ar - u.anno_base)) % arr.length) + arr.length) % arr.length;
        return arr[ni].n;
    };

    window.switchTabFerie = (t) => {
        document.querySelectorAll('.ferie-tab-btn').forEach(b => b.classList.remove('active'));
        document.getElementById('ferie-tab-'+t).classList.add('active');
        document.getElementById('ferie-panel-cerca').style.display = t==='cerca'?'block':'none';
        document.getElementById('ferie-panel-bacheca').style.display = t==='bacheca'?'block':'none';
    };

    window.eseguiRicercaFerie = async () => {
        const resC = document.getElementById('ferie-risultati-ricerca');
        const sugC = document.getElementById('ferie-suggeriti-ricerca');
        const annoInput = document.getElementById('ferie-searchAnno').value;
        const ar = parseInt(annoInput) || new Date().getFullYear();
        
        document.getElementById('ferie-span-anno-ricerca').innerText = ar;

        const mf = document.getElementById('ferie-searchMansione').value;
        const pf = document.getElementById('ferie-searchPeriodo').value;
        
        resC.innerHTML = `<div class="status-message" style="text-align:center; padding:20px; color:var(--text-muted);"><i class="fa-solid fa-circle-notch fa-spin"></i> Ricerca in corso...</div>`;
        sugC.innerHTML = "";
        
        const snap = await getDocs(collection(db, "ferie_condivise"));
        resC.innerHTML = ""; let sCount = 0; let rCount = 0;

        snap.forEach(d => {
            const u = d.data(); if (mf !== "Tutte" && u.mansione !== mf) return;
            const ec = calc_ferie(u, 'est', ar); const ic = calc_ferie(u, 'inv', ar);
            if (pf && ec !== pf && ic !== pf) return;
            
            const match = (p, t) => myAnnunciAttivi.some(a => a.tipo_ferie === t && (a.cerco_tipo === 'periodo' ? a.cerco_valori[0] === p : a.cerco_valori.some(m => p.toLowerCase().includes(m.toLowerCase()))));
            const isS = u.uid !== currentUser.uid && (match(ec, 'estive') || match(ic, 'invernali'));
            const hasExchange = ar === new Date().getFullYear() && (u.est_attuale !== u.periodo_estivo || u.inv_attuale !== u.periodo_invernale);
            const progLabel = u.progressivo ? ` (${u.progressivo})` : "";
            
            const isMe = u.uid === currentUser.uid;

            const html = `<div class="${isS?'ferie-card-suggested':'ferie-card'}" style="padding:20px; animation: slideInUp 0.3s ease both;">
                <div style="display:flex; justify-content: space-between;">
                    <div style="flex:1;">
                        <div style="font-weight:800; font-size:16px; color:var(--primary); margin-bottom:4px;">${u.cognome} ${u.nome}${progLabel}${isMe?' <span style="font-size:12px; color:var(--text-muted); font-weight:normal;">(Tu)</span>':''}</div>
                        <div style="font-size:12px; color:var(--text-muted); font-weight:600; margin-bottom: 12px;"><i class="fa-solid fa-id-badge"></i> ${u.mansione} | Matr: ${u.matricola || 'N/D'}</div>
                        
                        <span class="badge-estivo"><i class="fa-solid fa-sun"></i> ${ec}${hasExchange && ec===u.est_attuale ? '<span class="badge-scambiato"><i class="fa-solid fa-right-left"></i> Scambiato</span>' : ''}</span><br>
                        <span class="badge-invernale"><i class="fa-solid fa-snowflake"></i> ${ic}${hasExchange && ic===u.inv_attuale ? '<span class="badge-scambiato"><i class="fa-solid fa-right-left"></i> Scambiato</span>' : ''}</span>
                    </div>
                    ${!isMe ? `<div class="ferie-contact-actions"><a href="https://wa.me/39${u.telefono.replace(/\s+/g,'')}" target="_blank" class="ferie-action-icon btn-wa" title="Contatta su WhatsApp"><i class="fa-brands fa-whatsapp"></i></a></div>` : ''}
                </div>
            </div>`;
            
            if(isS) { sCount++; sugC.innerHTML += html; } else { rCount++; resC.innerHTML += html; }
        });
        
        document.getElementById('ferie-suggeriti-ricerca-container').style.display = sCount>0?'block':'none';
        if(rCount === 0 && sCount === 0) {
            resC.innerHTML = `<div style="text-align:center; padding:30px; color:var(--text-muted); background:var(--surface-hover); border-radius:var(--radius-md); border:1px dashed var(--border-color);"><i class="fa-solid fa-user-slash" style="font-size:32px; display:block; margin-bottom:10px;"></i> Nessun collega trovato per questi criteri.</div>`;
        }
    };


    // ==========================================
    // FUNZIONI GLOBALI (BACHECA E ANNUNCI)
    // ==========================================

    window.apriModaleAnnuncioFerie = () => { 
        document.getElementById('ferie-editAdId').value = "";
        document.getElementById('ferie-titoloModalAnnuncio').innerHTML = "<i class='fa-solid fa-bullhorn' style='color:var(--primary);'></i> Nuovo Annuncio";
        document.getElementById('ferie-adTipoFerie').value = 'estive'; 
        document.getElementById('ferie-adAnnoRiferimento').value = new Date().getFullYear();
        document.getElementById('ferie-btnSalvaAnnuncio').innerHTML = "<i class='fa-solid fa-paper-plane'></i> Pubblica Annuncio";
        window.aggiornaFormAnnuncioFerie(); 
        window.apriModal('modal-annuncio-ferie');
    };

    window.aggiornaFormAnnuncioFerie = () => {
        const t = document.getElementById('ferie-adTipoFerie').value; 
        const ct = document.getElementById('ferie-adCercoTipo').value;
        
        const pop = (el, arr) => { 
            el.innerHTML = '<option value="">-- Seleziona --</option>'; 
            arr.forEach(i => { const o = document.createElement('option'); o.value = i.n; o.innerText = i.n; el.appendChild(o); }); 
        };
        
        pop(document.getElementById('ferie-adPeriodoOfferto'), jsonFerie[t]);
        
        const idModifica = document.getElementById('ferie-editAdId').value;
        if(myFerieData && !idModifica) {
            const def = t === 'estive' ? (myFerieData.est_attuale || myFerieData.periodo_estivo) : (myFerieData.inv_attuale || myFerieData.periodo_invernale);
            document.getElementById('ferie-adPeriodoOfferto').value = def;
        }
        
        document.getElementById('ferie-cerco-mesi-container').style.display = ct==='mesi'?'block':'none';
        document.getElementById('ferie-cerco-periodo-container').style.display = ct==='periodo'?'block':'none';
        
        if(ct==='mesi') {
            const cm = document.getElementById('ferie-checkboxes-mesi'); 
            cm.innerHTML = "";
            (t==='estive'?mesiEstivi:mesiInvernali).forEach(m => cm.innerHTML += `<label class="ferie-checkbox-label"><input type="checkbox" value="${m}"> ${m}</label>`);
        } else {
            pop(document.getElementById('ferie-adPeriodoCercato'), jsonFerie[t]);
        }
    };

    window.modificaAnnuncioFerie = (id) => {
        const a = bachecaAdsCache[id];
        if(!a) return;
        
        document.getElementById('ferie-editAdId').value = id;
        document.getElementById('ferie-titoloModalAnnuncio').innerHTML = "<i class='fa-solid fa-pen-to-square' style='color:var(--primary);'></i> Modifica Annuncio";
        document.getElementById('ferie-adTipoFerie').value = a.tipo_ferie;
        document.getElementById('ferie-adAnnoRiferimento').value = a.anno_riferimento || new Date().getFullYear();
        
        window.aggiornaFormAnnuncioFerie();
        
        setTimeout(() => {
            document.getElementById('ferie-adPeriodoOfferto').value = a.periodo_offerto;
            document.getElementById('ferie-adCercoTipo').value = a.cerco_tipo;
            window.aggiornaFormAnnuncioFerie();
            
            setTimeout(() => {
                if(a.cerco_tipo === 'mesi') {
                    document.querySelectorAll('#ferie-checkboxes-mesi input').forEach(cb => {
                        cb.checked = a.cerco_valori.includes(cb.value);
                    });
                } else {
                    document.getElementById('ferie-adPeriodoCercato').value = a.cerco_valori[0] || '';
                }
                document.getElementById('ferie-btnSalvaAnnuncio').innerHTML = "<i class='fa-solid fa-floppy-disk'></i> Salva Modifiche";
                window.apriModal('modal-annuncio-ferie');
            }, 50);
        }, 50);
    };

    window.pubblicaAnnuncioFerie = async () => {
        const btn = document.getElementById('ferie-btnSalvaAnnuncio');
        const idModifica = document.getElementById('ferie-editAdId').value;
        const t = document.getElementById('ferie-adTipoFerie').value; 
        const ct = document.getElementById('ferie-adCercoTipo').value;
        const annoRif = document.getElementById('ferie-adAnnoRiferimento').value;
        const cv = ct === 'mesi' ? Array.from(document.querySelectorAll('#ferie-checkboxes-mesi input:checked')).map(b => b.value) : [document.getElementById('ferie-adPeriodoCercato').value];
        
        if(!annoRif) return alert("Inserisci l'anno di riferimento.");
        if(!document.getElementById('ferie-adPeriodoOfferto').value || cv.length === 0 || (ct === 'periodo' && !cv[0])) {
            return alert("Completa tutti i campi prima di procedere!");
        }
        
        btn.innerHTML = "<i class='fa-solid fa-spinner fa-spin'></i> Salvataggio..."; 
        btn.disabled = true;
        
        try {
            if (idModifica) {
                await updateDoc(doc(db, "bacheca_ferie", idModifica), {
                    tipo_ferie: t, 
                    periodo_offerto: document.getElementById('ferie-adPeriodoOfferto').value, 
                    cerco_tipo: ct, 
                    cerco_valori: cv,
                    anno_riferimento: parseInt(annoRif),
                    timestamp_modifica: Date.now()
                });
            } else {
                await addDoc(collection(db, "bacheca_ferie"), { 
                    uid: currentUser.uid, 
                    nome: myFerieData.nome || "", 
                    cognome: myFerieData.cognome || "", 
                    progressivo: myFerieData.progressivo || userDataPrivate.progressivo || "",
                    telefono: myFerieData.telefono || "", 
                    mansione: myFerieData.mansione || "", 
                    matricola: myFerieData.matricola || userDataPrivate.matricola || "N/D", 
                    timestamp: Date.now(), 
                    tipo_ferie: t, 
                    periodo_offerto: document.getElementById('ferie-adPeriodoOfferto').value, 
                    cerco_tipo: ct, 
                    cerco_valori: cv,
                    anno_riferimento: parseInt(annoRif)
                });
            }
            
            // SPA Upgrade
            btn.disabled = false;
            window.chiudiModal('modal-annuncio-ferie');
            window.caricaBachecaFerie();

        } catch (error) {
            console.error("Errore Firebase:", error);
            alert("Errore durante l'operazione.");
            btn.innerHTML = idModifica ? "<i class='fa-solid fa-floppy-disk'></i> Salva Modifiche" : "<i class='fa-solid fa-paper-plane'></i> Pubblica";
            btn.disabled = false;
        }
    };

    window.caricaBachecaFerie = async () => {
        const sugC = document.getElementById('ferie-suggeriti-bacheca'); 
        const resC = document.getElementById('ferie-lista-annunci');
        const fMan = document.getElementById('ferie-filtroMansioneBacheca').value;
        
        resC.innerHTML = `<div class="status-message" style="text-align:center; padding:20px; color:var(--text-muted);"><i class="fa-solid fa-circle-notch fa-spin"></i> Caricamento bacheca...</div>`;
        
        let q = fMan === "Tutte" ? collection(db, "bacheca_ferie") : query(collection(db, "bacheca_ferie"), where("mansione", "==", fMan));
        const ads = await getDocs(q);
        
        bachecaAdsCache = {}; 
        sugC.innerHTML = ""; 
        resC.innerHTML = ""; 
        let sCount = 0; let rCount = 0;
        
        ads.forEach(d => {
            const a = d.data(); 
            bachecaAdsCache[d.id] = a; 
            
            const isMe = a.uid === currentUser.uid;
            const canDelete = isMe || isAdmin; 
            const progLabel = a.progressivo ? ` (${a.progressivo})` : "";
            
            const match = !isMe && myAnnunciAttivi.some(m => m.tipo_ferie === a.tipo_ferie && (m.cerco_tipo === 'periodo' ? m.cerco_valori[0] === a.periodo_offerto : m.cerco_valori.some(mes => a.periodo_offerto.toLowerCase().includes(mes.toLowerCase()))));
            
            let actionsHTML = "";
            if (!isMe && a.telefono) {
                actionsHTML += `<a href="https://wa.me/39${a.telefono.replace(/\s+/g,'')}" target="_blank" class="ferie-action-icon btn-wa" title="Contatta su WhatsApp"><i class="fa-brands fa-whatsapp"></i></a>`;
            }
            if (isMe) {
                actionsHTML += `<button onclick="window.modificaAnnuncioFerie('${d.id}')" class="ferie-action-icon" style="color:var(--primary);"><i class="fa-solid fa-pen"></i></button>`;
            }
            if (canDelete) {
                actionsHTML += `<button onclick="window.cancellaAnnuncioFerie('${d.id}')" class="ferie-action-icon" style="color:var(--danger);"><i class="fa-solid fa-trash-can"></i></button>`;
            }

            const annoBadge = a.anno_riferimento ? `Anno: ${a.anno_riferimento}` : `<span style="color:var(--danger);"><i class="fa-solid fa-triangle-exclamation"></i> N/D</span>`;
            const tipoIcon = a.tipo_ferie === 'estive' ? '<i class="fa-solid fa-sun" style="color: #e65100;"></i>' : '<i class="fa-solid fa-snowflake" style="color: #0d47a1;"></i>';
            const borderColor = a.tipo_ferie === 'estive' ? 'var(--warning)' : 'var(--primary)';

            const h = `<div class="${match?'ferie-card-suggested':'ferie-card'}" style="border-left:5px solid ${borderColor}; padding:20px; animation: slideInUp 0.3s ease both;">
                <div style="display:flex; justify-content: space-between;">
                    <div style="flex:1;">
                        <div style="font-weight:800; font-size:16px; color:var(--text-main); margin-bottom:4px;">${a.cognome} ${a.nome}${progLabel}${isMe?' <span style="font-size:12px; color:var(--text-muted); font-weight:normal;">(Il tuo annuncio)</span>':''}</div>
                        <div style="font-size:12px; color:var(--text-muted); font-weight:600; margin-bottom: 15px;"><i class="fa-solid fa-id-badge"></i> ${a.mansione}</div>
                        
                        <div style="background:var(--surface-hover); border:1px solid var(--border-color); border-radius: 12px; padding:12px; margin-bottom: 10px;">
                            <div style="font-size:11px; font-weight:800; color:var(--text-muted); margin-bottom:6px;">CEDE (Scambio ${annoBadge})</div>
                            <span class="${a.tipo_ferie==='estive'?'badge-estivo':'badge-invernale'}" style="margin:0;">${tipoIcon} ${a.periodo_offerto}</span>
                        </div>
                        
                        <div style="background:var(--surface-hover); border:1px solid var(--border-color); border-radius: 12px; padding:12px;">
                            <div style="font-size:11px; font-weight:800; color:var(--text-muted); margin-bottom:6px;">CERCA</div>
                            <span class="badge-cerco" style="margin:0;">${a.cerco_valori.join(', ')}</span>
                        </div>
                    </div>
                    <div class="ferie-contact-actions">
                        ${actionsHTML}
                    </div>
                </div>
            </div>`;
            if(match) { sCount++; sugC.innerHTML += h; } else { rCount++; resC.innerHTML += h; }
        });
        
        document.getElementById('ferie-suggeriti-bacheca-container').style.display = sCount>0?'block':'none';
        if(rCount === 0 && sCount === 0) {
            resC.innerHTML = `<div style="text-align:center; padding:30px; color:var(--text-muted); background:var(--surface-hover); border-radius:var(--radius-md); border:1px dashed var(--border-color);"><i class="fa-regular fa-clipboard" style="font-size:32px; display:block; margin-bottom:10px;"></i> Nessun annuncio presente.</div>`;
        }
    };

    window.cancellaAnnuncioFerie = async (id) => {
        if(!confirm("Sei sicuro di voler cancellare questo annuncio?")) return;
        await deleteDoc(doc(db, "bacheca_ferie", id));
        window.caricaBachecaFerie(); // SPA Upgrade
    };

    // ==========================================
    // ESECUZIONE AL LANCIO
    // ==========================================
    loadJSONFerie().then(() => {
        window.checkStatoFerie();
    });
}
