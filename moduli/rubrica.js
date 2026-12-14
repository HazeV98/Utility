import { doc, getDoc, setDoc, deleteDoc, collection, getDocs } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// ==========================================================================================
// MODULO RUBRICA (unione di ui_rubrica.js + rubrica.js)
// - initUIRubrica(): inietta l'HTML/CSS delle modali
// - avviaMotoreRubrica(db, auth, userDataPrivate, isAdmin): logica (funzioni esposte su window)
// ==========================================================================================

// ==========================================
// PARTE UI (ex ui_rubrica.js)
// ==========================================
export function initUIRubrica() {
    const uiHTML = `
    <!-- ========================================================== -->
    <!-- MODALE RUBRICA COLLEGHI -->
    <!-- ========================================================== -->
    <style>
        .contact-item { background: var(--surface); padding: 16px; border-radius: var(--radius-md); margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; box-shadow: var(--shadow-sm); border-left: 5px solid var(--primary); border-top: 1px solid var(--border-color); border-right: 1px solid var(--border-color); border-bottom: 1px solid var(--border-color); transition: transform 0.2s; animation: slideInUp 0.3s ease both; text-align: left;}
        .contact-item:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
        .contact-info { text-align: left; flex: 1; }
        .contact-name { font-weight: 700; font-size: 16px; color: var(--text-main); margin-bottom: 4px; text-transform: capitalize; }
        .contact-detail { font-size: 13px; color: var(--text-muted); margin-bottom: 6px; font-weight: 500; }
        .contact-phone { font-size: 15px; color: var(--primary); font-weight: 600; display: flex; align-items: center; gap: 6px;}
        .contact-actions { display: flex; gap: 10px; margin-left: 10px;}
        .action-icon { background: var(--surface-hover); border: 1px solid var(--border-color); border-radius: 50%; width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; text-decoration: none; font-size: 18px; color: var(--text-main); transition: all 0.2s; box-shadow: var(--shadow-sm);}
        .action-icon:active { background: var(--primary-glow); color: var(--primary); border-color: var(--primary); transform: scale(0.95); }
        .wa-icon { color: #25D366; font-size: 20px;}
        .phone-icon { color: var(--primary); }
    </style>

    <div id="modal-rubrica-main" class="modal-overlay" onclick="window.chiudiSuSfondo(event, 'modal-rubrica-main')">
        <div class="modal-content" style="max-width: 440px; height: 85vh; display: flex; flex-direction: column; padding: 20px;">
            <i class="fa-solid fa-xmark close-modal" style="position: absolute; right: 20px; top: 20px; font-size: 24px; cursor: pointer; color: var(--text-muted); transition: 0.2s;" onmouseover="this.style.color='var(--danger)'" onmouseout="this.style.color='var(--text-muted)'" onclick="window.chiudiModal('modal-rubrica-main')"></i>
            
            <h3 style="margin-top: 0; color: var(--primary); font-weight: 800; border-bottom: 1px solid var(--border-color); padding-bottom: 15px; display:flex; align-items:center; gap:10px;">
                <i class="fa-solid fa-address-book"></i> Rubrica Colleghi
            </h3>

            <div style="flex: 1; overflow-y: auto; padding-right: 5px; display: flex; flex-direction: column; align-items: center; width: 100%;">
                
                <!-- VISTA NON AUTENTICATO -->
                <div id="view-no-auth" style="display: none; width: 100%; text-align: center; margin-top: 20px;">
                    <div style="background: var(--surface-hover); padding: 32px 24px; border-radius: var(--radius-lg); border: 1px solid var(--border-color);">
                        <i class="fa-solid fa-lock" style="font-size: 48px; color: var(--text-muted); margin-bottom: 16px;"></i>
                        <h3 style="color: var(--danger); margin-top: 0; font-weight: 800;">Accesso Richiesto</h3>
                        <p style="color: var(--text-muted); font-size: 15px; margin-bottom: 24px;">La rubrica è un'area protetta. Per accedere devi effettuare il login tramite il Cloud nella Home page.</p>
                        <button class="btn-action" style="background-color: var(--primary); margin: 0 auto; width: auto; padding: 12px 24px;" onclick="window.apriModal('authModal', 'login')"><i class="fa-solid fa-right-to-bracket"></i> Accedi ora</button>
                    </div>
                </div>

                <!-- VISTA OPT-IN -->
                <div id="view-opt-in" style="display: none; width: 100%; text-align: center; margin-top: 20px;">
                    <div style="background: var(--surface-hover); padding: 32px 24px; border-radius: var(--radius-lg); border: 1px solid var(--border-color);">
                        <i class="fa-solid fa-handshake-simple" style="font-size: 48px; color: var(--primary); margin-bottom: 16px;"></i>
                        <h3 style="color: var(--primary); margin-top: 0; font-weight: 800;">Condividi per accedere</h3>
                        <p style="color: var(--text-muted); font-size: 15px; margin-bottom: 16px;">Questa rubrica contiene i numeri dei colleghi che hanno deciso di condividerli.<br><br><b>Solo chi condivide il proprio numero può visualizzare quello degli altri.</b> Vuoi unirti?</p>
                        
                        <div id="strike-warning" style="background: var(--warning-light); color: var(--warning); padding: 12px; border-radius: 10px; border: 1px dashed var(--warning-border); font-size: 13px; margin-bottom: 24px; text-align: left;">
                            ⚠️ <b>Regola Anti-Furbetti:</b> Se revochi ripetutamente la condivisione del numero il sistema ti bloccherà permanentemente l'accesso alla rubrica.
                        </div>
                        
                        <button class="btn-action" onclick="window.avviaCondivisioneRubrica()"><i class="fa-solid fa-share-nodes"></i> Condividi il tuo numero</button>
                    </div>
                </div>

                <!-- VISTA RUBRICA COMPLETA -->
                <div id="view-directory" style="display: none; flex-direction: column; width: 100%;">
                    <div style="position: relative; width: 100%;">
                        <i class="fa-solid fa-magnifying-glass" style="position: absolute; left: 16px; top: 16px; color: var(--text-muted);"></i>
                        <input type="text" id="search-bar-rubrica" class="input-field" style="padding-left: 45px; margin-bottom: 10px;" placeholder="Cerca collega..." oninput="window.filtraRubrica()">
                    </div>
                    
                    <div style="font-size: 13px; color: var(--text-muted); margin-top: -2px; margin-bottom: 12px; font-weight: 700; text-align: left; width: 100%; display: flex; align-items: center; gap: 6px;">
                        <i class="fa-solid fa-users"></i> <span id="contatore-contatti">0</span> contatti in rubrica
                    </div>
                    
                    <div id="contacts-list" style="width: 100%;"></div>
                    
                    <button style="background: transparent; color: var(--danger); border: 2px solid var(--danger); padding: 14px; border-radius: 12px; font-size: 15px; font-weight: 700; cursor: pointer; width: 100%; margin-top: 20px; transition: all 0.2s; display: flex; justify-content: center; align-items: center; gap: 8px;" onclick="window.revocaCondivisioneRubrica()"><i class="fa-solid fa-user-slash"></i> Smetti di condividere</button>
                </div>

                <!-- VISTA BANNATO -->
                <div id="view-blocked" style="display: none; width: 100%; text-align: center; margin-top: 20px;">
                    <div style="background: var(--danger-light); padding: 32px 24px; border-radius: var(--radius-lg); border: 2px solid var(--danger-border);">
                        <i class="fa-solid fa-ban" style="font-size: 48px; color: var(--danger); margin-bottom: 16px;"></i>
                        <h3 style="color: var(--danger); margin-top: 0; font-weight: 800;">Accesso Bloccato</h3>
                        <p style="color: var(--text-main); font-size: 15px; margin-bottom: 24px;">Hai rimosso il tuo numero dalla rubrica per 3 volte consecutive.<br><br>Per proteggere la community da comportamenti scorretti, il tuo accesso alla funzione rubrica è stato bloccato definitivamente.</p>
                    </div>
                </div>

                <!-- VISTA CARICAMENTO -->
                <div id="view-loading-rubrica" style="display: none; width: 100%; justify-content: center; margin-top: 40px;">
                    <div style="text-align: center; color: var(--text-muted); font-size: 15px; font-weight: 500; padding: 30px 20px; background: var(--surface-hover); border-radius: var(--radius-md); border: 1px dashed var(--border-color); display: flex; flex-direction: column; align-items: center; gap: 10px;">
                        <i class="fa-solid fa-circle-notch fa-spin" style="font-size: 24px; color: var(--primary);"></i>
                        Verifica autorizzazioni in corso...
                    </div>
                </div>

            </div>
        </div>
    </div>

    <!-- Modale Profilo Specifica per Rubrica (inserimento dati mancanti) -->
    <div id="modal-profilo-rubrica" class="modal-overlay" style="z-index: 7500;">
        <div class="modal-content">
            <i class="fa-solid fa-xmark" style="position: absolute; right: 24px; top: 24px; font-size: 24px; cursor: pointer; color: var(--text-muted);" onclick="document.getElementById('modal-profilo-rubrica').style.display='none'"></i>
            <h3 style="margin-top: 0; margin-bottom: 8px; color: var(--primary); text-align: center; font-weight: 800;"><i class="fa-solid fa-id-card"></i> Completa il Profilo</h3>
            <p style="font-size: 13px; color: var(--text-muted); text-align: center; margin-bottom: 24px;">Per entrare in rubrica abbiamo bisogno dei tuoi dati completi.</p>
            
            <div class="float-wrapper"><input type="text" id="regNomeRub" class="input-field" placeholder=" "><label>Nome *</label></div>
            <div class="float-wrapper"><input type="text" id="regCognomeRub" class="input-field" placeholder=" "><label>Cognome *</label></div>
            <div class="float-wrapper"><input type="text" id="regProgressivoRub" class="input-field" placeholder=" "><label>Omonimia (es. 02)</label></div>
            <div class="float-wrapper"><input type="text" id="regSoprannomeRub" class="input-field" placeholder=" "><label>Soprannome</label></div>
            
            <select id="regMansioneRub" class="input-field" style="margin-bottom: 16px;">
                <option value="">-- Seleziona Mansione * --</option>
                <option value="Marinaio">Marinaio</option>
                <option value="Preposto al comando">Preposto al comando</option>
                <option value="Comandante">Comandante</option>
                <option value="Timoniere">Timoniere</option>
                <option value="Marinaio polivalente">Marinaio polivalente</option>
                <option value="Direttore di macchina">Direttore di macchina</option>
            </select>

            <div class="float-wrapper"><input type="text" id="regMatricolaRub" class="input-field" placeholder=" "><label>Matricola *</label></div>
            <div class="float-wrapper"><input type="tel" id="regTelefonoRub" class="input-field" placeholder=" "><label>Numero di Telefono *</label></div>
            
            <button id="btnSalvaRubrica" class="btn-action" onclick="window.salvaECondividiRubrica()"><i class="fa-solid fa-check"></i> Salva e Accedi</button>
        </div>
    </div>
    `;
    document.body.insertAdjacentHTML('beforeend', uiHTML);
} 

// ==========================================
// PARTE LOGICA (ex rubrica.js)
// ==========================================
export function avviaMotoreRubrica(db, auth, userDataPrivate, isAdmin) {
    let listaContatti = [];
    const currentUser = auth.currentUser;

    if (!currentUser) {
        nascondiTutto();
        document.getElementById('view-no-auth').style.display = 'flex';
        return;
    }

    function nascondiTutto() {
        document.getElementById('view-no-auth').style.display = 'none';
        document.getElementById('view-opt-in').style.display = 'none';
        document.getElementById('view-directory').style.display = 'none';
        document.getElementById('view-blocked').style.display = 'none';
        document.getElementById('view-loading-rubrica').style.display = 'none';
    }

    async function caricaStatoUtente() {
        document.getElementById('view-loading-rubrica').style.display = 'flex';
        try {
            if (userDataPrivate.revoche_rubrica >= 3 && !isAdmin) {
                nascondiTutto();
                document.getElementById('view-blocked').style.display = 'flex';
                try { await deleteDoc(doc(db, "rubrica", currentUser.uid)); } catch(e){}
                return;
            }

            if(isAdmin) {
                const strikeWarning = document.getElementById('strike-warning');
                if(strikeWarning) strikeWarning.style.display = 'none';
            }

            const rubricaRef = doc(db, "rubrica", currentUser.uid);
            const rubricaSnap = await getDoc(rubricaRef);
            
            if (rubricaSnap.exists()) {
                const datiRub = rubricaSnap.data();
                
                // CONTROLLO RIGIDO: Il file esiste, ma ha tutti i dati essenziali compilati?
                if (!datiRub.telefono || !datiRub.mansione || !datiRub.matricola) {
                    console.log("Profilo rubrica incompleto, forzo la compilazione.");
                    nascondiTutto();
                    document.getElementById('view-opt-in').style.display = 'flex';
                    return; // Ferma il caricamento della rubrica qui!
                }

                let updateNeeded = false;
                let updates = {};

                if (userDataPrivate.soprannome !== undefined && datiRub.soprannome !== userDataPrivate.soprannome) {
                    updates.soprannome = userDataPrivate.soprannome;
                    updateNeeded = true;
                }
                if (userDataPrivate.progressivo !== undefined && datiRub.progressivo !== userDataPrivate.progressivo) {
                    updates.progressivo = userDataPrivate.progressivo;
                    updateNeeded = true;
                }

                if (updateNeeded) {
                    await setDoc(rubricaRef, updates, { merge: true });
                }

                nascondiTutto();
                document.getElementById('view-directory').style.display = 'flex';
                caricaRubricaGenerale();
            } else {
                nascondiTutto();
                document.getElementById('view-opt-in').style.display = 'flex';
            }
        } catch (error) { 
            console.error(error);
            nascondiTutto(); 
        }
    }

    async function caricaRubricaGenerale() {
        const listDiv = document.getElementById('contacts-list');
        listDiv.innerHTML = "<div class='status-message'><i class='fa-solid fa-circle-notch fa-spin' style='font-size: 24px; color: var(--primary);'></i> Caricamento rubrica...</div>";
        try {
            const querySnapshot = await getDocs(collection(db, "rubrica"));
            listaContatti = [];
            querySnapshot.forEach((doc) => {
                const data = doc.data();
                // SCUDO: Aggiunge alla lista SOLO chi ha un telefono e una mansione
                if(data.nome && data.cognome && data.telefono && data.mansione) {
                    listaContatti.push(data);
                }
            });
            listaContatti.sort((a, b) => (a.cognome + " " + a.nome).toLowerCase().localeCompare((b.cognome + " " + b.nome).toLowerCase()));
            disegnaContatti(listaContatti);
        } catch (error) { 
            console.error("Errore Rubrica:", error); 
            listDiv.innerHTML = "<div class='status-message' style='color:var(--danger);'>Errore durante la lettura dei contatti.</div>"; 
        }
    }

    function disegnaContatti(arrayContatti) {
        const listDiv = document.getElementById('contacts-list');
        const contatore = document.getElementById('contatore-contatti');
        
        if (contatore) {
            contatore.innerText = arrayContatti.length;
        }

        listDiv.innerHTML = "";
        if (arrayContatti.length === 0) return listDiv.innerHTML = "<div class='status-message'><i class='fa-solid fa-users-slash' style='font-size: 32px; color: var(--text-muted);'></i> Nessun contatto trovato.</div>";
        
        arrayContatti.forEach((c, index) => {
            const item = document.createElement('div'); item.className = "contact-item";
            item.style.animationDelay = `${index * 0.02}s`;
            const progLabel = c.progressivo ? ` (${c.progressivo})` : "";
            
            const safeNome = String(c.nome || "");
            const safeCognome = String(c.cognome || "");
            const nomeCap = safeNome.charAt(0).toUpperCase() + safeNome.slice(1).toLowerCase();
            const cognomeCap = safeCognome.charAt(0).toUpperCase() + safeCognome.slice(1).toLowerCase();
            
            const soprannomeLabel = c.soprannome ? ` <span style="font-style:italic; font-size:13px; color:var(--text-muted);">"${c.soprannome}"</span>` : "";
            
            const safeTelefono = String(c.telefono || "");
            const numDisplay = safeTelefono || "N/D";
            const numClean = safeTelefono.replace(/\s+/g, '');

            const actionStyle = numClean ? '' : 'display:none;';

            item.innerHTML = `
                <div class="contact-info">
                    <div class="contact-name">${cognomeCap} ${nomeCap}${progLabel}${soprannomeLabel}</div>
                    <div class="contact-detail"><i class="fa-solid fa-user-tag" style="width:16px;"></i> ${c.mansione || 'N/D'} &nbsp;|&nbsp; <i class="fa-regular fa-id-badge" style="width:14px;"></i> Mat: ${c.matricola || 'N/D'}</div>
                    <div class="contact-phone"><i class="fa-solid fa-mobile-screen"></i> ${numDisplay}</div>
                </div>
                <div class="contact-actions" style="${actionStyle}">
                    <a href="tel:${numClean}" class="action-icon phone-icon"><i class="fa-solid fa-phone"></i></a>
                    <a href="https://wa.me/39${numClean}" target="_blank" class="action-icon wa-icon"><i class="fa-brands fa-whatsapp"></i></a>
                </div>
            `;
            listDiv.appendChild(item);
        });
    }

    async function salvaCondivisione(n, c, ms, m, t, s, p) {
        try {
            await setDoc(doc(db, "rubrica", currentUser.uid), { nome: n, cognome: c, soprannome: s || "", progressivo: p || "", mansione: ms, matricola: m, telefono: t });
            document.getElementById('modal-profilo-rubrica').style.display = 'none';
            nascondiTutto();
            document.getElementById('view-directory').style.display = 'flex';
            caricaRubricaGenerale();
        } catch (error) { alert("Errore durante il salvataggio."); }
    }

    // --- FUNZIONI GLOBALI (esposte su window per l'HTML) ---

    window.avviaCondivisioneRubrica = function() {
        const haTuttiIDati = userDataPrivate.nome && userDataPrivate.cognome && userDataPrivate.matricola && userDataPrivate.mansione && userDataPrivate.telefono;
        if (haTuttiIDati) {
            salvaCondivisione(userDataPrivate.nome, userDataPrivate.cognome, userDataPrivate.mansione, userDataPrivate.matricola, userDataPrivate.telefono, userDataPrivate.soprannome, userDataPrivate.progressivo);
        } else {
            document.getElementById('regNomeRub').value = userDataPrivate.nome || "";
            document.getElementById('regCognomeRub').value = userDataPrivate.cognome || "";
            document.getElementById('regProgressivoRub').value = userDataPrivate.progressivo || "";
            document.getElementById('regSoprannomeRub').value = userDataPrivate.soprannome || "";
            document.getElementById('regMansioneRub').value = userDataPrivate.mansione || "";
            document.getElementById('regMatricolaRub').value = userDataPrivate.matricola || "";
            document.getElementById('regTelefonoRub').value = userDataPrivate.telefono || "";
            document.getElementById('modal-profilo-rubrica').style.display = 'flex';
        }
    };

    window.salvaECondividiRubrica = async function() {
        const n = document.getElementById('regNomeRub').value.trim();
        const c = document.getElementById('regCognomeRub').value.trim();
        const s = document.getElementById('regSoprannomeRub').value.trim();
        const p = document.getElementById('regProgressivoRub').value.trim();
        const ms = document.getElementById('regMansioneRub').value;
        const m = document.getElementById('regMatricolaRub').value.trim();
        const t = document.getElementById('regTelefonoRub').value.trim();
        
        if (!n || !c || !m || !ms || !t) return alert("Dati obbligatori mancanti! Assicurati di inserire Nome, Cognome, Matricola, Mansione e Telefono.");
        
        const btnSalva = document.getElementById('btnSalvaRubrica');
        const testoOriginale = btnSalva.innerHTML;
        btnSalva.innerHTML = "<i class='fa-solid fa-spinner fa-spin'></i> Salvataggio...";
        
        try { 
            await setDoc(doc(db, "utenti", currentUser.uid), { nome: n, cognome: c, soprannome: s, progressivo: p, mansione: ms, matricola: m, telefono: t }, { merge: true }); 
            // Aggiorna la cache locale per evitare disallineamenti
            userDataPrivate.nome = n; userDataPrivate.cognome = c; userDataPrivate.mansione = ms; userDataPrivate.matricola = m; userDataPrivate.telefono = t; userDataPrivate.soprannome = s; userDataPrivate.progressivo = p;
        } catch(e) {
            console.error(e);
            btnSalva.innerHTML = testoOriginale;
            return;
        }
        
        salvaCondivisione(n, c, ms, m, t, s, p);
    };

    window.revocaCondivisioneRubrica = async function() {
        if(isAdmin) {
            if(confirm("🛠️ Sei Admin: Revoca senza strike?")) { 
                await deleteDoc(doc(db, "rubrica", currentUser.uid)); 
                nascondiTutto();
                document.getElementById('view-opt-in').style.display = 'flex';
            }
            return;
        }
        let revocheAttuali = userDataPrivate.revoche_rubrica || 0;
        if(!confirm(`Attenzione! Ti rimangono ${2-revocheAttuali} tentativi prima del blocco. Continuare?`)) return;
        
        try {
            await deleteDoc(doc(db, "rubrica", currentUser.uid)); 
            await setDoc(doc(db, "utenti", currentUser.uid), { revoche_rubrica: revocheAttuali + 1 }, { merge: true });
            userDataPrivate.revoche_rubrica = revocheAttuali + 1; // Aggiorna la cache
            caricaStatoUtente(); // Ricarica la vista
        } catch (error) { alert("Errore."); }
    };

    window.filtraRubrica = function() {
        const t = document.getElementById('search-bar-rubrica').value.toLowerCase().trim();
        if (!t) return disegnaContatti(listaContatti);
        const filtrati = listaContatti.filter(c => {
            const full = (c.nome + " " + c.cognome + " " + (c.progressivo||"") + " " + (c.soprannome||"") + " " + (c.matricola||"") + " " + (c.telefono||"") + " " + (c.mansione||"")).toLowerCase();
            return full.includes(t);
        });
        disegnaContatti(filtrati);
    };

    // Partenza motore
    caricaStatoUtente();
              } 
