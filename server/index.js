import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();
const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(root, "public")));

const client = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

app.get("/api/status", (_req, res) => {
  res.json({
    ready: Boolean(client),
    model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim())
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    if (!client) return res.status(503).json({ error: "Le moteur IA n'est pas configuré. Ajoutez OPENAI_API_KEY dans les variables d'environnement." });
    const messages = Array.isArray(req.body.messages) ? req.body.messages : [];
    if (!messages.length || messages.length > 40) return res.status(400).json({ error: "Historique de conversation invalide." });
    const safeMessages = messages.filter(m => ["user","assistant"].includes(m.role) && typeof m.content === "string")
      .map(m => ({ role:m.role, content:m.content.slice(0,12000) }));
    const response = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      messages: [
        { role:"system", content:"Tu es NEXUS AI, un assistant polyvalent, adaptable, clair et respectueux. Réponds dans la langue de l'utilisateur. Tu peux discuter de sujets difficiles, expliquer les risques et aider à apprendre. Ne facilite pas les actes dangereux ou illégaux causant un préjudice réel. Propose des alternatives sûres. N'affirme pas avoir effectué une action externe sans l'avoir réellement faite." },
        ...safeMessages
      ],
      temperature:0.7
    });
    res.json({ reply:response.choices?.[0]?.message?.content || "Je n'ai pas pu produire de réponse." });
  } catch (error) {
    const status = Number(error?.status) || 500;
    const code = String(error?.code || error?.type || "unknown").slice(0, 100);
    console.error("NEXUS API error:", { status, code, message: error?.message || "unknown" });
    let hint = "Vérifiez la clé API, la facturation et l'accès au modèle dans le compte OpenAI API.";
    if (status === 401) hint = "La clé API est refusée ou invalide. Créez une nouvelle clé API et remplacez OPENAI_API_KEY dans Render.";
    else if (status === 429) hint = "Limite ou quota API atteint. Vérifiez la facturation et les limites du projet OpenAI API.";
    else if (status === 403) hint = "Le projet API n'a pas l'autorisation d'utiliser cette ressource ou ce modèle.";
    else if (status === 404) hint = "Le modèle demandé n'est pas disponible pour ce projet API.";
    res.status(500).json({ error: "Échec OpenAI — HTTP " + status + " — " + code + ". " + hint });
  }
});

app.post("/api/images", async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(503).json({ error: "Ajoutez GEMINI_API_KEY dans les variables d'environnement Render." });
  const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
  if (!prompt || prompt.length > 1500) return res.status(400).json({ error: "Décrivez l'image (1 500 caractères maximum)." });
  const safePrompt = "Create one tasteful, non-explicit image featuring clearly adult subjects only. No visible genitals, no sexual acts, no pornographic nudity. User's creative brief: " + prompt;
  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=" + encodeURIComponent(apiKey), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: safePrompt }] }],
        generationConfig: { responseModalities: ["TEXT", "IMAGE"] }
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("NEXUS Gemini image error:", response.status, data?.error?.status || "unknown");
      return res.status(response.status >= 500 ? 502 : response.status).json({ error: "Google Gemini a refusé la génération ou a rencontré une erreur (" + response.status + "). Vérifiez la clé, les limites et la disponibilité du modèle dans AI Studio." });
    }
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const imagePart = parts.find(part => part.inlineData?.data && part.inlineData?.mimeType?.startsWith("image/"));
    if (!imagePart) return res.status(502).json({ error: "Gemini n'a pas renvoyé d'image. Essayez une description différente." });
    res.json({ image: "data:" + imagePart.inlineData.mimeType + ";base64," + imagePart.inlineData.data });
  } catch (error) {
    console.error("NEXUS Gemini network error:", error?.message || error);
    res.status(502).json({ error: "Impossible de joindre Google Gemini. Réessayez plus tard." });
  }
});

app.get("*", (_req,res)=>res.sendFile(path.join(root,"public","index.html")));
const port=Number(process.env.PORT || 3000);
app.listen(port,"0.0.0.0",()=>console.log(`NEXUS AI disponible sur le port ${port}`));
