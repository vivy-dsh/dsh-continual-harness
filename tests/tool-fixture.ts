import { ToolCallId } from '@deepseek-ai/dsh-llm'
import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type { ToolExecutionResult } from '@deepseek-ai/dsh-tools'

/** Execute one model-shaped tool call through the selected host executor. */
export async function executeToolFixture(
  ctx: Context,
  input: { signal: AbortSignal; name: string; args: unknown; agent?: Agent },
): Promise<ToolExecutionResult> {
  const encoded = JSON.stringify(input.args)
  if (encoded === undefined) throw new TypeError('tool fixture arguments must be JSON serializable')
  const batch = await ctx.tools.execute({
    calls: [{ type: 'tool-call', id: ToolCallId(`call-${Math.random()}`), name: input.name, arguments: encoded }],
    signal: input.signal,
    ...(input.agent === undefined ? {} : { agent: input.agent }),
  })
  const outcome = batch.results[0]
  if (outcome === undefined) throw new Error('executor omitted the tool fixture result')
  return outcome.result
}
