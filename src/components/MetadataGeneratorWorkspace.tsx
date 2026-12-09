"use client";

import React, { useEffect, useRef, useState } from "react";
import JSZip from "jszip";
import {
  AlertTriangle,
  Check,
  CloudUpload,
  Copy,
  Download,
  FileArchive,
  FileText,
  Film,
  FolderOpen,
  Image as ImageIcon,
  KeyRound,
  Layers,
  Loader2,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Wand2,
  X,
  Zap,
} from "lucide-react";

type Mode = "metadata" | "prompt";

interface PlatformDef {
  id: string;
  label: string;
  short: string;
  badgeColor: string;
}

const PLATFORMS: PlatformDef[] = [
  { id: "Adobe", label: "Adobe Stock", short: "A", badgeColor: "text-rose-400" },
  { id: "Shutter", label: "Shutterstock", short: "S", badgeColor: "text-red-400" },
  { id: "Freepik", label: "Freepik", short: "F", badgeColor: "text-sky-400" },
  { id: "Vecteezy", label: "Vecteezy", short: "V", badgeColor: "text-orange-400" },
  { id: "MiriCanvas", label: "MiriCanvas", short: "M", badgeColor: "text-cyan-400" },
  { id: "Canva", label: "Canva", short: "C", badgeColor: "text-teal-400" },
  { id: "123RF", label: "123RF", short: "123", badgeColor: "text-amber-400" },
  { id: "Deposit", label: "Depositphotos", short: "D", badgeColor: "text-blue-400" },
  { id: "Dreamstime", label: "Dreamstime", short: "Dr", badgeColor: "text-emerald-400" },
  { id: "iStock", label: "iStock", short: "iS", badgeColor: "text-indigo-400" },
  { id: "Getty", label: "Getty Images", short: "G", badgeColor: "text-purple-400" },
  { id: "Alamy", label: "Alamy", short: "Al", badgeColor: "text-fuchsia-400" },
  { id: "Pngtree", label: "Pngtree", short: "Pn", badgeColor: "text-green-400" },
  { id: "Pikbest", label: "Pikbest", short: "Pk", badgeColor: "text-yellow-400" },
  { id: "Pond5", label: "Pond5", short: "P5", badgeColor: "text-sky-300" },
  { id: "Envato", label: "Envato Elements", short: "En", badgeColor: "text-lime-400" },
  { id: "Bigstock", label: "Bigstock", short: "Bs", badgeColor: "text-blue-300" },
  { id: "General", label: "General", short: "G", badgeColor: "text-[#45c66d]" },
];

const CONTENT_TYPES = [
  "None (Auto)",
  "Photo",
  "Illustration",
  "Vector",
  "AI Generated",
  "Video",
];

const SPEED_OPTIONS = [
  { label: "1x (Normal)", concurrency: 1 },
  { label: "2x (Fast)", concurrency: 2 },
  { label: "3x (Turbo)", concurrency: 4 },
];

const OPENROUTER_MODELS = [
  { id: "google/gemini-2.0-flash-001", label: "Google: Gemini 2.0 Flash" },
  { id: "openai/gpt-4o-mini", label: "OpenAI: GPT-4o Mini (Vision)" },
  { id: "anthropic/claude-3.5-sonnet", label: "Anthropic: Claude 3.5 Sonnet" },
  { id: "meta-llama/llama-3.2-11b-vision-instruct:free", label: "Meta: Llama 3.2 11B Vision (Free)" },
];

interface MetadataResult {
  title: string;
  description: string;
  keywords: string[];
  category: string;
}

interface PromptResult {
  prompt: string;
  negativePrompt: string;
  styleTags: string[];
}

interface BatchFileItem {
  id: string;
  file: File;
  fileName: string;
  fileSizeLabel: string;
  categoryType: "image" | "vector" | "video" | "document";
  previewUrl: string | null;
  imageBase64: string | null;
  mimeTypeForAi: string;
  status: "pending" | "processing" | "done" | "failed";
  error?: string;
  provider?: string;
  metadata?: MetadataResult;
  promptData?: PromptResult;
}

const STORAGE_KEYS = {
  apiKeys: "compx_metadata_api_keys_v1",
  customPrompt: "compx_metadata_custom_prompt_v1",
  config: "compx_metadata_config_v1",
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function detectCategoryType(file: File): "image" | "vector" | "video" | "document" {
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  if (["mp4", "mov", "webm", "avi", "mkv"].includes(ext) || file.type.startsWith("video/")) {
    return "video";
  }
  if (["svg", "eps", "ai"].includes(ext) || file.type === "image/svg+xml") {
    return "vector";
  }
  if (["pdf"].includes(ext) || file.type === "application/pdf") {
    return "document";
  }
  return "image";
}

function resizeCanvasToJpegBase64(
  source: HTMLImageElement | HTMLVideoElement,
  srcWidth: number,
  srcHeight: number,
  maxDim = 1024
): { dataUrl: string; base64: string } {
  const scale = Math.min(1, maxDim / Math.max(srcWidth || 1, srcHeight || 1));
  const w = Math.max(1, Math.round(srcWidth * scale));
  const h = Math.max(1, Math.round(srcHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(source, 0, 0, w, h);
  }
  const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
  return {
    dataUrl,
    base64: dataUrl.split(",")[1] || "",
  };
}

async function prepareFilePreviewAndBase64(
  file: File,
  categoryType: "image" | "vector" | "video" | "document"
): Promise<{ previewUrl: string | null; imageBase64: string | null; mimeTypeForAi: string }> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "";

  // Raster image or SVG
  if (categoryType === "image" || ext === "svg") {
    return new Promise((resolve) => {
      const objectUrl = URL.createObjectURL(file);
      const img = new window.Image();
      img.onload = () => {
        try {
          const { dataUrl, base64 } = resizeCanvasToJpegBase64(
            img,
            img.naturalWidth || 800,
            img.naturalHeight || 800
          );
          URL.revokeObjectURL(objectUrl);
          resolve({ previewUrl: dataUrl, imageBase64: base64, mimeTypeForAi: "image/jpeg" });
        } catch {
          resolve({ previewUrl: objectUrl, imageBase64: null, mimeTypeForAi: file.type });
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve({ previewUrl: null, imageBase64: null, mimeTypeForAi: file.type });
      };
      img.src = objectUrl;
    });
  }

  // Video frame extraction
  if (categoryType === "video") {
    return new Promise((resolve) => {
      const videoUrl = URL.createObjectURL(file);
      const video = document.createElement("video");
      video.muted = true;
      video.playsInline = true;
      video.preload = "metadata";

      const cleanup = () => URL.revokeObjectURL(videoUrl);

      video.onloadeddata = () => {
        const targetTime = video.duration && video.duration > 1 ? Math.min(1.5, video.duration * 0.25) : 0;
        video.currentTime = targetTime;
      };

      video.onseeked = () => {
        try {
          const { dataUrl, base64 } = resizeCanvasToJpegBase64(
            video,
            video.videoWidth || 640,
            video.videoHeight || 360
          );
          cleanup();
          resolve({ previewUrl: dataUrl, imageBase64: base64, mimeTypeForAi: "image/jpeg" });
        } catch {
          cleanup();
          resolve({ previewUrl: null, imageBase64: null, mimeTypeForAi: file.type });
        }
      };

      video.onerror = () => {
        cleanup();
        resolve({ previewUrl: null, imageBase64: null, mimeTypeForAi: file.type });
      };

      video.src = videoUrl;
    });
  }

  return { previewUrl: null, imageBase64: null, mimeTypeForAi: file.type || "application/octet-stream" };
}

function escapeCsvCell(value: string): string {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes(";")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildPlatformCsv(items: BatchFileItem[], platform: string, mode: Mode): string {
  const doneItems = items.filter((i) => i.status === "done");

  if (mode === "prompt") {
    const header = "Filename,Prompt,Negative Prompt,Style Tags";
    const rows = doneItems.map((i) =>
      [
        escapeCsvCell(i.fileName),
        escapeCsvCell(i.promptData?.prompt || ""),
        escapeCsvCell(i.promptData?.negativePrompt || ""),
        escapeCsvCell((i.promptData?.styleTags || []).join(", ")),
      ].join(",")
    );
    return [header, ...rows].join("\n");
  }

  if (platform === "Adobe") {
    const header = "Filename,Title,Keywords,Category,Releases";
    const rows = doneItems.map((i) =>
      [
        escapeCsvCell(i.fileName),
        escapeCsvCell(i.metadata?.title || ""),
        escapeCsvCell((i.metadata?.keywords || []).join(", ")),
        escapeCsvCell(i.metadata?.category || ""),
        "",
      ].join(",")
    );
    return [header, ...rows].join("\n");
  }

  if (platform === "Shutter") {
    const header = "Filename,Description,Keywords,Categories,Editorial,Mature content,illustration";
    const rows = doneItems.map((i) =>
      [
        escapeCsvCell(i.fileName),
        escapeCsvCell(i.metadata?.description || i.metadata?.title || ""),
        escapeCsvCell((i.metadata?.keywords || []).join(", ")),
        escapeCsvCell(i.metadata?.category || ""),
        "no",
        "no",
        i.categoryType === "vector" ? "yes" : "no",
      ].join(",")
    );
    return [header, ...rows].join("\n");
  }

  if (platform === "Freepik") {
    const header = "File name;Title;Keywords;Prompt;Model";
    const rows = doneItems.map((i) =>
      [
        escapeCsvCell(i.fileName),
        escapeCsvCell(i.metadata?.title || ""),
        escapeCsvCell((i.metadata?.keywords || []).join(", ")),
        "",
        "",
      ].join(";")
    );
    return [header, ...rows].join("\n");
  }

  const header = "Filename,Title,Description,Keywords,Category";
  const rows = doneItems.map((i) =>
    [
      escapeCsvCell(i.fileName),
      escapeCsvCell(i.metadata?.title || ""),
      escapeCsvCell(i.metadata?.description || ""),
      escapeCsvCell((i.metadata?.keywords || []).join(", ")),
      escapeCsvCell(i.metadata?.category || ""),
    ].join(",")
  );
  return [header, ...rows].join("\n");
}

export function MetadataGeneratorWorkspace() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const stopRequestedRef = useRef(false);

  // Configuration state
  const [mode, setMode] = useState<Mode>("metadata");
  const [platform, setPlatform] = useState<string>("General");
  const [minTitleLength, setMinTitleLength] = useState<number>(70);
  const [maxTitleLength, setMaxTitleLength] = useState<number>(90);
  const [descriptionLength, setDescriptionLength] = useState<number>(160);
  const [keywordsCount, setKeywordsCount] = useState<number>(49);
  const [contentType, setContentType] = useState<string>("None (Auto)");
  const [processingSpeed, setProcessingSpeed] = useState<string>("2x (Fast)");
  const [customPrompt, setCustomPrompt] = useState<string>("");

  // API Keys state
  const [geminiKey, setGeminiKey] = useState<string>("");
  const [openRouterKey, setOpenRouterKey] = useState<string>("");
  const [openRouterModel, setOpenRouterModel] = useState<string>(OPENROUTER_MODELS[0].id);
  const [showKeyModal, setShowKeyModal] = useState<boolean>(false);
  const [draftGeminiKey, setDraftGeminiKey] = useState<string>("");
  const [draftOpenRouterKey, setDraftOpenRouterKey] = useState<string>("");
  const [draftOpenRouterModel, setDraftOpenRouterModel] = useState<string>(OPENROUTER_MODELS[0].id);

  // Batch items state
  const [items, setItems] = useState<BatchFileItem[]>([]);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Load saved keys & settings from localStorage
  useEffect(() => {
    try {
      const savedKeys = localStorage.getItem(STORAGE_KEYS.apiKeys);
      if (savedKeys) {
        const parsed = JSON.parse(savedKeys);
        if (parsed.geminiKey) setGeminiKey(parsed.geminiKey);
        if (parsed.openRouterKey) setOpenRouterKey(parsed.openRouterKey);
        if (parsed.openRouterModel) setOpenRouterModel(parsed.openRouterModel);
      }

      const savedPrompt = localStorage.getItem(STORAGE_KEYS.customPrompt);
      if (savedPrompt !== null) setCustomPrompt(savedPrompt);

      const savedCfg = localStorage.getItem(STORAGE_KEYS.config);
      if (savedCfg) {
        const cfg = JSON.parse(savedCfg);
        if (typeof cfg.minTitleLength === "number") setMinTitleLength(cfg.minTitleLength);
        if (typeof cfg.maxTitleLength === "number") setMaxTitleLength(cfg.maxTitleLength);
        if (typeof cfg.descriptionLength === "number") setDescriptionLength(cfg.descriptionLength);
        if (typeof cfg.keywordsCount === "number") setKeywordsCount(cfg.keywordsCount);
        if (typeof cfg.contentType === "string") setContentType(cfg.contentType);
        if (typeof cfg.processingSpeed === "string") setProcessingSpeed(cfg.processingSpeed);
        if (typeof cfg.platform === "string") setPlatform(cfg.platform);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Auto-save custom prompt
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.customPrompt, customPrompt);
    } catch {
      // Ignore
    }
  }, [customPrompt]);

  // Auto-save config sliders
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.config,
        JSON.stringify({
          minTitleLength,
          maxTitleLength,
          descriptionLength,
          keywordsCount,
          contentType,
          processingSpeed,
          platform,
        })
      );
    } catch {
      // Ignore
    }
  }, [minTitleLength, maxTitleLength, descriptionLength, keywordsCount, contentType, processingSpeed, platform]);

  const hasApiKey = Boolean(geminiKey.trim() || openRouterKey.trim());

  const openKeysModal = () => {
    setDraftGeminiKey(geminiKey);
    setDraftOpenRouterKey(openRouterKey);
    setDraftOpenRouterModel(openRouterModel);
    setShowKeyModal(true);
  };

  const saveApiKeys = () => {
    const g = draftGeminiKey.trim();
    const o = draftOpenRouterKey.trim();
    setGeminiKey(g);
    setOpenRouterKey(o);
    setOpenRouterModel(draftOpenRouterModel);
    try {
      localStorage.setItem(
        STORAGE_KEYS.apiKeys,
        JSON.stringify({
          geminiKey: g,
          openRouterKey: o,
          openRouterModel: draftOpenRouterModel,
        })
      );
    } catch {
      // Ignore
    }
    setShowKeyModal(false);
  };

  async function handleFilesAdded(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);

    const prepared = await Promise.all(
      files.map(async (file) => {
        const categoryType = detectCategoryType(file);
        const { previewUrl, imageBase64, mimeTypeForAi } = await prepareFilePreviewAndBase64(
          file,
          categoryType
        );
        return {
          id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 9)}`,
          file,
          fileName: file.name,
          fileSizeLabel: formatFileSize(file.size),
          categoryType,
          previewUrl,
          imageBase64,
          mimeTypeForAi,
          status: "pending" as const,
        };
      })
    );

    setItems((prev) => [...prev, ...prepared]);
  }

  async function processSingleItem(item: BatchFileItem) {
    setItems((prev) =>
      prev.map((x) => (x.id === item.id ? { ...x, status: "processing", error: undefined } : x))
    );

    try {
      const res = await fetch("/api/metadata/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: item.fileName,
          mimeType: item.mimeTypeForAi,
          imageBase64: item.imageBase64 || undefined,
          platform,
          mode,
          config: {
            minTitleLength,
            maxTitleLength,
            descriptionLength,
            keywordsCount,
            contentType,
            customPrompt,
          },
          apiKeys: {
            geminiKey: geminiKey.trim() || undefined,
            openRouterKey: openRouterKey.trim() || undefined,
            openRouterModel,
          },
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error || "Generation failed");
      }

      setItems((prev) =>
        prev.map((x) =>
          x.id === item.id
            ? {
                ...x,
                status: "done",
                provider: json.provider,
                metadata: mode === "metadata" ? json.data : x.metadata,
                promptData: mode === "prompt" ? json.data : x.promptData,
              }
            : x
        )
      );
    } catch (err: any) {
      setItems((prev) =>
        prev.map((x) =>
          x.id === item.id
            ? { ...x, status: "failed", error: err?.message || "Failed to generate" }
            : x
        )
      );
    }
  }

  async function handleGenerateBatch() {
    if (!hasApiKey) {
      openKeysModal();
      return;
    }

    const targets = items.filter((i) => i.status === "pending" || i.status === "failed");
    if (targets.length === 0) return;

    stopRequestedRef.current = false;
    setIsGenerating(true);

    const speedObj = SPEED_OPTIONS.find((s) => s.label === processingSpeed) || SPEED_OPTIONS[1];
    const concurrency = speedObj.concurrency;

    let cursor = 0;
    const workers = Array.from({ length: Math.min(concurrency, targets.length) }, async () => {
      while (cursor < targets.length && !stopRequestedRef.current) {
        const nextIndex = cursor++;
        const item = targets[nextIndex];
        if (item) {
          await processSingleItem(item);
        }
      }
    });

    await Promise.all(workers);
    setIsGenerating(false);
  }

  function handleStopBatch() {
    stopRequestedRef.current = true;
    setIsGenerating(false);
  }

  function handleDownloadCsv() {
    const doneCount = items.filter((i) => i.status === "done").length;
    if (doneCount === 0) return;

    const csv = buildPlatformCsv(items, platform, mode);
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `compx-${platform.toLowerCase()}-${mode}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleExportZip() {
    const doneItems = items.filter((i) => i.status === "done");
    if (doneItems.length === 0) return;

    const zip = new JSZip();
    const csv = buildPlatformCsv(items, platform, mode);
    zip.file(`${platform.toLowerCase()}-${mode}.csv`, "\uFEFF" + csv);

    const txtFolder = zip.folder("seo-text-files");
    doneItems.forEach((item) => {
      const baseName = item.fileName.replace(/\.[^/.]+$/, "");
      if (mode === "metadata" && item.metadata) {
        const content = [
          `File: ${item.fileName}`,
          `Platform: ${platform}`,
          `Category: ${item.metadata.category}`,
          ``,
          `Title (${item.metadata.title.length} chars):`,
          item.metadata.title,
          ``,
          `Description (${item.metadata.description.length} chars):`,
          item.metadata.description,
          ``,
          `Keywords (${item.metadata.keywords.length}):`,
          item.metadata.keywords.join(", "),
        ].join("\n");
        txtFolder?.file(`${baseName}.txt`, content);
      } else if (mode === "prompt" && item.promptData) {
        const content = [
          `File: ${item.fileName}`,
          ``,
          `AI Prompt:`,
          item.promptData.prompt,
          ``,
          `Negative Prompt:`,
          item.promptData.negativePrompt,
          ``,
          `Style Tags:`,
          item.promptData.styleTags.join(", "),
        ].join("\n");
        txtFolder?.file(`${baseName}-prompt.txt`, content);
      }
    });

    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `compx-seo-bundle-${platform.toLowerCase()}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function copyText(key: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(key);
    setTimeout(() => setCopiedId((prev) => (prev === key ? null : prev)), 1500);
  }

  const totalCount = items.length;
  const doneCount = items.filter((i) => i.status === "done").length;
  const failedCount = items.filter((i) => i.status === "failed").length;
  const pendingCount = items.filter((i) => i.status === "pending" || i.status === "processing").length;

  return (
    <div className="min-h-screen bg-[#06090b] text-white">
      <div className="mx-auto flex max-w-[1460px] flex-col gap-6 px-4 py-6 lg:flex-row lg:px-6">
        {/* ── LEFT CONFIGURATION SIDEBAR ── */}
        <aside className="w-full shrink-0 rounded-2xl border border-white/10 bg-[#0b1015] p-5 lg:w-[300px] lg:self-start">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8c97a8]">
              Configuration
            </span>
            <SlidersHorizontal className="h-4 w-4 text-[#8c97a8]" />
          </div>

          {/* Add API Keys Button */}
          <button
            type="button"
            onClick={openKeysModal}
            className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
              hasApiKey
                ? "border border-[#45c66d]/40 bg-[#45c66d]/15 text-[#45c66d] hover:bg-[#45c66d]/25"
                : "bg-gradient-to-r from-[#0ea5e9] to-[#2563eb] text-white shadow-lg shadow-sky-500/20 hover:brightness-110"
            }`}
          >
            <KeyRound className="h-4 w-4" />
            <span>{hasApiKey ? "API Keys Connected ✓" : "Add API Keys"}</span>
          </button>

          {/* Mode Toggle: METADATA | PROMPT */}
          <div className="mt-4 grid grid-cols-2 rounded-xl border border-white/10 bg-[#070a0e] p-1">
            <button
              type="button"
              onClick={() => setMode("metadata")}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold tracking-wide transition-all ${
                mode === "metadata"
                  ? "bg-gradient-to-r from-[#0ea5e9] to-[#2563eb] text-white shadow"
                  : "text-[#8c97a8] hover:text-white"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>METADATA</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("prompt")}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold tracking-wide transition-all ${
                mode === "prompt"
                  ? "bg-gradient-to-r from-[#0ea5e9] to-[#2563eb] text-white shadow"
                  : "text-[#8c97a8] hover:text-white"
              }`}
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>PROMPT</span>
            </button>
          </div>

          {/* Sliders (Metadata Mode) */}
          {mode === "metadata" && (
            <div className="mt-5 space-y-4">
              {/* Min Title Length */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#cbd5e1]">Min Title Length</span>
                  <span className="rounded bg-white/5 px-2 py-0.5 font-mono font-bold text-sky-400">
                    {minTitleLength}
                  </span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={150}
                  value={minTitleLength}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setMinTitleLength(v);
                    if (v > maxTitleLength) setMaxTitleLength(v);
                  }}
                  className="h-1.5 w-full cursor-pointer accent-sky-400"
                />
              </div>

              {/* Max Title Length */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#cbd5e1]">Max Title Length</span>
                  <span className="rounded bg-white/5 px-2 py-0.5 font-mono font-bold text-sky-400">
                    {maxTitleLength}
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={200}
                  value={maxTitleLength}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setMaxTitleLength(v);
                    if (v < minTitleLength) setMinTitleLength(v);
                  }}
                  className="h-1.5 w-full cursor-pointer accent-sky-400"
                />
              </div>

              {/* Description Length */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#cbd5e1]">Description Length</span>
                  <span className="rounded bg-white/5 px-2 py-0.5 font-mono font-bold text-sky-400">
                    {descriptionLength}
                  </span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={500}
                  step={5}
                  value={descriptionLength}
                  onChange={(e) => setDescriptionLength(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer accent-sky-400"
                />
              </div>

              {/* Keywords Count */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#cbd5e1]">Keywords Count</span>
                  <span className="rounded bg-white/5 px-2 py-0.5 font-mono font-bold text-sky-400">
                    {keywordsCount}
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={50}
                  value={keywordsCount}
                  onChange={(e) => setKeywordsCount(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer accent-sky-400"
                />
              </div>
            </div>
          )}

          {/* Content Type */}
          <div className="mt-5">
            <label className="mb-1.5 block text-xs font-semibold text-[#cbd5e1]">
              Content Type
            </label>
            <select
              value={contentType}
              onChange={(e) => setContentType(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#070a0e] px-3 py-2.5 text-xs font-semibold text-white outline-none focus:border-sky-400"
            >
              {CONTENT_TYPES.map((ct) => (
                <option key={ct} value={ct}>
                  {ct}
                </option>
              ))}
            </select>
          </div>

          {/* Processing Speed */}
          <div className="mt-4">
            <label className="mb-1.5 block text-xs font-semibold text-[#cbd5e1]">
              Processing Speed
            </label>
            <div className="relative">
              <select
                value={processingSpeed}
                onChange={(e) => setProcessingSpeed(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#070a0e] px-3 py-2.5 text-xs font-semibold text-white outline-none focus:border-sky-400"
              >
                {SPEED_OPTIONS.map((sp) => (
                  <option key={sp.label} value={sp.label}>
                    {sp.label}
                  </option>
                ))}
              </select>
              <Zap className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-amber-400" />
            </div>
          </div>

          {/* Custom System Prompt */}
          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-[#cbd5e1]">
                Custom System Prompt
              </label>
              <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-[#8c97a8]">
                Auto-Saved
              </span>
            </div>
            <textarea
              rows={3}
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="E.g., Write in Spanish, focus on colors..."
              className="w-full resize-none rounded-xl border border-white/10 bg-[#070a0e] p-3 text-xs text-white placeholder-[#5f6b7a] outline-none focus:border-sky-400"
            />
          </div>
        </aside>

        {/* ── MAIN WORKSPACE ── */}
        <main className="min-w-0 flex-1 space-y-5">
          {/* API Key Banner */}
          {!hasApiKey && (
            <button
              type="button"
              onClick={openKeysModal}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/25 bg-[#0d141d] px-4 py-2.5 text-xs font-bold text-amber-200 transition-colors hover:border-amber-400/50 hover:bg-[#121c28]"
            >
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              <span>Please add Gemini API &amp; OpenRouter API key</span>
            </button>
          )}

          {/* Heading */}
          <div>
            <h1 className="text-xl font-black tracking-tight text-white sm:text-2xl">
              Free AI Metadata Generator for Adobe Stock &amp; Microstock
            </h1>
            <p className="mt-1 text-xs text-[#8c97a8]">
              Batch-generate SEO titles, descriptions, keywords, and AI prompts for 18+ stock marketplaces with CSV &amp; ZIP export.
            </p>
          </div>

          {/* Upload Workspace Card */}
          <div className="rounded-2xl border border-white/10 bg-[#0b1015] p-5 shadow-2xl">
            {/* Header & Platform Selector Grid */}
            <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
              <div className="flex items-center gap-2 pt-1">
                <CloudUpload className="h-5 w-5 text-sky-400" />
                <h2 className="text-sm font-extrabold text-white">Upload Workspace</h2>
              </div>

              <div className="flex flex-wrap gap-1.5 xl:max-w-[78%]">
                {PLATFORMS.map((p) => {
                  const active = platform === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPlatform(p.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-all ${
                        active
                          ? "border-[#45c66d] bg-[#45c66d]/15 text-white shadow-[0_0_12px_rgba(69,198,109,0.2)]"
                          : "border-white/10 bg-[#070a0e] text-[#94a3b8] hover:border-white/25 hover:text-white"
                      }`}
                    >
                      <span className={`font-black ${p.badgeColor}`}>{p.short}</span>
                      <span>{p.id}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Drag & Drop Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFilesAdded(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`mt-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-all ${
                isDragging
                  ? "border-sky-400 bg-sky-500/10"
                  : "border-white/15 bg-[#070b10]/80 hover:border-sky-400/50 hover:bg-[#091018]"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*,video/*,.svg,.eps,.ai,.pdf"
                className="hidden"
                onChange={(e) => {
                  handleFilesAdded(e.target.files);
                  e.target.value = "";
                }}
              />

              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-sky-500/15 text-sky-400 ring-1 ring-sky-400/30">
                <CloudUpload className="h-7 w-7" />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 text-amber-300">
                  <ImageIcon className="h-3.5 w-3.5" /> Images
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 text-purple-300">
                  <Sparkles className="h-3.5 w-3.5" /> Vectors
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 text-sky-300">
                  <Film className="h-3.5 w-3.5" /> Videos
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 text-rose-300">
                  <FileText className="h-3.5 w-3.5" /> Documents
                </span>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0ea5e9] to-[#2563eb] px-6 py-2.5 text-sm font-extrabold text-white shadow-lg shadow-sky-500/20 transition-transform hover:scale-[1.02]"
              >
                <FolderOpen className="h-4 w-4" />
                <span>Browse &amp; Upload Files</span>
              </button>

              <p className="mt-3 text-xs text-[#8c97a8]">Drag files here or tap to browse</p>
              <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-[#64748b]">
                <Check className="h-3.5 w-3.5 text-sky-400" />
                <span>Supported: JPG, PNG, GIF, MP4, MOV, SVG, EPS, AI, PDF</span>
              </p>
            </div>

            {/* Bottom Action Bar */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <span className="text-[#94a3b8]">
                  Files: <b className="text-white">{totalCount}</b>
                </span>
                <span className="text-white/20">|</span>
                <span className="text-[#45c66d]">
                  Done: <b>{doneCount}</b>
                </span>
                <span className="text-white/20">|</span>
                <span className="text-rose-400">
                  Failed: <b>{failedCount}</b>
                </span>
                <span className="text-white/20">|</span>
                <span className="text-sky-400">
                  Pending: <b>{pendingCount}</b>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={items.length === 0 || isGenerating}
                  onClick={() => setItems([])}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-bold text-[#cbd5e1] transition hover:bg-white/10 disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear</span>
                </button>

                {isGenerating ? (
                  <button
                    type="button"
                    onClick={handleStopBatch}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-rose-500"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                    <span>Stop Batch</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={pendingCount + failedCount === 0}
                    onClick={handleGenerateBatch}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0ea5e9] to-[#2563eb] px-4 py-2 text-xs font-extrabold text-white shadow-lg shadow-sky-500/20 transition hover:brightness-110 disabled:opacity-40"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>Generate Batch</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={doneCount === 0}
                  onClick={handleDownloadCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#113d27] px-4 py-2 text-xs font-extrabold text-[#45c66d] border border-[#45c66d]/30 transition hover:bg-[#165033] disabled:opacity-40"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download CSV</span>
                </button>

                <button
                  type="button"
                  disabled={doneCount === 0}
                  onClick={handleExportZip}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#271b48] px-4 py-2 text-xs font-extrabold text-purple-300 border border-purple-500/30 transition hover:bg-[#352463] disabled:opacity-40"
                >
                  <FileArchive className="h-3.5 w-3.5" />
                  <span>Export SEO Files (.ZIP)</span>
                </button>
              </div>
            </div>
          </div>

          {/* ── RESULTS LIST ── */}
          {items.length > 0 && (
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-white/10 bg-[#0b1015] p-4 sm:p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row">
                    {/* Thumbnail */}
                    <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#06090c] sm:w-36">
                      {item.previewUrl ? (
                        <img
                          src={item.previewUrl}
                          alt={item.fileName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center text-xs font-bold uppercase text-[#64748b]">
                          <FileText className="mb-1 h-7 w-7 text-sky-400" />
                          <span>{item.fileName.split(".").pop()}</span>
                        </div>
                      )}
                      {item.categoryType === "video" && (
                        <span className="absolute bottom-1.5 left-1.5 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                          VIDEO
                        </span>
                      )}
                    </div>

                    {/* Details */}
                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-extrabold text-white">
                            {item.fileName}
                          </h3>
                          <p className="text-[11px] text-[#8c97a8]">
                            {item.fileSizeLabel} · Platform: {platform}
                            {item.provider ? ` · via ${item.provider}` : ""}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                              item.status === "done"
                                ? "bg-[#45c66d]/15 text-[#45c66d] border border-[#45c66d]/30"
                                : item.status === "processing"
                                  ? "bg-sky-500/15 text-sky-300 border border-sky-400/30"
                                  : item.status === "failed"
                                    ? "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                                    : "bg-white/5 text-[#94a3b8] border border-white/10"
                            }`}
                          >
                            {item.status === "processing" ? (
                              <span className="inline-flex items-center gap-1">
                                <Loader2 className="h-3 w-3 animate-spin" /> Generating
                              </span>
                            ) : (
                              item.status
                            )}
                          </span>

                          <button
                            type="button"
                            disabled={item.status === "processing"}
                            onClick={() => {
                              if (!hasApiKey) {
                                openKeysModal();
                                return;
                              }
                              processSingleItem(item);
                            }}
                            title="Regenerate"
                            className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-[#cbd5e1] hover:bg-white/10 hover:text-white disabled:opacity-40"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={item.status === "processing"}
                            onClick={() =>
                              setItems((prev) => prev.filter((x) => x.id !== item.id))
                            }
                            title="Remove"
                            className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-rose-400 hover:bg-rose-500/20 disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {item.status === "failed" && item.error && (
                        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-300">
                          {item.error}
                        </div>
                      )}

                      {/* METADATA RESULT */}
                      {item.status === "done" && mode === "metadata" && item.metadata && (
                        <div className="space-y-3 pt-1">
                          {/* Title */}
                          <div>
                            <div className="mb-1 flex items-center justify-between text-[11px]">
                              <span className="font-bold text-[#94a3b8]">
                                Title ({item.metadata.title.length} chars)
                              </span>
                              <button
                                type="button"
                                onClick={() => copyText(`${item.id}-title`, item.metadata!.title)}
                                className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300"
                              >
                                {copiedId === `${item.id}-title` ? (
                                  <>
                                    <Check className="h-3 w-3" /> Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" /> Copy
                                  </>
                                )}
                              </button>
                            </div>
                            <input
                              type="text"
                              value={item.metadata.title}
                              onChange={(e) => {
                                const val = e.target.value;
                                setItems((prev) =>
                                  prev.map((x) =>
                                    x.id === item.id && x.metadata
                                      ? { ...x, metadata: { ...x.metadata, title: val } }
                                      : x
                                  )
                                );
                              }}
                              className="w-full rounded-lg border border-white/10 bg-[#070a0e] px-3 py-2 text-xs font-semibold text-white outline-none focus:border-sky-400"
                            />
                          </div>

                          {/* Description */}
                          <div>
                            <div className="mb-1 flex items-center justify-between text-[11px]">
                              <span className="font-bold text-[#94a3b8]">
                                Description ({item.metadata.description.length} chars) · Category:{" "}
                                <b className="text-[#45c66d]">{item.metadata.category}</b>
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  copyText(`${item.id}-desc`, item.metadata!.description)
                                }
                                className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300"
                              >
                                {copiedId === `${item.id}-desc` ? (
                                  <>
                                    <Check className="h-3 w-3" /> Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" /> Copy
                                  </>
                                )}
                              </button>
                            </div>
                            <textarea
                              rows={2}
                              value={item.metadata.description}
                              onChange={(e) => {
                                const val = e.target.value;
                                setItems((prev) =>
                                  prev.map((x) =>
                                    x.id === item.id && x.metadata
                                      ? { ...x, metadata: { ...x.metadata, description: val } }
                                      : x
                                  )
                                );
                              }}
                              className="w-full resize-none rounded-lg border border-white/10 bg-[#070a0e] px-3 py-2 text-xs text-[#e2e8f0] outline-none focus:border-sky-400"
                            />
                          </div>

                          {/* Keywords */}
                          <div>
                            <div className="mb-1.5 flex items-center justify-between text-[11px]">
                              <span className="font-bold text-[#94a3b8]">
                                Keywords ({item.metadata.keywords.length})
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  copyText(
                                    `${item.id}-kw`,
                                    item.metadata!.keywords.join(", ")
                                  )
                                }
                                className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300"
                              >
                                {copiedId === `${item.id}-kw` ? (
                                  <>
                                    <Check className="h-3 w-3" /> Copied All
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" /> Copy Keywords
                                  </>
                                )}
                              </button>
                            </div>
                            <div className="flex flex-wrap gap-1.5 rounded-lg border border-white/10 bg-[#070a0e] p-2.5">
                              {item.metadata.keywords.map((kw, idx) => (
                                <span
                                  key={`${kw}-${idx}`}
                                  className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-[#cbd5e1]"
                                >
                                  <span>{kw}</span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setItems((prev) =>
                                        prev.map((x) =>
                                          x.id === item.id && x.metadata
                                            ? {
                                                ...x,
                                                metadata: {
                                                  ...x.metadata,
                                                  keywords: x.metadata.keywords.filter(
                                                    (_, kIdx) => kIdx !== idx
                                                  ),
                                                },
                                              }
                                            : x
                                        )
                                      );
                                    }}
                                    className="text-[#64748b] hover:text-rose-400"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* PROMPT RESULT */}
                      {item.status === "done" && mode === "prompt" && item.promptData && (
                        <div className="space-y-2.5 pt-1">
                          <div>
                            <div className="mb-1 flex items-center justify-between text-[11px]">
                              <span className="font-bold text-[#94a3b8]">AI Generation Prompt</span>
                              <button
                                type="button"
                                onClick={() => copyText(`${item.id}-p`, item.promptData!.prompt)}
                                className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300"
                              >
                                {copiedId === `${item.id}-p` ? (
                                  <>
                                    <Check className="h-3 w-3" /> Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" /> Copy Prompt
                                  </>
                                )}
                              </button>
                            </div>
                            <textarea
                              rows={3}
                              value={item.promptData.prompt}
                              onChange={(e) => {
                                const val = e.target.value;
                                setItems((prev) =>
                                  prev.map((x) =>
                                    x.id === item.id && x.promptData
                                      ? { ...x, promptData: { ...x.promptData, prompt: val } }
                                      : x
                                  )
                                );
                              }}
                              className="w-full resize-none rounded-lg border border-white/10 bg-[#070a0e] px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
                            />
                          </div>
                          {item.promptData.negativePrompt && (
                            <p className="text-[11px] text-[#94a3b8]">
                              <b>Negative Prompt:</b> {item.promptData.negativePrompt}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* ── API KEYS MODAL ── */}
      {showKeyModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setShowKeyModal(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0b1015] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-white/10 pb-4">
              <div>
                <h2 className="text-lg font-black text-white">Configure AI API Keys</h2>
                <p className="mt-1 text-xs text-[#8c97a8]">
                  Keys are saved locally in your browser&apos;s storage for free, unlimited batch generation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className="rounded-lg p-1.5 text-[#8c97a8] hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-bold text-[#cbd5e1]">
                    Google Gemini API Key (Recommended)
                  </label>
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-semibold text-sky-400 hover:underline"
                  >
                    Get Free Key ↗
                  </a>
                </div>
                <input
                  type="password"
                  value={draftGeminiKey}
                  onChange={(e) => setDraftGeminiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full rounded-xl border border-white/10 bg-[#070a0e] px-3.5 py-2.5 text-xs text-white outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-bold text-[#cbd5e1]">
                    OpenRouter API Key (Optional / Fallback)
                  </label>
                  <a
                    href="https://openrouter.ai/keys"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-semibold text-sky-400 hover:underline"
                  >
                    Get Key ↗
                  </a>
                </div>
                <input
                  type="password"
                  value={draftOpenRouterKey}
                  onChange={(e) => setDraftOpenRouterKey(e.target.value)}
                  placeholder="sk-or-v1-..."
                  className="w-full rounded-xl border border-white/10 bg-[#070a0e] px-3.5 py-2.5 text-xs text-white outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#cbd5e1]">
                  OpenRouter Vision Model
                </label>
                <select
                  value={draftOpenRouterModel}
                  onChange={(e) => setDraftOpenRouterModel(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#070a0e] px-3.5 py-2.5 text-xs text-white outline-none focus:border-sky-400"
                >
                  {OPENROUTER_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs font-bold text-[#cbd5e1] hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveApiKeys}
                className="rounded-xl bg-gradient-to-r from-[#0ea5e9] to-[#2563eb] px-5 py-2 text-xs font-extrabold text-white shadow-lg shadow-sky-500/20 hover:brightness-110"
              >
                Save API Keys
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
