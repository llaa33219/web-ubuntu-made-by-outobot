// Main entry point for Ubuntu Web OS

let fs, wm, am, terminal;

document.addEventListener('DOMContentLoaded', () => {
  initUbuntuWebOS();
});

function initUbuntuWebOS() {
  // Initialize filesystem
  fs = new VirtualFileSystem();
  window._fs = fs; // For debugging / about panel

  // Initialize window manager
  const desktop = document.getElementById('window-container');
  wm = new WindowManager(desktop);
  window._wm = wm;

  // Initialize app manager
  am = new AppManager(wm, fs);
  window._am = am;

  // Apply saved wallpaper
  applySavedWallpaper();

  // Apply saved theme
  applySavedTheme();

  // Set up panel clock
  updatePanelClock();
  setInterval(updatePanelClock, 10000);

  // Set up panel calendar toggle
  setupCalendarWidget();

  // Set up panel indicators
  setupPanelIndicators();

  // Desktop icons
  setupDesktopIcons();

  // Dock
  setupDock();

  // Keyboard shortcuts
  setupKeyboardShortcuts();

  // Context menu on desktop
  setupDesktopContextMenu();

  // Initial greeting
  setTimeout(() => {
    am.showNotification('Welcome to Ubuntu Web OS', 'Click on icons in the dock to open applications. Press Ctrl+Alt+T for terminal.', '🐧');
  }, 1000);

  console.log('Ubuntu Web OS initialized successfully!');
}

function applySavedWallpaper() {
  const bg = localStorage.getItem('ubuntu-wallpaper') || 'default';
  const wallpapers = {
    'default': 'linear-gradient(135deg, #2d0a3d 0%, #77216F 45%, #E95420 100%)',
    'purple': 'linear-gradient(135deg, #1a0a2e 0%, #4a1942 50%, #7b2d8b 100%)',
    'blue': 'linear-gradient(135deg, #0a1628 0%, #1a3a5c 50%, #2d5a87 100%)',
    'dark': 'linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 50%, #2d2d44 100%)',
    'sunset': 'linear-gradient(135deg, #ff512f 0%, #dd2476 50%, #ff9a56 100%)',
    'forest': 'linear-gradient(135deg, #134e5e 0%, #71b280 100%)',
  };
  const desktopBg = document.querySelector('.desktop-background');
  if (desktopBg) {
    desktopBg.style.background = wallpapers[bg] || wallpapers['default'];
  }
}

function applySavedTheme() {
  const darkMode = localStorage.getItem('ubuntu-dark-mode') !== 'false';
  if (!darkMode) {
    document.body.classList.add('light-theme');
  }
}

function setupCalendarWidget() {
  const clockBtn = document.getElementById('panel-clock-btn');
  if (!clockBtn) return;

  const calPopup = document.createElement('div');
  calPopup.className = 'calendar-popup';
  calPopup.id = 'calendar-popup';
  calPopup.style.display = 'none';
  document.body.appendChild(calPopup);

  function renderCalendar() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = now.getDate();
    const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];

    let html = `
      <div class="cal-header">
        <button class="cal-nav" id="cal-prev">◀</button>
        <span class="cal-month">${months[month]} ${year}</span>
        <button class="cal-nav" id="cal-next">▶</button>
      </div>
      <div class="cal-dow">
        ${['Su','Mo','Tu','We','Th','Fr','Sa'].map(d => `<span>${d}</span>`).join('')}
      </div>
      <div class="cal-days">
    `;
    for (let i = 0; i < firstDay; i++) html += '<span class="cal-day empty"></span>';
    for (let d = 1; d <= daysInMonth; d++) {
      html += `<span class="cal-day ${d === today ? 'today' : ''}">${d}</span>`;
    }
    html += '</div>';
    calPopup.innerHTML = html;
  }

  clockBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (calPopup.style.display === 'none') {
      renderCalendar();
      calPopup.style.display = 'block';
    } else {
      calPopup.style.display = 'none';
    }
  });

  document.addEventListener('click', (e) => {
    if (!calPopup.contains(e.target) && e.target !== clockBtn) {
      calPopup.style.display = 'none';
    }
  });
}

function setupPanelIndicators() {
  const indicators = document.getElementById('panel-indicators');
  if (!indicators) return;

  // Network, sound, battery icons are already in HTML
  // Set up clicking on sound icon
  const soundIcon = indicators.querySelector('[title="Sound"]');
  if (soundIcon) {
    soundIcon.style.cursor = 'pointer';
    soundIcon.addEventListener('click', () => {
      am.showNotification('Sound', 'Volume: 75%', '🔊');
    });
  }

  const networkIcon = indicators.querySelector('[title="Network"]');
  if (networkIcon) {
    networkIcon.style.cursor = 'pointer';
    networkIcon.addEventListener('click', () => {
      am.showNotification('Network', 'Connected to Ubuntu-Web-Network', '📶');
    });
  }
}

function setupDesktopIcons() {
  const icons = document.querySelectorAll('.desktop-icon');
  icons.forEach(icon => {
    icon.addEventListener('dblclick', () => {
      const action = icon.dataset.action;
      const path = icon.dataset.path;

      if (action === 'files') {
        am.openFileManager(path || '/home/user');
      } else if (action === 'trash') {
        am.openFileManager('/tmp');
      } else if (action === 'terminal') {
        openTerminalApp();
      } else if (action === 'editor') {
        am.openTextEditor();
      }
    });
  });
}

function setupDock() {
  const dockItems = document.querySelectorAll('.dock-item');
  dockItems.forEach(item => {
    item.addEventListener('click', () => {
      const app = item.dataset.app;
      
      // Highlight
      dockItems.forEach(di => di.classList.remove('active'));
      item.classList.add('active');
      
      switch(app) {
        case 'firefox':
          am.wm.createWindow('Firefox', `
            <div style="display:flex;flex-direction:column;height:100%;">
              <div style="display:flex;align-items:center;padding:8px 12px;background:#3a3a3a;border-bottom:1px solid #555;">
                <button style="background:none;border:none;color:#888;font-size:16px;cursor:pointer;">◀</button>
                <button style="background:none;border:none;color:#888;font-size:16px;cursor:pointer;">▶</button>
                <button style="background:none;border:none;color:#888;font-size:16px;cursor:pointer;">↻</button>
                <input value="https://ubuntu.com" style="flex:1;margin:0 8px;padding:6px 10px;background:#222;border:1px solid #555;border-radius:16px;color:#D3D7CF;font-size:13px;outline:none;" readonly>
                <span style="color:#888;">⭐</span>
              </div>
              <div style="flex:1;display:flex;align-items:center;justify-content:center;background:#1a1a2e;">
                <div style="text-align:center;">
                  <div style="font-size:64px;">🦊</div>
                  <h2 style="color:#E95420;">Firefox Browser</h2>
                  <p style="color:#888;">Welcome to the simulated Firefox browser.</p>
                  <p style="color:#666;">This is not a real browser engine.</p>
                  <br>
                  <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
                    <a href="#" onclick="return false" style="display:block;padding:12px 24px;background:#3a3a3a;border-radius:8px;color:#D3D7CF;text-decoration:none;">🔍 Search</a>
                    <a href="#" onclick="return false" style="display:block;padding:12px 24px;background:#3a3a3a;border-radius:8px;color:#D3D7CF;text-decoration:none;">📧 Web Mail</a>
                    <a href="#" onclick="return false" style="display:block;padding:12px 24px;background:#3a3a3a;border-radius:8px;color:#D3D7CF;text-decoration:none;">📺 YouTube</a>
                    <a href="#" onclick="return false" style="display:block;padding:12px 24px;background:#3a3a3a;border-radius:8px;color:#D3D7CF;text-decoration:none;">🗺️ Maps</a>
                  </div>
                </div>
              </div>
            </div>
          `, { width: 950, height: 650, icon: '🦊' });
          break;
        case 'files':
          am.openFileManager();
          break;
        case 'terminal':
          openTerminalApp();
          break;
        case 'settings':
          am.openSettings();
          break;
        case 'software':
          am.wm.createWindow('Ubuntu Software', `
            <div style="padding:30px;text-align:center;">
              <div style="font-size:64px;">📦</div>
              <h2 style="color:#E95420;">Ubuntu Software</h2>
              <p style="color:#888;">Browse and install thousands of applications.</p>
              <br>
              <div style="display:flex;gap:16px;justify-content:center;flex-wrap:wrap;">
                <div style="background:#3a3a3a;border-radius:8px;padding:16px;width:200px;">
                  <div style="font-size:32px;">🦊</div>
                  <h3>Firefox</h3>
                  <p style="color:#888;font-size:12px;">Web browser (installed)</p>
                </div>
                <div style="background:#3a3a3a;border-radius:8px;padding:16px;width:200px;">
                  <div style="font-size:32px;">📝</div>
                  <h3>Gedit</h3>
                  <p style="color:#888;font-size:12px;">Text editor (installed)</p>
                </div>
                <div style="background:#3a3a3a;border-radius:8px;padding:16px;width:200px;">
                  <div style="font-size:32px;">💻</div>
                  <h3>VS Code</h3>
                  <p style="color:#888;font-size:12px;">Code editor (not available)</p>
                </div>
              </div>
            </div>
          `, { width: 800, height: 550, icon: '📦' });
          break;
        case 'monitor':
          am.openSystemMonitor();
          break;
        case 'help':
          am.wm.createWindow('Ubuntu Help', `
            <div style="padding:30px;">
              <div style="text-align:center;font-size:48px;">📖</div>
              <h2 style="color:#E95420;text-align:center;">Ubuntu Web OS Help</h2>
              <br>
              <h3>Getting Started</h3>
              <ul style="color:#D3D7CF;line-height:1.8;">
                <li>Click <strong>Activities</strong> in the top-left corner to see all open windows</li>
                <li>Use the <strong>Dock</strong> on the left to launch applications</li>
                <li>Press <strong>Ctrl+Alt+T</strong> to open a terminal</li>
                <li>Right-click on the <strong>desktop</strong> for more options</li>
              </ul>
              <br>
              <h3>Terminal Commands</h3>
              <p style="color:#D3D7CF;">Open a terminal and type <code style="background:#333;padding:2px 6px;border-radius:3px;">help</code> to see all available commands.</p>
              <br>
              <h3>Keyboard Shortcuts</h3>
              <table style="color:#D3D7CF;width:100%;">
                <tr><td style="padding:4px;"><kbd>Ctrl+Alt+T</kbd></td><td>Open Terminal</td></tr>
                <tr><td style="padding:4px;"><kbd>Super</kbd></td><td>Show Activities</td></tr>
                <tr><td style="padding:4px;"><kbd>Alt+Tab</kbd></td><td>Switch between windows</td></tr>
                <tr><td style="padding:4px;"><kbd>Ctrl+Q</kbd></td><td>Close focused window</td></tr>
              </table>
            </div>
          `, { width: 550, height: 500, icon: '📖' });
          break;
      }
    });
  });

  // Show Applications button
  const showAppsBtn = document.getElementById('dock-show-apps');
  if (showAppsBtn) {
    showAppsBtn.addEventListener('click', () => {
      const appsGrid = document.createElement('div');
      appsGrid.className = 'apps-overlay';
      appsGrid.innerHTML = `
        <div class="apps-overlay-content">
          <div style="text-align:center;margin-bottom:20px;">
            <h2 style="color:#D3D7CF;">Applications</h2>
            <input type="text" placeholder="Search applications..." style="padding:8px 16px;width:400px;background:#3a3a3a;border:1px solid #555;border-radius:8px;color:#D3D7CF;font-size:14px;">
          </div>
          <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:16px;padding:20px;">
            ${[
              ['🦊','Firefox','firefox'],['📁','Files','files'],['💻','Terminal','terminal'],
              ['📝','Text Editor','editor'],['⚙️','Settings','settings'],['📦','Software','software'],
              ['📊','System Monitor','monitor'],['🔢','Calculator','calculator'],['🕐','Clock','clock'],
              ['ℹ️','About','about'],['📖','Help','help'],['🗑️','Trash','trash']
            ].map(([icon, name, app]) => `
              <div class="apps-grid-item" data-app="${app}">
                <div style="font-size:36px;">${icon}</div>
                <div style="font-size:12px;color:#D3D7CF;margin-top:4px;">${name}</div>
              </div>
            `).join('')}
          </div>
          <button style="margin-top:10px;padding:8px 20px;background:#555;border:none;color:#D3D7CF;border-radius:4px;cursor:pointer;" id="close-apps-overlay">✕ Close</button>
        </div>
      `;
      document.body.appendChild(appsGrid);

      appsGrid.querySelector('#close-apps-overlay').onclick = () => appsGrid.remove();
      appsGrid.addEventListener('click', (e) => {
        if (e.target === appsGrid) appsGrid.remove();
      });

      appsGrid.querySelectorAll('.apps-grid-item').forEach(item => {
        item.addEventListener('click', () => {
          const app = item.dataset.app;
          appsGrid.remove();
          
          if (app === 'terminal') openTerminalApp();
          else if (app === 'files') am.openFileManager();
          else if (app === 'editor') am.openTextEditor();
          else if (app === 'settings') am.openSettings();
          else if (app === 'software') {
            const dockItem = document.querySelector('[data-app="software"]');
            if (dockItem) dockItem.click();
          }
          else if (app === 'calculator') am.openCalculator();
          else if (app === 'clock') am.openClock();
          else if (app === 'monitor') am.openSystemMonitor();
          else if (app === 'about') am.openAbout();
          else if (app === 'firefox') {
            const dockItem = document.querySelector('[data-app="firefox"]');
            if (dockItem) dockItem.click();
          }
          else if (app === 'help') {
            const dockItem = document.querySelector('[data-app="help"]');
            if (dockItem) dockItem.click();
          }
          else if (app === 'trash') am.openFileManager('/tmp');
        });
      });
    });
  }
}

function openTerminalApp() {
  const winId = wm.createWindow('Terminal', null, {
    width: 780,
    height: 480,
    icon: '💻',
    minWidth: 400,
    minHeight: 300,
    app: { onClose: () => {} }
  });

  const content = wm.getWindowContent(winId);
  if (!content) return;

  content.classList.add('terminal-content');
  terminal = new Terminal(content, fs);

  // Listen for exit
  content.addEventListener('terminal-exit', () => {
    wm.closeWindow(winId);
  });
}

function setupKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    // Ctrl+Alt+T: Open terminal
    if (e.ctrlKey && e.altKey && e.key === 't') {
      e.preventDefault();
      openTerminalApp();
    }
    
    // Super key (Windows key) - toggle activities
    if (e.key === 'Meta' && !e.ctrlKey && !e.altKey) {
      // Simplified: show all windows
    }

    // Ctrl+Q: Close focused window
    if (e.ctrlKey && e.key === 'q' && wm.activeWindow) {
      e.preventDefault();
      wm.closeWindow(wm.activeWindow);
    }

    // Alt+Tab: Switch windows (simplified)
    if (e.altKey && e.key === 'Tab') {
      e.preventDefault();
      if (wm.windowOrder.length > 0) {
        const currentIdx = wm.windowOrder.indexOf(wm.activeWindow);
        const nextIdx = (currentIdx + 1) % wm.windowOrder.length;
        wm.focusWindow(wm.windowOrder[nextIdx]);
      }
    }
  });
}

function setupDesktopContextMenu() {
  const desktop = document.querySelector('.desktop');
  if (!desktop) return;

  desktop.addEventListener('contextmenu', (e) => {
    // Only on actual desktop, not windows
    if (e.target.closest('.window') || e.target.closest('.dock') || e.target.closest('#top-panel')) return;
    
    e.preventDefault();
    
    // Remove existing
    const existing = document.querySelector('.context-menu');
    if (existing) existing.remove();

    const menu = document.createElement('div');
    menu.className = 'context-menu';
    menu.style.left = e.clientX + 'px';
    menu.style.top = e.clientY + 'px';

    const items = [
      { label: '🖥️ Change Background...', action: () => { am.openSettings(); } },
      { label: '📂 New Folder', action: () => {
        const name = prompt('Folder name:');
        if (name) fs.mkdir('/home/user/Desktop/' + name);
      }},
      { label: '📄 New Document', action: () => {
        const name = prompt('File name:');
        if (name) fs.writeFile('/home/user/Desktop/' + name, '');
      }},
      { label: '---' },
      { label: '💻 Open Terminal', action: () => openTerminalApp() },
      { label: '⚙️ Settings', action: () => am.openSettings() },
      { label: '📊 System Monitor', action: () => am.openSystemMonitor() },
      { label: '---' },
      { label: 'ℹ️ About Ubuntu Web OS', action: () => am.openAbout() },
    ];

    items.forEach(item => {
      if (item.label === '---') {
        const sep = document.createElement('div');
        sep.className = 'context-menu-separator';
        menu.appendChild(sep);
      } else {
        const div = document.createElement('div');
        div.className = 'context-menu-item';
        div.textContent = item.label;
        div.onclick = () => { item.action(); menu.remove(); };
        menu.appendChild(div);
      }
    });

    document.body.appendChild(menu);

    const closeMenu = (ev) => {
      if (!menu.contains(ev.target)) {
        menu.remove();
        document.removeEventListener('click', closeMenu);
      }
    };
    setTimeout(() => document.addEventListener('click', closeMenu), 0);
  });
}
