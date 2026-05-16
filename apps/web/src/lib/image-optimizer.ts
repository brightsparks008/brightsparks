import {
  buildImageOutputTooLargeMessage,
  buildImageSourceTooLargeMessage,
  IMAGE_JPEG_QUALITY_STEPS,
  IMAGE_MAX_DIMENSION,
  IMAGE_OUTPUT_MAX_BYTES,
  IMAGE_SOURCE_MAX_BYTES,
  isImageMimeType
} from "@/lib/upload-policy";

export type ImageOptimizationErrorCode =
  | "unsupported_type"
  | "source_too_large"
  | "decode_failed"
  | "optimize_failed"
  | "output_too_large";

export class ImageOptimizationError extends Error {
  readonly code: ImageOptimizationErrorCode;

  constructor(code: ImageOptimizationErrorCode, message: string) {
    super(message);
    this.name = "ImageOptimizationError";
    this.code = code;
  }
}

export type OptimizeImageForMobileOptions = {
  enforceSourceMaxBytes?: boolean;
  sourceMaxBytes?: number;
  outputMaxBytes?: number;
  maxDimension?: number;
  jpegQualities?: readonly number[];
};

export type OptimizeImageForMobileResult = {
  file: File;
  blob: Blob;
  filename: string;
  mimeType: "image/png" | "image/jpeg";
  width: number;
  height: number;
  originalBytes: number;
  optimizedBytes: number;
  hadTransparency: boolean;
  jpegQuality: number | null;
};

export async function optimizeImageForMobile(
  file: File,
  options?: OptimizeImageForMobileOptions
): Promise<OptimizeImageForMobileResult> {
  const enforceSourceMaxBytes = options?.enforceSourceMaxBytes ?? true;
  const sourceMaxBytes = options?.sourceMaxBytes ?? IMAGE_SOURCE_MAX_BYTES;
  const outputMaxBytes = options?.outputMaxBytes ?? IMAGE_OUTPUT_MAX_BYTES;
  const maxDimension = options?.maxDimension ?? IMAGE_MAX_DIMENSION;
  const jpegQualities = options?.jpegQualities ?? IMAGE_JPEG_QUALITY_STEPS;

  if (!isImageMimeType(file.type)) {
    throw new ImageOptimizationError(
      "unsupported_type",
      `${file.name} is not a supported image file.`
    );
  }

  if (enforceSourceMaxBytes && file.size > sourceMaxBytes) {
    throw new ImageOptimizationError("source_too_large", buildImageSourceTooLargeMessage(file.name, file.size));
  }

  const decoded = await decodeImageFile(file);
  const sourceWidth = decoded.width;
  const sourceHeight = decoded.height;
  const longestEdge = Math.max(sourceWidth, sourceHeight);
  const scale = longestEdge > maxDimension ? maxDimension / longestEdge : 1;
  const outputWidth = Math.max(1, Math.round(sourceWidth * scale));
  const outputHeight = Math.max(1, Math.round(sourceHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = outputWidth;
  canvas.height = outputHeight;

  const context = canvas.getContext("2d");
  if (!context) {
    decoded.cleanup();
    throw new ImageOptimizationError(
      "optimize_failed",
      `Unable to optimize ${file.name}. Please try a different image.`
    );
  }

  context.drawImage(decoded.image, 0, 0, outputWidth, outputHeight);
  decoded.cleanup();

  const hadTransparency = detectTransparency(context, outputWidth, outputHeight);

  if (hadTransparency) {
    const pngBlob = await canvasToBlob(canvas, "image/png");
    if (pngBlob.size > outputMaxBytes) {
      throw new ImageOptimizationError(
        "output_too_large",
        buildImageOutputTooLargeMessage(file.name, pngBlob.size)
      );
    }
    return buildOptimizeResult({
      sourceFile: file,
      optimizedBlob: pngBlob,
      mimeType: "image/png",
      width: outputWidth,
      height: outputHeight,
      hadTransparency,
      jpegQuality: null
    });
  }

  let smallestBlob: Blob | null = null;

  for (const quality of jpegQualities) {
    const jpegBlob = await canvasToBlob(canvas, "image/jpeg", quality);
    if (!smallestBlob || jpegBlob.size < smallestBlob.size) {
      smallestBlob = jpegBlob;
    }
    if (jpegBlob.size <= outputMaxBytes) {
      return buildOptimizeResult({
        sourceFile: file,
        optimizedBlob: jpegBlob,
        mimeType: "image/jpeg",
        width: outputWidth,
        height: outputHeight,
        hadTransparency,
        jpegQuality: quality
      });
    }
  }

  if (!smallestBlob) {
    throw new ImageOptimizationError(
      "optimize_failed",
      `Unable to optimize ${file.name}. Please try a different image.`
    );
  }

  throw new ImageOptimizationError(
    "output_too_large",
    buildImageOutputTooLargeMessage(file.name, smallestBlob.size)
  );
}

async function decodeImageFile(file: File): Promise<{
  image: HTMLImageElement;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof document === "undefined") {
    throw new ImageOptimizationError(
      "optimize_failed",
      "Image optimization is only available in the browser."
    );
  }

  const objectUrl = URL.createObjectURL(file);
  const image = new Image();
  image.src = objectUrl;

  try {
    if (typeof image.decode === "function") {
      await image.decode();
    } else {
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("Failed to load image"));
      });
    }
  } catch {
    URL.revokeObjectURL(objectUrl);
    throw new ImageOptimizationError(
      "decode_failed",
      `Could not read ${file.name}. Please use a valid image file.`
    );
  }

  const width = image.naturalWidth;
  const height = image.naturalHeight;
  if (width <= 0 || height <= 0) {
    URL.revokeObjectURL(objectUrl);
    throw new ImageOptimizationError(
      "decode_failed",
      `Could not read ${file.name}. Please use a valid image file.`
    );
  }

  return {
    image,
    width,
    height,
    cleanup: () => URL.revokeObjectURL(objectUrl)
  };
}

function detectTransparency(context: CanvasRenderingContext2D, width: number, height: number) {
  const imageData = context.getImageData(0, 0, width, height).data;
  for (let alphaIndex = 3; alphaIndex < imageData.length; alphaIndex += 4) {
    if (imageData[alphaIndex] !== 255) {
      return true;
    }
  }
  return false;
}

async function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: "image/png" | "image/jpeg",
  quality?: number
) {
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, type, quality);
  });

  if (!blob) {
    throw new ImageOptimizationError(
      "optimize_failed",
      "Image optimization failed while encoding the output image."
    );
  }

  return blob;
}

function buildOptimizeResult({
  sourceFile,
  optimizedBlob,
  mimeType,
  width,
  height,
  hadTransparency,
  jpegQuality
}: {
  sourceFile: File;
  optimizedBlob: Blob;
  mimeType: "image/png" | "image/jpeg";
  width: number;
  height: number;
  hadTransparency: boolean;
  jpegQuality: number | null;
}): OptimizeImageForMobileResult {
  const outputFilename = rewriteFilenameExtension(sourceFile.name, mimeType);
  const outputFile = new File([optimizedBlob], outputFilename, { type: mimeType });

  return {
    file: outputFile,
    blob: optimizedBlob,
    filename: outputFilename,
    mimeType,
    width,
    height,
    originalBytes: sourceFile.size,
    optimizedBytes: optimizedBlob.size,
    hadTransparency,
    jpegQuality
  };
}

function rewriteFilenameExtension(filename: string, mimeType: "image/png" | "image/jpeg") {
  const normalized = filename.trim() || "image";
  const extension = mimeType === "image/png" ? "png" : "jpg";
  const base = normalized.replace(/\.[a-zA-Z0-9]+$/, "");
  return `${base}.${extension}`;
}

