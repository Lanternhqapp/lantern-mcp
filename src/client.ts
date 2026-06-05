const DEFAULT_API_URL = 'https://www.lanternhq.app'

export interface LanternConfig {
  apiKey: string
  apiUrl: string
}

function getConfig(): LanternConfig {
  const apiKey = process.env.LANTERN_API_KEY
  if (!apiKey) {
    throw new Error('LANTERN_API_KEY environment variable is required')
  }
  return {
    apiKey,
    apiUrl: (process.env.LANTERN_API_URL ?? DEFAULT_API_URL).replace(/\/$/, ''),
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const { apiKey, apiUrl } = getConfig()
  const url = `${apiUrl}/api/mcp${path}`

  const response = await fetch(url, {
    ...options,
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  if (!response.ok) {
    let message = `Lantern API error: ${response.status} ${response.statusText}`
    try {
      const body = await response.json() as { error?: string }
      if (body.error) message = body.error
    } catch { /* ignore */ }
    throw new Error(message)
  }

  return response.json() as Promise<T>
}

// ─── Response types ──────────────────────────────────────────────────────────

export interface Client {
  id: string
  name: string
  logo_url: string | null
  primary_contact_email: string | null
  notes: string | null
  embed_key: string
  created_at: string
  updated_at: string
}

export interface TeamMember {
  id: string
  name: string
  email: string
  role: 'owner' | 'admin' | 'member'
  avatar_url: string | null
  created_at: string
  last_login_at: string | null
}

export interface IssueSummary {
  id: string
  title: string
  status: string
  urgency: string | null
  priority: string | null
  category: string | null
  archived: boolean
  archived_at: string | null
  due_at: string | null
  created_at: string
  updated_at: string
  client: { id: string; name: string } | null
  assigned_to: { id: string; name: string } | null
  submitted_by_client_user: { id: string; name: string } | null
  submitted_by_team_member: { id: string; name: string } | null
  submitter_name: string | null
  submitter_email: string | null
}

export interface Comment {
  id: string
  message: string
  visible_to_client: boolean
  status_changed_from: string | null
  status_changed_to: string | null
  reply_to_comment_id: string | null
  pinned: boolean
  created_at: string
  author_team_member: { id: string; name: string } | null
  author_client_user: { id: string; name: string } | null
}

export interface IssueDetail extends IssueSummary {
  description: string
  url_where_happened: string | null
  browser: string | null
  device: string | null
  when_happened: string | null
  loom_video_url: string | null
  internal_notes: string | null
  updates: Comment[]
}

export interface ListIssuesParams {
  clientId?: string
  status?: string
  severity?: string
  archived?: boolean
}

export interface CreateIssueParams {
  client_id: string
  title: string
  description: string
  urgency?: string
  assignee_id?: string
  url_where_happened?: string
  submitter_name?: string
  submitter_email?: string
}

export interface UpdateIssueParams {
  status?: string
  assignee_id?: string | null
  urgency?: string
  priority?: string
}

// ─── API methods ─────────────────────────────────────────────────────────────

export async function listClients(): Promise<Client[]> {
  const data = await request<{ clients: Client[] }>('/clients')
  return data.clients
}

export async function listIssues(params: ListIssuesParams = {}): Promise<IssueSummary[]> {
  const qs = new URLSearchParams()
  if (params.clientId) qs.set('clientId', params.clientId)
  if (params.status) qs.set('status', params.status)
  if (params.severity) qs.set('severity', params.severity)
  if (params.archived !== undefined) qs.set('archived', String(params.archived))
  const query = qs.toString()
  const data = await request<{ issues: IssueSummary[] }>(`/issues${query ? `?${query}` : ''}`)
  return data.issues
}

export async function getIssue(id: string): Promise<IssueDetail> {
  const data = await request<{ issue: IssueDetail }>(`/issues/${encodeURIComponent(id)}`)
  return data.issue
}

export async function createIssue(params: CreateIssueParams): Promise<{ id: string; title: string; status: string; created_at: string }> {
  const data = await request<{ issue: { id: string; title: string; status: string; created_at: string } }>(
    '/issues',
    { method: 'POST', body: JSON.stringify(params) }
  )
  return data.issue
}

export async function updateIssue(
  id: string,
  params: UpdateIssueParams
): Promise<{ id: string; title: string; status: string; urgency: string | null; priority: string | null; assigned_to_member_id: string | null; updated_at: string }> {
  const data = await request<{ issue: { id: string; title: string; status: string; urgency: string | null; priority: string | null; assigned_to_member_id: string | null; updated_at: string } }>(
    `/issues/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: JSON.stringify(params) }
  )
  return data.issue
}

export async function listTeamMembers(): Promise<TeamMember[]> {
  const data = await request<{ team_members: TeamMember[] }>('/team-members')
  return data.team_members
}
