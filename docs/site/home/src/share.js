/* On a phone or tablet there is nothing to install: the page is sent to a computer instead. */
import { $ } from "./dom.js";
import { L } from "./language.js";
import { ORIGIN, PAGES } from "./pages.js";

export const startShare = () => {
  const agent = navigator.userAgent;
  /* An iPad says that it is a Mac, but no Mac has a touch screen. */
  if (!/Android|iPhone|iPad/.test(agent) && !(/Mac/.test(agent) && navigator.maxTouchPoints > 1)) return;
  $("#send").hidden = false;
  $("#download").classList.add("handheld");
  $("#sendGo").onclick = async () => {
    const url = ORIGIN + PAGES.download.path;
    if (navigator.share)
      try {
        return await navigator.share({ title: L("Tải SlideFiller"), url });
      } catch (e) {
        if (e.name === "AbortError") return;
      }
    try {
      await navigator.clipboard.writeText(url);
      $("#sent").textContent = L("Đã chép link.");
    } catch {
      $("#sent").textContent = L("Không chép được link. Hãy chép từ thanh địa chỉ.");
    }
  };
};
