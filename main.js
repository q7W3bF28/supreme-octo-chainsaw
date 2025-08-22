const { PDFDocument, rgb, StandardFonts, PageSizes } = PDFLib;

// 初始化
document.addEventListener('DOMContentLoaded', () => {
  const app = new ComicToPdfApp();
  app.init();
});

class ComicToPdfApp {
  constructor() {
    this.els = {
      themeToggleBtn: document.getElementById('theme-toggle-btn'),
      helpBtn: document.getElementById('help-btn'),
      uploadZone: document.getElementById('upload-zone'),
      fileInput: document.getElementById('file-input'),
      sortableList: document.getElementById('sortable-list'),
      generatePdfBtn: document.getElementById('generate-pdf-btn'),
      progressText: document.getElementById('progress-text'),
      progressBar: document.getElementById('progress-bar'),
      progressBarFill: document.getElementById('progress-bar-fill'),
      btnText: document.getElementById('btn-text'),
      btnLoader: document.getElementById('btn-loader'),
      notificationContainer: document.getElementById('notification-container'),
      imageCount: document.getElementById('image-count'),
      clearAllBtn: document.getElementById('clear-all-btn'),
      reverseOrderBtn: document.getElementById('reverse-order-btn'),
      imagePreviewContainer: document.getElementById('image-preview-container'),
      sequenceErrorModal: document.getElementById('sequence-error-modal'),
      closeModalBtn: document.getElementById('close-modal-btn'),
      ignoreSequenceBtn: document.getElementById('ignore-sequence-btn'),
      manualSortBtn: document.getElementById('manual-sort-btn'),
      enablePassword: document.getElementById('enable-password'),
      passwordContainer: document.getElementById('password-container'),
      pdfPassword: document.getElementById('pdf-password'),
      enableOcr: document.getElementById('enable-ocr'),
      ocrContainer: document.getElementById('ocr-container'),
      ocrLang: document.getElementById('ocr-lang'),
      pageSize: document.getElementById('page-size'),
      customSizeContainer: document.getElementById('custom-size-container'),
      saveConfigBtn: document.getElementById('save-config-btn'),
      loadConfigBtn: document.getElementById('load-config-btn'),
      resetConfigBtn: document.getElementById('reset-config-btn'),
      presetButtons: document.querySelectorAll('.preset-button'),
      cards: document.querySelectorAll('.card'),
      sequenceStatus: document.getElementById('sequence-status'),
      sequenceWarning: document.getElementById('sequence-warning'),
      previewModal: document.getElementById('image-preview-modal'),
      closePreviewBtn: document.getElementById('close-preview-btn'),
      previewImage: document.getElementById('preview-image'),
      previewFilename: document.getElementById('preview-filename'),
      helpModal: document.getElementById('help-modal'),
      closeHelpBtn: document.getElementById('close-help-btn'),
      addPageNumbers: document.getElementById('add-page-numbers'),
      sequenceWarningContainer: document.getElementById('sequence-warning-container'),
      fixSequenceBtn: document.getElementById('fix-sequence-btn'),
      sortOptions: document.querySelectorAll('.sort-option'),
      selectAllBtn: document.getElementById('select-all-btn'),
      deleteSelectedBtn: document.getElementById('delete-selected-btn'),
      previewModalDialog: document.getElementById('preview-modal'),
      closePreviewModalBtn: document.getElementById('close-preview-modal-btn'),
      cancelPreviewBtn: document.getElementById('cancel-preview-btn'),
      confirmPreviewBtn: document.getElementById('confirm-preview-btn'),
      previewSortableList: document.getElementById('preview-sortable-list')
    };

    this.state = {
      imageFiles: new Map(),
      ignoreSequenceWarning: false,
      sequenceStatus: 'none', // none, partial, full, manual
      sortable: null,
      previewSortable: null,
      selectedFiles: new Set(),
      deletedFiles: [],
      currentSortMethod: 'name'
    };
  }

  init() {
    lucide.createIcons();
    this.initTheme();
    this.initEventListeners();
    this.initSortable();
    this.loadConfig();
  }

  // 事件绑定
  initEventListeners() {
    this.els.themeToggleBtn.addEventListener('click', () => this.toggleTheme());
    this.els.helpBtn.addEventListener('click', () => this.showHelpModal());
    this.els.uploadZone.addEventListener('click', () => this.els.fileInput.click());
    this.els.uploadZone.addEventListener('dragover', e => {
      e.preventDefault();
      this.els.uploadZone.classList.add('dragover');
    });
    this.els.uploadZone.addEventListener('dragleave', e => {
      e.preventDefault();
      this.els.uploadZone.classList.remove('dragover');
    });
    this.els.uploadZone.addEventListener('drop', e => {
      e.preventDefault();
      this.els.uploadZone.classList.remove('dragover');
      this.handleFiles(e.dataTransfer.files);
    });
    this.els.fileInput.addEventListener('change', e => {
      this.handleFiles(e.target.files);
      e.target.value = '';
    });

    this.els.clearAllBtn.addEventListener('click', () => this.clearAllFiles());
    this.els.reverseOrderBtn.addEventListener('click', () => this.reverseFileOrder());
    this.els.fixSequenceBtn.addEventListener('click', () => this.autoSortFiles());

    this.els.closeModalBtn.addEventListener('click', () => this.closeSequenceModal(true));
    this.els.ignoreSequenceBtn.addEventListener('click', () => this.ignoreSequenceWarning());
    this.els.manualSortBtn.addEventListener('click', () => this.closeSequenceModal(false));

    this.els.enablePassword.addEventListener('change', () => this.togglePasswordInput());
    this.els.enableOcr.addEventListener('change', () => this.toggleOcrOptions());
    this.els.pageSize.addEventListener('change', () => this.toggleCustomSizeInputs());

    this.els.saveConfigBtn.addEventListener('click', () => this.saveConfig());
    this.els.loadConfigBtn.addEventListener('click', () => this.loadConfig(true));
    this.els.resetConfigBtn.addEventListener('click', () => this.resetConfig());

    this.els.presetButtons.forEach(btn => btn.addEventListener('click', () => this.applyPreset(btn.dataset.preset)));
    this.els.cards.forEach(card => {
      const header = card.querySelector('.card-header');
      header.addEventListener('click', () => this.toggleCard(card));
    });
    this.els.generatePdfBtn.addEventListener('click', () => this.showPreviewModal());

    this.els.closePreviewBtn.addEventListener('click', () => this.closePreviewModal());
    this.els.closeHelpBtn.addEventListener('click', () => this.closeHelpModal());
    this.els.closePreviewModalBtn.addEventListener('click', () => this.closePreviewModalDialog());
    this.els.cancelPreviewBtn.addEventListener('click', () => this.closePreviewModalDialog());
    this.els.confirmPreviewBtn.addEventListener('click', () => this.generatePdf());

    this.els.sortOptions.forEach(option => option.addEventListener('click', () => this.setSortMethod(option.dataset.sort)));
    this.els.selectAllBtn.addEventListener('click', () => this.toggleSelectAll());
    this.els.deleteSelectedBtn.addEventListener('click', () => this.deleteSelectedFiles());

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        this.closePreviewModal();
        this.closeHelpModal();
        this.closePreviewModalDialog();
      }
    });
  }

  initSortable() {
    this.state.sortable = new Sortable(this.els.sortableList, {
      animation: 150,
      ghostClass: 'sortable-ghost',
      onUpdate: () => {
        this.showNotification('已调整图片顺序', 'info', 2000);
        this.updateSequenceStatus('manual');
      }
    });
    this.state.previewSortable = new Sortable(this.els.previewSortableList, {
      animation: 150,
      ghostClass: 'sortable-ghost',
      onUpdate: () => this.updatePreviewOrder()
    });
  }

  // 主题
  initTheme() {
    const saved = localStorage.getItem('theme') || 'light';
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = ['light', 'dark'].includes(saved) ? saved : (prefersDark ? 'dark' : 'light');
    this.setTheme(theme);
  }

  setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    const icon = this.els.themeToggleBtn.querySelector('i');
    icon.setAttribute('data-lucide', theme === 'dark' ? 'sun' : 'moon');
    lucide.createIcons({ nodes: [icon] });
  }

  toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    this.setTheme(current === 'dark' ? 'light' : 'dark');
  }

  // 配置
  saveConfig() {
    const config = {
      pageSize: this.els.pageSize.value,
      customWidth: document.getElementById('custom-width').value,
      customHeight: document.getElementById('custom-height').value,
      orientation: document.querySelector('input[name="orientation"]:checked').value,
      marginTop: document.getElementById('margin-top').value,
      marginBottom: document.getElementById('margin-bottom').value,
      marginLeft: document.getElementById('margin-left').value,
      marginRight: document.getElementById('margin-right').value,
      fit: document.querySelector('input[name="fit"]:checked').value,
      quality: document.querySelector('input[name="quality"]:checked').value,
      passwordEnabled: this.els.enablePassword.checked,
      ocrEnabled: this.els.enableOcr.checked,
      ocrLang: this.els.ocrLang.value,
      addPageNumbers: this.els.addPageNumbers.checked
    };
    localStorage.setItem('comicPdfConfig', JSON.stringify(config));
    this.showNotification('配置已保存', 'success');
  }

  loadConfig(userInitiated = false) {
    const str = localStorage.getItem('comicPdfConfig');
    if (str) {
      try {
        this.applyConfig(JSON.parse(str));
        if (userInitiated) this.showNotification('配置已加载', 'success');
      } catch {
        if (userInitiated) this.showNotification('配置加载失败', 'error');
      }
    } else if (userInitiated) this.showNotification('未找到已保存的配置', 'warning');
  }

  resetConfig() {
    localStorage.removeItem('comicPdfConfig');
    this.applyConfig(this.getDefaultConfig());
    this.showNotification('已恢复默认设置', 'success');
  }

  getDefaultConfig() {
    return {
      pageSize: 'A4',
      customWidth: '',
      customHeight: '',
      orientation: 'landscape',
      marginTop: '5',
      marginBottom: '5',
      marginLeft: '5',
      marginRight: '5',
      fit: 'contain',
      quality: '0.8',
      passwordEnabled: false,
      ocrEnabled: false,
      ocrLang: 'chi_sim',
      addPageNumbers: true
    };
  }

  applyConfig(cfg) {
    this.els.pageSize.value = cfg.pageSize || 'A4';
    document.getElementById('custom-width').value = cfg.customWidth || '';
    document.getElementById('custom-height').value = cfg.customHeight || '';
    document.querySelector(`input[name="orientation"][value="${cfg.orientation || 'landscape'}"]`).checked = true;
    ['top', 'bottom', 'left', 'right'].forEach(m => {
      document.getElementById(`margin-${m}`).value = cfg[`margin${m[0].toUpperCase()}${m.slice(1)}`] || '5';
    });
    document.querySelector(`input[name="fit"][value="${cfg.fit || 'contain'}"]`).checked = true;
    document.querySelector(`input[name="quality"][value="${cfg.quality || '0.8'}"]`).checked = true;
    this.els.enablePassword.checked = !!cfg.passwordEnabled;
    this.els.enableOcr.checked = !!cfg.ocrEnabled;
    this.els.ocrLang.value = cfg.ocrLang || 'chi_sim';
    this.els.addPageNumbers.checked = cfg.addPageNumbers !== undefined ? cfg.addPageNumbers : true;
    this.toggleCustomSizeInputs();
    this.togglePasswordInput();
    this.toggleOcrOptions();
  }

  applyPreset(preset) {
    const presets = {
      'comic-standard': { pageSize: 'A4', orientation: 'landscape', marginTop: 5, marginBottom: 5, marginLeft: 5, marginRight: 5, fit: 'contain', quality: '0.8' },
      'comic-wide': { pageSize: 'A3', orientation: 'landscape', marginTop: 3, marginBottom: 3, marginLeft: 3, marginRight: 3, fit: 'contain', quality: '0.8' },
      'comic-manga': { pageSize: 'B5', orientation: 'portrait', marginTop: 8, marginBottom: 8, marginLeft: 10, marginRight: 10, fit: 'contain', quality: '0.8' }
    };
    const cfg = presets[preset];
    if (cfg) {
      this.applyConfig({ ...this.getDefaultConfig(), ...cfg });
      this.showNotification(`已应用 ${preset.replace('comic-', '').replace('-', ' ')} 预设`, 'success');
    }
  }

  togglePasswordInput() {
    this.els.passwordContainer.classList.toggle('hidden', !this.els.enablePassword.checked);
  }

  toggleOcrOptions() {
    this.els.ocrContainer.classList.toggle('hidden', !this.els.enableOcr.checked);
  }

  toggleCustomSizeInputs() {
    this.els.customSizeContainer.classList.toggle('hidden', this.els.pageSize.value !== 'custom');
  }

  toggleCard(card) {
    const body = card.querySelector('.card-body');
    const icon = card.querySelector('.card-header i:last-child');
    body.classList.toggle('collapsed');
    icon.classList.toggle('rotate-180');
  }

  closeSequenceModal(clear) {
    this.els.sequenceErrorModal.classList.add('hidden');
    if (clear) this.clearAllFiles();
  }

  ignoreSequenceWarning() {
    this.closeSequenceModal(false);
    this.state.ignoreSequenceWarning = true;
    this.showNotification('已忽略顺序警告，请手动调整', 'warning');
    this.updateSequenceStatus('manual');
  }

  showHelpModal() {
    this.els.helpModal.classList.remove('hidden');
    lucide.createIcons({ nodes: [this.els.helpModal] });
  }

  closeHelpModal() {
    this.els.helpModal.classList.add('hidden');
  }

  closePreviewModal() {
    this.els.previewModal.classList.add('hidden');
  }

  closePreviewModalDialog() {
    this.els.previewModalDialog.classList.add('hidden');
  }

  showPreviewModal() {
    if (this.state.imageFiles.size === 0) {
      this.showNotification('请先上传漫画图片', 'warning');
      return;
    }
    this.renderPreviewList();
    this.els.previewModalDialog.classList.remove('hidden');
    lucide.createIcons({ nodes: [this.els.previewModalDialog] });
  }

  // 通知
  showNotification(message, type = 'info', duration = 3000) {
    const colors = { info: 'bg-indigo-500', success: 'bg-green-500', warning: 'bg-amber-500', error: 'bg-red-500' };
    const icons = { info: 'info', success: 'check-circle', warning: 'alert-triangle', error: 'x-circle' };
    const div = document.createElement('div');
    div.className = `p-4 text-white rounded-lg shadow-lg transform transition-all duration-300 ease-out opacity-0 translate-x-10 notification ${colors[type]}`;
    div.innerHTML = `<div class="flex items-start"><i data-lucide="${icons[type]}" class="w-5 h-5 mr-3 mt-0.5 flex-shrink-0"></i><div>${message}</div></div>`;
    this.els.notificationContainer.appendChild(div);
    lucide.createIcons({ nodes: [div] });
    setTimeout(() => div.classList.add('opacity-100', 'translate-x-0'), 10);
    setTimeout(() => {
      div.classList.remove('opacity-100', 'translate-x-0');
      div.addEventListener('transitionend', () => div.remove());
    }, duration);
  }

  // 文件处理
  handleFiles(files) {
    const imgs = Array.from(files).filter(f => f.type.startsWith('image/'));
    if (!imgs.length) {
      this.showNotification('请选择有效的图片文件', 'warning');
      return;
    }

    if (!this.validateFileSequence(imgs) && !this.state.ignoreSequenceWarning) {
      this.els.sequenceErrorModal.classList.remove('hidden');
      lucide.createIcons({ nodes: [this.els.sequenceErrorModal] });
      return;
    }

    imgs.forEach(file => {
      const id = `${Date.now()}-${Math.random()}`;
      const url = URL.createObjectURL(file);
      this.state.imageFiles.set(id, { file, url });
    });

    if (this.state.sequenceStatus === 'full') this.sortFilesByName(false);
    this.renderAllPreviews();
    this.showNotification(`已添加 ${imgs.length} 张图片`, 'success');
    this.els.imagePreviewContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  validateFileSequence(files) {
    const regex = /\d+/;
    const has = files.filter(f => regex.test(f.name)).length;
    this.state.sequenceStatus = has === 0 ? 'none' : has === files.length ? 'full' : 'partial';
    return this.state.sequenceStatus === 'full';
  }

  updateSequenceStatus(mode = 'auto') {
    if (mode === 'manual') this.state.sequenceStatus = 'manual';
    this.els.sequenceStatus.classList.toggle('hidden', this.state.sequenceStatus !== 'full');
    this.els.sequenceWarning.classList.toggle('hidden', this.state.sequenceStatus === 'full');
    this.els.sequenceWarningContainer.classList.toggle('hidden', this.state.sequenceStatus === 'full');
  }

  renderAllPreviews() {
    this.els.sortableList.innerHTML = '';
    let index = 1;
    this.state.imageFiles.forEach(({ file, url }, id) => {
      const item = this.createPreviewElement({ id, file, url }, index++);
      this.els.sortableList.appendChild(item);
    });
    lucide.createIcons();
    this.updateUIState();
    this.updateSequenceStatus();
  }

  createPreviewElement({ id, file, url }, index) {
    const item = document.createElement('div');
    item.className = 'image-preview-item aspect-square bg-slate-100 dark:bg-slate-800 fade-in';
    item.dataset.id = id;

    const hasNumber = /\d+/.test(file.name);
    if (!hasNumber && this.state.sequenceStatus !== 'manual') item.classList.add('unordered');

    const displayNumber = file.name.match(/\d+/)?.[0] || index;

    item.innerHTML = `
      <div class="page-number-badge">${displayNumber}</div>
      <input type="checkbox" class="select-checkbox" data-id="${id}">
      <img src="${url}" alt="${file.name}" class="w-full h-full object-cover" loading="lazy">
      <div class="image-overlay">
        <button class="preview-btn text-white p-2 rounded-full bg-indigo-500/90 hover:bg-indigo-600 transition-colors" data-id="${id}">
          <i data-lucide="zoom-in" class="w-4 h-4 pointer-events-none"></i>
        </button>
        <button class="delete-btn text-white p-2 rounded-full bg-red-500/90 hover:bg-red-600 transition-colors" data-id="${id}">
          <i data-lucide="trash-2" class="w-4 h-4 pointer-events-none"></i>
        </button>
      </div>
      <div class="absolute bottom-0 left-0 right-0 bg-black/70 text-white text-xs p-2 truncate">${file.name}</div>
    `;

    item.querySelector('.delete-btn').addEventListener('click', e => this.deleteFile(e.currentTarget.dataset.id));
    item.querySelector('.preview-btn').addEventListener('click', e => this.previewImage(e.currentTarget.dataset.id));
    item.querySelector('.select-checkbox').addEventListener('click', e => {
      e.stopPropagation();
      this.toggleFileSelection(id);
    });
    item.addEventListener('dblclick', () => this.previewImage(id));
    return item;
  }

  previewImage(id) {
    const data = this.state.imageFiles.get(id);
    if (!data) return;
    this.els.previewImage.src = data.url;
    this.els.previewFilename.textContent = data.file.name;
    this.els.previewModal.classList.remove('hidden');
    lucide.createIcons({ nodes: [this.els.previewModal] });
  }

  updateUIState() {
    const has = this.state.imageFiles.size > 0;
    this.els.uploadZone.classList.toggle('hidden', has);
    this.els.imagePreviewContainer.classList.toggle('hidden', !has);
    this.els.generatePdfBtn.disabled = !has;
    this.els.imageCount.textContent = has;
    this.els.selectAllBtn.classList.toggle('disabled', !has);
    this.els.deleteSelectedBtn.classList.toggle('disabled', this.state.selectedFiles.size === 0);
  }

  clearAllFiles() {
    this.state.imageFiles.forEach(({ url }) => URL.revokeObjectURL(url));
    this.state.imageFiles.clear();
    this.state.selectedFiles.clear();
    this.renderAllPreviews();
    this.showNotification('已清空所有图片', 'info');
  }

  deleteFile(id) {
    const data = this.state.imageFiles.get(id);
    if (!data) return;
    this.state.deletedFiles.push({ id, data });
    URL.revokeObjectURL(data.url);
    this.state.imageFiles.delete(id);
    this.state.selectedFiles.delete(id);
    document.querySelector(`[data-id="${id}"]`)?.remove();
    this.updateUIState();
    this.updateSequenceStatus();
    this.showNotification('已删除图片', 'info', 2000);
    this.showUndoNotification();
  }

  showUndoNotification() {
    const div = document.createElement('div');
    div.className = 'undo-notification';
    div.innerHTML = `<span>已删除图片</span><button id="undo-delete-btn">撤销</button>`;
    document.body.appendChild(div);
    document.getElementById('undo-delete-btn').addEventListener('click', () => {
      const last = this.state.deletedFiles.pop();
      if (last) {
        this.state.imageFiles.set(last.id, last.data);
        this.renderAllPreviews();
        this.showNotification('已恢复图片', 'success');
      }
      div.remove();
    });
    setTimeout(() => div.remove(), 5000);
  }

  autoSortFiles() {
    if (this.sortFilesByName(false)) return;
    this.showNotification('正在尝试智能排序...', 'info');
    setTimeout(() => this.sortFilesByName(true), 500);
  }

  sortFilesByName(notify = true) {
    const sorted = [...this.state.imageFiles.entries()].sort((a, b) => this.naturalSort(a[1].file.name, b[1].file.name));
    const hasNumbers = sorted.some(([, { file }]) => /\d+/.test(file.name));
    this.state.imageFiles = new Map(sorted);
    this.renderAllPreviews();
    if (notify) this.showNotification(hasNumbers ? '已按文件名中的数字排序' : '已按文件名排序', hasNumbers ? 'success' : 'info');
    return hasNumbers;
  }

  reverseFileOrder() {
    this.state.imageFiles = new Map([...this.state.imageFiles.entries()].reverse());
    this.renderAllPreviews();
    this.showNotification('已反转图片顺序', 'success');
  }

  naturalSort(a, b) {
    const ax = [], bx = [];
    a.replace(/(\d+)|(\D+)/g, (_, d, s) => ax.push([d || Infinity, s || '']));
    b.replace(/(\d+)|(\D+)/g, (_, d, s) => bx.push([d || Infinity, s || '']));
    while (ax.length && bx.length) {
      const [da, sa] = ax.shift(), [db, sb] = bx.shift();
      const cmp = (da - db) || sa.localeCompare(sb);
      if (cmp) return cmp;
    }
    return ax.length - bx.length;
  }

  setSortMethod(method) {
    this.state.currentSortMethod = method;
    this.els.sortOptions.forEach(opt => opt.classList.toggle('active', opt.dataset.sort === method));
    let sorted;
    if (method === 'name') {
      sorted = [...this.state.imageFiles.entries()].sort((a, b) => this.naturalSort(a[1].file.name, b[1].file.name));
    } else if (method === 'date') {
      sorted = [...this.state.imageFiles.entries()].sort((a, b) => a[1].file.lastModified - b[1].file.lastModified);
    } else if (method === 'size') {
      sorted = [...this.state.imageFiles.entries()].sort((a, b) => a[1].file.size - b[1].file.size);
    }
    this.state.imageFiles = new Map(sorted);
    this.renderAllPreviews();
    this.showNotification(`已按${method === 'name' ? '文件名' : method === 'date' ? '日期' : '大小'}排序`, 'success');
  }

  toggleSelectAll() {
    if (this.state.selectedFiles.size === this.state.imageFiles.size) {
      this.state.selectedFiles.clear();
      document.querySelectorAll('.select-checkbox').forEach(cb => cb.checked = false);
    } else {
      this.state.imageFiles.forEach((_, id) => this.state.selectedFiles.add(id));
      document.querySelectorAll('.select-checkbox').forEach(cb => cb.checked = true);
    }
    this.updateUIState();
  }

  toggleFileSelection(id) {
    this.state.selectedFiles.has(id) ? this.state.selectedFiles.delete(id) : this.state.selectedFiles.add(id);
    this.updateUIState();
  }

  deleteSelectedFiles() {
    if (this.state.selectedFiles.size === 0) return;
    const count = this.state.selectedFiles.size;
    this.state.selectedFiles.forEach(id => {
      const { url } = this.state.imageFiles.get(id);
      URL.revokeObjectURL(url);
      this.state.imageFiles.delete(id);
    });
    this.state.selectedFiles.clear();
    this.renderAllPreviews();
    this.showNotification(`已删除 ${count} 张图片`, 'success');
  }

  // 预览模态
  renderPreviewList() {
    this.els.previewSortableList.innerHTML = '';
    const ids = Array.from(this.els.sortableList.children).map(el => el.dataset.id);
    ids.forEach(id => {
      const { file, url } = this.state.imageFiles.get(id);
      if (!file) return;
      const div = document.createElement('div');
      div.className = 'preview-item';
      div.dataset.id = id;
      const num = file.name.match(/\d+/)?.[0] || '';
      div.innerHTML = `
        <div class="preview-item-handle"><i data-lucide="grip-vertical"></i></div>
        <img src="${url}" class="preview-thumbnail">
        <div class="preview-item-info">
          <div class="preview-item-name">${file.name}</div>
          <div class="preview-item-size">${this.formatFileSize(file.size)}</div>
        </div>
        ${num ? `<div class="page-number-badge">${num}</div>` : ''}
      `;
      this.els.previewSortableList.appendChild(div);
    });
    lucide.createIcons();
  }

  updatePreviewOrder() {
    const ids = Array.from(this.els.previewSortableList.children).map(el => el.dataset.id);
    const newMap = new Map();
    ids.forEach(id => {
      const data = this.state.imageFiles.get(id);
      if (data) newMap.set(id, data);
    });
    this.state.imageFiles = newMap;
    this.renderAllPreviews();
  }

  formatFileSize(bytes) {
    if (!bytes) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // PDF 生成
  async generatePdf() {
    if (this.state.imageFiles.size === 0) {
      this.showNotification('请先上传漫画图片', 'warning');
      return;
    }
    this.closePreviewModalDialog();
    this.setLoading(true, '准备生成...', 0);

    try {
      const pdfDoc = await PDFDocument.create();
      const opts = this.getCurrentConfig();
      if (opts.passwordEnabled && opts.password) {
        pdfDoc.encrypt({ userPassword: opts.password, ownerPassword: opts.password });
      }

      const ids = Array.from(this.els.sortableList.children).map(el => el.dataset.id);
      const files = ids.map(id => this.state.imageFiles.get(id).file);

      let ocrWorker = null;
      if (opts.ocrEnabled) {
        this.setLoading(true, '初始化OCR引擎...', 5);
        try {
          ocrWorker = await Tesseract.createWorker(opts.ocrLang, 1, {
            logger: m => {
              if (m.status === 'recognizing text') {
                this.setLoading(true, `OCR识别中: ${(m.progress * 100).toFixed(0)}%`, 5 + m.progress * 45);
              }
            }
          });
        } catch {
          this.showNotification('OCR初始化失败，继续生成无文本PDF', 'warning');
          opts.ocrEnabled = false;
        }
      }

      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      for (let i = 0; i < files.length; i++) {
        const progress = opts.ocrEnabled ? 50 + (i / files.length * 45) : 5 + (i / files.length * 90);
        this.setLoading(true, `处理图片 ${i + 1}/${files.length}`, progress);
        const page = pdfDoc.addPage(await this.getPageDimensions(opts));
        const { width: pageW, height: pageH } = page.getSize();
        const drawableW = pageW - opts.marginLeft - opts.marginRight;
        const drawableH = pageH - opts.marginTop - opts.marginBottom;

        const buffer = await files[i].arrayBuffer();
        let img;
        try {
          img = files[i].type.includes('jpeg') || files[i].type.includes('jpg')
            ? await pdfDoc.embedJpg(buffer)
            : await pdfDoc.embedPng(buffer);
        } catch {
          this.showNotification(`图片 ${files[i].name} 格式可能不受支持`, 'warning');
          continue;
        }

        let scaled;
        if (opts.fit === 'contain') {
          scaled = img.scaleToFit(drawableW, drawableH);
        } else if (opts.fit === 'cover') {
          const scale = Math.max(drawableW / img.width, drawableH / img.height);
          scaled = { width: img.width * scale, height: img.height * scale };
        } else {
          scaled = { width: drawableW, height: drawableH };
        }

        page.drawImage(img, {
          x: opts.marginLeft + (drawableW - scaled.width) / 2,
          y: opts.marginBottom + (drawableH - scaled.height) / 2,
          width: scaled.width,
          height: scaled.height,
          opacity: opts.quality
        });

        if (opts.addPageNumbers) {
          page.drawText(`第 ${i + 1} 页`, {
            x: pageW / 2 - 20,
            y: opts.marginBottom / 2,
            size: 8,
            font,
            color: rgb(0.5, 0.5, 0.5)
          });
        }

        if (opts.ocrEnabled && ocrWorker && files[i]) {
          try {
            const { data } = await ocrWorker.recognize(files[i]);
            if (data.text.trim()) {
              page.drawText(data.text, { x: 5, y: 5, size: 1, opacity: 0, font });
            }
          } catch {}
        }
      }

      if (ocrWorker) await ocrWorker.terminate();
      this.setLoading(true, '正在生成PDF文件...', 95);
      const bytes = await pdfDoc.save();
      this.downloadPdf(bytes);
      this.showNotification('漫画PDF生成成功!', 'success');
    } catch (err) {
      this.showNotification('PDF生成失败: ' + err.message, 'error');
    } finally {
      this.setLoading(false, '完成!', 100);
      setTimeout(() => {
        this.els.progressText.textContent = '';
        this.els.progressBar.classList.add('hidden');
      }, 3000);
    }
  }

  async getPageDimensions(opts) {
    if (opts.pageSize === 'custom') return [opts.customWidth, opts.customHeight];
    const sizes = { A3: PageSizes.A3, A4: PageSizes.A4, A5: PageSizes.A5, B5: [498.9, 708.66], Letter: PageSizes.Letter };
    let dims = sizes[opts.pageSize] || PageSizes.A4;
    if (opts.orientation === 'auto' && this.state.imageFiles.size) {
      return new Promise(resolve => {
        const img = new Image();
        img.onload = () => resolve(img.width > img.height ? [dims[1], dims[0]] : dims);
        img.src = this.state.imageFiles.values().next().value.url;
      });
    }
    return opts.orientation === 'landscape' ? [dims[1], dims[0]] : dims;
  }

  downloadPdf(bytes) {
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `漫画_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  setLoading(isLoading, message = '', progress = 0) {
    if (message) this.els.progressText.textContent = message;
    this.els.generatePdfBtn.disabled = isLoading;
    this.els.btnText.classList.toggle('hidden', isLoading);
    this.els.btnLoader.classList.toggle('hidden', !isLoading);
    if (progress > 0) {
      this.els.progressBar.classList.remove('hidden');
      this.els.progressBarFill.style.width = `${progress}%`;
    } else {
      this.els.progressBar.classList.add('hidden');
    }
  }
}
