export interface CaptionResult {
  caption: string;
  hashtags: string;
  provider: "gemini" | "groq" | "openrouter";
  model: string;
}

function parseJsonResponse(raw: string): { caption: string; hashtags: string } {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .trim();

  try {
    const parsed = JSON.parse(cleaned);
    return {
      caption: String(parsed.caption || "").trim(),
      hashtags: String(parsed.hashtags || "").trim(),
    };
  } catch {
    return {
      caption: raw.trim(),
      hashtags: "",
    };
  }
}

async function callGemini(prompt: string): Promise<CaptionResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY not configured");

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: "application/json",
        },
      }),
    }
  );

  if (!res.ok) {
    throw new Error(`Gemini HTTP ${res.status}: ${await res.text()}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini returned empty response");

  const parsed = parseJsonResponse(text);
  return { ...parsed, provider: "gemini", model };
}

async function callGroq(prompt: string): Promise<CaptionResult> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY not configured");

  const model = process.env.GROQ_MODEL || "openai/gpt-oss-20b";
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: "Return strictly valid JSON with keys: caption, hashtags." },
        { role: "user", content: prompt },
      ],
      temperature: 0.7,
    }),
  });

  if (!res.ok) {
    throw new Error(`Groq HTTP ${res.status}: ${await res.text()}`);
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error("Groq returned empty response");

  const parsed = parseJsonResponse(text);
  return { ...parsed, provider: "groq", model };
}

async function callOpenRouter(prompt: string): Promise<CaptionResult> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY not configured");

  const model = process.env.OPENROUTER_MODEL || "meta-llama/llama-3.3-70b-instruct:free";
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: "Return strictly valid JSON with keys: caption, hashtags." },
        { role: "user", content: prompt },
      ],
      temperature: 0.7,
    }),
  });

  if (!res.ok) {
    throw new Error(`OpenRouter HTTP ${res.status}: ${await res.text()}`);
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error("OpenRouter returned empty response");

  const parsed = parseJsonResponse(text);
  return { ...parsed, provider: "openrouter", model };
}

export async function generateCaptionWithFallback(
  topic: string,
  tone: string,
  platform: string
): Promise<{ result: CaptionResult; errors: string[] }> {
  const prompt = [
    `Write an engaging ${platform} post caption for this topic/notes:`,
    `"${topic}"`,
    `Tone: ${tone}.`,
    `Return ONLY valid JSON in this exact shape:`,
    `{"caption": "short punchy caption with clear CTA", "hashtags": "#tag1 #tag2 #tag3 #tag4 #tag5"}`,
  ].join("\n");

  const errors: string[] = [];
  const providers = [callGemini, callGroq, callOpenRouter];

  for (const fn of providers) {
    try {
      const result = await fn(prompt);
      return { result, errors };
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  throw new Error(`All AI providers failed: ${errors.join(" | ")}`);
}
