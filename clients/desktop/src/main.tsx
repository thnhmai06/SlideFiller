/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: main.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import React from "react";
import ReactDOM from "react-dom/client";
import App from "@/app/app";
import { connectDesktop } from "@/app/desktop";
import { ErrorBoundary, ErrorScreen } from "@/app/error-screen";
import { RefusedScreen } from "@/app/refused-screen";
import { tauriPlatform } from "@/platform/tauri";
import { createPreferences } from "@/services/preferences";
import { createServices, ServicesProvider } from "@/services/services";
import "@/styles/index.css";

async function open() {
  const folder = await tauriPlatform.refusedFolder();
  if (folder !== null) {
    const { language, theme } = (await createPreferences(tauriPlatform.preferences)).getState();
    const quit = () => void tauriPlatform.shell.quit(false);
    return <RefusedScreen folder={folder} language={language} theme={theme} onQuit={quit} />;
  }
  const services = await createServices(tauriPlatform);
  connectDesktop(services);
  const broken = () => {
    const { language, theme } = services.preferences.getState();
    const reload = () => location.reload();
    return <ErrorScreen language={language} theme={theme} files={tauriPlatform.files} onReload={reload} />;
  };
  return (
    <ErrorBoundary files={tauriPlatform.files} fallback={broken}>
      <ServicesProvider services={services}>
        <App />
      </ServicesProvider>
    </ErrorBoundary>
  );
}

const app = await open();
ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(<React.StrictMode>{app}</React.StrictMode>);
