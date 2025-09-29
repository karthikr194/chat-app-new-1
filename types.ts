export enum MessageStatus {
  IN_PROGRESS = 'in-progress',
  SUCCESS = 'success',
  UPLOADING = 'uploading',
  FAILURE = 'failure',
}

export enum Sender {
  USER = 'user',
  AI = 'ai',
}

export type SourceFile = {
  name: string;
  content: string;
};

export type Message = {
  id: string;
  sender: Sender;
  text: string;
  timestamp: string;
  status: MessageStatus;
  imagePreview?: string;
  fileName?: string;
  fileUrl?: string; // To store the blob URL for downloads
  tags?: string[];
  originalUserMessageId?: string; // To link AI failure to user prompt
  reactions?: string[]; // To store emoji reactions
  sourceFiles?: SourceFile[]; // To store source files for a message
};