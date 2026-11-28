// Loads Mimes components for preview pages. Prefers the compiled _ds_bundle.js;
// falls back to transpiling the source .jsx files in-browser (needs Babel + React on the page).
(function () {
  const me = document.currentScript;
  const root = (me && me.getAttribute("data-root")) || "./";
  const ORDER = [
    "actions/Icon", "actions/Button", "actions/IconButton",
    "forms/Input", "forms/Textarea", "forms/Select", "forms/Checkbox", "forms/Switch", "forms/Chip",
    "display/Card", "display/Badge", "display/Tabs", "display/Tooltip", "display/ScoreBar",
    "feedback/Dialog", "feedback/Toast",
    "persona/PersonaAvatar", "persona/ConfidenceMeter", "persona/PersonaCard", "persona/SegmentRow",
    "interview/ChatMessage", "interview/TypingIndicator", "interview/Composer",
  ];
  function findNS() {
    for (const k of Object.keys(window)) {
      try { const v = window[k]; if (v && typeof v === "object" && v.PersonaCard && v.Button && v.Composer) return v; } catch (e) {}
    }
    return null;
  }
  async function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  window.MimesReady = (async () => {
    let ns = findNS();
    if (!ns) {
      try { const r = await fetch(root + "_ds_bundle.js", { method: "HEAD" }); if (r.ok) { await loadScript(root + "_ds_bundle.js"); ns = findNS(); } } catch (e) {}
    }
    if (!ns) {
      const srcs = await Promise.all(ORDER.map(p => fetch(root + "components/" + p + ".jsx").then(r => r.text())));
      const names = ORDER.map(p => p.split("/")[1]);
      const body = srcs.map((s, i) => "const " + names[i] + " = (() => {\n" + s.replace(/^import .*$/gm, "").replace(/^export function /gm, "function ") + "\nreturn " + names[i] + ";\n})();").join("\n");
      const code = Babel.transform(body + "\nreturn {" + names.join(",") + "};", { presets: ["react"], sourceType: "script", parserOpts: { allowReturnOutsideFunction: true } }).code;
      ns = new Function("React", code)(window.React);
    }
    window.MimesDS = ns;
    return ns;
  })();
})();
