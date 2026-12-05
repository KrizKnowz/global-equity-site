"use strict";
/* Setup switch for the two GitHub Pages reports: factor neutral (site root) and dollar neutral
   (dollar-neutral/). Other hosts, such as the Azure gateway, keep the single earlier report. */
(() => {
  const url = new URL(location.href);
  const setup = document.querySelector('meta[name="portfolio-setup"]')?.content || "factor-neutral";
  const preview = ["localhost", "127.0.0.1"].includes(url.hostname);
  const github = url.hostname === "krizknowz.github.io" && url.pathname.startsWith("/global-equity-site/");
  if (!github && !preview) return;
  if (setup === "factor-neutral" && url.searchParams.get("setup") !== "earlier") {
    const alternate = new URL("dollar-neutral/", url);
    alternate.hash = url.hash;
    location.replace(alternate.href);
    return;
  }
  const targets = {
    "factor-neutral": () => new URL(`../?setup=earlier${location.hash}`, location.href),
    "dollar-neutral": () => new URL(`dollar-neutral/${location.hash}`, location.href),
  };
  const group = document.createElement("div");
  group.className = "segmented setup-switch";
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Portfolio setup");
  for (const [key, label] of [["factor-neutral", "Factor neutral"], ["dollar-neutral", "Dollar neutral"]]) {
    const button = document.createElement("button");
    const current = key === setup;
    button.type = "button";
    button.textContent = label;
    button.className = current ? "active" : "";
    button.setAttribute("aria-pressed", String(current));
    if (!current) button.addEventListener("click", () => location.assign(targets[key]().href));
    group.append(button);
  }
  const asof = document.getElementById("asof");
  asof.parentNode.insertBefore(group, asof);
})();
