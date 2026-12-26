export type Identifier = string

export type Nullable<T> = T | null

export type SortDirection = 'asc' | 'desc'

export interface SelectOption<TValue extends string = string> {
  label: string
  value: TValue
}
