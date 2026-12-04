import type { Context } from '@deepseek-ai/cordis'
import { join } from 'node:path'
import { registerComponentInternal } from 'dsh-continual-harness/internal-ipc'
import type { ComponentInternalContext } from 'dsh-continual-harness/internal-ipc'
import { SkillOwner } from './skill-owner.ts'
import type { SkillCandidateInput } from './skill-owner.ts'
import { registerSkillOwnerPanel } from './panel.ts'

/**
 * Production capability wiring. Staging is owner-validated (subject, refinement
 * request, original evidence and exact baseline) and promotion is served only by
 * the human panel, so no IPC caller can approve a candidate.
 */
export function createRuntimeSkillOwner(ctx: Context, home: string, skillsDir: string): SkillOwner {
  const owner = new SkillOwner(join(home, 'harness', 'skill-owner'), { skillsDir })
  ctx.inject(['skills'], inner => {
    const registry = inner.get('skills') as { registerProvider(factory: (control: { invalidate(): void }) => ReturnType<SkillOwner['provider']>): void }
    registry.registerProvider(control => owner.provider(control))
  })
  // Review needs both the web server and the host session check. Without them
  // the panel does not mount at all, so approval can never fall back to no auth.
  ctx.inject(['webServer', 'connection'], inner => {
    inner.effect(() => registerSkillOwnerPanel(inner as unknown as Context, owner))
  })
  ctx.inject(['webServer'], inner => {
    inner.effect(() => registerComponentInternal(inner as unknown as ComponentInternalContext, { home, name: 'harness', handle: async ({ method, path, body }: { method: string; path: string; body: Record<string, unknown> }) => {
      if (method !== 'POST') throw Object.assign(new Error('Owner operations require POST'), { code: 'SKILL_METHOD' })
      if (path === '/candidates') return owner.stageCandidate(body as unknown as SkillCandidateInput)
      if (path === '/status') return owner.status((body ?? {}) as Parameters<SkillOwner['status']>[0])
      // Read-only: the approval board aggregates what is waiting, and staging/deciding stay on their own
      // routes so this can never become a second write entry.
      if (path === '/pending') return owner.pending()
      throw Object.assign(new Error('Unknown SkillOwner operation'), { code: 'SKILL_ROUTE' })
    } }))
  })
  return owner
}
