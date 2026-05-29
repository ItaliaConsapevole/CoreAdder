const baseUrl = 'https://raw.githubusercontent.com/ItaliaConsapevole/html/main/data/';

let currentCategory = '';
let currentData = [];
let originalRootKey = null; 

// Struttura fissa dei campi per evitare di leggere l'indice 0 (che contiene il numero di elementi)
const schemas = {
    home: ['data', 'nome', 'messaggio'],
    partiti: ['coalizione', 'orientamento', 'leader', 'partito', 'affiliazione', 'descrizione'],
    politici: ['nome', 'partito', 'ruolo', 'funzione', 'orientamento']
};

const categorySelect = document.getElementById('categorySelect');
const tableContainer = document.getElementById('tableContainer');
const btnAggiungi = document.getElementById('btnAggiungi');
const btnEsporta = document.getElementById('btnEsporta');
const formContainer = document.getElementById('formContainer');
const editForm = document.getElementById('editForm');
const btnSalva = document.getElementById('btnSalva');
const btnAnnulla = document.getElementById('btnAnnulla');

let editIndex = -1; 

categorySelect.addEventListener('change', async (e) => {
    currentCategory = e.target.value;
    formContainer.style.display = 'none';
    if (!currentCategory) {
        tableContainer.innerHTML = '<p>Scegli una categoria dal menu in alto per visualizzare e modificare i dati.</p>';
        btnAggiungi.style.display = 'none';
        btnEsporta.style.display = 'none';
        return;
    }
    await loadData(currentCategory);
});

// Funzione per capire se il primo elemento dell'array è l'indice di lunghezza
function haIndiceLunghezza(arr) {
    return arr.length > 0 && (typeof arr[0] === 'number' || (!isNaN(arr[0]) && typeof arr[0] !== 'object'));
}

async function loadData(category) {
    tableContainer.innerHTML = '<p>Caricamento dati da GitHub...</p>';
    originalRootKey = null;

    try {
        const response = await fetch(`${baseUrl}${category}.json`);
        if (!response.ok) throw new Error('Impossibile leggere il file');
        
        const rawData = await response.json();
        
        // Estrazione dall'eventuale primo indice dell'oggetto (es: {"home": [...]})
        if (!Array.isArray(rawData) && typeof rawData === 'object' && rawData !== null) {
            originalRootKey = Object.keys(rawData)[0]; 
            currentData = rawData[originalRootKey];
        } else {
            currentData = rawData;
        }
        
        if (!Array.isArray(currentData)) currentData = [currentData];

        renderTable();
        btnAggiungi.style.display = 'inline-block';
        btnEsporta.style.display = 'inline-block';
    } catch (error) {
        console.error(error);
        tableContainer.innerHTML = `<p style="color:red;">Nessun dato trovato o errore nel file di origine per <b>${category}</b>.</p>`;
        currentData = haIndiceLunghezza([]) ? [0] : []; 
        btnAggiungi.style.display = 'inline-block';
        btnEsporta.style.display = 'none';
    }
}

function renderTable() {
    if (currentData.length === 0 || (haIndiceLunghezza(currentData) && currentData.length <= 1)) {
        tableContainer.innerHTML = '<p>Nessun record presente in questa categoria (l\'array contiene solo l\'indice di lunghezza o è vuoto).</p>';
        return;
    }

    // Se la categoria ha uno schema fisso usiamo quello, altrimenti leggiamo le chiavi del primo oggetto reale
    const haLen = haIndiceLunghezza(currentData);
    const startIndex = haLen ? 1 : 0;
    const columns = schemas[currentCategory] || Object.keys(currentData[startIndex] || {});

    let html = '<table><thead><tr>';
    columns.forEach(col => { html += `<th>${col.toUpperCase()}</th>`; });
    html += '<th>AZIONI</th></tr></thead><tbody>';

    // Ciclo sui dati saltando l'indice 0 se è la lunghezza del file
    for (let i = startIndex; i < currentData.length; i++) {
        let row = currentData[i];
        html += '<tr>';
        columns.forEach(col => {
            html += `<td>${row[col] || ''}</td>`;
        });
        
        const rowJsonString = JSON.stringify(row);
        const safeJsonString = rowJsonString.replace(/'/g, "&apos;");

        html += `<td class="azione-cell">
                    <button onclick="editRow(${i})">Modifica</button>
                    <code class="json-output" title="${safeJsonString}">${rowJsonString}</code>
                 </td>`;
        html += '</tr>';
    }

    html += '</tbody></table>';
    tableContainer.innerHTML = html;
}

btnAggiungi.addEventListener('click', () => {
    editIndex = -1;
    document.getElementById('formTitle').innerText = `Aggiungi Nuovo Record in: ${currentCategory.toUpperCase()}`;
    buildForm();
});

window.editRow = function(index) {
    editIndex = index;
    document.getElementById('formTitle').innerText = `Modifica Record in: ${currentCategory.toUpperCase()}`;
    buildForm(currentData[index]);
};

async function buildForm(dataObj = null) {
    editForm.innerHTML = '<p>Preparazione del modulo in corso...</p>';
    formContainer.style.display = 'block';

    const haLen = haIndiceLunghezza(currentData);
    const startIndex = haLen ? 1 : 0;
    const keys = schemas[currentCategory] || (currentData[startIndex] ? Object.keys(currentData[startIndex]) : []);

    let formHtml = '';

    for (let key of keys) {
        let value = dataObj ? (dataObj[key] || '') : '';
        formHtml += `<div class="form-group"><label>${key}</label>`;

        // --- CASO 1: CATEGORIA HOME ---
        if (currentCategory === 'index') {
            if (key === 'data') {
                formHtml += `<input type="date" id="input_${key}" value="${value}">`;
            } else if (key === 'nome') {
                formHtml += `<select id="input_${key}"><option value="">-- Seleziona Politico --</option>`;
                const elencoPolitici = await estraiListaDaFile('politici', 'nome');
                elencoPolitici.forEach(p => {
                    formHtml += `<option value="${p}" ${value === p ? 'selected' : ''}>${p}</option>`;
                });
                formHtml += `</select>`;
            } else if (key === 'messaggio') {
                formHtml += `<textarea id="input_${key}">${value}</textarea>`;
            } else {
                formHtml += `<input type="text" id="input_${key}" value="${value}">`;
            }
        } 
        // --- CASO 2: CATEGORIA PARTITI ---
        else if (currentCategory === 'partiti') {
            if (key === 'coalizione') {
                formHtml += `<select id="input_${key}">
                                <option value="">-- Seleziona --</option>
                                <option value="Destra" ${value === 'Destra' ? 'selected' : ''}>Destra</option>
                                <option value="Sinistra" ${value === 'Sinistra' ? 'selected' : ''}>Sinistra</option>
                             </select>`;
            } else if (key === 'descrizione') {
                formHtml += `<textarea id="input_${key}">${value}</textarea>`;
            } else {
                formHtml += `<input type="text" id="input_${key}" value="${value}">`;
            }
        } 
        // --- CASO 3: CATEGORIA POLITICI ---
        else if (currentCategory === 'politici') {
            if (key === 'partito') {
                formHtml += `<select id="input_${key}"><option value="">-- Seleziona Partito --</option>`;
                const elencoPartiti = await estraiListaDaFile('partiti', 'partito');
                elencoPartiti.forEach(p => {
                    formHtml += `<option value="${p}" ${value === p ? 'selected' : ''}>${p}</option>`;
                });
                formHtml += `</select>`;
            } else {
                formHtml += `<input type="text" id="input_${key}" value="${value}">`;
            }
        } 
        // --- FALLBACK PROGETTO O ALTRI ---
        else {
            formHtml += `<input type="text" id="input_${key}" value="${value}">`;
        }

        formHtml += `</div>`;
    }

    editForm.innerHTML = formHtml;
}

// Funzione helper per scaricare un file esterno al volo ed estrarre un campo specifico (es. nomi dei politici o partiti)
async function estraiListaDaFile(categoriaFile, campoChiave) {
    try {
        const response = await fetch(`${baseUrl}${categoriaFile}.json`);
        if (!response.ok) return [];
        let data = await response.json();
        
        if (!Array.isArray(data) && typeof data === 'object' && data !== null) {
            data = data[Object.keys(data)[0]]; 
        }
        if (!Array.isArray(data)) return [];
        
        const start = haIndiceLunghezza(data) ? 1 : 0;
        // Filtra ed estrae solo i valori unici del campo richiesto
        const lista = data.slice(start).map(item => item[campoChiave]).filter(Boolean);
        return [...new Set(lista)].sort();
    } catch (e) {
        console.error(`Errore nel caricamento relazionale del file ${categoriaFile}`, e);
        return [];
    }
}

btnSalva.addEventListener('click', () => {
    const haLen = haIndiceLunghezza(currentData);
    const startIndex = haLen ? 1 : 0;
    const keys = schemas[currentCategory] || (currentData[startIndex] ? Object.keys(currentData[startIndex]) : []);

    let newRecord = {};
    keys.forEach(key => {
        let el = document.getElementById(`input_${key}`);
        if (el) newRecord[key] = el.value;
    });

    if (editIndex === -1) {
        // Aggiungi un nuovo elemento
        currentData.push(newRecord);
    } else {
        // Modifica l'elemento esistente
        currentData[editIndex] = newRecord;
    }

    // AGGIORNAMENTO AUTOMATICO DELLA LUNGHEZZA:
    // Se l'indice 0 è un numero, calcola la quantità di oggetti reali presenti (totale array meno l'indice stesso)
    if (haLen || currentCategory === 'home' || currentCategory === 'partiti' || currentCategory === 'politici') {
        if (!haLen) {
            currentData.unshift(0); // Se per qualche motivo mancava, lo inizializziamo in posizione 0
        }
        currentData[0] = currentData.length - 1;
    }

    formContainer.style.display = 'none';
    renderTable();
});

btnAnnulla.addEventListener('click', () => {
    formContainer.style.display = 'none';
});

btnEsporta.addEventListener('click', () => {
    if (currentData.length === 0) {
        alert("Nessun dato da esportare.");
        return;
    }
    
    let dataToExport = currentData;
    if (originalRootKey) {
        dataToExport = {};
        dataToExport[originalRootKey] = currentData;
    }

    const dataStr = JSON.stringify(dataToExport, null, 4);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentCategory}.json`;
    document.body.appendChild(a);
    a.click();
    
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
});