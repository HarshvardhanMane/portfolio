// Runs both models off the main thread, so the page stays responsive.
import { pipeline } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';

const EMBEDDER = 'Xenova/all-MiniLM-L6-v2';
const WRITER = 'onnx-community/LFM2.5-350M-ONNX';
let embedder, writer;

async function load() {
  const files = {};
  const progress_callback = p => {
    if (p.status !== 'progress') return;
    files[`${p.name}/${p.file}`] = p.loaded;
    postMessage({ type: 'progress', bytes: Object.values(files).reduce((a, b) => a + b, 0) });
  };
  // Look for a usable GPU first: the writing model's 4-bit weights don't run on the CPU,
  // so without WebGPU only the 23 MB search model is downloaded.
  const gpu = await navigator.gpu?.requestAdapter().catch(() => null);
  embedder = await pipeline('feature-extraction', EMBEDDER, { dtype: 'q8', device: 'wasm', progress_callback });
  if (!gpu) return { writes: false };
  try { writer = await pipeline('text-generation', WRITER, { dtype: 'q4', device: 'webgpu', progress_callback }); }
  catch (e) { console.warn('Writing model unavailable:', e); return { writes: false }; }
  return { writes: true };
}

const jobs = {
  load,
  embed: async ({ texts }) => (await embedder(texts, { pooling: 'mean', normalize: true })).tolist(),
  async generate({ messages, tools, max }) {
    const { tokenizer } = writer;
    const prompt = tokenizer.apply_chat_template(messages, { tools, tokenize: false, add_generation_prompt: true });
    const [out] = await writer(prompt, { max_new_tokens: max, do_sample: false, repetition_penalty: 1.05, return_full_text: false, add_special_tokens: false });
    return out.generated_text;
  },
};

// One job at a time: a model can't run two generations at once.
let queue = Promise.resolve();
onmessage = ({ data }) => {
  queue = queue.then(async () => {
    try { postMessage({ type: 'done', id: data.id, result: await jobs[data.job](data) }); }
    catch (e) { postMessage({ type: 'error', id: data.id, message: String(e?.message || e) }); }
  });
};
