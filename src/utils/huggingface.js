/**
 * Hugging Face Inference API integration
 * Model: linkanjarad/mobilenet_v2_1.0_224-plant-disease-identification
 */

export async function predictDiseaseWithHuggingFace(imageFile) {
  const apiKey = import.meta.env.VITE_HUGGINGFACE_API_KEY;
  if (!apiKey) {
    throw new Error('NO_API_KEY');
  }

  const modelId = 'linkanjarad/mobilenet_v2_1.0_224-plant-disease-identification';
  const url = `https://api-inference.huggingface.co/models/${modelId}`;

  // Pass the raw imageFile (which is a Blob) directly to the fetch body.
  // The browser automatically assigns the correct Content-Type without triggering restrictive CORS pre-flight blocks.
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
    },
    body: imageFile,
  });

  if (!response.ok) {
    const errText = await response.text();
    if (response.status === 503) {
       // HF model might be cold starting
       throw new Error(`The Hugging Face model is currently loading... Please retry in about 15-20 seconds!`);
    }
    throw new Error(`Hugging Face API Error: ${response.status} - ${errText}`);
  }

  // HF Image classification returns an array of label objects:
  // e.g., [{"label": "Tomato___Bacterial_spot", "score": 0.95}, ...]
  const data = await response.json();
  
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('Invalid response from classification model.');
  }

  const bestPrediction = data[0];
  return {
    diseaseName: bestPrediction.label,
    confidencePct: Math.round(bestPrediction.score * 100)
  };
}
