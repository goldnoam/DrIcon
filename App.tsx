import React, { useState, useCallback, useRef } from 'react';
import { 
  Wand2, 
  Download, 
  Share2, 
  Copy, 
  Printer, 
  Trash2, 
  Image as ImageIcon, 
  FileType, 
  Maximize,
  Send,
  Loader2,
  AlertCircle
} from 'lucide-react';

import { IconFormat, IconSize, GeneratedIcon } from './types';
import { generateIconImage, generateIconSvg } from './services/gemini';
import { resizeImage, svgToDataUrl, downloadDataUrl, printImage, getSizeValue } from './utils/image';

const App: React.FC = () => {
  // State
  const [prompt, setPrompt] = useState('');
  const [format, setFormat] = useState<IconFormat>(IconFormat.PNG);
  const [size, setSize] = useState<IconSize>(IconSize.S512); // Default processing size
  const [outputSize, setOutputSize] = useState<IconSize>(IconSize.S32); // Display/Export size
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedIcon, setGeneratedIcon] = useState<GeneratedIcon | null>(null);
  const [finalImageUrl, setFinalImageUrl] = useState<string | null>(null);

  // Drag and Drop handling
  const handleDrop = useCallback((e: React.DragEvent<HTMLTextAreaElement>) => {
    e.preventDefault();
    const droppedText = e.dataTransfer.getData('text');
    if (droppedText) {
      setPrompt(prev => prev + (prev ? ' ' : '') + droppedText);
    }
  }, []);

  const handleDragOver = (e: React.DragEvent<HTMLTextAreaElement>) => {
    e.preventDefault();
  };

  // Generation Logic
  const handleCreate = async () => {
    if (!prompt.trim()) {
      setError("Please enter a description for your icon.");
      return;
    }
    setIsGenerating(true);
    setError(null);
    setGeneratedIcon(null);
    setFinalImageUrl(null);

    try {
      let rawData = '';
      
      if (format === IconFormat.SVG) {
        rawData = await generateIconSvg(prompt);
      } else {
        rawData = await generateIconImage(prompt);
      }

      const iconData: GeneratedIcon = {
        data: rawData,
        format,
        originalPrompt: prompt,
        timestamp: Date.now()
      };

      setGeneratedIcon(iconData);

      // Process immediately for preview
      await processOutput(iconData, outputSize);

    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate icon. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Process the raw output into the user-selected size/format for display/download
  const processOutput = async (icon: GeneratedIcon, targetSize: IconSize) => {
    if (!icon) return;

    try {
      let url = '';
      if (icon.format === IconFormat.SVG) {
        // For SVG, we just create the data URL, size is handled by CSS or viewing
        // If user wants PNG download of SVG, we'd convert then. 
        // For now, if format is SVG, we show SVG.
        url = svgToDataUrl(icon.data);
      } else {
        // For PNG/JPEG, we resize the raw base64
        url = await resizeImage(icon.data, targetSize, icon.format);
      }
      setFinalImageUrl(url);
    } catch (e) {
      console.error("Error processing image:", e);
      setError("Error processing generated image.");
    }
  };

  // Effect to update preview when output size changes
  React.useEffect(() => {
    if (generatedIcon) {
      processOutput(generatedIcon, outputSize);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outputSize]);

  // Actions
  const handleDownload = () => {
    if (!finalImageUrl) return;
    const ext = format === IconFormat.SVG ? 'svg' : format === IconFormat.JPEG ? 'jpg' : 'png';
    downloadDataUrl(finalImageUrl, `icon-${outputSize}.${ext}`);
  };

  const handleCopy = async () => {
    if (!finalImageUrl) return;
    try {
      // Copying images to clipboard is tricky with DataURLs.
      // We fetch it as a blob first.
      const response = await fetch(finalImageUrl);
      const blob = await response.blob();
      
      if (format === IconFormat.SVG) {
         await navigator.clipboard.writeText(generatedIcon?.data || "");
         alert("SVG Code copied to clipboard!");
      } else {
         await navigator.clipboard.write([
          new ClipboardItem({ [blob.type]: blob })
        ]);
        alert("Image copied to clipboard!");
      }
    } catch (err) {
      console.error(err);
      alert("Failed to copy to clipboard. Try downloading instead.");
    }
  };

  const handleShare = async () => {
    if (navigator.share && finalImageUrl) {
      try {
        const response = await fetch(finalImageUrl);
        const blob = await response.blob();
        const ext = format === IconFormat.SVG ? 'svg' : 'png';
        const file = new File([blob], `icon.${ext}`, { type: blob.type });
        
        await navigator.share({
          title: 'Generated Icon',
          text: `Check out this icon I generated: "${prompt}"`,
          files: [file]
        });
      } catch (err) {
        console.log("Share cancelled or failed", err);
      }
    } else {
      alert("Web Share API not supported on this browser.");
    }
  };

  const handlePrint = () => {
    if (finalImageUrl) printImage(finalImageUrl);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500/30">
      
      {/* Header */}
      <header className="w-full p-6 border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-2 rounded-xl shadow-lg shadow-indigo-500/20">
              <Wand2 className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
              Dr. Icon - Icon Generator AI
            </h1>
          </div>
          <div className="hidden sm:flex text-xs font-medium text-slate-500 bg-slate-900 border border-slate-800 px-3 py-1 rounded-full">
            Powered by Gemini 2.5 & Imagen 3
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl mx-auto w-full p-6 grid grid-cols-1 lg:grid-cols-2 gap-8 xl:gap-12">
        
        {/* Left Column: Controls */}
        <div className="space-y-6">
          
          {/* Input Section */}
          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-1 overflow-hidden shadow-xl">
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <FileType className="w-4 h-4" /> Description
                </label>
                <span className="text-xs text-slate-600">Drag & drop text enabled</span>
              </div>
              <textarea
                className="w-full h-40 bg-slate-950 border border-slate-800 rounded-xl p-4 text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all resize-none leading-relaxed"
                placeholder="Describe your icon (e.g., 'A futuristic rocket ship launching, minimalist style, blue and white gradient')..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
              />
            </div>
          </div>

          {/* Configuration Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Format Selection */}
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-5 space-y-3">
              <label className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <ImageIcon className="w-4 h-4" /> Format
              </label>
              <div className="grid grid-cols-3 gap-2">
                {Object.values(IconFormat).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFormat(f)}
                    className={`py-2 px-3 text-sm font-medium rounded-lg transition-all ${
                      format === f
                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/20'
                        : 'bg-slate-950 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Output Size Selection */}
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-5 space-y-3">
              <label className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <Maximize className="w-4 h-4" /> Dimension
              </label>
              <select
                value={outputSize}
                onChange={(e) => setOutputSize(e.target.value as IconSize)}
                className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block p-2.5"
              >
                <option value={IconSize.S16}>16 x 16 px</option>
                <option value={IconSize.S24}>24 x 24 px</option>
                <option value={IconSize.S32}>32 x 32 px</option>
                <option value={IconSize.S48}>48 x 48 px</option>
                <option value={IconSize.S64}>64 x 64 px (HD)</option>
                <option value={IconSize.S128}>128 x 128 px (2x)</option>
                <option value={IconSize.S512}>512 x 512 px (Max)</option>
              </select>
            </div>
          </div>

          {/* Create Button */}
          <button
            onClick={handleCreate}
            disabled={isGenerating}
            className="w-full group relative py-4 px-6 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold rounded-2xl shadow-xl shadow-indigo-900/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden"
          >
             <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />
            <div className="relative flex items-center justify-center gap-3">
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Creating Magic...</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-5 h-5" />
                  <span>Generate Icon</span>
                </>
              )}
            </div>
          </button>

          {/* Error Message */}
          {error && (
            <div className="flex items-center gap-3 p-4 bg-red-900/20 border border-red-900/50 rounded-xl text-red-400 text-sm animate-in fade-in slide-in-from-top-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

        </div>

        {/* Right Column: Result Display */}
        <div className="flex flex-col gap-6">
          <div className={`flex-1 bg-slate-900/50 border border-slate-800 rounded-3xl flex items-center justify-center relative overflow-hidden min-h-[400px] transition-all ${isGenerating ? 'border-indigo-500/30 shadow-[0_0_40px_-10px_rgba(99,102,241,0.1)]' : ''}`}>
            
            {/* Background Grid Pattern */}
            <div className="absolute inset-0 opacity-20 pointer-events-none" 
              style={{ 
                backgroundImage: 'radial-gradient(#4f46e5 1px, transparent 1px)', 
                backgroundSize: '20px 20px' 
              }} 
            />

            {/* Result Content */}
            {isGenerating ? (
              <div className="text-center space-y-4 z-10">
                <div className="relative mx-auto w-20 h-20">
                  <div className="absolute inset-0 bg-indigo-500/20 rounded-full animate-ping" />
                  <div className="relative bg-slate-900 rounded-full p-4 border border-slate-800">
                    <Wand2 className="w-full h-full text-indigo-500 animate-pulse-slow" />
                  </div>
                </div>
                <p className="text-slate-400 font-medium animate-pulse">Synthesizing pixels...</p>
              </div>
            ) : finalImageUrl ? (
              <div className="flex flex-col items-center gap-6 z-10 p-8">
                <div className="relative group">
                  <div className="absolute -inset-4 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full opacity-20 group-hover:opacity-40 blur-xl transition-opacity" />
                  <img 
                    src={finalImageUrl} 
                    alt="Generated Icon" 
                    className="relative rounded-xl shadow-2xl border border-white/10 bg-slate-800 transition-transform hover:scale-105 duration-300"
                    style={{ 
                      width: `${getSizeValue(outputSize)}px`, 
                      height: `${getSizeValue(outputSize)}px`,
                      // Ensure very small icons aren't blurry when viewed on high DPI screens in the preview itself
                      imageRendering: 'pixelated' 
                    }}
                  />
                </div>
                <div className="flex flex-col items-center gap-1">
                  <span className="text-xs font-mono text-slate-500 bg-slate-950 px-2 py-1 rounded border border-slate-800">
                    {outputSize} • {format}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-center space-y-2 z-10 text-slate-600">
                <div className="mx-auto w-16 h-16 bg-slate-800/50 rounded-2xl flex items-center justify-center mb-4">
                  <ImageIcon className="w-8 h-8 opacity-50" />
                </div>
                <p className="text-lg font-medium">No Icon Generated Yet</p>
                <p className="text-sm">Enter a description and click Generate</p>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <button 
              onClick={handleDownload}
              disabled={!finalImageUrl}
              className="flex flex-col items-center gap-2 p-4 bg-slate-900/50 hover:bg-indigo-600/10 border border-slate-800 hover:border-indigo-500/50 rounded-xl text-slate-400 hover:text-indigo-400 transition-all disabled:opacity-50 disabled:hover:bg-slate-900/50 disabled:hover:border-slate-800 disabled:cursor-not-allowed"
            >
              <Download className="w-6 h-6" />
              <span className="text-xs font-medium">Export</span>
            </button>

            <button 
              onClick={handleShare}
              disabled={!finalImageUrl}
              className="flex flex-col items-center gap-2 p-4 bg-slate-900/50 hover:bg-pink-600/10 border border-slate-800 hover:border-pink-500/50 rounded-xl text-slate-400 hover:text-pink-400 transition-all disabled:opacity-50 disabled:hover:bg-slate-900/50 disabled:hover:border-slate-800 disabled:cursor-not-allowed"
            >
              <Share2 className="w-6 h-6" />
              <span className="text-xs font-medium">Share</span>
            </button>

            <button 
              onClick={handleCopy}
              disabled={!finalImageUrl}
              className="flex flex-col items-center gap-2 p-4 bg-slate-900/50 hover:bg-teal-600/10 border border-slate-800 hover:border-teal-500/50 rounded-xl text-slate-400 hover:text-teal-400 transition-all disabled:opacity-50 disabled:hover:bg-slate-900/50 disabled:hover:border-slate-800 disabled:cursor-not-allowed"
            >
              <Copy className="w-6 h-6" />
              <span className="text-xs font-medium">Copy</span>
            </button>

            <button 
              onClick={handlePrint}
              disabled={!finalImageUrl}
              className="flex flex-col items-center gap-2 p-4 bg-slate-900/50 hover:bg-orange-600/10 border border-slate-800 hover:border-orange-500/50 rounded-xl text-slate-400 hover:text-orange-400 transition-all disabled:opacity-50 disabled:hover:bg-slate-900/50 disabled:hover:border-slate-800 disabled:cursor-not-allowed"
            >
              <Printer className="w-6 h-6" />
              <span className="text-xs font-medium">Print</span>
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full py-8 border-t border-slate-900 bg-slate-950 text-center space-y-4">
        <div className="flex items-center justify-center gap-6 text-sm text-slate-500">
          <span>(C) Noam Gold AI 2025</span>
          <span className="w-1 h-1 bg-slate-700 rounded-full"></span>
          <a 
            href="mailto:gold.noam@gmail.com" 
            className="flex items-center gap-2 hover:text-indigo-400 transition-colors"
          >
            <Send className="w-3 h-3" />
            Send Feedback
          </a>
        </div>
        <div className="text-xs text-slate-700">
          Generated icons are for personal and commercial use.
        </div>
      </footer>
    </div>
  );
};

export default App;