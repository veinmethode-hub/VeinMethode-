if (typeof window !== "undefined" && !window.crossOriginIsolated) {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/coi-serviceworker.js").then((reg) => {
      reg.addEventListener("updatefound", () => window.location.reload());
    });
    if (navigator.serviceWorker.controller) {
      window.location.reload();
    }
  }
}
