import Phaser from 'phaser'
import { type Card, type Color, RandomHiddenCard, RandomRevealedCard, RevealedCard } from './card'
import { DrawPile } from './drawpile'

const X_CENTER = 400
const Y_CENTER = 300

// No need to define X_CARD_PLAYER
const Y_CARD_PLAYER = 500

// No need to define X_CARD_CPU
const Y_CARD_CPU = 100

const X_DRAW_PILE = 500
const Y_DRAW_PILE = 300

const X_DISCARD_PILE = 300
const Y_DISCARD_PILE = 300

const X_HAND_MARGIN = 100
const X_HAND_LEFT_EDGE = 100
const X_HAND_RIGHT_EDGE = 700
const X_HAND_WIDTH = X_HAND_RIGHT_EDGE - X_HAND_LEFT_EDGE

const X_TURN_CHANGE = 700
const Y_TURN_CHANGE = Y_CENTER

const CSS_FONT_SIZE_TURN_CHANGE = '16px'
const CSS_FONT_SIZE_GAME_FINISH = '48px'
const CSS_COLOR_PLAYER = '#00ff00'
const CSS_COLOR_CPU = '#ff0000'
const CSS_COLOR_TEXT_BG = '#000000'

const CursorMode = {
  Hand: 'hand',
  Draw: 'draw',
} as const
type CursorMode = (typeof CursorMode)[keyof typeof CursorMode]

export class GameScene extends Phaser.Scene {
  // Field
  // @ts-ignore  will inject on create()
  private drawPile: DrawPile
  // @ts-ignore  will inject on create()
  private discardPile: Card

  // Hand
  private handPlayer: Card[] = []
  private handCPU: Card[] = []

  // State
  private selectedCardIndex: number = 0
  private cursorMode: CursorMode = CursorMode.Hand

  constructor() {
    super('game')
  }

  init() {
    this.selectedCardIndex = 0
    this.cursorMode = CursorMode.Hand
  }

  preload() {
    this.load.image('bg', 'assets/background.png')
  }

  create() {
    // Background
    this.add.image(X_CENTER, Y_CENTER, 'bg')

    // Field
    this.drawPile = new DrawPile(this, X_DRAW_PILE, Y_DRAW_PILE)
    this.discardPile = genRandomDiscardPile(this)

    // Hand
    this.handPlayer = genHand(this, () => new RandomRevealedCard(this))
    this.handCPU = genHand(this, () => new RandomHiddenCard(this))

    // Key Events
    const keyboard = this.input.keyboard
    if (keyboard) {
      keyboard.on('keydown-UP', () => { this.changeModeToDraw() })
      keyboard.on('keydown-DOWN', () => { this.changeModeToHand() })
      keyboard.on('keydown-LEFT', () => this.navigateCard(-1))
      keyboard.on('keydown-RIGHT', () => this.navigateCard(1))
      keyboard.on('keydown-ENTER', () => { this.onEnter() })
    }

    const random = Phaser.Math.RND
    const isPlayerTurn = random.between(0, 1)
    if (!isPlayerTurn) {
      this.runCPUTurn()
    }
  }

  private changeModeToDraw() {
    this.cursorMode = CursorMode.Draw
    this.drawPile.setSelected(true)
  }

  private changeModeToHand() {
    this.cursorMode = CursorMode.Hand
    this.drawPile.setSelected(false)
  }

  private navigateCard(direction: number) {
    const idx = this.selectedCardIndex
    const len = this.handPlayer.length
    this.selectedCardIndex = (idx + direction + len) % len
  }

  private onEnter = () => {
    switch (this.cursorMode) {
      case CursorMode.Hand:
        if (this.discardSelectedCard()) {
          (this.handPlayer.length === 0)
            ? this.resolvePlayerFinish()
            : this.changeTurnToCPU()
        }
        return

      case CursorMode.Draw:
        this.drawCard()
        this.changeTurnToCPU()
    }
  }

  private discardSelectedCard() {
    const idx = this.selectedCardIndex
    const hand = this.handPlayer
    if (!hand[idx].isPlayableOn(this.discardPile)) {
      return false
    }

    this.discardPile.destroy()
    this.discardPile = popAt(hand, idx).moveTo(X_DISCARD_PILE, Y_DISCARD_PILE)
    this.selectedCardIndex = Math.max(0, idx - 1)
    return true
  }

  private drawCard() {
    this.handPlayer.push(new RandomRevealedCard(this))
    this.changeModeToHand()
    this.selectedCardIndex = this.handPlayer.length - 1
  }

  private changeTurnToCPU() {
    this.setInputEnabled(false)

    const indicator = genTurnChangeToCPU(this)
    this.time.delayedCall(500, () => {
      indicator.destroy()
      this.runCPUTurn()
    })
  }

  private runCPUTurn() {
    const maybePair = this.chooseRandomPlayableCard(this.handCPU, this.discardPile)
    if (maybePair === null) {
      this.handCPU.push(new RandomHiddenCard(this))
      this.changeTurnToPlayer()
      return
    }

    const [, idx] = maybePair
    this.discardCardCPU(idx);

    (this.handCPU.length === 0)
      ? this.resolveCPUFinish()
      : this.changeTurnToPlayer()
  }

  private chooseRandomPlayableCard = (hand: Card[], discardPile: Card) => {
    const playablePairs = hand
      .map((card, idx) => [card, idx] as [Card, number])
      .filter(pair => pair[0].isPlayableOn(discardPile))

    return (playablePairs.length !== 0)
      ? Phaser.Math.RND.pick(playablePairs)
      : null
  }

  private discardCardCPU = (index: number) => {
    const target = popAt(this.handCPU, index)
    this.discardPile.destroy()
    this.discardPile = genDiscardPile(this, target.number, target.color)
    target.destroy()
  }

  private changeTurnToPlayer() {
    const indicator = genTurnChangeToPlayer(this)
    this.time.delayedCall(500, () => {
      indicator.destroy()
      this.setInputEnabled(true)
    })
  }

  private resolvePlayerFinish() {
    this.resolveGameFinish(() => genYouWin(this))
  }

  private resolveCPUFinish() {
    this.resolveGameFinish(() => genYouLose(this))
  }

  private resolveGameFinish(callback: () => any) {
    this.setInputEnabled(false)
    callback()
    this.time.delayedCall(2000, () => {
      this.scene.start('home')
      this.setInputEnabled(true)
    })
  }

  private setInputEnabled(b: boolean) {
    this.input.enabled = b
    this.input.keyboard && (this.input.keyboard.enabled = b)
  }

  update() {
    const alignPlayer = getAlignAlgorithm(this.handPlayer.length)
    this.handPlayer.forEach((card, idx) => {
      card.x = alignPlayer(idx)
      card.y = (this.cursorMode === CursorMode.Hand && idx === this.selectedCardIndex)
        ? card.y = Y_CARD_PLAYER - 80
        : card.y = Y_CARD_PLAYER
    })

    const alignCPU = getAlignAlgorithm(this.handCPU.length)
    this.handCPU.forEach((card, idx) => {
      card.x = alignCPU(idx)
      card.y = Y_CARD_CPU
    })
  }
}

const genRandomDiscardPile = (scene: Phaser.Scene) => {
  return new RandomRevealedCard(scene).moveTo(X_DISCARD_PILE, Y_DISCARD_PILE)
}

const genDiscardPile = (scene: Phaser.Scene, number: number, color: Color) => {
  return new RevealedCard(scene, number, color).moveTo(X_DISCARD_PILE, Y_DISCARD_PILE)
}

const genHand = (scene: Phaser.Scene, genCard: (scene: Phaser.Scene) => Card) => {
  return Array.from(Array(7).keys()).map(_ => genCard(scene))
}

const genTurnChangeToPlayer = (scene: Phaser.Scene) => {
  return genTurnChange(scene, CSS_COLOR_PLAYER)
}

const genTurnChangeToCPU = (scene: Phaser.Scene) => {
  return genTurnChange(scene, CSS_COLOR_CPU)
}

const genTurnChange = (scene: Phaser.Scene, color: string) => {
  return scene.add.text(X_TURN_CHANGE, Y_TURN_CHANGE, "Turn Change", {
    fontSize: CSS_FONT_SIZE_TURN_CHANGE,
    color: color,
    backgroundColor: CSS_COLOR_TEXT_BG,
    padding: { x: 20, y: 10 }
  }).setOrigin(0.5)
}

const genYouWin = (scene: Phaser.Scene) => {
  return genGameResult(scene, 'You Win!', CSS_COLOR_PLAYER)
}

const genYouLose = (scene: Phaser.Scene) => {
  return genGameResult(scene, 'You Lose!', CSS_COLOR_CPU)
}

const genGameResult = (scene: Phaser.Scene, text: string, color: string) => {
  return scene.add.text(X_CENTER, Y_CENTER, text, {
    fontSize: CSS_FONT_SIZE_GAME_FINISH,
    color: color,
    backgroundColor: CSS_COLOR_TEXT_BG,
    padding: { x: 20, y: 10 }
  }).setOrigin(0.5)
}

const getAlignAlgorithm = (total: number) => {
  if (total > 7) {
    return alignByVariableDistance(total)
  }
  return (total % 2 === 0)
    ? alignByFixedDistanceForEven(total)
    : alignByFixedDistanceForOdd(total)
}

const alignByVariableDistance = (total: number) => {
  return (index: number) => (
    X_HAND_LEFT_EDGE + X_HAND_WIDTH / (total - 1) * index
  )
}

const alignByFixedDistanceForEven = (total: number) => {
  return (index: number) => (
    X_CENTER + X_HAND_MARGIN * (index - total / 2) + (X_HAND_MARGIN / 2)
  )
}

const alignByFixedDistanceForOdd = (total: number) => {
  return (index: number) => (
    X_CENTER + X_HAND_MARGIN * (index - (total - 1) / 2)
  )
}

const popAt = <T>(array: T[], index: number) => {
  const target = array[index]
  array.splice(index, 1)
  return target
}

