# Ubuntu Web OS

A pure front-end simulation of the Ubuntu desktop environment, running entirely in the browser.

## Features

### Desktop Environment
- Ubuntu-style purple gradient wallpaper (customizable)
- Desktop icons (Home, Trash, Documents, Terminal)
- Top panel with Activities, clock, date, network/sound/battery indicators
- Left dock/launcher with app icons (Firefox, Files, Terminal, Editor, Settings, Software, System Monitor, Help)

### Window Manager
- Open, close, minimize, maximize windows
- Drag to move windows
- Resize from edges and corners
- Multiple overlapping windows with proper z-index management
- Window focus management

### Terminal Emulator
- Full virtual terminal with Ubuntu-style prompt
- Commands: ls, cd, pwd, cat, echo, clear, mkdir, touch, rm, cp, mv, whoami, date, find, hostname, uname, df, du, ps, top, grep, wc, sort, head, tail, alias, history, tree, neofetch
- Command history (up/down arrows)
- Tab autocompletion for commands and paths
- Colored output for files and directories
- Virtual filesystem with realistic directory structure

### File Manager (Nautilus-style)
- Browse the virtual filesystem
- Icon and list view modes
- Sidebar with quick-access locations
- Create, delete, copy files and folders
- Path bar navigation
- Context menus

### Text Editor (Gedit-style)
- Open and edit files
- Save and Save As
- Line numbers
- Cursor position indicator
- Find functionality

### Calculator
- Basic arithmetic operations
- Keyboard support

### Settings
- Wallpaper selection (6 options)
- Dark/Light theme toggle
- Display, Sound, Network settings (simulated)
- About section with system info
- Filesystem reset option

### System Monitor
- Simulated CPU, memory, swap, network usage
- Process list
- Auto-refreshing

### Clock
- Analog and digital clock
- Calendar widget with today highlighting

### Notifications
- Desktop notifications for events
- Auto-dismiss

## How to Run

Simply open `index.html` in any modern web browser. No server, no dependencies required.

```
open index.html
```

Or from the terminal:
```
cd ~/test17
python3 -m http.server 8080
# Then open http://localhost:8080
```

## Keyboard Shortcuts

- `Ctrl+Alt+T` — Open Terminal
- `Ctrl+Q` — Close focused window
- `Alt+Tab` — Switch between windows

## File Structure

```
~/test17/
├── index.html          # Main entry point
├── css/
│   └── style.css       # All styles
├── js/
│   ├── main.js         # Main initialization and event handlers
│   ├── terminal.js     # Terminal emulator
│   ├── filesystem.js   # Virtual in-memory filesystem
│   ├── window-manager.js  # Window management
│   ├── apps.js         # Applications (File Manager, Editor, Calculator, Settings, etc.)
│   └── utils.js        # Utility functions
└── README.md
```

## Persistence

The virtual filesystem state and user preferences (wallpaper, theme) are saved to the browser's localStorage and persist across sessions (on the same device/browser).

## Technical Notes

- Pure front-end: HTML, CSS, JavaScript — no backend
- Virtual in-memory filesystem (no real file access)
- All icons use emoji/unicode (no external image dependencies)
- Ubuntu Yaru/Ambiance dark theme with orange accents
- Responsive design with desktop focus

## License

MIT — Feel free to use, modify, and share!
