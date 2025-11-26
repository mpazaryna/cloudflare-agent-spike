// Agents-style handler: export an `onRequest` function.
// This is compatible with Cloudflare's newer function/Agent entrypoints.
export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);

  if (request.method === 'POST' && url.pathname === '/ask') {
    try {
      const contentType = request.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        return new Response(JSON.stringify({ error: 'Content-Type must be application/json' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
      }

      const body = await request.json();
      const question = (body.question || body.text || '').toString();

      if (!question || question.trim().length === 0) {
        return new Response(JSON.stringify({
          question: question,
          answer: 'I can help with priorities, donors, research, or email queries',
          timestamp: new Date().toISOString()
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }

      const q = question.toLowerCase();
      let answer = 'I can help with priorities, donors, research, or email queries';

      if (q.includes('priorit')) {
        answer = 'Top priorities: Sarah Johnson ($5K lifetime), James Wilson ($3K)';
      } else if (q.includes('donor') || q.includes('donors')) {
        answer = 'Active donors: 247, Major donors: 12, Lapsed: 8';
      } else if (q.includes('research')) {
        answer = 'Sarah Johnson: $5K lifetime, last gift 13 months ago, interested in STEM';
      } else if (q.includes('email')) {
        answer = 'Draft email: Dear Sarah, Thank you for your generous support...';
      }

      return new Response(JSON.stringify({
        question: question,
        answer,
        timestamp: new Date().toISOString()
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    } catch (err) {
      return new Response(JSON.stringify({ error: 'Invalid JSON body' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }
  }

  // Simple health check
  if (request.method === 'GET' && url.pathname === '/') {
    return new Response('Cloudflare Agent Spike - OK', { status: 200 });
  }

  return new Response('Not found', { status: 404 });
}
