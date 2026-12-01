/* One default voice per team character, stored locally with its original audio. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const preview = $('#character-preview-dialog');
  const dialog = $('#character-voice-dialog');
  const deleteDialog = $('#character-voice-delete-dialog');
  if (!preview || !dialog || !deleteDialog) return;
  const samples = [
    { id: 'female-host', name: '女主持人', gender: '女' },
    { id: 'male-host', name: '男主持人', gender: '男' },
    { id: 'professional', name: '精英青年', gender: '男' },
    { id: 'young-man', name: '青涩青年', gender: '男' },
    { id: 'young-girl', name: '少女', gender: '女' },
  ];
  const sampleSource = id => `./assets/team-library/voices/v1/${id}.wav`;
  const speaker = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Zm5 3a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></svg>';
  const voices = new Map();
  const previewPlayer = $('#character-preview-dialog audio');
  const draftPlayer = $('#character-voice-upload-audio');
  const auditionPlayer = new Audio();
  const nameInput = $('#character-voice-name');
  const fileInput = $('#character-voice-file');
  const uploadConfirm = $('#character-voice-upload-confirm');
  const error = $('#character-voice-error');
  const previewError = $('#character-preview-voice-error');
  const presetList = $('#character-voice-preset-list');
  const tabs = [$('#character-voice-presets-tab'), $('#character-voice-upload-tab')];
  let currentCharacter = null;
  let editingCharacter = null;
  let deleteCharacter = null;
  let tab = 'presets';
  let selectedFile = null;
  let selectedDuration = null;
  let draftUrl = null;
  let previewUrl = null;
  let checkingFile = false;
  let saving = false;
  let selectionVersion = 0;
  let auditionVersion = 0;
  let auditionButton = null;
  let loaded = false;
  let storageError = '';

  function transaction(db, operation) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction('voices', 'readwrite');
      operation(tx.objectStore('voices'));
      tx.oncomplete = resolve;
      tx.onerror = tx.onabort = () => reject(tx.error || new Error('保存失败'));
    });
  }
  function validVoice(value) {
    return value && typeof value.name === 'string' &&
      (value.source === 'preset' && samples.some(sample => sample.id === value.presetId) ||
       value.source === 'upload' && value.blob instanceof Blob);
  }
  const database = new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error('当前浏览器不支持本地声音保存'));
    const request = indexedDB.open('phanty-team-character-voices-v1', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('voices', { keyPath: 'characterId' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('请关闭其他预览窗口后重试'));
  }).then(async db => {
    const saved = await new Promise((resolve, reject) => {
      const request = db.transaction('voices').objectStore('voices').getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    saved.filter(validVoice).forEach(voice => voices.set(String(voice.characterId), voice));
    // Retain voice choices from the earlier prototype without deleting its data.
    try {
      const legacy = JSON.parse(localStorage.getItem('phanty-movie-team-character-voices') || '{}');
      for (const [id, item] of Object.entries(legacy || {})) {
        if (!item || voices.has(id) || typeof item.name !== 'string') continue;
        let voice = item.source === 'preset' && samples.some(sample => sample.id === item.presetId)
          ? { source: 'preset', name: item.name, presetId: item.presetId } : null;
        if (item.source === 'upload' && /^data:(?:audio\/(?:mpeg|mp3|wav|x-wav)|video\/mp4);base64,[a-z\d+/=]+$/i.test(item.data || '')) {
          voice = { source: 'upload', name: item.name, blob: await (await fetch(item.data)).blob() };
        }
        if (!voice) continue;
        const record = { ...voice, characterId: id };
        await transaction(db, store => store.put(record));
        voices.set(id, record);
      }
    } catch (_) { /* Existing IndexedDB records remain usable if legacy migration fails. */ }
    return db;
  }).catch(() => {
    storageError = '当前浏览器无法保存声音，请检查可用存储空间后重试。';
    return null;
  }).finally(() => {
    loaded = true;
    renderCharacterVoice();
  });

  async function saveVoice(id, voice) {
    const db = await database;
    if (!db) throw new Error(storageError);
    const record = voice ? { ...voice, characterId: String(id), updatedAt: Date.now() } : null;
    await transaction(db, store => record ? store.put(record) : store.delete(String(id)));
    if (record) voices.set(String(id), record);
    else voices.delete(String(id));
    renderCharacterVoice();
  }
  function showError(message, target = error) {
    target.textContent = message;
    target.hidden = false;
  }
  function stopAudition() {
    auditionVersion++;
    auditionPlayer.pause();
    auditionPlayer.removeAttribute('src');
    auditionPlayer.load();
    if (auditionButton) {
      auditionButton.textContent = '试听';
      auditionButton.setAttribute('aria-pressed', 'false');
      auditionButton = null;
    }
  }
  function stopAll() {
    previewPlayer.pause();
    draftPlayer.pause();
    stopAudition();
  }
  previewPlayer.addEventListener('play', () => { draftPlayer.pause(); stopAudition(); });
  draftPlayer.addEventListener('play', () => { previewPlayer.pause(); stopAudition(); });
  previewPlayer.addEventListener('error', () => {
    if (previewPlayer.getAttribute('src')) showError('声音无法播放，请尝试更换文件。', previewError);
  });
  auditionPlayer.addEventListener('ended', stopAudition);
  auditionPlayer.addEventListener('error', () => { if (auditionPlayer.getAttribute('src')) { stopAudition(); showError('试听暂不可用，请重试。'); } });

  function renderCharacterVoice() {
    if (!currentCharacter || !preview.open) return;
    const voice = voices.get(String(currentCharacter.id));
    previewPlayer.pause();
    previewPlayer.removeAttribute('src');
    previewPlayer.load();
    if (previewUrl) { URL.revokeObjectURL(previewUrl); previewUrl = null; }
    $('#character-preview-voice-value').textContent = voice?.name || (loaded ? '暂未设置声音' : '正在读取声音…');
    const change = $('#character-preview-change');
    change.textContent = voice ? '更换声音' : '设置声音';
    change.disabled = !loaded;
    $('#character-preview-remove').hidden = !voice;
    previewPlayer.hidden = !voice;
    previewError.hidden = true;
    if (storageError) showError(storageError, previewError);
    if (voice) {
      previewPlayer.src = voice.source === 'preset' ? sampleSource(voice.presetId) : (previewUrl = URL.createObjectURL(voice.blob));
      previewPlayer.setAttribute('aria-label', `试听角色声音：${voice.name}`);
    }
  }
  function openPreview(asset) {
    stopAll();
    currentCharacter = asset;
    $('#character-preview-title').textContent = asset.name;
    let image = preview.querySelector('.character-preview-image img');
    if (!image) { image = document.createElement('img'); preview.querySelector('.character-preview-image').append(image); }
    image.src = asset.src;
    image.alt = asset.name;
    preview.showModal();
    renderCharacterVoice();
  }
  preview.querySelectorAll('[data-close-character-preview]').forEach(button => button.addEventListener('click', () => preview.close()));
  preview.addEventListener('close', () => {
    stopAll();
    currentCharacter = null;
    previewPlayer.removeAttribute('src');
    previewPlayer.load();
    if (previewUrl) { URL.revokeObjectURL(previewUrl); previewUrl = null; }
  });
  function backdropClose(event) {
    if (event.target !== event.currentTarget) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) event.currentTarget.close();
  }
  [preview, dialog, deleteDialog].forEach(el => el.addEventListener('click', backdropClose));

  function setTab(next, focus = false) {
    stopAll();
    tab = next;
    tabs.forEach((button, index) => {
      const active = (index === 0 ? 'presets' : 'upload') === next;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      if (active && focus) button.focus();
    });
    $('#character-voice-presets').hidden = next !== 'presets';
    $('#character-voice-upload').hidden = next !== 'upload';
    uploadConfirm.hidden = next !== 'upload';
    error.hidden = true;
  }
  tabs.forEach((button, index) => {
    button.addEventListener('click', () => setTab(index === 0 ? 'presets' : 'upload'));
    button.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      setTab(event.key === 'Home' ? 'presets' : event.key === 'End' ? 'upload' : tab === 'presets' ? 'upload' : 'presets', true);
    });
  });
  function renderPresets() {
    presetList.replaceChildren();
    const current = voices.get(String(editingCharacter?.id));
    samples.forEach(sample => {
      const selected = current?.source === 'preset' && current.presetId === sample.id;
      const row = document.createElement('div');
      row.className = `character-voice-row${selected ? ' is-selected' : ''}`;
      row.innerHTML = `<span class="character-voice-row-icon" aria-hidden="true">${speaker}</span><div class="character-voice-row-copy"><strong>${sample.name}</strong><small>${sample.gender}</small></div><div class="character-voice-row-actions"><button type="button" class="home-ui-button is-outline" data-voice-play="${sample.id}" aria-pressed="false">试听</button><button type="button" class="home-ui-button is-primary" data-voice-use="${sample.id}"${selected ? ' disabled' : ''}>${selected ? '已选用' : '选用'}</button></div>`;
      presetList.append(row);
    });
  }
  function clearFile() {
    selectionVersion++;
    checkingFile = false;
    selectedFile = null;
    selectedDuration = null;
    draftPlayer.pause();
    draftPlayer.removeAttribute('src');
    draftPlayer.load();
    draftPlayer.hidden = true;
    if (draftUrl) { URL.revokeObjectURL(draftUrl); draftUrl = null; }
    fileInput.value = '';
    $('#character-voice-selected').hidden = true;
  }
  function openSettings() {
    if (!currentCharacter || !loaded) return;
    stopAll();
    editingCharacter = currentCharacter;
    $('#character-voice-form').reset();
    clearFile();
    nameInput.removeAttribute('aria-invalid');
    $('#character-voice-title').textContent = voices.has(String(editingCharacter.id)) ? '更换声音' : '设置声音';
    $('#character-voice-notice').textContent = `你正在设置团队角色「${editingCharacter.name}」的默认声音。更换后，已有项目中的角色及已生成的配音、视频不会改变。`;
    renderPresets();
    setTab('presets');
    dialog.showModal();
    tabs[0].focus();
  }
  $('#character-preview-change').addEventListener('click', openSettings);
  [$('#character-voice-close'), $('#character-voice-cancel')].forEach(button => button.addEventListener('click', () => dialog.close()));
  dialog.addEventListener('close', () => {
    stopAll();
    clearFile();
    editingCharacter = null;
    saving = false;
    uploadConfirm.disabled = false;
    uploadConfirm.textContent = '保存并使用';
  });
  presetList.addEventListener('click', async event => {
    const play = event.target.closest('[data-voice-play]');
    if (play) {
      if (auditionButton === play && !auditionPlayer.paused) { stopAudition(); return; }
      stopAll();
      error.hidden = true;
      const token = auditionVersion;
      auditionButton = play;
      play.textContent = '停止';
      play.setAttribute('aria-pressed', 'true');
      auditionPlayer.src = sampleSource(play.dataset.voicePlay);
      try { await auditionPlayer.play(); }
      catch (_) { if (auditionVersion === token) { stopAudition(); showError('试听暂不可用，请重试。'); } }
      return;
    }
    const use = event.target.closest('[data-voice-use]');
    if (!use || saving || !editingCharacter) return;
    const sample = samples.find(item => item.id === use.dataset.voiceUse);
    if (!sample) return;
    saving = true;
    use.disabled = true;
    const characterId = editingCharacter.id;
    try {
      await saveVoice(characterId, { source: 'preset', presetId: sample.id, name: sample.name });
      if (dialog.open && editingCharacter?.id === characterId) dialog.close();
    } catch (_) { showError('声音保存失败，请检查可用存储空间后重试。'); use.disabled = false; }
    finally { saving = false; }
  });

  async function durationOf(file) {
    const OfflineAudio = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OfflineAudio) throw new Error('当前浏览器无法读取音频，请更换浏览器后重试。');
    try {
      const decoder = new OfflineAudio(1, 1, 44100);
      const buffer = await decoder.decodeAudioData(await file.arrayBuffer());
      if (!buffer.numberOfChannels || !Number.isFinite(buffer.duration) || buffer.duration <= 0) throw new Error('无有效音轨');
      return buffer.duration;
    } catch (_) {
      throw new Error('未读取到有效声音，请确认文件包含可播放的人声。');
    }
  }
  async function chooseFile(file) {
    if (!file || !dialog.open) return;
    clearFile();
    error.hidden = true;
    if (!/\.(mp3|wav|mp4)$/i.test(file.name)) return showError('请选择 MP3、WAV 或 MP4 文件。');
    if (!file.size) return showError('文件为空，请重新选择。');
    if (file.size > 20 * 1024 * 1024) return showError('文件不能超过 20MB。');
    const token = selectionVersion;
    const url = URL.createObjectURL(file);
    checkingFile = true;
    try {
      const duration = await durationOf(file);
      if (token !== selectionVersion || !dialog.open) { URL.revokeObjectURL(url); return; }
      checkingFile = false;
      if (duration < 4.95 || duration > 10.05) { URL.revokeObjectURL(url); return showError(`请上传 5–10 秒清晰人声，当前文件约 ${duration.toFixed(1)} 秒。`); }
      selectedFile = file;
      selectedDuration = duration;
      draftUrl = url;
      draftPlayer.src = url;
      draftPlayer.hidden = false;
      $('#character-voice-filename').textContent = file.name;
      $('#character-voice-filemeta').textContent = `${duration.toFixed(1)} 秒 · ${(file.size / 1024 / 1024).toFixed(2)} MB`;
      $('#character-voice-selected').hidden = false;
      if (!nameInput.value.trim()) nameInput.value = file.name.replace(/\.[^.]+$/, '').slice(0, 60);
    } catch (cause) {
      URL.revokeObjectURL(url);
      if (token === selectionVersion) { checkingFile = false; showError(cause.message); }
    }
  }
  $('#character-voice-drop').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => chooseFile(fileInput.files[0]));
  $('#character-voice-file-remove').addEventListener('click', clearFile);
  const drop = $('#character-voice-drop');
  drop.addEventListener('dragover', event => { event.preventDefault(); drop.classList.add('is-dragging'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('is-dragging'));
  drop.addEventListener('drop', event => {
    event.preventDefault();
    drop.classList.remove('is-dragging');
    if (event.dataTransfer.files.length !== 1) return showError('一次请选择一个声音文件。');
    chooseFile(event.dataTransfer.files[0]);
  });
  nameInput.addEventListener('input', () => { nameInput.removeAttribute('aria-invalid'); error.hidden = true; });
  $('#character-voice-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (tab !== 'upload' || saving || !editingCharacter) return;
    if (checkingFile) return showError('正在读取文件，请稍候。');
    if (!selectedFile) return showError('请先上传声音文件。');
    const name = nameInput.value.trim();
    if (!name) { showError('请输入声音名称。'); nameInput.setAttribute('aria-invalid', 'true'); nameInput.focus(); return; }
    saving = true;
    uploadConfirm.disabled = true;
    uploadConfirm.textContent = '正在保存…';
    const characterId = editingCharacter.id;
    try {
      await saveVoice(characterId, { source: 'upload', name, blob: selectedFile, fileName: selectedFile.name, duration: selectedDuration });
      if (dialog.open && editingCharacter?.id === characterId) dialog.close();
    } catch (_) { showError('声音保存失败，请检查可用存储空间后重试。'); }
    finally { saving = false; uploadConfirm.disabled = false; uploadConfirm.textContent = '保存并使用'; }
  });
  $('#character-preview-remove').addEventListener('click', () => {
    if (!currentCharacter) return;
    const voice = voices.get(String(currentCharacter.id));
    if (!voice) return;
    stopAll();
    deleteCharacter = currentCharacter;
    $('#character-voice-delete-message').textContent = `确定删除角色「${currentCharacter.name}」的声音「${voice.name}」吗？`;
    $('#character-voice-delete-error').hidden = true;
    deleteDialog.showModal();
  });
  deleteDialog.querySelectorAll('[data-cancel-voice-delete]').forEach(button => button.addEventListener('click', () => deleteDialog.close()));
  deleteDialog.addEventListener('close', () => { deleteCharacter = null; });
  $('#character-voice-delete-confirm').addEventListener('click', async event => {
    if (!deleteCharacter) return;
    event.currentTarget.disabled = true;
    const button = event.currentTarget;
    try { await saveVoice(deleteCharacter.id, null); deleteDialog.close(); $('#character-preview-change').focus(); }
    catch (_) { showError('删除失败，请重试。', $('#character-voice-delete-error')); }
    finally { button.disabled = false; }
  });
  window.addEventListener('hashchange', () => { [dialog, deleteDialog, preview].forEach(el => { if (el.open) el.close(); }); });
  window.TeamCharacterVoices = { open: openPreview, stop: stopAll };
})();
