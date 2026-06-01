import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { spawn, ChildProcess } from 'child_process';
import path from 'path';

// Resolve AGENT_DIR relative to the monorepo root (two levels up from packages/api)
const AGENT_DIR = path.resolve(
  process.env.AGENT_DIR ||
  path.join(path.dirname(new URL(import.meta.url).pathname), '../../../..', 'packages/agent')
);

// In-memory session store: sessionId → { history }
const sessions: Record<string, { history: { role: string; text: string }[] }> = {};

// Process pool: limit to max 3 concurrent agent subprocesses
const MAX_CONCURRENT = 3;
let activeProcesses = 0;
const waitQueue: Array<() => void> = [];

function acquireSlot(): Promise<void> {
  return new Promise(resolve => {
    if (activeProcesses < MAX_CONCURRENT) {
      activeProcesses++;
      resolve();
    } else {
      waitQueue.push(() => {
        activeProcesses++;
        resolve();
      });
    }
  });
}

function releaseSlot(): void {
  activeProcesses--;
  const next = waitQueue.shift();
  if (next) next();
}

// Track all active processes for graceful shutdown
const activeProcs = new Set<ChildProcess>();

export function killAllAgentProcesses(): void {
  for (const proc of activeProcs) {
    try { proc.kill('SIGTERM'); } catch { /* already dead */ }
  }
  activeProcs.clear();
}

async function runAgentQuery(message: string, _sessionId: string): Promise<string> {
  await acquireSlot();

  return new Promise((resolve, reject) => {
    const script = `
import asyncio, sys, os
sys.path.insert(0, '${AGENT_DIR}')
os.chdir('${AGENT_DIR}')

from dotenv import load_dotenv
load_dotenv('${AGENT_DIR}/.env')

from app.agent import root_agent
from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService
from google.adk.agents.run_config import RunConfig, StreamingMode
from google.genai import types

async def run():
    svc = InMemorySessionService()
    session = await svc.create_session(user_id='api_user', app_name='tenderintel')
    runner = Runner(agent=root_agent, session_service=svc, app_name='tenderintel')
    msg = types.Content(role='user', parts=[types.Part(text=${JSON.stringify(message)})])
    out = []
    async for e in runner.run_async(new_message=msg, user_id='api_user', session_id=session.id,
                                    run_config=RunConfig(streaming_mode=StreamingMode.SSE)):
        if e.content and e.content.parts:
            for p in e.content.parts:
                if p.text: out.append(p.text)
    print(''.join(out))

asyncio.run(run())
`;

    const python = spawn(`${AGENT_DIR}/.venv/bin/python`, ['-c', script], {
      cwd: AGENT_DIR,
      env: { ...process.env, PYTHONUNBUFFERED: '1' },
    });

    activeProcs.add(python);

    let stdout = '';
    let stderr = '';
    let settled = false;

    // Hard kill after 120s
    const timer = setTimeout(() => {
      if (!settled) {
        try { python.kill('SIGKILL'); } catch { /* ignore */ }
      }
    }, 120_000);

    python.stdout.on('data', (d: Buffer) => { stdout += d.toString(); });
    python.stderr.on('data', (d: Buffer) => { stderr += d.toString(); });

    python.on('close', (code: number | null) => {
      settled = true;
      clearTimeout(timer);
      activeProcs.delete(python);
      releaseSlot();
      if (code === 0 && stdout.trim()) {
        resolve(stdout.trim());
      } else {
        const detail = stderr.slice(-500) || `Agent exited with code ${code}`;
        reject(new Error(detail));
      }
    });

    python.on('error', (err: Error) => {
      settled = true;
      clearTimeout(timer);
      activeProcs.delete(python);
      releaseSlot();
      reject(err);
    });
  });
}

export async function agentRoutes(fastify: FastifyInstance) {
  // Ensure agent processes are killed on server shutdown
  fastify.addHook('onClose', async () => killAllAgentProcesses());

  // POST /api/agent/chat
  fastify.post('/agent/chat', async (request: FastifyRequest, reply: FastifyReply) => {
    const body = request.body as { message?: string; session_id?: string };
    if (!body.message?.trim()) {
      return reply.status(400).send({ error: 'message is required', code: 'MISSING_MESSAGE' });
    }

    const sessionId = body.session_id || `session-${Date.now()}`;
    if (!sessions[sessionId]) sessions[sessionId] = { history: [] };

    sessions[sessionId].history.push({ role: 'user', text: body.message });

    try {
      const response = await runAgentQuery(body.message, sessionId);
      sessions[sessionId].history.push({ role: 'assistant', text: response });
      return reply.send({ session_id: sessionId, response, history: sessions[sessionId].history });
    } catch (err: unknown) {
      fastify.log.error(err);
      const msg = err instanceof Error ? err.message : String(err);
      return reply.status(500).send({ error: 'Agent error', code: 'AGENT_FAILED', detail: msg.slice(0, 300) });
    }
  });

  // GET /api/agent/session/:id
  fastify.get('/agent/session/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    return sessions[id] || reply.status(404).send({ error: 'Session not found', code: 'SESSION_NOT_FOUND' });
  });

  // DELETE /api/agent/session/:id
  fastify.delete('/agent/session/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    delete sessions[id];
    return reply.status(204).send();
  });
}
