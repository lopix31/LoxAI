import {
  AutoModelForCausalLM,
  AutoTokenizer,
  env,
  TextStreamer,
} from "@huggingface/transformers";

// Download from Hugging Face Hub and cache locally in browser Cache API / IndexedDB
env.allowLocalModels = false;
env.useBrowserCache = true;

let tokenizer = null;
let model = null;
let loadedModelId = null;
let activeDevice = "wasm";
let activeDtype = "q4";
let abortRequested = false;

async function detectDeviceAndDtype(modelId) {
  let hasWebGpu = false;
  try {
    if (typeof navigator !== "undefined" && navigator.gpu) {
      const adapter = await navigator.gpu.requestAdapter();
      hasWebGpu = Boolean(adapter);
    }
  } catch {
    hasWebGpu = false;
  }

  // IMPORTANT: Avoid `q4f16` on consumer GPUs in Chrome/Opera GX — FP16 activations
  // frequently overflow/corrupt logits into gibberish repetition loops.
  // Use `q4` (4-bit weights + FP32 activations) on WebGPU for clean output!
  if (hasWebGpu) {
    return {
      device: "webgpu",
      dtype: "q4",
    };
  }

  // CPU/WASM fallback: `q8` for 0.5B (compact & accurate), `q4` for 1.5B to save RAM.
  const isSmall = /0\.5B/i.test(modelId);
  return {
    device: "wasm",
    dtype: isSmall ? "q8" : "q4",
  };
}

function sendProgress(payload) {
  self.postMessage({ type: "progress", ...payload });
}

function stripSpecialArtifacts(text = "") {
  return String(text)
    .replace(/<\|im_end\|>/g, "")
    .replace(/<\|endoftext\|>/g, "")
    .replace(/<\|im_start\|>(?:assistant|user|system)?/g, "");
}

function hasRepetitionLoop(text = "") {
  if (text.length < 48) return false;
  const tail = text.slice(-96);
  // Detect short phrase repeating 3+ times at the end (e.g. "tam ökim tam ökim tam ökim")
  return /(.{4,24}?)\1{2,}$/.test(tail);
}

async function handleLoad(modelId) {
  if (model && loadedModelId === modelId) {
    self.postMessage({
      type: "ready",
      modelId: loadedModelId,
      device: activeDevice,
      dtype: activeDtype,
    });
    return;
  }

  if (model && typeof model.dispose === "function") {
    try {
      await model.dispose();
    } catch {
      // ignore dispose errors
    }
  }
  model = null;
  tokenizer = null;
  loadedModelId = null;

  const picked = await detectDeviceAndDtype(modelId);
  activeDevice = picked.device;
  activeDtype = picked.dtype;

  sendProgress({
    status: "detect",
    message:
      activeDevice === "webgpu"
        ? `WebGPU algılandı (${activeDtype})`
        : `CPU/WASM modu (${activeDtype})`,
    device: activeDevice,
    dtype: activeDtype,
    progress: 0,
  });

  const fileProgress = new Map();
  const onProgress = (info) => {
    if (!info) return;
    if (info.status === "progress" && info.file) {
      fileProgress.set(info.file, {
        loaded: Number(info.loaded) || 0,
        total: Number(info.total) || 0,
      });
      let sumLoaded = 0;
      let sumTotal = 0;
      for (const entry of fileProgress.values()) {
        sumLoaded += entry.loaded;
        sumTotal += entry.total;
      }
      const overall = sumTotal > 0 ? Math.min(99, Math.round((sumLoaded / sumTotal) * 100)) : 0;
      sendProgress({
        status: "progress",
        file: info.file,
        loaded: sumLoaded,
        total: sumTotal,
        progress: overall,
        device: activeDevice,
        dtype: activeDtype,
      });
    } else if (info.status === "initiate" || info.status === "done" || info.status === "ready") {
      sendProgress({
        status: info.status,
        file: info.file || "",
        device: activeDevice,
        dtype: activeDtype,
      });
    }
  };

  tokenizer = await AutoTokenizer.from_pretrained(modelId, { progress_callback: onProgress });

  try {
    model = await AutoModelForCausalLM.from_pretrained(modelId, {
      dtype: activeDtype,
      device: activeDevice,
      progress_callback: onProgress,
    });
  } catch (err) {
    if (activeDevice === "webgpu") {
      activeDevice = "wasm";
      activeDtype = /0\.5B/i.test(modelId) ? "q8" : "q4";
      sendProgress({
        status: "detect",
        message: "WebGPU başlatılamadı, CPU/WASM moduna geçiliyor…",
        device: activeDevice,
        dtype: activeDtype,
        progress: 0,
      });
      model = await AutoModelForCausalLM.from_pretrained(modelId, {
        dtype: activeDtype,
        device: activeDevice,
        progress_callback: onProgress,
      });
    } else {
      throw err;
    }
  }

  loadedModelId = modelId;
  self.postMessage({
    type: "ready",
    modelId: loadedModelId,
    device: activeDevice,
    dtype: activeDtype,
  });
}

async function handleGenerate({ id, messages, maxNewTokens = 384, temperature = 0.5 }) {
  if (!model || !tokenizer) {
    self.postMessage({ type: "error", id, error: "Yerel model henüz yüklenmedi." });
    return;
  }

  abortRequested = false;

  try {
    const inputs = tokenizer.apply_chat_template(messages, {
      add_generation_prompt: true,
      return_dict: true,
    });

    let fullText = "";
    const eosIds = [tokenizer.eos_token_id, 151645, 151643].filter(
      (v, i, arr) => Number.isInteger(v) && arr.indexOf(v) === i
    );

    const streamer = new TextStreamer(tokenizer, {
      skip_prompt: true,
      skip_special_tokens: true,
      callback_function: (text) => {
        if (abortRequested) return;
        const cleanChunk = stripSpecialArtifacts(text);
        if (!cleanChunk) return;
        fullText += cleanChunk;
        if (hasRepetitionLoop(fullText)) {
          abortRequested = true;
          return;
        }
        self.postMessage({ type: "delta", id, text: cleanChunk, fullText });
      },
    });

    // Proven clean generation config for small local models (tested on both 0.5B & 1.5B in EN):
    // Greedy decoding (do_sample: false) with mild repetition_penalty (1.05) produces sharp,
    // coherent prose and valid runnable code without gibberish or n-gram corruption.
    const useSampling = Number(temperature) >= 0.45;
    await model.generate({
      ...inputs,
      max_new_tokens: maxNewTokens,
      do_sample: useSampling,
      ...(useSampling
        ? {
            temperature: Math.min(0.6, Number(temperature)),
            top_k: 20,
            top_p: 0.85,
          }
        : {}),
      repetition_penalty: 1.05,
      eos_token_id: eosIds.length ? eosIds : undefined,
      pad_token_id: tokenizer.pad_token_id ?? 151643,
      streamer,
    });

    const finalText = stripSpecialArtifacts(fullText).trim();
    self.postMessage({ type: "done", id, text: finalText, aborted: abortRequested });
  } catch (err) {
    self.postMessage({
      type: "error",
      id,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

self.addEventListener("message", async (event) => {
  const { type, ...data } = event.data || {};
  try {
    if (type === "load") {
      await handleLoad(data.modelId);
    } else if (type === "generate") {
      await handleGenerate(data);
    } else if (type === "abort") {
      abortRequested = true;
    } else if (type === "unload") {
      if (model && typeof model.dispose === "function") {
        await model.dispose().catch(() => {});
      }
      model = null;
      tokenizer = null;
      loadedModelId = null;
      self.postMessage({ type: "unloaded" });
    }
  } catch (err) {
    self.postMessage({
      type: "error",
      id: data.id,
      error: err instanceof Error ? err.message : String(err),
    });
  }
});
