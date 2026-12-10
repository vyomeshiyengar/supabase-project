export type Location = 'fridge' | 'freezer' | 'pantry'

export interface Food {
  id: number
  name: string
  emoji: string
  category: string
  fridge_days: number | null
  freezer_days: number | null
  pantry_days: number | null
}

export interface Item {
  id: string
  food_id: number | null
  name: string
  emoji: string
  location: Location
  purchased_on: string
  shelf_life_days: number
  expires_on: string
}

export type NewItem = Omit<Item, 'id' | 'expires_on'>
