"use strict";

(() => {
  const url = new URL(location.href);
  const github = url.hostname === "krizknowz.github.io" &&
    ["/global-equity-site/", "/global-equity-site/index.html"].includes(url.pathname);
  const preview = ["localhost", "127.0.0.1"].includes(url.hostname);
  if (!github && !preview) return;
  const alternate = new URL("dollar-neutral/", url);
  alternate.hash = url.hash;
  if (url.searchParams.get("setup") !== "earlier") {
    location.replace(alternate.href);
    return;
  }
  const switcher = document.createElement("a");
  switcher.className = "button";
  switcher.textContent = "Switch to Dollar-neutral 15M";
  switcher.href = alternate.href;
  document.querySelector(".topbar").append(switcher);
  addEventListener("hashchange", () => {
    alternate.hash = location.hash;
    switcher.href = alternate.href;
  });
})();
