const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('clipboardAPI', {
  getClips: (search) => ipcRenderer.invoke('get-clips', search),
  copyToClipboard: (id) => ipcRenderer.invoke('copy-to-clipboard', id),
  togglePin: (id) => ipcRenderer.invoke('toggle-pin', id),
  deleteClip: (id) => ipcRenderer.invoke('delete-clip', id),
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  hideWindow: () => ipcRenderer.invoke('hide-window'),
  onNewClip: (callback) => {
    ipcRenderer.on('new-clip', () => callback());
  }
});
