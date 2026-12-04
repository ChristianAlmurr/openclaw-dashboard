import { NextRequest, NextResponse } from 'next/server';
import { createMemoryEntry, markMemoryRead } from '@/lib/db/queries';
import { getMemoryFiles, getMemoryConfig, getMemoryStatus, computeMemoryStats } from '@/lib/memory';
import { computeMemoryHealth } from '@/lib/memory-health';
import { writeMemoryFile, PathValidationError } from '@/lib/memory-write';
import { getMem0Config, getMem0Memories } from '@/lib/mem0';
import { apiErrorResponse } from '@/lib/api-error';

export const dynamic = 'force-dynamic';

/** Memory files from the workspace, with search config, index status and health checks. */
export async function GET() {
  try {
    const files = await getMemoryFiles();
    const config = getMemoryConfig();
    const status = getMemoryStatus();
    const stats = computeMemoryStats(files);
    const health = computeMemoryHealth(files, config, status, stats);

    // Only contacts mem0 when the OpenClaw mem0 plugin is configured.
    const mem0Config = getMem0Config();
    let mem0 = null;
    if (mem0Config) {
      const memories = await getMem0Memories();
      mem0 = { enabled: mem0Config.enabled, userId: mem0Config.userId, memories, count: memories.length };
    }

    return NextResponse.json({ files, config, status, stats, health, mem0 });
  } catch (err) {
    return apiErrorResponse(err, 'Failed to load memory files');
  }
}

/** Save an edit to an existing memory file. */
export async function PUT(request: NextRequest) {
  try {
    const { relativePath, content, expectedLastModified } = await request.json();
    return NextResponse.json(writeMemoryFile(relativePath, content, expectedLastModified));
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    const status =
      err instanceof PathValidationError || code === 'EINVAL' ? 400
      : code === 'ENOENT' ? 404
      : code === 'ECONFLICT' ? 409
      : code === 'E2BIG' ? 413
      : 500;
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Save failed' }, { status });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (body.action === 'markRead') {
      markMemoryRead(body.id);
      return NextResponse.json({ success: true });
    }

    const entry = createMemoryEntry({
      type: body.type || 'note',
      title: body.title || 'Untitled',
      content: body.content || '',
      agentId: body.agentId || null,
      tags: body.tags || [],
      isRead: false,
      metadata: body.metadata || {},
    });

    return NextResponse.json({ entry });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
