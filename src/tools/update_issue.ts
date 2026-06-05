import { z } from 'zod'
import { updateIssue } from '../client.js'

export const name = 'update_issue'

export const description =
  'Update a Lantern issue. Can change status, assignee, urgency, or priority. ' +
  'At least one field to update must be provided.'

export const inputSchema = z.object({
  id: z.string().describe('The issue id to update'),
  status: z.enum(['new', 'investigating', 'in_progress', 'fixed', 'deployed', 'closed'])
    .optional()
    .describe('New status for the issue'),
  assignee_id: z.string().nullable().optional()
    .describe('Team member id to assign to, or null to unassign'),
  urgency: z.enum(['low', 'medium', 'high']).optional().describe('New urgency level'),
  priority: z.enum(['p0', 'p1', 'p2', 'p3']).optional()
    .describe('New priority (p0 = critical, p1 = high, p2 = medium, p3 = low)'),
}).refine(
  ({ status, assignee_id, urgency, priority }) =>
    status !== undefined || assignee_id !== undefined || urgency !== undefined || priority !== undefined,
  { message: 'At least one field to update must be provided' }
)

export async function handler(args: z.infer<typeof inputSchema>) {
  const updated = await updateIssue(args.id, {
    status: args.status,
    assignee_id: args.assignee_id,
    urgency: args.urgency,
    priority: args.priority,
  })

  const changes: string[] = []
  if (args.status) changes.push(`Status → **${args.status}**`)
  if (args.assignee_id !== undefined) {
    changes.push(args.assignee_id ? `Assignee → \`${args.assignee_id}\`` : `Assignee → Unassigned`)
  }
  if (args.urgency) changes.push(`Urgency → **${args.urgency}**`)
  if (args.priority) changes.push(`Priority → **${args.priority}**`)

  return {
    content: [{
      type: 'text' as const,
      text: [
        `✅ Issue \`${updated.id}\` updated.`,
        '',
        ...changes,
        '',
        `Updated: ${new Date(updated.updated_at).toLocaleString()}`,
      ].join('\n'),
    }],
  }
}
