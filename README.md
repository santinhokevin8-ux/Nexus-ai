# NEXUS AI — guide de démarrage

NEXUS AI est une application web progressive (PWA) : une fois hébergée en HTTPS, elle peut être ajoutée à l'écran d'accueil de l'iPhone depuis Safari.

## Prérequis
- Node.js 18 ou plus récent
- Une clé API OpenAI et un compte avec accès API (facturation API distincte de ChatGPT)
- Un hébergement Node.js compatible HTTPS

## Démarrage local
1. Exécutez `npm install`.
2. Copiez `.env.example` vers `.env`.
3. Définissez `OPENAI_API_KEY` dans le fichier `.env`. Ne partagez jamais cette clé et ne la mettez jamais dans le dossier `public`.
4. Exécutez `npm start`.
5. Ouvrez `http://localhost:3000`.

## Déploiement Render
1. Ouvrez Render et choisissez **New → Blueprint**.
2. Connectez le dépôt GitHub.
3. Render détecte `render.yaml`.
4. Ajoutez `OPENAI_API_KEY` comme variable secrète dans les paramètres du service.
5. Déployez et attendez le statut Live.

## iPhone
Après déploiement HTTPS, ouvrez l'adresse du site dans Safari, puis **Partager → Sur l'écran d'accueil → Ajouter**.

Ce projet est une PWA, pas une application iOS native `.ipa`. L'API OpenAI est facturée séparément de ChatGPT.

## Sécurité
- La clé API reste côté serveur.
- N'ajoutez jamais de clé API à GitHub ou au code client.
- Ajoutez une authentification avant d'exposer une instance publique.
- Les intégrations avec les fonctions de l'iPhone nécessitent des permissions et modules dédiés.
- L'assistant ne doit pas faciliter les préjudices réels ou les actes illégaux.
