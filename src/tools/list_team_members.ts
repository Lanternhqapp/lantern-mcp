import { z } from 'zod'
import { listTeamMembers } from '../client.js'

export const name = 'list_team_members'

export const description =
  'List all team members in your Lantern workspace. Useful for finding assignee ids before creating or updating issues.'

export const inputSchema = z.object({})

const ROLE_LABEL: Record<string, string> = {
  owner: 'Owner',
  admin: 'Admin',
  member: 'Member',
}

export async function handler(_args: z.infer<typeof inputSchema>) {
  const members = await listTeamMembers()

  if (members.length === 0) {
    return { content: [{ type: 'text' as const, text: 'No team members found.' }] }
  }

  const lines = members.map(m => {
    const role = ROLE_LABEL[m.role] ?? m.role
    const lastLogin = m.last_login_at
      ? `Last login: ${new Date(m.last_login_at).toLocaleDateString()}`
      : 'Never logged in'
    return `**${m.name}** (id: \`${m.id}\`)\n   ${m.email} · ${role} · ${lastLogin}`
  })

  return {
    content: [{
      type: 'text' as const,
      text: `Found ${members.length} team member${members.length === 1 ? '' : 's'}:\n\n${lines.join('\n\n')}`,
    }],
  }
}
