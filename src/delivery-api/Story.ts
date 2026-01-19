import { object, parseString, parseUnknown } from 'pure-parse'

export type Story = {
  uuid: string
  content: unknown
  slug?: string
  name?: string
}

export const parseStory = object<Story>({
  uuid: parseString,
  content: parseUnknown,
  slug: parseString,
  name: parseString,
})
