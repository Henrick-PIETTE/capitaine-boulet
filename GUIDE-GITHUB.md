# Dépôt manuel sur GitHub

Ce dossier contient les sources complètes de **Capitaine Boulet**. Il est volontairement sans `node_modules` ni dossier `dist` : ces éléments sont regénérés localement.

## 1. Créer le dépôt

1. Ouvrez **https://github.com/new**.
2. Choisissez un nom, par exemple `capitaine-boulet`.
3. Sélectionnez **Public** ou **Private**.
4. Ne cochez pas **Add a README file**, **Add .gitignore** ou **Choose a license** : les fichiers nécessaires sont déjà présents.
5. Cliquez sur **Create repository**.

## 2. Ajouter les fichiers

Sur la page du nouveau dépôt :

1. Cliquez sur **Add file → Upload files**.
2. Sélectionnez **tout le contenu de ce dossier**, et non seulement le dossier parent.
3. Vérifiez la présence de `index.html`, `package.json`, `package-lock.json`, `README.md`, `.gitignore` et `.gitattributes`.
4. Attendez la fin du téléversement, puis cliquez sur **Commit changes**.

Le dossier `vendor/three.min.js` doit également être présent : il permet à la version navigateur et à l’application Windows de fonctionner sans charger Three.js depuis un CDN.

## 3. Publier l’installateur dans GitHub Releases

L’installateur fait environ **122 Mo**, ce qui dépasse la limite de 100 Mo d’un fichier ordinaire sur GitHub. **Ne le téléversez pas avec les sources.** Utilisez GitHub Releases :

1. Sur le dépôt, ouvrez **Releases**.
2. Cliquez sur **Create a new release** ou **Draft a new release**.
3. Utilisez le tag **`v1.0.0`**.
4. Choisissez un titre, par exemple **Capitaine Boulet — Windows x64**.
5. Dans la zone des pièces jointes, téléversez le fichier suivant depuis votre projet de développement :

```text
D:\ProjetCODE\JeuxCABK\dist\windows\Capitaine-Boulet-Installateur-1.0.0.exe
```

6. Ajoutez éventuellement le texte de la section suivante dans les notes de version.
7. Cliquez sur **Publish release**.

L’EXE n’est pas copié dans ce dossier source afin d’éviter un dépassement de la limite GitHub. Les fichiers `.blockmap` et `latest.yml` ne sont pas indispensables pour une installation manuelle.

## 4. Notes de version proposées

```markdown
# Capitaine Boulet 1.0.0 — Windows x64

- Casse-briques pirate 3D en dix mondes.
- Fenêtre Windows native redimensionnable et mode plein écran.
- Installateur francisé avec raccourcis et désinstalleur intégré.
- Fonctionne hors connexion après installation.
- Windows 10/11 x64.

SHA-256 :
B21200294B0D4CB54904975123B8D5BC5F6AD138773175E7BEC57DC9793D6029

Note : l’exécutable n’est pas signé numiquement. Windows peut afficher
une confirmation SmartScreen avant l’installation.
```

## 5. Recompiler depuis le dépôt source

Prérequis : Node.js 22 ou plus récent.

```powershell
npm ci
npm start
```

`npm start` ouvre le jeu dans la fenêtre Electron. Pour générer un nouvel installateur :

```powershell
npm run dist
```

Le nouvel EXE sera placé dans `dist/windows/`.

## 6. Contrôles avant publication

- [ ] Le dépôt ne contient pas `node_modules`.
- [ ] Le dépôt ne contient pas le dossier de compilation `dist`.
- [ ] `vendor/three.min.js` est bien téléversé.
- [ ] L’installateur est joint à une Release, pas au dépôt source.
- [ ] Le tag de Release correspond à la version dans `package.json`.
- [ ] Le SHA-256 est recalculé si l’installateur est recompilé.

Pour recalculer l’empreinte après une nouvelle compilation :

```powershell
Get-FileHash .\dist\windows\Capitaine-Boulet-Installateur-1.0.0.exe -Algorithm SHA256
```
