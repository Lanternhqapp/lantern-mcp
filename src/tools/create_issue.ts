import { z } from 'zod'
import { createIssue } from '../client.js'

export const name = 'create_issue'

export const description =
  'Create a new issue in Lantern. Requires a client id and a clear title and description.'

export const inputSchema = z.object({
  client_id: z.string().describe('The client this issue belongs to (use list_clients to find ids)'),
  title: z.string().min(3).describe('Short summary of the issue (at least 3 characters)'),
  description: z.string().min(10).describe('Full description of the issue (at least 10 characters)'),
  urgency: z.enum(['low', 'medium', 'high']).optional().default('medium').describe('Issue urgency/severity'),
  assignee_id: z.string().optional().describe('Team member id to assign the issue to (use list_team_members)'),
  url_where_happened: z.string().optional().describe('URL where the issue occurred'),
  submitter_name: z.string().optional().describe('Name of the person reporting the issue'),
  submitter_email: z.string().email().optional().describe('Email of the person reporting the issue'),
})

export async function handler(args: z.infer<typeof inputSchema>) {
  const issue = await createIssue({
    client_id: args.client_id,
    title: args.title,
    description: args.description,
    urgency: args.urgency,
    assignee_id: args.assignee_id,
    url_where_happened: args.url_where_happened,
    submitter_name: args.submitter_name,
    submitter_email: args.submitter_email,
  })

  return {
    content: [{
      type: 'text' as const,
      text: [
        `✅ Issue created successfully.`,
        ``,
        `**Title:** ${issue.title}`,
        `**ID:** \`${issue.id}\``,
        `**Status:** ${issue.status}`,
        `**Created:** ${new Date(issue.created_at).toLocaleString()}`,
        ``,
        `Use \`get_issue\` with id \`${issue.id}\` to view full details.`,
      ].join('\n'),
    }],
  }
}
