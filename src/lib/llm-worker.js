import {
  AutoModelForCausalLM,
  AutoTokenizer,
  env,
  TextStreamer,
} from "@huggingface/transformers";

// Always download from Hugging Face Hub and cache locally in browser Cache API / IndexedDB
env.allowLocalModels = false;
env.useBrowserCache = true;

let tokenizer = null;
let model = null;
let loadedModelId = null;
let activeDevice = "wasm";
let activeDtype = "q8";
let abortRequested = false;

async function detectDeviceAndDtype(modelId) {
  let hasWebGpu = false;
  let hasF16 = false;
  try {
    if (typeof navigator !== "undefined" && navigator.gpu) {
      const adapter = await navigator.gpu.requestAdapter();
      if (adapter) {
        hasWebGpu = true;
        hasF16 = adapter.features?.has?.("shader-f16") ?? false;
      }
    }
  } catch {
    hasWebGpu = false;
    hasF16 = false;
  }

  if (hasWebGpu) {
    return {
      device: "webgpu",
      dtype: hasF16 ? "q4f16" : "q4",
    };
  }

  // CPU/WASM fallback: Qwen2.5-0.5B uses compact single-file q8 (~488 MB);
  // 1.5B models use q4 on CPU to stay within browser memory limits.
  const isSmall = /0\.5B/i.test(modelId);
  return {
    device: "wasm",
    dtype: isSmall ? "q8" : "q4",
  };
}

function sendProgress(payload) {
  self.postMessage({ type: "progress", ...payload });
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

  // Dispose previous model before loading a different one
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
    // Graceful WebGPU -> WASM fallback if GPU driver rejects shaders or runs out of VRAM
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

async function handleGenerate({ id, messages, maxNewTokens = 512, temperature = 0.65 }) {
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
    const streamer = new TextStreamer(tokenizer, {
      skip_prompt: true,
      skip_special_tokens: true,
      callback_function: (text) => {
        if (abortRequested) return;
        fullText += text;
        self.postMessage({ type: "delta", id, text, fullText });
      },
    });

    await model.generate({
      ...inputs,
      max_new_tokens: maxNewTokens,
      do_sample: temperature > 0,
      temperature: Math.max(0.05, Math.min(1.2, temperature)),
      top_p: 0.9,
      repetition_penalty: 1.08,
      streamer,
    });

    self.postMessage({ type: "done", id, text: fullText.trim(), aborted: abortRequested });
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
