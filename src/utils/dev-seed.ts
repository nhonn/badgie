import { cardsActions } from '../stores/cards'
import { CARD_STYLES, LANYARD_COLORS } from '../types/card'

const TEST_NAMES = [
  'Ada Lovelace',
  'Alan Turing',
  'Grace Hopper',
  'Linus Torvalds',
  'Margaret Hamilton',
  'Ken Thompson',
]

/** Dev-only: creates `count` cards that cycle through every style, lanyard colour and foil state. */
export function seedTestCards(count: number): void {
  for (let i = 0; i < count; i++) {
    const id = cardsActions.createCard()
    cardsActions.updateCard(id, {
      info: {
        name: TEST_NAMES[i % TEST_NAMES.length],
        title: `Test card ${i + 1}`,
        link: i % 2 === 0 ? `https://example.com/card/${i + 1}` : '',
      },
      style: { preset: CARD_STYLES[i % CARD_STYLES.length], foil: i % 3 === 0 },
      lanyard: { color: LANYARD_COLORS[i % LANYARD_COLORS.length], text: i % 2 === 1 ? '' : `#${i + 1}` },
    })
  }
}
