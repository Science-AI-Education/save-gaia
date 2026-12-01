import { Phaser, GameScene } from './GameScene.js';

/**
 * Terra Guard: Island Rescue
 * Target Platform: YouTube Playables (Mobile Portrait 720x1280 with FIT responsive scaling)
 * A high-contrast AAA 2D/2.5D portrait mobile web puzzle game showcasing glowing Chibi Earth
 * pushing boulders to smother wildfires on floating island levels while displaying bite-sized
 * environmental science facts.
 */
const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: 720,
  height: 1280,
  backgroundColor: '#081e15',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: [GameScene]
};

new Phaser.Game(config);
