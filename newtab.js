// Local Command and Start Center
// The version shown everywhere comes from manifest.json, so it only changes
// when you edit "version" there. Backups never change it.

const OPEN_IN_NEW_TAB = false; // true = shortcuts open in a new tab instead of replacing this one
const APP_VERSION = chrome.runtime.getManifest().version;

// ---------- Storage (chrome.storage.local, unlimited size) ----------
const state = { shortcuts: [], bg: "", bgPos: { x: 0, y: 0 }, vault: [], sortMode: "az" };

async function loadState() {
    const d = await chrome.storage.local.get(["shortcuts", "custom_bg", "custom_bg_pos", "vault_data", "sort_mode"]);
    state.shortcuts = Array.isArray(d.shortcuts) ? d.shortcuts : [];
    state.bg = typeof d.custom_bg === "string" ? d.custom_bg : "";
    state.bgPos = d.custom_bg_pos && typeof d.custom_bg_pos === "object" ? d.custom_bg_pos : { x: 0, y: 0 };
    state.vault = Array.isArray(d.vault_data) ? d.vault_data : [];
    state.sortMode = SORT_MODES[d.sort_mode] ? d.sort_mode : "az";
}

function save() {
    return chrome.storage.local.set({
        shortcuts: state.shortcuts,
        custom_bg: state.bg,
        custom_bg_pos: state.bgPos,
        vault_data: state.vault,
        sort_mode: state.sortMode
    });
}

const $ = id => document.getElementById(id);
let hoveredIndex = null, activePass = "";

// ---------- Display ----------
function applySettings() {
    document.body.style.backgroundImage = state.bg ? `url("${state.bg}")` : "none";
    document.body.style.backgroundPosition = `calc(50% + ${state.bgPos.x}px) calc(50% + ${state.bgPos.y}px)`;
    $("ui-version-display").textContent = `V${APP_VERSION}`;
    $("reg-version-display").textContent = `v${APP_VERSION}`;
    document.title = `Local Command and Start Center v${APP_VERSION}`;
}

// ---------- Shortcuts ----------
const ALLOWED_SCHEMES = ["http:", "https:", "file:", "chrome:", "edge:", "brave:"];

function normalizeUrl(raw) {
    let u = (raw || "").trim();
    if (!u) return null;
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(u) && !/^(chrome|edge|brave):/i.test(u)) u = "https://" + u;
    try {
        const parsed = new URL(u);
        return ALLOWED_SCHEMES.includes(parsed.protocol) ? u : null;
    } catch { return null; }
}

function openUrl(url, newTab) {
    if (/^(chrome|edge|brave):/i.test(url)) {
        // Browser-internal pages can't be reached with a normal link from an extension page.
        if (newTab) chrome.tabs.create({ url }); else chrome.tabs.update({ url });
        return;
    }
    if (newTab) window.open(url, "_blank", "noopener"); else location.href = url;
}

// ---------- Sorting ----------
// The saved list keeps its own order; sorting only changes how the tiles are shown.
// Each shortcut counts its clicks in "uses" for Most Used.
const SORT_MODES = {
    az:   { label: "A-Z" },
    za:   { label: "Z-A" },
    used: { label: "MOST USED" }
};
const SORT_ORDER = ["az", "za", "used"];
const byName = (a, b) => a.s.name.localeCompare(b.s.name, undefined, { sensitivity: "base", numeric: true });

function sortedShortcuts() {
    const list = state.shortcuts.map((s, i) => ({ s, i }));   // i = real position, used by edit/delete
    if (state.sortMode === "za") list.sort((a, b) => byName(b, a));
    else if (state.sortMode === "used") list.sort((a, b) => ((b.s.uses || 0) - (a.s.uses || 0)) || byName(a, b));
    else list.sort(byName);
    return list;
}

function updateSortButton() {
    $("btn-sort").textContent = "SORT: " + SORT_MODES[state.sortMode].label;
}

function cycleSort() {
    state.sortMode = SORT_ORDER[(SORT_ORDER.indexOf(state.sortMode) + 1) % SORT_ORDER.length];
    save(); updateSortButton(); loadShortcuts();
}

function countUse(i) {
    const s = state.shortcuts[i];
    if (!s) return;
    s.uses = (s.uses || 0) + 1;
    save();          // tiles are not re-sorted until the next new tab, so nothing jumps under your mouse
}

function loadShortcuts() {
    const wrap = $("shortcuts");
    wrap.replaceChildren();
    sortedShortcuts().forEach(({ s, i }) => {
        const a = document.createElement("a");
        a.className = "shortcut";
        const safe = normalizeUrl(s.url);
        if (safe) {
            a.href = safe;
            if (OPEN_IN_NEW_TAB) a.target = "_blank";
            a.rel = "noopener";
        }
        a.addEventListener("click", e => {
            e.preventDefault();
            if (!safe) { alert("This shortcut has an invalid URL. Hover it and press Alt+E to fix it."); return; }
            countUse(i);
            openUrl(safe, OPEN_IN_NEW_TAB || e.ctrlKey || e.metaKey);
        });
        a.addEventListener("auxclick", e => {           // middle-click = new tab
            if (e.button !== 1 || !safe) return;
            e.preventDefault();
            countUse(i);
            openUrl(safe, true);
        });
        a.addEventListener("mouseenter", () => hoveredIndex = i);
        a.addEventListener("mouseleave", () => hoveredIndex = null);
        const label = document.createElement("span");
        label.style.fontWeight = "650";
        label.textContent = s.name;                      // textContent, never innerHTML
        a.appendChild(label);
        wrap.appendChild(a);
    });
}

function addShortcut() {
    const n = prompt("Name:");
    if (!n) return;
    const raw = prompt("URL:");
    if (!raw) return;
    const u = normalizeUrl(raw);
    if (!u) { alert("That URL doesn't look valid."); return; }
    state.shortcuts.push({ name: n.trim(), url: u });
    save(); loadShortcuts();
}

function editShortcut(i) {
    const cur = state.shortcuts[i];
    if (!cur) return;
    const n = prompt("Edit Name:", cur.name);
    if (!n) return;
    const raw = prompt("Edit URL:", cur.url);
    if (!raw) return;
    const u = normalizeUrl(raw);
    if (!u) { alert("That URL doesn't look valid."); return; }
    state.shortcuts[i] = { name: n.trim(), url: u, uses: cur.uses || 0 };   // editing keeps the click count
    save(); loadShortcuts();
}

function deleteShortcut(i) {
    if (!state.shortcuts[i] || !confirm("Delete?")) return;
    state.shortcuts.splice(i, 1);
    hoveredIndex = null;
    save(); loadShortcuts();
}

// ---------- Vault ----------
function openVault() {
    $("vault-explorer").style.display = "flex";
    renderVault();
    $("vault-search").focus();
}

function closeVault() { $("vault-explorer").style.display = "none"; }

function renderVault() {
    const filter = $("vault-search").value.toLowerCase();
    const list = $("vault-list");
    list.replaceChildren();
    const matches = state.vault.filter(item => (item.title || "").toLowerCase().includes(filter));
    if (!matches.length) {
        const empty = document.createElement("div");
        empty.className = "vault-empty";
        empty.textContent = state.vault.length ? "No matches." : "Vault is empty. Use IMPORT CSV VAULT to add entries.";
        list.appendChild(empty);
        return;
    }
    matches.forEach(item => {
        const card = document.createElement("div");
        card.className = "vault-card";
        const t = document.createElement("strong");
        t.textContent = item.title;
        const u = document.createElement("small");
        u.style.color = "#666";
        u.textContent = item.user || "";
        card.append(t, document.createElement("br"), u);
        card.addEventListener("click", () => { closeVault(); showHUD(item); });
        list.appendChild(card);
    });
}

function showHUD(item) {
    activePass = item.pass || "";
    $("hud-name").textContent = item.title || "---";
    $("hud-user").textContent = item.user || "N/A";
    $("hud").classList.add("active");
}

function hideHUD() {
    activePass = "";
    $("hud").classList.remove("active");
}

async function copyText(text, btn) {
    try {
        await navigator.clipboard.writeText(text);
        const old = btn.textContent;
        btn.textContent = "COPIED!";
        setTimeout(() => btn.textContent = old, 800);
    } catch {
        alert("Couldn't access the clipboard.");
    }
}

// Proper CSV parser: handles quoted fields, commas/newlines inside quotes,
// escaped quotes (""), empty fields, a BOM, and Windows/Unix line endings.
function parseCSV(text) {
    text = text.replace(/^\uFEFF/, "");
    const rows = [];
    let row = [], field = "", inQ = false;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (inQ) {
            if (c === '"') {
                if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false;
            } else field += c;
        } else if (c === '"') inQ = true;
        else if (c === ",") { row.push(field); field = ""; }
        else if (c === "\n" || c === "\r") {
            if (c === "\r" && text[i + 1] === "\n") i++;
            row.push(field); field = "";
            rows.push(row); row = [];
        } else field += c;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    return rows.filter(r => r.some(cell => cell.trim() !== ""));
}

function importVaultCSV(text) {
    const rows = parseCSV(text);
    if (rows.length < 2) { alert("Error: that CSV has no data rows."); return; }
    const h = rows[0].map(c => c.trim().toLowerCase());
    const find = (...keys) => { for (const k of keys) { const i = h.findIndex(c => c.includes(k)); if (i !== -1) return i; } return -1; };
    const col = { t: find("name", "title", "site", "url"), l: find("user", "login", "email"), p: find("pass") };
    if (col.t === -1) { alert("Error: Could not find a 'Site Name' or 'URL' column in your CSV."); return; }
    const get = (r, i) => (i >= 0 && r[i] !== undefined ? r[i].trim() : "");
    const vault = rows.slice(1)
        .map(r => ({ title: get(r, col.t), user: get(r, col.l), pass: get(r, col.p) }))
        .filter(v => v.title);
    state.vault = vault;
    save().then(() => { alert(`Vault Updated: ${vault.length} items.`); renderVault(); });
}

// ---------- Backup / restore ----------
function exportBackup() {
    const data = {
        shortcuts: state.shortcuts,
        bg: state.bg,
        bgPos: state.bgPos,
        vault: state.vault,
        sortMode: state.sortMode,
        version: APP_VERSION          // informational only; exporting never bumps it
    };
    const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `LC_Master_v${APP_VERSION.replace(/\./g, "")}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// Backups can come from several versions of the old page, so read them leniently
// and report exactly what was found and what was skipped.
function unwrap(v) {                       // some exports store values as JSON strings
    if (typeof v === "string") {
        const t = v.trim();
        if (t.startsWith("[") || t.startsWith("{")) { try { return JSON.parse(t); } catch { /* keep as string */ } }
    }
    return v;
}

function pick(obj, ...keys) {
    for (const k of keys) if (obj[k] !== undefined && obj[k] !== null) return unwrap(obj[k]);
    return undefined;
}

function toShortcut(s) {
    if (typeof s === "string") return normalizeUrl(s) ? { name: s, url: s } : null;
    if (Array.isArray(s)) return s[0] && s[1] ? { name: String(s[0]), url: String(s[1]) } : null;
    if (!s || typeof s !== "object") return null;
    const name = s.name ?? s.title ?? s.label ?? s.text;
    const url = s.url ?? s.link ?? s.href ?? s.address;
    const uses = Math.max(0, Math.floor(+s.uses || 0));
    return name && url ? { name: String(name), url: String(url), uses } : null;
}

function toVaultItem(v) {
    if (!v || typeof v !== "object") return null;
    const title = v.title ?? v.name ?? v.site ?? v.url ?? "";
    if (!String(title).trim()) return null;
    return { title: String(title), user: String(v.user ?? v.username ?? v.login ?? v.email ?? ""), pass: String(v.pass ?? v.password ?? "") };
}

async function restoreBackup(text) {
    let data;
    try { data = JSON.parse(text.replace(/^\uFEFF/, "")); } catch { alert("That file isn't valid JSON."); return; }
    if (!data || typeof data !== "object" || Array.isArray(data)) { alert("That file isn't a valid backup."); return; }

    const rawShort = pick(data, "shortcuts", "links", "locations");
    const rawVault = pick(data, "vault", "vault_data", "passwords");
    const rawBg = pick(data, "bg", "custom_bg", "background", "wallpaper");
    const rawPos = pick(data, "bgPos", "custom_bg_pos");
    const rawSort = pick(data, "sortMode", "sort_mode");

    const shortcuts = Array.isArray(rawShort) ? rawShort.map(toShortcut) : [];
    const vault = Array.isArray(rawVault) ? rawVault.map(toVaultItem) : [];
    const goodShort = shortcuts.filter(Boolean), goodVault = vault.filter(Boolean);
    const bg = typeof rawBg === "string" ? rawBg : "";

    const report =
        `Found in file: ${Object.keys(data).join(", ") || "(nothing)"}\n\n` +
        `Shortcuts: ${goodShort.length} of ${Array.isArray(rawShort) ? rawShort.length : 0} usable\n` +
        `Vault entries: ${goodVault.length} of ${Array.isArray(rawVault) ? rawVault.length : 0} usable\n` +
        `Wallpaper: ${bg ? "yes" : "none"}\n\n` +
        "Restoring replaces your current shortcuts, background, and vault. Continue?";
    if (!confirm(report)) { alert("Restore cancelled. Nothing was changed."); return; }

    const prev = { ...state };
    state.shortcuts = goodShort;
    state.vault = goodVault;
    state.bg = bg;
    state.bgPos = rawPos && typeof rawPos === "object" ? { x: +rawPos.x || 0, y: +rawPos.y || 0 } : { x: 0, y: 0 };
    if (SORT_MODES[rawSort]) state.sortMode = rawSort;   // older backups have no sort setting; keep the current one
    // data.version is deliberately ignored: the app version is set only by manifest.json
    try {
        await save();
    } catch (err) {
        Object.assign(state, prev);
        alert("Restore failed while saving: " + (err && err.message ? err.message : err));
        return;
    }
    applySettings(); updateSortButton(); loadShortcuts();
    alert(`Restored ${goodShort.length} shortcuts, ${goodVault.length} vault entries${bg ? ", and the wallpaper" : ""}.`);
}

function readFile(input, mode, handler) {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => handler(ev.target.result, file.name);
    mode === "dataurl" ? reader.readAsDataURL(file) : reader.readAsText(file);
    input.value = "";                 // lets you pick the same file twice in a row
}

// ---------- Smart import + vault CSV export ----------
// Either file picker accepts either format. A full backup is JSON; a vault-only file is CSV.
function routeImport(text, fileName) {
    const looksJson = text.replace(/^\uFEFF/, "").trimStart().startsWith("{") || /\.json$/i.test(fileName || "");
    if (looksJson) restoreBackup(text);
    else if (confirm("This looks like a CSV. Importing it replaces your current vault (shortcuts and wallpaper are not touched). Continue?")) importVaultCSV(text);
}

function csvCell(v) {
    v = String(v ?? "");
    return /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

function exportVaultCSV() {
    if (!state.vault.length) { alert("The vault is empty - nothing to export."); return; }
    const lines = ["name,username,password"];
    state.vault.forEach(v => lines.push([v.title, v.user, v.pass].map(csvCell).join(",")));
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `LC_Vault_v${APP_VERSION.replace(/\./g, "")}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- Voice search ----------
// Uses the browser's built-in speech recognition. In Chrome, the audio is sent
// to Google's speech service to be turned into text (same as the mic on google.com).
// Works in Chrome and Edge. Brave turns this off, so it shows a message there.
const VOICE_AUTO_SEARCH = true;  // true = search as soon as you stop talking; false = just fill the box
const VOICE_LANGUAGE = "";       // "" = browser language, or e.g. "en-CA", "fr-CA"

const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognizer = null, voiceCancelled = false, voiceHeard = "", voiceOldValue = "", statusTimer = null;

function voiceStatus(msg, isError = false, ms = 4000) {
    const el = $("voice-status");
    clearTimeout(statusTimer);
    el.textContent = msg;
    el.classList.toggle("error", isError);
    el.classList.toggle("show", !!msg);
    if (msg && ms) statusTimer = setTimeout(() => el.classList.remove("show"), ms);
}

function setListening(on) {
    const btn = $("btn-voice"), box = $("main-search");
    btn.classList.toggle("listening", on);
    btn.title = on ? "Stop listening (Esc to cancel)" : "Voice search (Alt+V)";
    box.placeholder = on ? "Listening..." : "Search Google...";
}

function micSetupTab() {
    chrome.tabs.create({ url: chrome.runtime.getURL("mic-setup.html") });
}

async function handleMicBlocked() {
    // Chrome may not show its "Allow microphone?" pop-up on a New Tab page.
    // If permission was never asked, open a normal tab that can ask once.
    let st = "prompt";
    try { st = (await navigator.permissions.query({ name: "microphone" })).state; } catch { /* older browsers */ }
    if (st === "denied") {
        voiceStatus("Microphone is blocked for this extension. Open the setup tab to fix it.", true, 8000);
        micSetupTab();
    } else {
        voiceStatus("Opening a tab to allow the microphone (one time only)...", false, 5000);
        micSetupTab();
    }
}

function startVoice() {
    if (!SpeechRec) {
        voiceStatus("Voice search isn't available in this browser. It works in Chrome and Edge.", true, 6000);
        return;
    }
    if (recognizer) return;
    const box = $("main-search");
    voiceCancelled = false;
    voiceHeard = "";
    voiceOldValue = box.value;

    const rec = new SpeechRec();
    recognizer = rec;
    rec.lang = VOICE_LANGUAGE || navigator.language || "en-US";
    rec.interimResults = true;     // show words as you speak
    rec.continuous = false;        // stop on its own when you stop talking
    rec.maxAlternatives = 1;

    rec.onstart = () => { setListening(true); voiceStatus("Listening... speak now", false, 0); };

    rec.onresult = e => {
        let text = "";
        for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
        voiceHeard = text.trim();
        box.value = voiceHeard;
    };

    rec.onerror = e => {
        switch (e.error) {
            case "aborted": break;
            case "no-speech": voiceStatus("Didn't hear anything. Try again.", true); break;
            case "audio-capture": voiceStatus("No microphone found.", true); break;
            case "not-allowed":
            case "service-not-allowed": handleMicBlocked(); break;
            case "network": voiceStatus("Couldn't reach the speech service. (Brave doesn't support voice search.)", true, 6000); break;
            case "language-not-supported": voiceStatus(`Language "${rec.lang}" isn't supported.`, true); break;
            default: voiceStatus("Voice search error: " + e.error, true);
        }
    };

    rec.onend = () => {
        recognizer = null;
        setListening(false);
        if (voiceCancelled || !voiceHeard) {
            if (!voiceHeard) box.value = voiceOldValue;
            if (voiceCancelled) voiceStatus("Cancelled.", false, 1500);
            else if ($("voice-status").textContent.startsWith("Listening")) voiceStatus("");
            box.focus();
            return;
        }
        if (VOICE_AUTO_SEARCH) {
            voiceStatus(`Searching for "${voiceHeard}"...`, false, 0);
            $("search-form").requestSubmit();
        } else {
            voiceStatus("");
            box.focus();
            box.setSelectionRange(box.value.length, box.value.length);
        }
    };

    try {
        rec.start();
    } catch (err) {
        recognizer = null;
        setListening(false);
        voiceStatus("Couldn't start voice search: " + (err && err.message ? err.message : err), true);
    }
}

function stopVoice(cancel) {
    if (!recognizer) return;
    voiceCancelled = !!cancel;
    if (cancel) { voiceHeard = ""; recognizer.abort(); }
    else recognizer.stop();            // stop = keep what was heard and search it
}

function toggleVoice() { recognizer ? stopVoice(false) : startVoice(); }

// ---------- Help ----------
function toggleHelp() {
    const h = $("help-overlay");
    h.style.display = h.style.display === "block" ? "none" : "block";
}

// ---------- Wiring ----------
function wire() {
    $("btn-browse").onclick = openVault;
    $("btn-vault-close").onclick = closeVault;
    $("vault-search").addEventListener("input", renderVault);
    $("btn-import-csv").onclick = () => $("vault-loader").click();
    $("btn-help").onclick = toggleHelp;
    $("btn-help-close").onclick = toggleHelp;
    $("btn-backup").onclick = exportBackup;
    $("btn-export-csv").onclick = exportVaultCSV;
    $("btn-restore").onclick = () => $("import-loader").click();
    $("btn-hud-close").onclick = hideHUD;
    $("btn-copy-user").onclick = e => copyText($("hud-user").textContent, e.currentTarget);
    $("btn-copy-pass").onclick = e => copyText(activePass, e.currentTarget);
    $("btn-voice").onclick = toggleVoice;
    $("btn-sort").onclick = cycleSort;
    if (!SpeechRec) $("btn-voice").classList.add("unsupported");

    $("vault-loader").onchange = e => readFile(e.target, "text", routeImport);
    $("import-loader").onchange = e => readFile(e.target, "text", routeImport);
    $("bg-loader").onchange = e => readFile(e.target, "dataurl", async url => {
        state.bg = url; await save(); applySettings();
    });

    window.addEventListener("keydown", e => {
        const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
        if (e.key === "?" && !typing) toggleHelp();
        if (e.key === "Escape") {
            if (recognizer) { stopVoice(true); return; }   // first Esc just cancels listening
            $("help-overlay").style.display = "none";
            closeVault();
            hideHUD();
        }
        if (!e.altKey) return;

        // e.code is used instead of e.key so Alt shortcuts also work on macOS,
        // where Option+letter types a special character.
        switch (e.code) {
            case "F2":
                e.preventDefault();
                if (confirm("DANGER: This will permanently delete all CSV Vault data. Proceed?")) {
                    state.vault = []; save(); renderVault(); alert("Vault Cleared.");
                }
                break;
            case "F1":
                e.preventDefault();
                if (confirm("Reset visuals?")) { state.bg = ""; state.bgPos = { x: 0, y: 0 }; save(); applySettings(); }
                break;
            case "ArrowUp": case "ArrowDown": case "ArrowLeft": case "ArrowRight": {
                e.preventDefault();
                if (e.code === "ArrowUp") state.bgPos.y -= 10;
                if (e.code === "ArrowDown") state.bgPos.y += 10;
                if (e.code === "ArrowLeft") state.bgPos.x -= 10;
                if (e.code === "ArrowRight") state.bgPos.x += 10;
                save(); applySettings();
                break;
            }
            case "KeyV": e.preventDefault(); toggleVoice(); break;
            case "KeyS": e.preventDefault(); cycleSort(); break;
            case "KeyB": e.preventDefault(); $("bg-loader").click(); break;
            case "KeyN": e.preventDefault(); addShortcut(); break;
            case "KeyE": if (hoveredIndex !== null) { e.preventDefault(); editShortcut(hoveredIndex); } break;
            case "KeyD": if (hoveredIndex !== null) { e.preventDefault(); deleteShortcut(hoveredIndex); } break;
        }
    });
}

(async function init() {
    wire();
    await loadState();
    applySettings();
    updateSortButton();
    loadShortcuts();
    // Chrome sometimes leaves focus in the address bar on custom new tab pages.
    $("main-search").focus();
})();
