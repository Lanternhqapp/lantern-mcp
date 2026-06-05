import { z } from 'zod'
import { listClients } from '../client.js'

export const name = 'list_clients'

export const description =
  'List all clients in your Lantern workspace. Returns each client\'s id, name, contact email, and notes.'

export const inputSchema = z.object({})

export async function handler(_args: z.infer<typeof inputSchema>) {
  const clients = await listClients()

  if (clients.length === 0) {
    return { content: [{ type: 'text' as const, text: 'No clients found in this workspace.' }] }
  }

  const lines = clients.map(c =>
    [
      `**${c.name}** (id: \`${c.id}\`)`,
      c.primary_contact_email ? `  Contact: ${c.primary_contact_email}` : null,
      c.notes ? `  Notes: ${c.notes}` : null,
      `  Created: ${new Date(c.created_at).toLocaleDateString()}`,
    ].filter(Boolean).join('\n')
  )

  return {
    content: [{
      type: 'text' as const,
      text: `Found ${clients.length} client${clients.length === 1 ? '' : 's'}:\n\n${lines.join('\n\n')}`,
    }],
  }
}
