import Phaser from 'phaser'

import { HomeScene } from './homeScene'
import { GameScene } from './gameScene'

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  parent: 'app',
  scene: [HomeScene, GameScene]
}

new Phaser.Game(config)
