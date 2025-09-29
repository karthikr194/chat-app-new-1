import { useState, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type { Message } from '../types';
import { Sender, MessageStatus } from '../types';
import { fetchChatStream, uploadFile } from '../services/api';

export const useChat = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [selectedMessages, setSelectedMessages] = useState<Set<string>>(new Set());

  const createMessage = (
    sender: Sender,
    text: string,
    status: MessageStatus,
    options: Partial<Message> = {}
  ): Message => ({
    id: uuidv4(),
    sender,
    text,
    timestamp: new Date().toLocaleTimeString(),
    status,
    reactions: [],
    ...options,
  });

  const handleStreamedResponse = useCallback(async (userMessage: Message) => {
    const aiMessageId = uuidv4();
    
    // Add AI placeholder
    setMessages((prev) => [
      ...prev,
      createMessage(Sender.AI, '', MessageStatus.IN_PROGRESS, { 
        id: aiMessageId,
        originalUserMessageId: userMessage.id
      }),
    ]);
  
    const updateAiMessage = (updater: (msg: Message) => Message) => {
      setMessages(prev => prev.map(m => m.id === aiMessageId ? updater(m) : m));
    };

    const result = await fetchChatStream(
      userMessage.text,
      (chunk) => {
        updateAiMessage(m => ({ ...m, text: m.text + chunk }));
      },
      userMessage.tags
    );

    if (result.success) {
      updateAiMessage(m => ({ ...m, status: MessageStatus.SUCCESS, tags: result.tags, sourceFiles: result.sourceFiles }));
    } else {
      updateAiMessage(m => ({ ...m, status: MessageStatus.FAILURE, text: 'Sorry, I failed to respond.' }));
    }
  }, []);

  const sendMessage = useCallback(async (messageText: string) => {
    if (!messageText.trim()) return;

    const userMessage = createMessage(Sender.USER, messageText, MessageStatus.SUCCESS);
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    
    await handleStreamedResponse(userMessage);

  }, [handleStreamedResponse]);

  const handleFileUpload = useCallback(async (file: File) => {
    const isImage = file.type.startsWith('image/');
    const fileUrl = URL.createObjectURL(file);
    const preview = isImage ? fileUrl : undefined;
    
    const userMessage = createMessage(
      Sender.USER,
      `Uploading ${file.name}...`,
      MessageStatus.UPLOADING,
      { fileName: file.name, imagePreview: preview, fileUrl: fileUrl }
    );
    setMessages((prev) => [...prev, userMessage]);

    const updateFileMessage = (updater: (msg: Message) => Message) => {
      setMessages(prev => prev.map(m => m.id === userMessage.id ? updater(m) : m));
    };

    const result = await uploadFile(file, (progress) => {
        updateFileMessage(m => ({ ...m, text: `Uploading ${file.name} (${progress}%)...`}));
    });

    if (result.success) {
      const successMessage = createMessage(
        Sender.USER,
        file.name,
        MessageStatus.SUCCESS,
        { 
          id: userMessage.id, 
          fileName: file.name, 
          imagePreview: preview, 
          fileUrl: fileUrl, 
          tags: ['context']
        }
      );
      setMessages(prev => prev.map(m => m.id === userMessage.id ? successMessage : m));
      await handleStreamedResponse(successMessage);
    } else {
        updateFileMessage(m => ({ ...m, status: MessageStatus.FAILURE, text: `Failed to upload ${file.name}`}));
    }
  }, [handleStreamedResponse]);

  const regenerateMessage = useCallback(async (failedMessageId: string) => {
    const failedMessage = messages.find(m => m.id === failedMessageId);
    if (!failedMessage || !failedMessage.originalUserMessageId) return;

    const userMessage = messages.find(m => m.id === failedMessage.originalUserMessageId);
    if (!userMessage) return;

    // Remove the failed message before retrying
    setMessages(prev => prev.filter(m => m.id !== failedMessageId));
    
    await handleStreamedResponse(userMessage);
  }, [messages, handleStreamedResponse]);

  const clearChat = useCallback(() => {
    setMessages([]);
  }, []);

  const toggleReaction = useCallback((messageId: string, emoji: string) => {
    setMessages(prev =>
      prev.map(m => {
        if (m.id === messageId) {
          const reactions = m.reactions ? [...m.reactions] : [];
          const reactionIndex = reactions.indexOf(emoji);
          if (reactionIndex > -1) {
            reactions.splice(reactionIndex, 1);
          } else {
            reactions.push(emoji);
          }
          return { ...m, reactions };
        }
        return m;
      })
    );
  }, []);

  // Selection logic
  const toggleMessageSelection = useCallback((messageId: string) => {
    setSelectedMessages(prev => {
      const newSet = new Set(prev);
      if (newSet.has(messageId)) {
        newSet.delete(messageId);
      } else {
        newSet.add(messageId);
      }
      return newSet;
    });
  }, []);
  
  const clearSelection = useCallback(() => {
    setSelectedMessages(new Set());
  }, []);

  const deleteSelectedMessages = useCallback(() => {
    if (selectedMessages.size === 0) return;
    setMessages(prev => prev.filter(m => !selectedMessages.has(m.id)));
    clearSelection();
  }, [selectedMessages, clearSelection]);

  const copySelectedMessages = useCallback(async (): Promise<boolean> => {
    if (selectedMessages.size === 0) return false;
    
    const messagesToCopy = messages.filter(m => selectedMessages.has(m.id));

    const formattedText = messagesToCopy
      .map(m => `[${m.sender.toUpperCase()} at ${m.timestamp}]:\n${m.text}`)
      .join('\n\n');
    
    try {
      await navigator.clipboard.writeText(formattedText);
      clearSelection();
      return true;
    } catch (err) {
      console.error("Failed to copy messages:", err);
      return false;
    }
  }, [messages, selectedMessages, clearSelection]);

  return {
    messages,
    input,
    setInput,
    sendMessage,
    handleFileUpload,
    regenerateMessage,
    clearChat,
    toggleReaction,
    // Selection props
    selectedMessages,
    toggleMessageSelection,
    clearSelection,
    deleteSelectedMessages,
    copySelectedMessages,
  };
};