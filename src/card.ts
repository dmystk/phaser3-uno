import Phaser from 'phaser'

const COLOR_CARD_BORDER = 0x000000
const COLOR_CARD_BODY = 0xffffff
const COLOR_CARD_BACK = 0x000000

const CSS_FONT_SIZE = '32px'
const CSS_COLOR_R = '#ff0000'
const CSS_COLOR_G = '#00dd00'
const CSS_COLOR_B = '#0000ff'
const CSS_COLOR_Y = '#ffdd00'

export const CARD_WIDTH = 90
export const CARD_HEIGHT = 120

export const Color = {
  R: 'R',
  G: 'G',
  B: 'B',
  Y: 'Y',
} as const
export type Color = (typeof Color)[keyof typeof Color]

const COLOR_TO_TEXT_CSS = {
  'R': { fontSize: CSS_FONT_SIZE, color: CSS_COLOR_R },
  'G': { fontSize: CSS_FONT_SIZE, color: CSS_COLOR_G },
  'B': { fontSize: CSS_FONT_SIZE, color: CSS_COLOR_B },
  'Y': { fontSize: CSS_FONT_SIZE, color: CSS_COLOR_Y },
}

export interface Card {
  readonly number: number
  readonly color: Color
  x: number
  y: number
  moveTo(x: number, y: number): Card
  destroy(): void
  isPlayableOn(that: Card): boolean
}

class BaseCard implements Card {
  public readonly number: number
  public readonly color: Color
  private container: Phaser.GameObjects.Container

  constructor(number: number, color: Color, container: Phaser.GameObjects.Container) {
    this.number = number
    this.color = color
    this.container = container
  }

  set x(x: number) {
    this.container.x = x
  }

  set y(y: number) {
    this.container.y = y
  }

  moveTo(x: number, y: number) {
    this.container.x = x
    this.container.y = y
    return this
  }

  destroy() {
    this.container.destroy(true)
  }

  isPlayableOn(that: Card) {
    return (this.color === that.color) || (this.number === that.number)
  }
}

export class RevealedCard extends BaseCard {
  constructor(scene: Phaser.Scene, number: number, color: Color) {
    const container = scene.add.container(0, 0, [
      scene.add.rectangle(0, 0, CARD_WIDTH, CARD_HEIGHT, COLOR_CARD_BORDER),
      scene.add.rectangle(0, 0, CARD_WIDTH - 10, CARD_HEIGHT - 10, COLOR_CARD_BODY),
      scene.add.text(0, 0, String(number), COLOR_TO_TEXT_CSS[color]).setOrigin(0.5),
    ])
    super(number, color, container)
  }
}

export class HiddenCard extends BaseCard {
  constructor(scene: Phaser.Scene, number: number, color: Color) {
    const container = scene.add.container(0, 0, [
      scene.add.rectangle(0, 0, CARD_WIDTH, CARD_HEIGHT, COLOR_CARD_BORDER),
      scene.add.rectangle(0, 0, CARD_WIDTH - 10, CARD_HEIGHT - 10, COLOR_CARD_BODY),
      scene.add.rectangle(0, 0, CARD_WIDTH - 20, CARD_HEIGHT - 20, COLOR_CARD_BACK),
    ])
    super(number, color, container)
  }
}

export class RandomRevealedCard extends RevealedCard {
  constructor(scene: Phaser.Scene) {
    const random = Phaser.Math.RND
    const number = random.between(0, 9)
    const color = random.pick(Object.values(Color))
    super(scene, number, color)
  }
}

export class RandomHiddenCard extends HiddenCard {
  constructor(scene: Phaser.Scene) {
    const random = Phaser.Math.RND
    const number = random.between(0, 9)
    const color = random.pick(Object.values(Color))
    super(scene, number, color)
  }
}
