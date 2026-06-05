import { z } from 'zod'
import { getIssue } from '../client.js'
import type { Comment } from '../client.js'

export const name = 'get_issue'

export const description =
  'Get full detail for a single Lantern issue, including its description, metadata, and comment thread.'

export const inputSchema = z.object({
  id: z.string().describe('The issue id (from list_issues or a Lantern URL)'),
})

function formatComment(c: Comment): string {
  const author = c.author_team_member?.name ?? c.author_client_user?.name ?? 'Unknown'
  const date = new Date(c.created_at).toLocaleString()
  const lines: string[] = [`**${author}** — ${date}`]

  if (c.status_changed_to) {
    lines.push(
      c.status_changed_from
        ? `  ↳ Status changed from *${c.status_changed_from}* to *${c.status_changed_to}*`
        : `  ↳ Status set to *${c.status_changed_to}*`
    )
  }
  if (c.message.trim()) {
    lines.push(`  ${c.message.trim()}`)
  }
  return lines.join('\n')
}

export async function handler(args: z.infer<typeof inputSchema>) {
  const issue = await getIssue(args.id)

  const meta = [
    `**Status:** ${issue.status}`,
    `**Urgency:** ${issue.urgency ?? 'not set'}`,
    issue.priority ? `**Priority:** ${issue.priority}` : null,
    issue.category ? `**Category:** ${issue.category}` : null,
    issue.assigned_to ? `**Assigned to:** ${issue.assigned_to.name}` : `**Assigned to:** Unassigned`,
    issue.client ? `**Client:** ${issue.client.name}` : null,
    issue.due_at ? `**Due:** ${new Date(issue.due_at).toLocaleDateString()}` : null,
    `**Created:** ${new Date(issue.created_at).toLocaleString()}`,
    `**Updated:** ${new Date(issue.updated_at).toLocaleString()}`,
  ].filter(Boolean).join('\n')

  const submitter = issue.submitted_by_client_user?.name
    ?? issue.submitted_by_team_member?.name
    ?? issue.submitter_name
    ?? 'Unknown'

  const submitterLine = issue.submitter_email
    ? `Submitted by ${submitter} (${issue.submitter_email})`
    : `Submitted by ${submitter}`

  const sections: string[] = [
    `# ${issue.title}`,
    `\`${issue.id}\` · ${submitterLine}`,
    '',
    meta,
    '',
    '## Description',
    issue.description,
  ]

  if (issue.url_where_happened) {
    sections.push('', `**URL:** ${issue.url_where_happened}`)
  }

  const envParts = [issue.browser, issue.device].filter(Boolean)
  if (envParts.length > 0) {
    sections.push(`**Environment:** ${envParts.join(' · ')}`)
  }

  if (issue.internal_notes) {
    sections.push('', '## Internal Notes', issue.internal_notes)
  }

  const visibleComments = issue.updates.filter(c => c.message.trim() || c.status_changed_to)
  if (visibleComments.length > 0) {
    sections.push('', `## Comments (${visibleComments.length})`)
    sections.push(...visibleComments.map(formatComment))
  }

  return {
    content: [{ type: 'text' as const, text: sections.join('\n') }],
  }
}
