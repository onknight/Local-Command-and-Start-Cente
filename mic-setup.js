// One-time microphone permission page for voice search.
// Permission is saved for the whole extension, so the New Tab page can use it afterwards.
const msg = document.getElementById("setup-msg");

function show(text, kind) {
    msg.className = kind || "";
    msg.textContent = text;
}

function blockedHelp() {
    const site = "chrome-extension://" + chrome.runtime.id;
    msg.className = "bad";
    msg.replaceChildren(
        "The microphone is blocked. Click the icon at the left end of the address bar, ",
        "set Microphone to Allow, then click the button again. Or open chrome://settings/content/microphone ",
        "and remove ", Object.assign(document.createElement("code"), { textContent: site }),
        " from the \"Not allowed\" list."
    );
}

async function askForMic() {
    show("Waiting for you to allow the microphone...");
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(t => t.stop());       // just needed the permission, not the audio
        show("Microphone allowed. You can close this tab and use voice search (Alt+V) on a new tab.", "ok");
    } catch (err) {
        if (err && (err.name === "NotAllowedError" || err.name === "SecurityError")) blockedHelp();
        else if (err && err.name === "NotFoundError") show("No microphone was found. Plug one in and try again.", "bad");
        else show("Couldn't get the microphone: " + (err && err.message ? err.message : err), "bad");
    }
}

document.getElementById("btn-allow").addEventListener("click", askForMic);

(async () => {
    try {
        const st = (await navigator.permissions.query({ name: "microphone" })).state;
        if (st === "granted") show("Microphone is already allowed. You can close this tab.", "ok");
        else if (st === "denied") blockedHelp();
    } catch { /* permissions API not available; the button still works */ }
})();
