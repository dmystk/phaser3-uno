import Phaser from 'phaser'

const X_MENU = 400
const Y_MENU_PLAY = 300

const CSS_FONT_SIZE_MENU = '32px'
const CSS_COLOR_MENU = '#ffff00'

export class HomeScene extends Phaser.Scene {
  constructor() {
    super('home')
  }

  create() {
    const text = this.add.text(X_MENU, Y_MENU_PLAY, 'Play', {
      fontSize: CSS_FONT_SIZE_MENU,
      color: CSS_COLOR_MENU,
    })
    text.setOrigin(0.5)

    const keyboard = this.input.keyboard
    if (keyboard) {
      keyboard.on('keydown-ENTER', () => this.scene.start('game'))
    }
  }
}
