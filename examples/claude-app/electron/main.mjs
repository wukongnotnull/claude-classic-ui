import { app, BrowserWindow, ipcMain, Menu, nativeTheme, shell } from "electron";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const WINDOW_DEFAULTS = {
  width: 1200,
  height: 800,
  minWidth: 600,
  minHeight: 400,
};

const THEME_BG = {
  light: "#FAF9F5",
  dark: "#262624",
};

let mainWindow = null;
let currentLocale = "en-US";

const MENU_I18N = JSON.parse(fs.readFileSync(path.join(__dirname, "menu-i18n.json"), "utf8"));

function interpolateMenuText(source, values) {
  return source.replace(/\{([A-Za-z][A-Za-z0-9_]*)\}/g, (match, name) =>
    values[name] === undefined ? match : String(values[name])
  );
}

function menuText(key, values = {}) {
  const catalog = MENU_I18N[currentLocale] ?? MENU_I18N["en-US"] ?? {};
  return interpolateMenuText(catalog[key] ?? key, { appName: app.name, ...values });
}

function buildAppMenu(locale = currentLocale) {
  currentLocale = MENU_I18N[locale] ? locale : "en-US";
  const isMac = process.platform === "darwin";
  const template = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: "about", label: menuText("About {appName}") },
              { type: "separator" },
              { role: "services", label: menuText("Services") },
              { type: "separator" },
              { role: "hide", label: menuText("Hide {appName}") },
              { role: "hideOthers", label: menuText("Hide Others") },
              { role: "unhide", label: menuText("Unhide") },
              { type: "separator" },
              { role: "quit", label: menuText("Quit {appName}") },
            ],
          },
        ]
      : []),
    {
      label: menuText("Edit"),
      submenu: [
        { role: "undo", label: menuText("Undo") },
        { role: "redo", label: menuText("Redo") },
        { type: "separator" },
        { role: "cut", label: menuText("Cut") },
        { role: "copy", label: menuText("Copy") },
        { role: "paste", label: menuText("Paste") },
        { role: "selectAll", label: menuText("Select All") },
      ],
    },
    {
      label: menuText("View"),
      submenu: [
        { role: "reload", label: menuText("Reload") },
        { role: "forceReload", label: menuText("Force Reload") },
        { role: "toggleDevTools", label: menuText("Toggle Developer Tools") },
        { type: "separator" },
        { role: "resetZoom", label: menuText("Reset Zoom") },
        { role: "zoomIn", label: menuText("Zoom In") },
        { role: "zoomOut", label: menuText("Zoom Out") },
        { type: "separator" },
        { role: "togglefullscreen", label: menuText("Toggle Full Screen") },
      ],
    },
    {
      label: menuText("Window"),
      submenu: [
        { role: "minimize", label: menuText("Minimize") },
        { role: "zoom", label: menuText("Zoom") },
        ...(isMac
          ? [{ type: "separator" }, { role: "front", label: menuText("Bring All to Front") }]
          : [{ role: "close", label: menuText("Close") }]),
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createMainWindow() {
  const isMac = process.platform === "darwin";

  const win = new BrowserWindow({
    width: WINDOW_DEFAULTS.width,
    height: WINDOW_DEFAULTS.height,
    minWidth: WINDOW_DEFAULTS.minWidth,
    minHeight: WINDOW_DEFAULTS.minHeight,
    backgroundColor: THEME_BG.light,
    show: false,
    ...(isMac
      ? {
          titleBarStyle: "hiddenInset",
          trafficLightPosition: { x: 16, y: 16 },
        }
      : {}),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.once("ready-to-show", () => {
    win.show();
  });

  win.on("focus", () => {
    win.webContents.send("desktop:focus-change", true);
  });
  win.on("blur", () => {
    win.webContents.send("desktop:focus-change", false);
  });
  win.on("enter-full-screen", () => {
    win.webContents.send("desktop:fullscreen-change", true);
  });
  win.on("leave-full-screen", () => {
    win.webContents.send("desktop:fullscreen-change", false);
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      void shell.openExternal(url);
    }
    return { action: "deny" };
  });

  const startUrl = process.env.ELECTRON_START_URL;
  if (startUrl) {
    void win.loadURL(startUrl);
  } else {
    void win.loadFile(path.join(__dirname, "../dist/index.html"));
  }

  win.on("closed", () => {
    if (mainWindow === win) mainWindow = null;
  });

  mainWindow = win;
  return win;
}

ipcMain.handle("desktop:get-state", (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  return {
    platform: process.platform === "darwin" ? "macos-desktop" : "web",
    isFocused: win ? win.isFocused() : true,
    isFullScreen: win ? win.isFullScreen() : false,
  };
});

ipcMain.on("desktop:set-locale", (_event, locale) => {
  buildAppMenu(typeof locale === "string" ? locale : "en-US");
});

ipcMain.on("desktop:set-theme", (event, mode) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  const resolved = mode === "dark" ? "dark" : "light";
  nativeTheme.themeSource = resolved;
  if (win && !win.isDestroyed()) {
    win.setBackgroundColor(THEME_BG[resolved]);
  }
});

app.setName("Claude Classic Prototype");
app.setPath("userData", path.join(app.getPath("appData"), "claude-classic-ui-prototype"));

app.whenReady().then(() => {
  buildAppMenu();
  createMainWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
