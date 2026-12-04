import { NextResponse } from 'next/server'
import { getAgents } from '@/lib/agents'
import { apiErrorResponse } from '@/lib/api-error'

export const dynamic = 'force-dynamic'

/** The agent registry as Agent[], used by the map, crons, costs, memory, kanban and chat screens. */
export async function GET() {
  try {
    return NextResponse.json(await getAgents())
  } catch (err) {
    return apiErrorResponse(err, 'Failed to load agents')
  }
}
