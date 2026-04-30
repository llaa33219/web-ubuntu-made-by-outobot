// Applications
class AppManager {
  constructor(wm, fs) {
    this.wm = wm;
    this.fs = fs;
    this.apps = {};
  }

  // ── File Manager (Nautilus-style) ──
  openFileManager(startPath) {
    const self = this;
    const path = startPath || '/home/user';
    let currentPath = path;
    let viewMode = 'icon'; // icon or list
    let clipboard = null;

    const appId = this.wm.createWindow('Files', null, {
      width: 900,
      height: 600,
      icon: '📁',
      app: { onClose: () => {} }
    });

    const content = this.wm.getWindowContent(appId);
    if (!content) return;

    function render() {
      const items = self.fs.listDir(currentPath) || [];
      const pathDisplay = currentPath.replace('/home/user', '~');

      content.innerHTML = `
        <div class="nautilus">
          <div class="nautilus-toolbar">
            <div class="nautilus-nav">
              <button class="nautilus-btn" id="nav-back" title="Back">◀</button>
              <button class="nautilus-btn" id="nav-forward" title="Forward">▶</button>
              <button class="nautilus-btn" id="nav-up" title="Up">▲</button>
              <button class="nautilus-btn" id="nav-refresh" title="Refresh">↻</button>
            </div>
            <div class="nautilus-pathbar" id="path-bar"></div>
            <div class="nautilus-view-btns">
              <button class="nautilus-btn ${viewMode === 'icon' ? 'active' : ''}" id="view-icon">▦</button>
              <button class="nautilus-btn ${viewMode === 'list' ? 'active' : ''}" id="view-list">☰</button>
            </div>
          </div>
          <div class="nautilus-body">
            <div class="nautilus-sidebar">
              <div class="nautilus-sidebar-section">
                <div class="nautilus-sidebar-item" data-path="/home/user">
                  <span>🏠</span> Home
                </div>
                <div class="nautilus-sidebar-item" data-path="/home/user/Desktop">
                  <span>🖥️</span> Desktop
                </div>
                <div class="nautilus-sidebar-item" data-path="/home/user/Documents">
                  <span>📄</span> Documents
                </div>
                <div class="nautilus-sidebar-item" data-path="/home/user/Downloads">
                  <span>📥</span> Downloads
                </div>
                <div class="nautilus-sidebar-item" data-path="/home/user/Music">
                  <span>🎵</span> Music
                </div>
                <div class="nautilus-sidebar-item" data-path="/home/user/Pictures">
                  <span>🖼️</span> Pictures
                </div>
                <div class="nautilus-sidebar-item" data-path="/home/user/Videos">
                  <span>🎬</span> Videos
                </div>
              </div>
              <div class="nautilus-sidebar-section">
                <div class="nautilus-sidebar-item" data-path="/">
                  <span>💻</span> File System
                </div>
                <div class="nautilus-sidebar-item" data-path="/tmp">
                  <span>🗑️</span> Trash
                </div>
              </div>
            </div>
            <div class="nautilus-content ${viewMode === 'list' ? 'list-view' : 'icon-view'}" id="nautilus-files">
              ${items.length === 0 ? '<div class="nautilus-empty">Empty folder</div>' : ''}
              ${items.map(item => {
                const icon = item.type === 'dir' ? '📁' : getFileIcon(item.name);
                if (viewMode === 'icon') {
                  return `
                    <div class="nautilus-item" data-name="${item.name}" data-type="${item.type}">
                      <div class="nautilus-item-icon">${icon}</div>
                      <div class="nautilus-item-name">${item.name}</div>
                    </div>`;
                } else {
                  return `
                    <div class="nautilus-list-row" data-name="${item.name}" data-type="${item.type}">
                      <span class="nl-icon">${icon}</span>
                      <span class="nl-name">${item.name}</span>
                      <span class="nl-size">${item.type === 'dir' ? '—' : humanSize(item.size)}</span>
                      <span class="nl-type">${item.type === 'dir' ? 'Folder' : getFileType(item.name)}</span>
                      <span class="nl-mtime">${item.mtime ? new Date(item.mtime).toLocaleDateString() : '—'}</span>
                    </div>`;
                }
              }).join('')}
            </div>
          </div>
          <div class="nautilus-statusbar">
            <span>${items.length} items</span>
            <span>Free space: 95.4 GB</span>
          </div>
        </div>
      `;

      // Path bar
      const pathBar = content.querySelector('#path-bar');
      const parts = currentPath.split('/').filter(p => p);
      let built = '';
      parts.forEach((part, i) => {
        built += '/' + part;
        const span = document.createElement('span');
        span.className = 'path-part';
        span.textContent = part;
        span.dataset.path = built;
        span.onclick = () => { currentPath = built; render(); };
        pathBar.appendChild(span);
        if (i < parts.length - 1) {
          const sep = document.createElement('span');
          sep.textContent = ' ▸ ';
          sep.style.color = '#666';
          pathBar.appendChild(sep);
        }
      });

      // Bind nav buttons
      content.querySelector('#nav-back').onclick = () => {
        const parent = currentPath.substring(0, currentPath.lastIndexOf('/')) || '/';
        currentPath = parent;
        render();
      };
      content.querySelector('#nav-up').onclick = () => {
        const parent = currentPath.substring(0, currentPath.lastIndexOf('/')) || '/';
        currentPath = parent;
        render();
      };
      content.querySelector('#nav-refresh').onclick = () => render();
      content.querySelector('#view-icon').onclick = () => { viewMode = 'icon'; render(); };
      content.querySelector('#view-list').onclick = () => { viewMode = 'list'; render(); };

      // Sidebar clicks
      content.querySelectorAll('.nautilus-sidebar-item').forEach(el => {
        el.onclick = () => { currentPath = el.dataset.path; render(); };
      });

      // File/folder clicks
      content.querySelectorAll('.nautilus-item, .nautilus-list-row').forEach(el => {
        el.ondblclick = () => {
          const name = el.dataset.name;
          const type = el.dataset.type;
          const fullPath = currentPath === '/' ? '/' + name : currentPath + '/' + name;
          
          if (type === 'dir') {
            currentPath = fullPath;
            render();
          } else {
            // Open file with appropriate app
            if (name.endsWith('.txt') || name.endsWith('.md') || name.endsWith('.js') || 
                name.endsWith('.css') || name.endsWith('.html') || name.endsWith('.json') ||
                name.endsWith('.sh') || name.endsWith('.bashrc') || name.endsWith('.profile')) {
              self.openTextEditor(fullPath);
            } else {
              self.wm.createWindow(name, `<div style="padding:20px;color:#888;">Cannot open file type: ${name}</div>`, { icon: '📄' });
            }
          }
        };

        el.oncontextmenu = (e) => {
          e.preventDefault();
          showContextMenu(e.clientX, e.clientY, el.dataset.name, el.dataset.type);
        };
      });

      // Context menu on content area
      content.querySelector('#nautilus-files').oncontextmenu = (e) => {
        if (e.target === content.querySelector('#nautilus-files')) {
          e.preventDefault();
          showContextMenu(e.clientX, e.clientY, null, null, true);
        }
      };
    }

    function showContextMenu(x, y, name, type, isBackground) {
      // Remove existing
      const existing = document.querySelector('.context-menu');
      if (existing) existing.remove();

      const menu = document.createElement('div');
      menu.className = 'context-menu';
      menu.style.left = x + 'px';
      menu.style.top = y + 'px';

      const items = [];
      if (isBackground) {
        items.push(
          { label: '📂 New Folder', action: () => {
            const name = prompt('Folder name:');
            if (name) {
              const p = currentPath === '/' ? '/' + name : currentPath + '/' + name;
              self.fs.mkdir(p);
              render();
            }
          }},
          { label: '📄 New File', action: () => {
            const name = prompt('File name:');
            if (name) {
              const p = currentPath === '/' ? '/' + name : currentPath + '/' + name;
              self.fs.writeFile(p, '');
              render();
            }
          }},
          { label: '📋 Paste', action: () => {
            if (clipboard) {
              self.fs.copy(clipboard, currentPath + '/' + clipboard.split('/').pop());
              clipboard = null;
              render();
            }
          }}
        );
      } else if (type === 'dir') {
        items.push(
          { label: '📂 Open', action: () => {
            currentPath = currentPath === '/' ? '/' + name : currentPath + '/' + name;
            render();
          }},
          { label: '📋 Copy', action: () => {
            clipboard = currentPath === '/' ? '/' + name : currentPath + '/' + name;
          }}
        );
      } else {
        const fullPath = currentPath === '/' ? '/' + name : currentPath + '/' + name;
        items.push(
          { label: '📝 Open', action: () => {
            if (name.endsWith('.txt') || name.endsWith('.md') || name.endsWith('.js')) {
              self.openTextEditor(fullPath);
            }
          }},
          { label: '📋 Copy', action: () => { clipboard = fullPath; }},
          { label: '🗑️ Delete', action: () => {
            self.fs.remove(fullPath);
            render();
          }}
        );
      }

      items.forEach(item => {
        const div = document.createElement('div');
        div.className = 'context-menu-item';
        div.textContent = item.label;
        div.onclick = () => { item.action(); menu.remove(); };
        menu.appendChild(div);
      });

      document.body.appendChild(menu);

      const closeMenu = (e) => {
        if (!menu.contains(e.target)) {
          menu.remove();
          document.removeEventListener('click', closeMenu);
        }
      };
      setTimeout(() => document.addEventListener('click', closeMenu), 0);
    }

    function getFileIcon(name) {
      if (name.endsWith('.txt') || name.endsWith('.md')) return '📝';
      if (name.endsWith('.js')) return '📜';
      if (name.endsWith('.html')) return '🌐';
      if (name.endsWith('.css')) return '🎨';
      if (name.endsWith('.json')) return '📋';
      if (name.endsWith('.sh') || name.endsWith('.bashrc') || name.endsWith('.profile')) return '⚙️';
      if (name.endsWith('.zip') || name.endsWith('.tar.gz')) return '📦';
      if (name.endsWith('.jpg') || name.endsWith('.png') || name.endsWith('.gif')) return '🖼️';
      return '📄';
    }

    function getFileType(name) {
      if (name.endsWith('.txt')) return 'Text';
      if (name.endsWith('.js')) return 'JavaScript';
      if (name.endsWith('.html')) return 'HTML';
      if (name.endsWith('.css')) return 'CSS';
      if (name.endsWith('.json')) return 'JSON';
      if (name.endsWith('.sh')) return 'Shell Script';
      return 'File';
    }

    function humanSize(bytes) {
      if (bytes < 1024) return bytes + ' B';
      return (bytes / 1024).toFixed(1) + ' KB';
    }

    render();
    return appId;
  }

  // ── Text Editor (Gedit-style) ──
  openTextEditor(filePath) {
    const self = this;
    let currentFile = filePath || null;
    let content = '';
    let isModified = false;

    if (currentFile) {
      content = this.fs.readFile(currentFile) || '';
    }

    const appId = this.wm.createWindow(currentFile ? currentFile.split('/').pop() + ' — Text Editor' : 'Untitled — Text Editor', null, {
      width: 750,
      height: 550,
      icon: '📝',
      app: { onClose: () => {} }
    });

    const container = this.wm.getWindowContent(appId);
    if (!container) return;

    function render() {
      const fname = currentFile ? currentFile.split('/').pop() : 'Untitled';
      self.wm.setWindowTitle(appId, fname + (isModified ? ' ●' : '') + ' — Text Editor');

      container.innerHTML = `
        <div class="gedit">
          <div class="gedit-toolbar">
            <button class="gedit-btn" id="gedit-new" title="New">📄 New</button>
            <button class="gedit-btn" id="gedit-open" title="Open">📂 Open</button>
            <button class="gedit-btn" id="gedit-save" title="Save">💾 Save</button>
            <button class="gedit-btn" id="gedit-saveas" title="Save As">💾 Save As</button>
            <span style="flex:1"></span>
            <button class="gedit-btn" id="gedit-find" title="Find">🔍</button>
            <span class="gedit-file-info">${currentFile ? currentFile.replace('/home/user', '~') : 'New file'} | ${content.split('\n').length} lines</span>
          </div>
          <div class="gedit-body">
            <div class="gedit-line-numbers" id="gedit-lines"></div>
            <textarea class="gedit-textarea" id="gedit-textarea" spellcheck="false">${escapeHtml(content)}</textarea>
          </div>
          <div class="gedit-statusbar">
            <span>Tab Size: 4</span>
            <span>UTF-8</span>
            <span id="gedit-cursor">Ln 1, Col 1</span>
          </div>
        </div>
      `;

      const textarea = container.querySelector('#gedit-textarea');
      const lineNums = container.querySelector('#gedit-lines');

      function updateLineNumbers() {
        const lines = textarea.value.split('\n');
        lineNums.innerHTML = lines.map((_, i) => `<span>${i + 1}</span>`).join('<br>');
      }

      function updateCursor() {
        const pos = textarea.selectionStart;
        const text = textarea.value.substring(0, pos);
        const lines = text.split('\n');
        const cursorEl = container.querySelector('#gedit-cursor');
        if (cursorEl) cursorEl.textContent = `Ln ${lines.length}, Col ${lines[lines.length - 1].length + 1}`;
      }

      updateLineNumbers();

      textarea.addEventListener('input', () => {
        content = textarea.value;
        isModified = true;
        updateLineNumbers();
        self.wm.setWindowTitle(appId, (currentFile ? currentFile.split('/').pop() : 'Untitled') + ' ● — Text Editor');
      });

      textarea.addEventListener('keyup', updateCursor);
      textarea.addEventListener('click', updateCursor);
      textarea.addEventListener('scroll', () => {
        lineNums.scrollTop = textarea.scrollTop;
      });

      // Toolbar buttons
      container.querySelector('#gedit-new').onclick = () => {
        if (isModified && !confirm('Discard unsaved changes?')) return;
        currentFile = null;
        content = '';
        isModified = false;
        render();
      };

      container.querySelector('#gedit-open').onclick = () => {
        const path = prompt('Enter file path to open:');
        if (!path) return;
        const fcontent = self.fs.readFile(path);
        if (fcontent === null) {
          alert('File not found: ' + path);
          return;
        }
        currentFile = path;
        content = fcontent;
        isModified = false;
        render();
      };

      container.querySelector('#gedit-save').onclick = () => {
        if (!currentFile) {
          const path = prompt('Enter file path to save:');
          if (!path) return;
          currentFile = path;
        }
        self.fs.writeFile(currentFile, textarea.value);
        content = textarea.value;
        isModified = false;
        self.wm.setWindowTitle(appId, currentFile.split('/').pop() + ' — Text Editor');
      };

      container.querySelector('#gedit-saveas').onclick = () => {
        const path = prompt('Save as:', currentFile || '');
        if (!path) return;
        currentFile = path;
        self.fs.writeFile(currentFile, textarea.value);
        content = textarea.value;
        isModified = false;
        self.wm.setWindowTitle(appId, currentFile.split('/').pop() + ' — Text Editor');
      };

      container.querySelector('#gedit-find').onclick = () => {
        const query = prompt('Find:');
        if (query) {
          const val = textarea.value;
          const idx = val.indexOf(query, textarea.selectionEnd);
          if (idx !== -1) {
            textarea.focus();
            textarea.setSelectionRange(idx, idx + query.length);
          } else {
            alert('Not found');
          }
        }
      };

      // Keyboard shortcuts
      textarea.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
          e.preventDefault();
          container.querySelector('#gedit-save').click();
        }
      });
    }

    render();
    return appId;
  }

  // ── Calculator ──
  openCalculator() {
    const appId = this.wm.createWindow('Calculator', null, {
      width: 320,
      height: 480,
      icon: '🔢',
      minWidth: 280,
      minHeight: 400,
      app: { onClose: () => {} }
    });

    const container = this.wm.getWindowContent(appId);
    if (!container) return;

    let display = '0';
    let currentOp = null;
    let previous = null;
    let shouldResetDisplay = false;

    function render() {
      container.innerHTML = `
        <div class="calculator">
          <div class="calc-display">${display}</div>
          <div class="calc-buttons">
            <button class="calc-btn op-btn">C</button>
            <button class="calc-btn op-btn">(</button>
            <button class="calc-btn op-btn">)</button>
            <button class="calc-btn op-btn">÷</button>
            <button class="calc-btn digit-btn">7</button>
            <button class="calc-btn digit-btn">8</button>
            <button class="calc-btn digit-btn">9</button>
            <button class="calc-btn op-btn">×</button>
            <button class="calc-btn digit-btn">4</button>
            <button class="calc-btn digit-btn">5</button>
            <button class="calc-btn digit-btn">6</button>
            <button class="calc-btn op-btn">−</button>
            <button class="calc-btn digit-btn">1</button>
            <button class="calc-btn digit-btn">2</button>
            <button class="calc-btn digit-btn">3</button>
            <button class="calc-btn op-btn">+</button>
            <button class="calc-btn digit-btn" style="grid-column:span 2">0</button>
            <button class="calc-btn digit-btn">.</button>
            <button class="calc-btn op-btn" style="background:#E95420">=</button>
          </div>
        </div>
      `;

      container.querySelectorAll('.calc-btn').forEach(btn => {
        btn.addEventListener('click', () => handleInput(btn.textContent));
      });

      container.addEventListener('keydown', (e) => {
        const keyMap = {
          '0': '0', '1': '1', '2': '2', '3': '3', '4': '4',
          '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
          '.': '.', '+': '+', '-': '−', '*': '×', '/': '÷',
          'Enter': '=', 'Escape': 'C', 'Backspace': 'C',
          '(': '(', ')': ')'
        };
        if (keyMap[e.key]) {
          e.preventDefault();
          handleInput(keyMap[e.key]);
        }
      });
    }

    function handleInput(key) {
      if (key === 'C') {
        display = '0';
        currentOp = null;
        previous = null;
        shouldResetDisplay = false;
      } else if (key === '=') {
        if (currentOp && previous !== null) {
          const result = calculate(previous, parseFloat(display), currentOp);
          display = String(result);
          currentOp = null;
          previous = null;
          shouldResetDisplay = true;
        }
      } else if (['+', '−', '×', '÷'].includes(key)) {
        if (currentOp && !shouldResetDisplay && previous !== null) {
          display = String(calculate(previous, parseFloat(display), currentOp));
        }
        previous = parseFloat(display);
        currentOp = key;
        shouldResetDisplay = true;
      } else {
        if (shouldResetDisplay) {
          display = '';
          shouldResetDisplay = false;
        }
        if (display === '0' && key !== '.') {
          display = key;
        } else if (key === '.' && display.includes('.')) {
          return;
        } else {
          display += key;
        }
      }

      // Limit display length
      if (display.length > 12) display = display.substring(0, 12);

      render();
    }

    function calculate(a, b, op) {
      switch (op) {
        case '+': return a + b;
        case '−': return a - b;
        case '×': return a * b;
        case '÷': return b !== 0 ? a / b : 'Error';
        default: return b;
      }
    }

    render();
    return appId;
  }

  // ── Settings ──
  openSettings() {
    const appId = this.wm.createWindow('Settings', null, {
      width: 700,
      height: 550,
      icon: '⚙️',
      app: { onClose: () => {} }
    });

    const container = this.wm.getWindowContent(appId);
    if (!container) return;

    function render() {
      container.innerHTML = `
        <div class="settings">
          <div class="settings-sidebar">
            <div class="settings-nav-item active" data-section="appearance">🎨 Appearance</div>
            <div class="settings-nav-item" data-section="display">🖥️ Display</div>
            <div class="settings-nav-item" data-section="sound">🔊 Sound</div>
            <div class="settings-nav-item" data-section="network">🌐 Network</div>
            <div class="settings-nav-item" data-section="about">ℹ️ About</div>
          </div>
          <div class="settings-content" id="settings-panel">
            ${renderAppearance()}
          </div>
        </div>
      `;

      container.querySelectorAll('.settings-nav-item').forEach(item => {
        item.addEventListener('click', () => {
          container.querySelectorAll('.settings-nav-item').forEach(i => i.classList.remove('active'));
          item.classList.add('active');
          const section = item.dataset.section;
          const panel = container.querySelector('#settings-panel');
          
          switch(section) {
            case 'appearance': panel.innerHTML = renderAppearance(); break;
            case 'display': panel.innerHTML = renderDisplay(); break;
            case 'sound': panel.innerHTML = renderSound(); break;
            case 'network': panel.innerHTML = renderNetwork(); break;
            case 'about': panel.innerHTML = renderAbout(); break;
          }
          bindAppearanceEvents(panel);
        });
      });

      bindAppearanceEvents(container);
    }

    function renderAppearance() {
      const bg = localStorage.getItem('ubuntu-wallpaper') || 'default';
      const darkMode = localStorage.getItem('ubuntu-dark-mode') !== 'false';
      return `
        <h3>Appearance</h3>
        <div class="settings-group">
          <label>Wallpaper</label>
          <div class="wallpaper-grid" id="wallpaper-grid">
            <div class="wallpaper-option ${bg === 'default' ? 'selected' : ''}" data-bg="default" style="background:linear-gradient(135deg,#2d0a3d,#77216F,#E95420)">Default</div>
            <div class="wallpaper-option ${bg === 'purple' ? 'selected' : ''}" data-bg="purple" style="background:linear-gradient(135deg,#1a0a2e,#4a1942,#7b2d8b)">Purple</div>
            <div class="wallpaper-option ${bg === 'blue' ? 'selected' : ''}" data-bg="blue" style="background:linear-gradient(135deg,#0a1628,#1a3a5c,#2d5a87)">Blue</div>
            <div class="wallpaper-option ${bg === 'dark' ? 'selected' : ''}" data-bg="dark" style="background:linear-gradient(135deg,#0a0a0a,#1a1a2e,#2d2d44)">Dark</div>
            <div class="wallpaper-option ${bg === 'sunset' ? 'selected' : ''}" data-bg="sunset" style="background:linear-gradient(135deg,#ff512f,#dd2476,#ff9a56)">Sunset</div>
            <div class="wallpaper-option ${bg === 'forest' ? 'selected' : ''}" data-bg="forest" style="background:linear-gradient(135deg,#134e5e,#71b280)">Forest</div>
          </div>
        </div>
        <div class="settings-group">
          <label>Theme</label>
          <select id="theme-select">
            <option value="dark" ${darkMode ? 'selected' : ''}>Dark (Ambiance)</option>
            <option value="light" ${!darkMode ? 'selected' : ''}>Light (Radiance)</option>
          </select>
        </div>
      `;
    }

    function renderDisplay() {
      return `
        <h3>Displays</h3>
        <div class="settings-group">
          <label>Resolution</label>
          <select>
            <option>1920 × 1080 (16:9)</option>
            <option>2560 × 1440 (16:9)</option>
            <option>3840 × 2160 (16:9)</option>
          </select>
        </div>
        <div class="settings-group">
          <label>Scale</label>
          <select>
            <option>100%</option>
            <option selected>125%</option>
            <option>150%</option>
            <option>200%</option>
          </select>
        </div>
        <div class="settings-group">
          <label>Refresh Rate</label>
          <select>
            <option selected>60 Hz</option>
            <option>120 Hz</option>
            <option>144 Hz</option>
          </select>
        </div>
        <p style="color:#888;margin-top:20px;">Note: These are simulated settings.</p>
      `;
    }

    function renderSound() {
      return `
        <h3>Sound</h3>
        <div class="settings-group">
          <label>Output Volume</label>
          <input type="range" min="0" max="100" value="75" style="width:100%">
        </div>
        <div class="settings-group">
          <label>Output Device</label>
          <select>
            <option>Speakers — Built-in Audio</option>
            <option>HDMI — Built-in Audio</option>
          </select>
        </div>
        <div class="settings-group">
          <label>Alert Sound</label>
          <select>
            <option selected>Ubuntu Default</option>
            <option>Bark</option>
            <option>Drip</option>
            <option>Sonar</option>
          </select>
        </div>
      `;
    }

    function renderNetwork() {
      return `
        <h3>Network</h3>
        <div class="settings-group">
          <label>Wi-Fi</label>
          <p style="color:#4E9A06">Connected to "Ubuntu-Web-Network"</p>
        </div>
        <div class="settings-group">
          <label>IP Address</label>
          <p>192.168.1.100</p>
        </div>
        <div class="settings-group">
          <label>DNS</label>
          <p>8.8.8.8, 1.1.1.1</p>
        </div>
        <p style="color:#888;margin-top:20px;">Note: Networking is simulated.</p>
      `;
    }

    function renderAbout() {
      return `
        <h3>About</h3>
        <div style="text-align:center;padding:20px;">
          <div style="font-size:64px;">🐧</div>
          <h2>Ubuntu Web OS</h2>
          <p>Version 24.04 LTS (Noble Numbat)</p>
          <p style="color:#888;">A pure front-end simulation of the Ubuntu desktop environment.</p>
          <div style="margin-top:20px;text-align:left;">
            <p><strong>Memory:</strong> 15.6 GiB (simulated)</p>
            <p><strong>Processor:</strong> Virtual x86_64 CPU</p>
            <p><strong>Graphics:</strong> llvmpipe (WebGL)</p>
            <p><strong>Disk Capacity:</strong> 100 GB</p>
            <p><strong>OS Type:</strong> 64-bit</p>
          </div>
          <button style="margin-top:20px;padding:8px 16px;background:#E95420;border:none;color:white;border-radius:4px;cursor:pointer;" onclick="if(confirm('Reset filesystem to defaults?')){window._fs.reset();alert('Filesystem reset!');}">
            Reset Filesystem
          </button>
          <button style="margin-top:20px;margin-left:10px;padding:8px 16px;background:#333;border:1px solid #555;color:white;border-radius:4px;cursor:pointer;" onclick="localStorage.clear();location.reload();">
            Reset All Data
          </button>
        </div>
      `;
    }

    function bindAppearanceEvents(container) {
      container.querySelectorAll('.wallpaper-option').forEach(opt => {
        opt.addEventListener('click', () => {
          const bg = opt.dataset.bg;
          localStorage.setItem('ubuntu-wallpaper', bg);
          applyWallpaper(bg);
          container.querySelectorAll('.wallpaper-option').forEach(o => o.classList.remove('selected'));
          opt.classList.add('selected');
        });
      });

      const themeSelect = container.querySelector('#theme-select');
      if (themeSelect) {
        themeSelect.addEventListener('change', () => {
          localStorage.setItem('ubuntu-dark-mode', themeSelect.value === 'dark');
          if (themeSelect.value === 'light') {
            document.body.classList.add('light-theme');
          } else {
            document.body.classList.remove('light-theme');
          }
        });
      }
    }

    function applyWallpaper(bg) {
      const wallpapers = {
        'default': 'linear-gradient(135deg, #2d0a3d 0%, #77216F 50%, #E95420 100%)',
        'purple': 'linear-gradient(135deg, #1a0a2e 0%, #4a1942 50%, #7b2d8b 100%)',
        'blue': 'linear-gradient(135deg, #0a1628 0%, #1a3a5c 50%, #2d5a87 100%)',
        'dark': 'linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 50%, #2d2d44 100%)',
        'sunset': 'linear-gradient(135deg, #ff512f 0%, #dd2476 50%, #ff9a56 100%)',
        'forest': 'linear-gradient(135deg, #134e5e 0%, #71b280 100%)',
      };
      const desktop = document.querySelector('.desktop-background');
      if (desktop) {
        desktop.style.background = wallpapers[bg] || wallpapers['default'];
      }
    }

    render();
    return appId;
  }

  // ── System Monitor ──
  openSystemMonitor() {
    const appId = this.wm.createWindow('System Monitor', null, {
      width: 650,
      height: 500,
      icon: '📊',
      app: { onClose: () => { if (this._monitorInterval) clearInterval(this._monitorInterval); } }
    });

    const container = this.wm.getWindowContent(appId);
    if (!container) return;

    function render() {
      const cpu = Math.floor(Math.random() * 30 + 5);
      const mem = Math.floor(Math.random() * 2000 + 6000);
      const totalMem = 15984;
      const memPercent = Math.round(mem / totalMem * 100);
      const swap = Math.floor(Math.random() * 500);
      const uptime = `${Math.floor(Math.random() * 7 + 1)} days, ${Math.floor(Math.random() * 24)}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}`;

      container.innerHTML = `
        <div class="sysmon">
          <div class="sysmon-tabs">
            <button class="sysmon-tab active">Processes</button>
            <button class="sysmon-tab">Resources</button>
            <button class="sysmon-tab">File Systems</button>
          </div>
          <div class="sysmon-content">
            <div class="sysmon-stats">
              <div class="sysmon-stat">
                <div class="sysmon-stat-label">CPU</div>
                <div class="sysmon-stat-value">${cpu}%</div>
                <div class="sysmon-bar"><div class="sysmon-bar-fill cpu" style="width:${cpu}%"></div></div>
              </div>
              <div class="sysmon-stat">
                <div class="sysmon-stat-label">Memory</div>
                <div class="sysmon-stat-value">${(mem/1024).toFixed(1)} GiB / ${(totalMem/1024).toFixed(1)} GiB (${memPercent}%)</div>
                <div class="sysmon-bar"><div class="sysmon-bar-fill mem" style="width:${memPercent}%"></div></div>
              </div>
              <div class="sysmon-stat">
                <div class="sysmon-stat-label">Swap</div>
                <div class="sysmon-stat-value">${swap} MiB</div>
                <div class="sysmon-bar"><div class="sysmon-bar-fill swap" style="width:${Math.round(swap/100)}%"></div></div>
              </div>
              <div class="sysmon-stat">
                <div class="sysmon-stat-label">Network</div>
                <div class="sysmon-stat-value">↓ ${(Math.random()*100).toFixed(1)} KB/s  ↑ ${(Math.random()*50).toFixed(1)} KB/s</div>
              </div>
            </div>
            <table class="sysmon-table">
              <thead><tr><th>Process</th><th>PID</th><th>CPU</th><th>Memory</th><th>Status</th></tr></thead>
              <tbody>
                <tr><td>gnome-shell</td><td>1200</td><td>${(Math.random()*5).toFixed(1)}%</td><td>${(Math.random()*500+200).toFixed(0)} MB</td><td>Sleeping</td></tr>
                <tr><td>firefox</td><td>1345</td><td>${(Math.random()*10).toFixed(1)}%</td><td>${(Math.random()*1000+500).toFixed(0)} MB</td><td>Sleeping</td></tr>
                <tr><td>gnome-terminal</td><td>1523</td><td>${(Math.random()*2).toFixed(1)}%</td><td>${(Math.random()*200+50).toFixed(0)} MB</td><td>Sleeping</td></tr>
                <tr><td>nautilus</td><td>1678</td><td>${(Math.random()*3).toFixed(1)}%</td><td>${(Math.random()*300+100).toFixed(0)} MB</td><td>Sleeping</td></tr>
                <tr><td>systemd</td><td>1</td><td>0.0%</td><td>12 MB</td><td>Running</td></tr>
              </tbody>
            </table>
          </div>
          <div class="sysmon-statusbar">
            Uptime: ${uptime} | Processes: ${180 + Math.floor(Math.random()*20)}
          </div>
        </div>
      `;
    }

    render();
    this._monitorInterval = setInterval(render, 2000);

    return appId;
  }

  // ── Clock/Calendar Widget ──
  openClock() {
    const appId = this.wm.createWindow('Clock', null, {
      width: 350,
      height: 420,
      icon: '🕐',
      app: { onClose: () => { if (this._clockInterval) clearInterval(this._clockInterval); } }
    });

    const container = this.wm.getWindowContent(appId);
    if (!container) return;

    function render() {
      const now = new Date();
      const hours = now.getHours();
      const minutes = now.getMinutes();
      const seconds = now.getSeconds();
      const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
      
      // Calendar
      const year = now.getFullYear();
      const month = now.getMonth();
      const firstDay = new Date(year, month, 1).getDay();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const today = now.getDate();

      let calHTML = '<div class="clock-calendar-grid">';
      const dow = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
      dow.forEach(d => calHTML += `<div class="clock-cal-header">${d}</div>`);
      
      for (let i = 0; i < firstDay; i++) calHTML += '<div class="clock-cal-day"></div>';
      for (let d = 1; d <= daysInMonth; d++) {
        calHTML += `<div class="clock-cal-day ${d === today ? 'clock-cal-today' : ''}">${d}</div>`;
      }
      calHTML += '</div>';

      const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];

      container.innerHTML = `
        <div class="clock-app">
          <div class="clock-analog">
            <svg viewBox="0 0 200 200" class="clock-svg">
              <circle cx="100" cy="100" r="90" fill="none" stroke="#555" stroke-width="2"/>
              ${[0,30,60,90,120,150,180,210,240,270,300,330].map(deg => {
                const rad = deg * Math.PI / 180;
                const x1 = 100 + 85 * Math.sin(rad);
                const y1 = 100 - 85 * Math.cos(rad);
                const x2 = 100 + 75 * Math.sin(rad);
                const y2 = 100 - 75 * Math.cos(rad);
                return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#888" stroke-width="${deg % 90 === 0 ? 3 : 1}"/>`;
              }).join('')}
              <!-- Hour hand -->
              <line x1="100" y1="100" 
                x2="${100 + 45 * Math.sin((hours % 12 + minutes/60) * 30 * Math.PI/180)}" 
                y2="${100 - 45 * Math.cos((hours % 12 + minutes/60) * 30 * Math.PI/180)}" 
                stroke="#E95420" stroke-width="4" stroke-linecap="round"/>
              <!-- Minute hand -->
              <line x1="100" y1="100" 
                x2="${100 + 65 * Math.sin(minutes * 6 * Math.PI/180)}" 
                y2="${100 - 65 * Math.cos(minutes * 6 * Math.PI/180)}" 
                stroke="#D3D7CF" stroke-width="3" stroke-linecap="round"/>
              <!-- Second hand -->
              <line x1="100" y1="100" 
                x2="${100 + 75 * Math.sin(seconds * 6 * Math.PI/180)}" 
                y2="${100 - 75 * Math.cos(seconds * 6 * Math.PI/180)}" 
                stroke="#CC0000" stroke-width="1" stroke-linecap="round"/>
              <circle cx="100" cy="100" r="4" fill="#E95420"/>
            </svg>
          </div>
          <div class="clock-digital">${String(hours).padStart(2,'0')}:${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}</div>
          <div class="clock-date">${dateStr}</div>
          <div class="clock-calendar">
            <div class="clock-month-header">${months[month]} ${year}</div>
            ${calHTML}
          </div>
        </div>
      `;
    }

    render();
    this._clockInterval = setInterval(render, 1000);

    return appId;
  }

  // ── Notification System ──
  showNotification(title, message, icon) {
    const notif = document.createElement('div');
    notif.className = 'notification';
    notif.innerHTML = `
      <div class="notification-icon">${icon || '📢'}</div>
      <div class="notification-body">
        <div class="notification-title">${title}</div>
        <div class="notification-message">${message}</div>
      </div>
      <button class="notification-close">✕</button>
    `;

    notif.querySelector('.notification-close').onclick = () => notif.remove();
    
    document.body.appendChild(notif);
    
    // Auto remove
    setTimeout(() => {
      if (notif.parentNode) {
        notif.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => notif.remove(), 300);
      }
    }, 5000);
  }

  // ── About Ubuntu ──
  openAbout() {
    this.wm.createWindow('About Ubuntu', `
      <div style="text-align:center;padding:40px;">
        <div style="font-size:80px;">🐧</div>
        <h1 style="color:#E95420;">Ubuntu Web OS</h1>
        <p style="font-size:18px;">Version 24.04 LTS (Noble Numbat)</p>
        <br>
        <p>A pure front-end simulation of the Ubuntu desktop environment.</p>
        <p>Built with HTML, CSS, and JavaScript.</p>
        <p style="color:#888;margin-top:20px;">No servers. No dependencies. Just the browser.</p>
        <p style="color:#666;margin-top:30px;">© 2024 Ubuntu Web OS Project</p>
      </div>
    `, { width: 450, height: 400, icon: 'ℹ️' });
  }
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { AppManager, escapeHtml };
}
