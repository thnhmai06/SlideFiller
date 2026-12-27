import React from "react";
import ReactDOM from "react-dom/client";
import App from "@/app/app";
import { connectDesktop } from "@/app/desktop";
import { RefusedScreen } from "@/app/refused-screen";
import { tauriPlatform } from "@/platform/tauri";
import { createPreferences } from "@/services/preferences";
import { createServices, ServicesProvider } from "@/services/services";
import "@/styles/index.css";

async function open() {
  const folder = await tauriPlatform.refusedFolder();
  if (folder !== null) {
    const [preferences, { os }] = await Promise.all([
      createPreferences(tauriPlatform.preferences),
      tauriPlatform.machine(),
    ]);
    const { language, theme } = preferences.getState();
    const quit = () => void tauriPlatform.shell.quit(false);
    return <RefusedScreen folder={folder} os={os} language={language} theme={theme} onQuit={quit} />;
  }
  const services = await createServices(tauriPlatform);
  connectDesktop(services);
  return (
    <ServicesProvider services={services}>
      <App />
    </ServicesProvider>
  );
}

const app = await open();
ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(<React.StrictMode>{app}</React.StrictMode>);
