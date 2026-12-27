/// <reference types="vite/client" />

interface EridaniDesktopBridge {
  minimize: () => void;
  toggleMaximize: () => void;
  close: () => void;
  isDesktop: boolean;
  platform: string;
}

declare global {
  interface Window {
    eridaniDesktop?: EridaniDesktopBridge;
  }
}

export {};
