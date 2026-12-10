import { addDays, today } from './dates'
import type { Item, Location } from './types'

// [name, emoji, location, bought N days ago, stays good for]
const SAMPLE: [string, string, Location, number, number][] = [
  ['Chicken (raw)', '🍗', 'fridge', 1, 2],
  ['Strawberries', '🍓', 'fridge', 3, 5],
  ['Spinach', '🥬', 'fridge', 6, 5],
  ['Milk', '🥛', 'fridge', 3, 7],
  ['Avocado', '🥑', 'fridge', 1, 5],
  ['Yogurt', '🥣', 'fridge', 4, 14],
  ['Eggs', '🥚', 'fridge', 5, 28],
  ['Carrots', '🥕', 'fridge', 2, 28],
  ['Ice cream', '🍨', 'freezer', 10, 60],
  ['Shrimp', '🦐', 'freezer', 20, 150],
  ['Bread', '🍞', 'pantry', 3, 5],
]

export function sampleItems(): Item[] {
  return SAMPLE.map(([name, emoji, location, ago, life], i) => {
    const purchased_on = today(-ago)
    return {
      id: `sample-${i}`, food_id: null, name, emoji, location, purchased_on,
      shelf_life_days: life, expires_on: addDays(purchased_on, life),
    }
  })
}
