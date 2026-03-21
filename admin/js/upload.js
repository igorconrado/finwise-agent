/* ===========================
   upload.js — File upload page logic
   =========================== */

const Upload = (() => {
  let chosenFile = null;

  function init() {
    const m = new Date().getMonth() + 1;
    document.getElementById('upload-month').value = m;
    setupDragDrop();
  }

  function setupDragDrop() {
    const area = document.getElementById('upload-area');
    if (!area) return;

    area.addEventListener('dragover', (e) => {
      e.preventDefault();
      area.classList.add('dragover');
    });

    area.addEventListener('dragleave', () => {
      area.classList.remove('dragover');
    });

    area.addEventListener('drop', (e) => {
      e.preventDefault();
      area.classList.remove('dragover');
      const file = e.dataTransfer.files[0];
      if (file) setFile(file);
    });
  }

  function triggerFileInput() {
    document.getElementById('csv-file').click();
  }

  function onFileChosen(e) {
    const file = e.target.files[0];
    if (file) setFile(file);
  }

  function setFile(file) {
    chosenFile = file;
    document.getElementById('chosen-name').textContent = file.name;
    document.getElementById('file-chosen-bar').classList.remove('hidden');
    document.getElementById('upload-area').style.opacity = '0.5';
  }

  function clearFile() {
    chosenFile = null;
    document.getElementById('csv-file').value = '';
    document.getElementById('file-chosen-bar').classList.add('hidden');
    document.getElementById('upload-area').style.opacity = '1';
  }

  async function submit() {
    UI.hideAlert('upload-alert');

    if (!chosenFile) {
      UI.showAlert('upload-alert', 'Selecione um arquivo CSV antes de enviar.');
      return;
    }

    const month = parseInt(document.getElementById('upload-month').value);
    const year = parseInt(document.getElementById('upload-year').value);

    if (!year || year < 2000) {
      UI.showAlert('upload-alert', 'Ano inválido.');
      return;
    }

    const fd = new FormData();
    fd.append('file', chosenFile);
    fd.append('month', month);
    fd.append('year', year);

    const btn = document.getElementById('upload-btn');
    btn.disabled = true;
    btn.textContent = 'Enviando...';

    const { ok, data } = await Api.post('/api/upload', fd, true);

    btn.disabled = false;
    btn.textContent = 'Enviar e analisar';

    if (!ok) {
      UI.showAlert('upload-alert', data.error || 'Erro no upload.');
      return;
    }

    clearFile();
    UI.showAlert('upload-alert', `Upload realizado! Análise ${UI.MONTHS[data.month - 1]}/${data.year} criada.`, 'success');
    await Analyses.fetchAll();
    setTimeout(() => Detail.open(data.id), 800);
  }

  return { init, triggerFileInput, onFileChosen, clearFile, submit };
})();
