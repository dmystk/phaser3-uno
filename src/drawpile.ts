import Phaser from 'phaser'
import { HiddenCard, CARD_WIDTH, CARD_HEIGHT } from './card'

const ALPHA_INDICATOR = 0.2
const COLOR_INDICATOR = 0xFFDD00

export class DrawPile {
  private indicator: Phaser.GameObjects.Rectangle

  constructor(scene: Phaser.Scene, x: number, y: number) {
    new HiddenCard(scene, 0, 'R').moveTo(x - 0, y - 0)
    new HiddenCard(scene, 0, 'R').moveTo(x - 2, y - 2)
    new HiddenCard(scene, 0, 'R').moveTo(x - 4, y - 4)
    new HiddenCard(scene, 0, 'R').moveTo(x - 6, y - 6)
    new HiddenCard(scene, 0, 'R').moveTo(x - 8, y - 8)
    this.indicator = scene.add.rectangle(x - 8, y - 8, CARD_WIDTH, CARD_HEIGHT, COLOR_INDICATOR, ALPHA_INDICATOR)
    this.indicator.visible = false
  }

  setSelected(b: boolean) {
    this.indicator.visible = b
  }
}
