const MODEL_PREF_KEY = "loxai_local_model_id_v2";

export const LOCAL_MODELS = [
  {
    id: "onnx-community/Qwen2.5-1.5B-Instruct",
    key: "pro",
    label: "LoxAI v0.1",
    sizeLabel: "~1.7 GB",
    descTr: "Önerilen · Akıcı Türkçe ve mantık",
    descEn: "Recommended · Fluent Turkish & reasoning",
  },
  {
    id: "onnx-community/Qwen2.5-Coder-1.5B-Instruct",
    key: "coder",
    label: "LoxAI v0.1 Coder",
    sizeLabel: "~1.8 GB",
    descTr: "Kodlama ve algoritma odaklı",
    descEn: "Specialized for coding",
  },
  {
    id: "onnx-community/Qwen2.5-0.5B-Instruct",
    key: "lite",
    label: "LoxAI v0.1 Lite",
    sizeLabel: "~488 MB",
    descTr: "Çok hafif (Türkçe kalitesi daha düşük)",
    descEn: "Ultra light (lower Turkish quality)",
  },
];

export function getSavedLocalModelId() {
  if (typeof window === "undefined") return LOCAL_MODELS[0].id;
  const saved = window.localStorage.getItem(MODEL_PREF_KEY);
  return LOCAL_MODELS.some((m) => m.id === saved) ? saved : LOCAL_MODELS[0].id;
}

export function setSavedLocalModelId(modelId) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(MODEL_PREF_KEY, modelId);
  }
}

export function getLocalModelMeta(modelId) {
  return LOCAL_MODELS.find((m) => m.id === modelId) || LOCAL_MODELS[0];
}

let worker = null;
let loadPromise = null;
let reqSeq = 0;
const pendingGenerations = new Map();
const listeners = new Set();

let state = {
  status: "idle", // idle | loading | ready | generating | error
  modelId: getSavedLocalModelId(),
  device: null, // webgpu | wasm
  dtype: null,
  progress: 0,
  loadedBytes: 0,
  totalBytes: 0,
  message: "",
  error: "",
};

function updateState(patch) {
  state = { ...state, ...patch };
  for (const listener of listeners) {
    try {
      listener(state);
    } catch {
      // ignore subscriber errors
    }
  }
}

export function getLocalLlmState() {
  return state;
}

export function subscribeLocalLlm(listener) {
  listeners.add(listener);
  listener(state);
  return () => listeners.delete(listener);
}

function ensureWorker() {
  if (worker) return worker;
  worker = new Worker(new URL("./llm-worker.js", import.meta.url), { type: "module" });
  worker.addEventListener("message", (event) => {
    const msg = event.data || {};
    if (msg.type === "progress") {
      const next = {
        status: "loading",
        device: msg.device ?? state.device,
        dtype: msg.dtype ?? state.dtype,
      };
      if (typeof msg.progress === "number") next.progress = msg.progress;
      if (typeof msg.loaded === "number") next.loadedBytes = msg.loaded;
      if (typeof msg.total === "number") next.totalBytes = msg.total;
      if (msg.message) next.message = msg.message;
      else if (msg.file) next.message = msg.file.split("/").pop();
      updateState(next);
      return;
    }

    if (msg.type === "ready") {
      updateState({
        status: "ready",
        modelId: msg.modelId,
        device: msg.device,
        dtype: msg.dtype,
        progress: 100,
        message: "",
        error: "",
      });
      if (loadPromise) {
        const { resolve } = loadPromise;
        loadPromise = null;
        resolve({ modelId: msg.modelId, device: msg.device, dtype: msg.dtype });
      }
      return;
    }

    if (msg.type === "unloaded") {
      updateState({ status: "idle", progress: 0, message: "", loadedBytes: 0, totalBytes: 0 });
      return;
    }

    if (msg.type === "delta" && msg.id != null) {
      const entry = pendingGenerations.get(msg.id);
      entry?.onProgress?.(msg.fullText);
      return;
    }

    if (msg.type === "done" && msg.id != null) {
      const entry = pendingGenerations.get(msg.id);
      pendingGenerations.delete(msg.id);
      updateState({ status: "ready" });
      entry?.resolve(msg.text || "");
      return;
    }

    if (msg.type === "error") {
      if (msg.id != null && pendingGenerations.has(msg.id)) {
        const entry = pendingGenerations.get(msg.id);
        pendingGenerations.delete(msg.id);
        updateState({ status: "ready", error: msg.error || "Üretim hatası." });
        entry?.reject(new Error(msg.error || "Yerel model üretim hatası."));
      } else {
        updateState({ status: "error", error: msg.error || "Model yüklenemedi." });
        if (loadPromise) {
          const { reject } = loadPromise;
          loadPromise = null;
          reject(new Error(msg.error || "Model yüklenemedi."));
        }
      }
    }
  });

  worker.addEventListener("error", (err) => {
    const message = err?.message || "Yerel yapay zeka worker hatası.";
    updateState({ status: "error", error: message });
    if (loadPromise) {
      const { reject } = loadPromise;
      loadPromise = null;
      reject(new Error(message));
    }
    for (const [, entry] of pendingGenerations) {
      entry.reject(new Error(message));
    }
    pendingGenerations.clear();
  });

  return worker;
}

export function loadLocalModel(modelId = getSavedLocalModelId()) {
  if (typeof Worker === "undefined") {
    return Promise.reject(new Error("Bu tarayıcı Web Worker desteklemiyor."));
  }
  setSavedLocalModelId(modelId);
  if (state.status === "ready" && state.modelId === modelId) {
    return Promise.resolve({
      modelId: state.modelId,
      device: state.device,
      dtype: state.dtype,
    });
  }
  if (loadPromise && state.modelId === modelId) {
    return loadPromise.promise;
  }

  let resolveFn;
  let rejectFn;
  const promise = new Promise((resolve, reject) => {
    resolveFn = resolve;
    rejectFn = reject;
  });
  loadPromise = { promise, resolve: resolveFn, reject: rejectFn };

  updateState({
    status: "loading",
    modelId,
    progress: 0,
    loadedBytes: 0,
    totalBytes: 0,
    message: "Başlatılıyor…",
    error: "",
  });

  ensureWorker().postMessage({ type: "load", modelId });
  return promise;
}

export async function generateWithLocalLlm({
  modelId,
  messages,
  maxNewTokens = 512,
  temperature = 0.65,
  onProgress,
}) {
  const targetModel = modelId || getSavedLocalModelId();
  if (state.status !== "ready" || state.modelId !== targetModel) {
    await loadLocalModel(targetModel);
  }

  const id = ++reqSeq;
  updateState({ status: "generating", error: "" });

  return new Promise((resolve, reject) => {
    pendingGenerations.set(id, { resolve, reject, onProgress });
    ensureWorker().postMessage({
      type: "generate",
      id,
      messages,
      maxNewTokens,
      temperature,
    });
  });
}

export function stopLocalGeneration() {
  if (worker) {
    worker.postMessage({ type: "abort" });
  }
}

export function unloadLocalModel() {
  if (worker) {
    worker.postMessage({ type: "unload" });
  }
}
