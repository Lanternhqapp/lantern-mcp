import { z } from 'zod'
import { listIssues } from '../client.js'

export const name = 'list_issues'

export const description =
  'List issues in your Lantern workspace. Filter by client, status, severity, or archive state. ' +
  'Returns a summary of each issue including status, urgency, assignee, and client.'

export const inputSchema = z.object({
  clientId: z.string().optional().describe('Filter to issues for a specific client (use client id from list_clients)'),
  status: z.enum(['new', 'investigating', 'in_progress', 'fixed', 'deployed', 'closed']).optional().describe('Filter by issue status'),
  severity: z.enum(['low', 'medium', 'high']).optional().describe('Filter by urgency/severity level'),
  archived: z.boolean().optional().describe('Include archived issues (default: false = active issues only)'),
})

const STATUS_EMOJI: Record<string, string> = {
  new: '⚪',
  investigating: '🔵',
  in_progress: '🟡',
  fixed: '🟢',
  deployed: '🟢',
  closed: '⚫',
}

const URGENCY_LABEL: Record<string, string> = {
  low: 'Low',
  medium: 'Medium',
  high: '⚠️ High',
}

export async function handler(args: z.infer<typeof inputSchema>) {
  const issues = await listIssues({
    clientId: args.clientId,
    status: args.status,
    severity: args.severity,
    archived: args.archived,
  })

  if (issues.length === 0) {
    return { content: [{ type: 'text' as const, text: 'No issues found matching those filters.' }] }
  }

  const lines = issues.map(issue => {
    const icon = STATUS_EMOJI[issue.status] ?? '⚪'
    const urgency = issue.urgency ? ` · ${URGENCY_LABEL[issue.urgency] ?? issue.urgency}` : ''
    const assignee = issue.assigned_to ? ` · Assigned to ${issue.assigned_to.name}` : ' · Unassigned'
    const client = issue.client ? ` · ${issue.client.name}` : ''
    return `${icon} **${issue.title}** (id: \`${issue.id}\`)\n   ${issue.status}${urgency}${assignee}${client}`
  })

  const filterDesc = [
    args.clientId && `client filter`,
    args.status && `status: ${args.status}`,
    args.severity && `severity: ${args.severity}`,
    args.archived && `archived`,
  ].filter(Boolean).join(', ')

  const header = filterDesc
    ? `Found ${issues.length} issue${issues.length === 1 ? '' : 's'} (${filterDesc}):`
    : `Found ${issues.length} issue${issues.length === 1 ? '' : 's'}:`

  return {
    content: [{ type: 'text' as const, text: `${header}\n\n${lines.join('\n\n')}` }],
  }
}
