export async function POST(req) {
  const { messages } = await req.json();

  const upstream = await fetch(`${process.env.OLLAMA_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OLLAMA_MODEL || "qwen2.5:0.5b",
      messages,
      stream: true,
    }),
  });

  if (!upstream.ok || !upstream.body) {
    return new Response(`Ollama error: ${upstream.status}`, { status: 502 });
  }

  return new Response(upstream.body, {
    headers: { "Content-Type": "application/x-ndjson" },
  });
}