(() => {
  "use strict";
  const chat = document.getElementById("chat");
  const form = document.getElementById("composer");
  const input = document.getElementById("message");
  const sendBtn = document.getElementById("sendBtn");
  const engine = document.getElementById("engineState");
  let messages = [];
  let busy = false;

  function bubble(role, text) {
    const welcome = document.getElementById("welcome");
    if (welcome) welcome.remove();
    const wrap = document.createElement("div");
    wrap.className = "message " + role;
    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = role === "user" ? "VOUS" : "N";
    const body = document.createElement("div");
    body.className = "bubble";
    body.textContent = text;
    wrap.append(avatar, body);
    chat.append(wrap);
    chat.scrollTop = chat.scrollHeight;
    return body;
  }

  async function send(raw) {
    const text = String(raw || "").trim();
    if (!text || busy) return;
    busy = true;
    sendBtn.disabled = true;
    bubble("user", text);
    messages.push({ role: "user", content: text });
    input.value = "";
    const waiting = bubble("assistant", "NEXUS réfléchit…");
    waiting.classList.add("typing");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: messages.slice(-30) }),
        cache: "no-store"
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Erreur HTTP " + response.status);
      if (!data.reply) throw new Error("Réponse vide du serveur.");
      waiting.textContent = data.reply;
      messages.push({ role: "assistant", content: data.reply });
    } catch (error) {
      waiting.textContent = "Erreur : " + (error.message || "connexion impossible");
    } finally {
      waiting.classList.remove("typing");
      busy = false;
      sendBtn.disabled = false;
      chat.scrollTop = chat.scrollHeight;
    }
  }

  if (!chat || !form || !input || !sendBtn) {
    if (engine) engine.textContent = "Erreur : interface incomplète";
    return;
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    send(input.value);
  });

  chat.addEventListener("click", function (event) {
    const card = event.target.closest(".suggestion");
    if (card && card.dataset.prompt) send(card.dataset.prompt);
  });

  input.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      send(input.value);
    }
  });

  fetch("/api/status", { cache: "no-store" })
    .then(response => response.json())
    .then(status => { if (engine) engine.textContent = status.ready ? "Moteur connecté · " + status.model : "Clé API à configurer"; })
    .catch(() => { if (engine) engine.textContent = "Serveur non connecté"; });

  if (engine) engine.textContent = "Interface NEXUS chargée";
})();