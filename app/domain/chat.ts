import { z } from 'zod'

export const messageTextSchema = z.string().trim().min(1, 'Write a message first.').max(2000)
export const chatMessageSchema = z.object({
  id: z.string().min(1),
  author: z.string().trim().min(1).max(80),
  text: messageTextSchema,
  sentAt: z.iso.datetime(),
})
export type ChatMessage = z.infer<typeof chatMessageSchema>

export function createMessage(text: string, author: string): ChatMessage {
  return chatMessageSchema.parse({
    id: crypto.randomUUID(),
    author,
    text,
    sentAt: new Date().toISOString(),
  })
}
