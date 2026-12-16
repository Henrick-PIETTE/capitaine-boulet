/* Point d'entrée et commandes du navigateur. */
(function () {
  'use strict';

  function fatalError(message) {
    const overlay = document.getElementById('overlay');
    overlay.classList.remove('hidden');
    document.getElementById('overlay-eyebrow').textContent = 'IMPOSSIBLE DE PRENDRE LA MER';
    document.getElementById('overlay-title').textContent = 'ERREUR DE CHARGEMENT';
    document.getElementById('overlay-text').textContent = message;
    document.getElementById('menu-tips').style.display = 'none';
    document.getElementById('primary-button').style.display = 'none';
    document.getElementById('overlay-footnote').textContent = 'Vérifiez que le dossier du jeu est complet.';
  }

  if (!window.THREE) {
    fatalError('Le moteur 3D local n’a pas pu être chargé. Réinstallez le jeu si le problème persiste.');
    return;
  }

  try {
    const audio = new window.PB.AudioManager();
    const game = new window.PB.Game(document.getElementById('game-canvas'), audio);
    window.capitaineBoulet = game;

    const soundButton = document.getElementById('sound-button');
    soundButton.addEventListener('click', () => {
      audio.unlock();
      audio.setMuted(!audio.muted);
      soundButton.textContent = audio.muted ? '×' : '♪';
      soundButton.setAttribute('aria-label', audio.muted ? 'Activer le son' : 'Couper le son');
      soundButton.title = audio.muted ? 'Son coupé' : 'Son activé';
    });

    const fullscreenButton = document.getElementById('fullscreen-button');
    fullscreenButton.addEventListener('click', async () => {
      try {
        if (!document.fullscreenElement) await document.getElementById('game-shell').requestFullscreen();
        else await document.exitFullscreen();
      } catch (error) {
        game.toast('LE PLEIN ÉCRAN N’EST PAS DISPONIBLE', '#ffcf7a');
      }
    });
    document.addEventListener('fullscreenchange', () => {
      fullscreenButton.textContent = document.fullscreenElement ? '↙' : '⛶';
    });
  } catch (error) {
    console.error(error);
    fatalError('Le rendu WebGL n’a pas pu démarrer. Activez l’accélération matérielle ou essayez un navigateur récent.');
  }
}());
