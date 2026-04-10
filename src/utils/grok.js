// We are using Groq API (or "Grok" as requested) via OpenAI compatible endpoint
// keeping the function names the same so other components don't break.

// We are using Groq API (Grok) strictly as requested
const API_KEYS = [
  import.meta.env.VITE_GROQ_KEY_1,
  import.meta.env.VITE_GROQ_KEY_2,
  import.meta.env.VITE_GROQ_KEY_3,
  import.meta.env.VITE_GROQ_KEY_4,
].filter(Boolean);

const getApiKeys = () => {
  return API_KEYS;
};

let currentKeyIndex = 0;

function getRotatedKey() {
  const keys = getApiKeys();
  if (keys.length === 0) return null;
  const keyToUse = keys[currentKeyIndex % keys.length];
  currentKeyIndex++;
  return keyToUse;
}

export async function callGrok(messages, systemInstruction = '', maxTokens = 1024) {
  return executeGroqCall(messages, systemInstruction, false);
}

export async function callGrokJSON(messages, systemInstruction = '') {
  return executeGroqCall(messages, systemInstruction, true);
}

// Keeping the function names 'callGrok' internally so other files do not crash, 
// but entirely routing traffic through Grok
async function executeGroqCall(messages, systemInstruction, isJson) {
  const keys = getApiKeys();
  if (!keys || keys.length === 0) throw new Error('NO_API_KEY');

  const formattedMessages = [];
  
  if (systemInstruction) {
    let instruction = systemInstruction;
    if (isJson) {
      instruction += '\n\nIMPORTANT: You must return ONLY raw valid JSON text. Do not wrap it in markdown block (```json). Start directly with { or [.';
    }
    formattedMessages.push({ role: 'system', content: instruction });
  }

  let hasImage = false;

  for (const m of messages) {
    if (typeof m.content === 'string') {
      formattedMessages.push({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content.trim()
      });
    } else if (Array.isArray(m.content)) {
      const parts = [];
      for (const c of m.content) {
        if (c.type === 'text') {
          parts.push({ type: "text", text: c.text });
        } else if (c.type === 'image') {
          hasImage = true;
          const mime = c.source.media_type || "image/jpeg";
          const data = c.source.data;
          parts.push({
            type: "image_url",
            image_url: {
              url: `data:${mime};base64,${data}`
            }
          });
        }
      }
      formattedMessages.push({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: parts
      });
    }
  }

  let lastError = null;
  // Try keys
  for (let attempt = 0; attempt < keys.length; attempt++) {
    const key = getRotatedKey();

    try {
      // Use Groq's available 11b vision model if there's an image
      const model = hasImage ? "llama-3.2-11b-vision-preview" : "llama-3.3-70b-versatile";

      const payload = {
        model,
        messages: formattedMessages,
      };

      // Vision model on Groq currently returns errors if response_format is forced, so we only apply it for text versatile
      if (isJson && !hasImage) {
        payload.response_format = { type: "json_object" };
      }

      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${key}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Groq API Error: ${response.status} - ${errText}`);
      }

      const d = await response.json();
      let text = d.choices[0].message.content.trim();

      if (isJson) {
        // Strip markdown formatting if any
        text = text.replace(/```json\n?/gi, '').replace(/```\n?/gi, '').trim();
        return JSON.parse(text);
      }

      return text;
    } catch (error) {
      console.warn(`Error with API Key (attempt ${attempt + 1}/${keys.length}):`, error);
      lastError = error;
    }
  }

  throw lastError || new Error('All API keys failed');
}

export function getKeyCount() {
  return getApiKeys().length;
}

export function getKeyStatus() {
  const keys = getApiKeys();
  if (!keys || keys.length === 0) return [];
  
  return keys.map((key, index) => ({
    index: index + 1,
    preview: key.substring(0, 5) + '...' + key.substring(key.length - 4),
    available: true,
    cooldownSec: 0
  }));
}
