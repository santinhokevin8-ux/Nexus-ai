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
  res.json({ ready: Boolean(client), model: process.env.OPENAI_MODEL || "gpt-4.1-mini" });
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
app.get("*", (_req,res)=>res.sendFile(path.join(root,"public","index.html")));
const port=Number(process.env.PORT || 3000);
app.listen(port,"0.0.0.0",()=>console.log(`NEXUS AI disponible sur le port ${port}`));
