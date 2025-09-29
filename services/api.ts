// Mock API service to simulate backend interactions
import type { SourceFile } from '../types';

// Simulates a streaming response for a chat message.
export const fetchChatStream = async (
  prompt: string,
  onChunk: (chunk: string) => void,
  tags?: string[]
): Promise<{ success: boolean; tags: string[]; sourceFiles?: SourceFile[] }> => {
  await new Promise(res => setTimeout(res, 500)); // Initial delay

  // 10% chance of failure
  if (Math.random() < 0.1) {
    await new Promise(res => setTimeout(res, 300));
    return { success: false, tags: [] };
  }
  
  const response = `This is a simulated streaming response for the prompt: "${prompt}". Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.`;
  const chunks = response.match(/.{1,10}/g) || [];

  for (const chunk of chunks) {
    await new Promise(res => setTimeout(res, 50));
    onChunk(chunk);
  }

  const finalTags = tags || (Math.random() > 0.5 ? ['context'] : ['no-context']);
  
  let sourceFiles: SourceFile[] | undefined = undefined;
  if (Math.random() < 0.4) { // 40% chance to add source files
    sourceFiles = [
      {
        name: 'src/components/Button.tsx',
        content: `import React from 'react';

interface ButtonProps {
  onClick: () => void;
  children: React.ReactNode;
}

const Button: React.FC<ButtonProps> = ({ onClick, children }) => {
  return (
    <button onClick={onClick} style={{ padding: '10px 20px', borderRadius: '5px' }}>
      {children}
    </button>
  );
};

export default Button;`
      },
      {
        name: 'styles/main.css',
        content: `body {
  font-family: sans-serif;
  margin: 0;
  padding: 0;
  background-color: #f0f0f0;
}`
      }
    ];
  }
  
  return { success: true, tags: finalTags, sourceFiles };
};

// Simulates a file upload.
export const uploadFile = async (
  file: File,
  onProgress: (progress: number) => void
): Promise<{ success: boolean; fileName: string }> => {
  let progress = 0;
  while (progress < 100) {
    await new Promise(res => setTimeout(res, 100));
    progress += 20;
    onProgress(Math.min(progress, 100));
  }

  // 10% chance of failure
  if (Math.random() < 0.1) {
    return { success: false, fileName: file.name };
  }

  return { success: true, fileName: file.name };
};

// Simulates a health check.
export const checkHealth = async (): Promise<{ status: 'ok' | 'error' }> => {
  await new Promise(res => setTimeout(res, 300));
  return { status: 'ok' };
};