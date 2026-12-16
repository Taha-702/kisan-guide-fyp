import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { UploadCloud, Camera } from "lucide-react";
import { ScanContext } from "./types";
import { ScanResult } from "./ScanResult";

interface Props {
  onScanComplete: (context: ScanContext) => void;
  onAskAI: (context: ScanContext) => void;
}

type ScanState = "idle" | "scanning" | "error" | "success";

const MAX_SOURCE_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_REQUEST_IMAGE_BYTES = 3.5 * 1024 * 1024;

async function prepareImageForUpload(file: File): Promise<File> {
  if (file.size <= MAX_REQUEST_IMAGE_BYTES) return file;

  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d");
  if (!context) {
    image.close();
    throw new Error("This browser could not prepare the image for upload.");
  }

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();

  const compressed = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => blob ? resolve(blob) : reject(new Error("Could not prepare this image for upload.")),
      "image/jpeg",
      0.78
    );
  });
  if (compressed.size > MAX_REQUEST_IMAGE_BYTES) {
    throw new Error("This image is still too large after compression. Choose a smaller crop photo.");
  }

  return new File([compressed], "crop-image.jpg", { type: "image/jpeg" });
}

export function ScanMode({ onScanComplete, onAskAI }: Props) {
  const [state, setState] = useState<ScanState>("idle");
  const [result, setResult] = useState<ScanContext | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (uploadedImage) URL.revokeObjectURL(uploadedImage);
    };
  }, [uploadedImage]);

  const analyzeFile = async (file?: File) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > MAX_SOURCE_IMAGE_BYTES) {
      setError("Choose a JPEG, PNG, or WebP image up to 10 MB.");
      setState("error");
      return;
    }

    const imagePreview = URL.createObjectURL(file);
    setUploadedImage(imagePreview);
    setError("");
    setState("scanning");
    try {
      const uploadFile = await prepareImageForUpload(file);
      const body = new FormData();
      body.append("image", uploadFile);
      const response = await fetch("/api/diagnose", { method: "POST", body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to analyze this image.");

      const scanResult: ScanContext = {
        id: crypto.randomUUID(),
        issue: typeof data.issue === "string" ? data.issue : null,
        confidence: typeof data.confidence === "number" ? data.confidence : null,
        predictions: Array.isArray(data.predictions) ? data.predictions : [],
        severity: data.severity === "mild" || data.severity === "moderate" || data.severity === "severe"
          ? data.severity
          : "unclear",
        medicine: typeof data.medicine === "string" ? data.medicine : null,
        source: data.source === "roboflow" || data.source === "demo" ? data.source : undefined,
        summary: typeof data.summary === "string" ? data.summary : null,
        imagePreview,
      };
      setResult(scanResult);
      setState("success");
      onScanComplete(scanResult);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to analyze this image.");
      setState("error");
    }
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = "";
    void analyzeFile(file);
  };

  if (state === "success" && result) {
    return <ScanResult context={result} onReset={() => { setResult(null); setUploadedImage(null); setState("idle"); }} onAskAI={() => onAskAI(result)} />;
  }

  return (
    <div className="flex flex-col h-full bg-[#f8faf8] px-5 py-6">

      {(state === "idle" || state === "error") && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="flex-1 flex flex-col"
        >
          <div className="mb-6 text-center">
            <h3 className="text-xl font-bold text-[#1B5E20] mb-2">Diagnose Crop Issues</h3>
            <p className="text-zinc-500 text-sm">Upload a crop image to get a model prediction. Results are not a confirmed diagnosis.</p>
          </div>
          {error && <p role="alert" className="mb-3 text-center text-sm text-red-700">{error}</p>}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            id="upload-input"
            className="hidden"
            onChange={onFileChange}
          />
          <div
            role="button"
            tabIndex={0}
            aria-label="Choose a crop image to analyze"
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              void analyzeFile(e.dataTransfer.files?.[0]);
            }}
            className={`group relative flex flex-1 cursor-pointer flex-col items-center justify-center gap-4 overflow-hidden rounded-3xl border-2 border-dashed bg-white/50 backdrop-blur-md transition-all duration-300 hover:border-[#4CAF50] hover:bg-green-50/50 hover:shadow-[0_0_30px_rgba(76,175,80,0.15)] ${isDragging ? "border-[#4CAF50] bg-green-50 shadow-[0_0_30px_rgba(76,175,80,0.2)]" : "border-green-300/60"}`}
          >
            {/* Hover Glow */}
            <div className="absolute inset-0 bg-[#4CAF50]/5 opacity-0 group-hover:opacity-100 transition-opacity" />

            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center group-hover:scale-110 transition-transform duration-300 text-[#1B5E20]">
              <UploadCloud className="w-8 h-8" />
            </div>

            <div className="text-center pb-2">
              <p className="mb-1 text-lg font-bold text-zinc-800">Drop an image or browse</p>
              <p className="text-xs font-medium text-zinc-400">JPEG, PNG, or WebP up to 10 MB</p>
            </div>

            <div className="flex items-center gap-2 text-xs font-bold text-zinc-400 uppercase tracking-wider w-full px-12" onClick={(e) => e.stopPropagation()}>
              <div className="h-px bg-zinc-200 flex-1" />
              <span>OR</span>
              <div className="h-px bg-zinc-200 flex-1" />
            </div>

            <label htmlFor="camera-input" onClick={(e) => e.stopPropagation()} className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-white border border-zinc-200 shadow-sm text-sm font-bold text-zinc-700 hover:border-green-200 hover:text-[#1B5E20] transition-colors cursor-pointer relative z-10">
              <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" id="camera-input" className="hidden" onChange={onFileChange} />
              <Camera className="w-4 h-4" />
              Capture Photo
            </label>
          </div>
        </motion.div>
      )}

      {state === "scanning" && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
          className="flex-1 flex flex-col items-center justify-center"
        >
          {/* Fake Image Container */}
          <div className="relative w-48 h-48 rounded-2xl overflow-hidden mb-8 shadow-2xl shadow-green-900/20 border border-white/40">
            {/* We use a mock blur transition to simulate sharpening */}
            <motion.div
              animate={{ filter: ["blur(8px)", "blur(0px)"] }}
              transition={{ duration: 2.5, ease: "easeOut" }}
              className="absolute inset-0"
              style={{
                backgroundImage: uploadedImage ? `url('${uploadedImage}')` : "none",
                backgroundSize: "cover",
                backgroundPosition: "center"
              }}
            />

            {/* Moving Scan Line */}
            <motion.div
              animate={{ top: ["-10%", "110%"] }}
              transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
              className="absolute left-0 right-0 h-1 bg-[#4CAF50] shadow-[0_0_20px_4px_#4CAF50] z-20 opacity-80"
            />

            <div className="absolute inset-0 bg-green-500/10 mix-blend-overlay z-10" />
          </div>

          <div className="w-full max-w-[200px] mb-4">
            <div className="h-1.5 bg-zinc-200 rounded-full overflow-hidden w-full">
              <motion.div animate={{ width: ["15%", "85%", "45%"] }} transition={{ repeat: Infinity, duration: 1.4 }} className="h-full bg-gradient-to-r from-[#1B5E20] to-[#4CAF50]" />
            </div>
            <div className="mt-2 flex justify-between items-center text-xs font-bold text-zinc-400">
              <span>Image model</span>
              <span>Working</span>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.p
              key="scan-status"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="text-[#1B5E20] font-bold text-sm tracking-wide"
            >
              Contacting the crop image model...
            </motion.p>
          </AnimatePresence>

        </motion.div>
      )}

    </div>
  );
}
