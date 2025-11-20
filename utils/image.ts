import { IconSize, IconFormat } from '../types';

/**
 * Parses the numerical dimension from the size enum string (e.g., "32x32" -> 32)
 */
export const getSizeValue = (size: IconSize): number => {
  return parseInt(size.split('x')[0], 10);
};

/**
 * Resizes a base64 image (PNG/JPEG) to the target dimensions.
 * Returns a Promise resolving to a Base64 Data URL.
 */
export const resizeImage = (
  base64Data: string, 
  size: IconSize, 
  format: IconFormat
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const sizeVal = getSizeValue(size);
    const img = new Image();
    
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = sizeVal;
      canvas.height = sizeVal;
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        reject(new Error('Could not get canvas context'));
        return;
      }

      // Use high quality smoothing
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      
      ctx.drawImage(img, 0, 0, sizeVal, sizeVal);
      
      const mimeType = format === IconFormat.JPEG ? 'image/jpeg' : 'image/png';
      const dataUrl = canvas.toDataURL(mimeType, 0.95); // 0.95 quality for JPEG
      resolve(dataUrl);
    };

    img.onerror = (e) => reject(e);
    
    // Handle if the input is already a data URL or raw base64
    img.src = base64Data.startsWith('data:') ? base64Data : `data:image/png;base64,${base64Data}`;
  });
};

/**
 * Converts SVG content string to a Base64 Data URL (SVG type).
 * Note: This keeps it as vector data.
 */
export const svgToDataUrl = (svgContent: string): string => {
  // Ensure it has the namespace
  let cleanedSvg = svgContent.trim();
  if (!cleanedSvg.includes('xmlns="http://www.w3.org/2000/svg"')) {
    cleanedSvg = cleanedSvg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  const encoded = btoa(unescape(encodeURIComponent(cleanedSvg)));
  return `data:image/svg+xml;base64,${encoded}`;
};

/**
 * Converts an SVG string to a raster image (PNG/JPEG) at specific size.
 * Useful if user generated SVG but wants to download as PNG.
 */
export const svgToRaster = (
  svgContent: string, 
  size: IconSize, 
  format: IconFormat
): Promise<string> => {
  const dataUrl = svgToDataUrl(svgContent);
  return resizeImage(dataUrl, size, format);
};

/**
 * Downloads a data URL as a file.
 */
export const downloadDataUrl = (dataUrl: string, filename: string) => {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

/**
 * Prints the image by opening a new window.
 */
export const printImage = (dataUrl: string) => {
  const win = window.open('');
  if (win) {
    win.document.write(`
      <html>
        <head><title>Print Icon</title></head>
        <body style="display:flex;justify-content:center;align-items:center;height:100vh;margin:0;">
          <img src="${dataUrl}" style="max-width:100%;max-height:100%;" />
          <script>
            window.onload = function() { window.print(); window.close(); }
          </script>
        </body>
      </html>
    `);
    win.document.close();
  }
};