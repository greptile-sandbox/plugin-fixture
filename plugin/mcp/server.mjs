import { createInterface } from 'node:readline'

const tools = [
  ['greet', 'name', 'Return a greeting.', (name) => `Hello, ${name}!`],
  ['echo', 'text', 'Return the supplied text.', (text) => text],
]

function dispatch(method, params) {
  switch (method) {
    case 'initialize':
      return {
        result: {
          protocolVersion: '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: { name: 'plugin-fixture', version: '0.1.0' },
        },
      }
    case 'ping':
      return { result: {} }
    case 'tools/list':
      return {
        result: {
          tools: tools.map(([name, key, description]) => ({
            name,
            description,
            inputSchema: {
              type: 'object',
              properties: { [key]: { type: 'string' } },
              required: [key],
            },
            annotations: { readOnlyHint: true },
          })),
        },
      }
    case 'tools/call': {
      const tool = tools.find(([name]) => name === params?.name)
      const value = tool && params.arguments?.[tool[1]]
      if (typeof value !== 'string')
        return { error: { code: -32602, message: 'Unknown tool or invalid arguments' } }
      return { result: { content: [{ type: 'text', text: tool[3](value) }] } }
    }
    default:
      return { error: { code: -32601, message: 'Method not found' } }
  }
}

for await (const line of createInterface({ input: process.stdin })) {
  let request
  try {
    request = JSON.parse(line)
  } catch {
    continue
  }
  if (request?.id === undefined) continue
  const response = { jsonrpc: '2.0', id: request.id, ...dispatch(request.method, request.params) }
  process.stdout.write(JSON.stringify(response) + '\n')
}
