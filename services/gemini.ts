import { GoogleGenAI } from "@google/genai";
import { IconFormat } from "../types";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found in environment variables");
  }
  return new GoogleGenAI({ apiKey });
};

/**
 * Generates an image (PNG/JPEG source) using Imagen 3.
 */
export const generateIconImage = async (prompt: string): Promise<string> => {
  const ai = getClient();
  
  // Enhance prompt for icon specifics
  const enhancedPrompt = `A professional, high-quality mobile app icon of ${prompt}. 
  Style: Flat design, minimalist, vector-like, vibrant colors, centered composition.
  Background: Solid color or subtle gradient, no text, high contrast. 
  Ensure the subject is fully contained within the frame.`;

  try {
    const response = await ai.models.generateImages({
      model: 'imagen-4.0-generate-001',
      prompt: enhancedPrompt,
      config: {
        numberOfImages: 1,
        outputMimeType: 'image/jpeg',
        aspectRatio: '1:1',
      },
    });

    const imageBytes = response.generatedImages?.[0]?.image?.imageBytes;
    if (!imageBytes) {
      throw new Error("No image data received from Gemini.");
    }

    return imageBytes;
  } catch (error) {
    console.error("Error generating image:", error);
    throw error;
  }
};

/**
 * Generates SVG code using Gemini Flash.
 */
export const generateIconSvg = async (prompt: string): Promise<string> => {
  const ai = getClient();

  const systemInstruction = `You are an expert SVG Icon designer. 
  Your task is to generate raw SVG code for an icon based on the user's description.
  
  Rules:
  1. Output ONLY valid XML SVG code. Do not use markdown code blocks (no \`\`\`xml).
  2. The SVG must use a 'viewBox="0 0 512 512"'.
  3. Use simple paths and shapes.
  4. Style: Modern, Outline or Filled (inferred from prompt), clean lines.
  5. Do not include comments or unnecessary metadata.
  6. Ensure all tags are properly closed.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.3, // Lower temperature for more deterministic code
      }
    });

    let text = response.text || '';
    
    // Clean up if model accidentally included markdown
    text = text.replace(/```xml/g, '').replace(/```svg/g, '').replace(/```/g, '').trim();
    
    if (!text.startsWith('<svg')) {
       // Fallback if it added preamble
       const startIndex = text.indexOf('<svg');
       const endIndex = text.lastIndexOf('</svg>');
       if (startIndex !== -1 && endIndex !== -1) {
         text = text.substring(startIndex, endIndex + 6);
       }
    }

    return text;
  } catch (error) {
    console.error("Error generating SVG:", error);
    throw error;
  }
};