#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js'
import { z, ZodError } from 'zod'
import { zodToJsonSchema } from 'zod-to-json-schema'

import * as listClients from './tools/list_clients.js'
import * as listIssues from './tools/list_issues.js'
import * as getIssue from './tools/get_issue.js'
import * as createIssue from './tools/create_issue.js'
import * as updateIssue from './tools/update_issue.js'
import * as listTeamMembers from './tools/list_team_members.js'

// ─── Tool registry ────────────────────────────────────────────────────────────

type ToolContent = { content: { type: 'text'; text: string }[] }

// Each module satisfies this shape; we hold them as a discriminated union
// via a typed wrapper so the registry array stays strongly typed.
interface RegisteredTool<S extends z.ZodTypeAny> {
  name: string
  description: string
  inputSchema: S
  handler: (args: z.infer<S>) => Promise<ToolContent>
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function register<S extends z.ZodTypeAny>(tool: RegisteredTool<S>): RegisteredTool<any> {
  return tool as RegisteredTool<any>
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TOOLS: RegisteredTool<any>[] = [
  register(listClients),
  register(listIssues),
  register(getIssue),
  register(createIssue),
  register(updateIssue),
  register(listTeamMembers),
]

const TOOL_MAP = new Map(TOOLS.map(t => [t.name, t]))

// ─── Server setup ─────────────────────────────────────────────────────────────

const server = new Server(
  { name: 'lantern-mcp', version: '0.1.0' },
  { capabilities: { tools: {} } }
)

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: TOOLS.map(t => ({
    name: t.name,
    description: t.description,
    inputSchema: zodToJsonSchema(t.inputSchema, { target: 'openApi3' }),
  })),
}))

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params

  const tool = TOOL_MAP.get(name)
  if (!tool) {
    return {
      content: [{ type: 'text' as const, text: `Unknown tool: ${name}` }],
      isError: true,
    }
  }

  try {
    const validated = tool.inputSchema.parse(args ?? {})
    return await tool.handler(validated)
  } catch (err) {
    if (err instanceof ZodError) {
      const messages = err.errors.map(e => `${e.path.join('.')}: ${e.message}`).join('\n')
      return {
        content: [{ type: 'text' as const, text: `Invalid input:\n${messages}` }],
        isError: true,
      }
    }
    const message = err instanceof Error ? err.message : String(err)
    return {
      content: [{ type: 'text' as const, text: `Error: ${message}` }],
      isError: true,
    }
  }
})

// ─── Start ────────────────────────────────────────────────────────────────────

async function main() {
  if (!process.env.LANTERN_API_KEY) {
    process.stderr.write('Error: LANTERN_API_KEY environment variable is required\n')
    process.exit(1)
  }

  const transport = new StdioServerTransport()
  await server.connect(transport)
  process.stderr.write('Lantern MCP server running\n')
}

main().catch(err => {
  process.stderr.write(`Fatal: ${err instanceof Error ? err.message : String(err)}\n`)
  process.exit(1)
})
