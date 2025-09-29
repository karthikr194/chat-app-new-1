import React, { useRef, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useChat } from '../hooks/useChat';
import { UploadIcon, SendIcon, ClearIcon, AIIcon, CopyIcon, CheckIcon, CloseIcon } from './Icons';
import { MessageItem } from './MessageItem';

const ConfirmationDialog: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText: string;
}> = ({ isOpen, onClose, onConfirm, title, message, confirmText }) => (
  <AnimatePresence>
    {isOpen && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 z-20 flex items-center justify-center bg-white/80 dark:bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="bg-light-card dark:bg-dark-card rounded-2xl shadow-xl w-full max-w-sm p-6 border border-light-border dark:border-dark-border"
          onClick={(e) => e.stopPropagation()}
        >
          <h2 className="text-lg font-bold text-light-text dark:text-dark-text">{title}</h2>
          <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary mt-2">{message}</p>
          <div className="flex justify-end gap-3 mt-6">
            <button onClick={onClose} className="px-4 py-2 rounded-lg font-semibold text-sm bg-light-border dark:bg-dark-border hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
              Cancel
            </button>
            <button onClick={onConfirm} className="px-4 py-2 rounded-lg font-semibold text-sm bg-red-500 text-white hover:bg-red-600 transition-colors">
              {confirmText}
            </button>
          </div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

export const Chat: React.FC = () => {
  const { 
    messages, 
    input, 
    setInput, 
    sendMessage, 
    handleFileUpload, 
    regenerateMessage, 
    clearChat, 
    toggleReaction,
    selectedMessages, 
    toggleMessageSelection, 
    clearSelection, 
    deleteSelectedMessages, 
    copySelectedMessages 
  } = useChat();
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragCounter = useRef(0);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [confirmProps, setConfirmProps] = useState({ title: '', message: '', onConfirm: () => {}, confirmText: '' });
  const [isCopySuccess, setIsCopySuccess] = useState(false);

  const isSelectionMode = selectedMessages.size > 0;

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        top: scrollContainerRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages]);

  const handleSend = () => {
    sendMessage(input);
  };
  
  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
    if(e.target) e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current++;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0 && !isSelectionMode) {
      setIsDragging(true);
    }
  };
  
  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current--;
    if (dragCounter.current <= 0) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current = 0;
    setIsDragging(false);
    if (isSelectionMode) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };
  
  const handleClearChat = () => {
    setConfirmProps({
      title: 'Clear Chat?',
      message: 'Are you sure you want to delete all messages? This action cannot be undone.',
      onConfirm: () => { clearChat(); setIsConfirmOpen(false); },
      confirmText: 'Clear',
    });
    setIsConfirmOpen(true);
  };

  const handleDeleteSelected = () => {
    setConfirmProps({
        title: 'Delete Messages?',
        message: `Are you sure you want to delete ${selectedMessages.size} selected message(s)?`,
        onConfirm: () => { deleteSelectedMessages(); setIsConfirmOpen(false); },
        confirmText: 'Delete',
    });
    setIsConfirmOpen(true);
  };

  const handleCopySelected = async () => {
    const success = await copySelectedMessages();
    if(success) {
        setIsCopySuccess(true);
        setTimeout(() => setIsCopySuccess(false), 2000);
    }
  };

  const Header = () => (
    <header className="flex items-center justify-between p-4 border-b border-light-border dark:border-dark-border flex-shrink-0">
      <div className="flex items-center gap-3">
        <AIIcon className="w-6 h-6 text-blue-500" />
        <h1 className="text-xl font-bold">Gemini Pro Chat</h1>
      </div>
      <button
        onClick={handleClearChat}
        className="p-2 rounded-lg hover:bg-light-border dark:hover:bg-dark-border transition-colors text-light-text-secondary dark:text-dark-text-secondary"
        aria-label="Clear chat"
      >
        <ClearIcon className="w-5 h-5" />
      </button>
    </header>
  );

  const SelectionToolbar = () => (
    <motion.header 
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: -50, opacity: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="flex items-center justify-between p-4 border-b border-blue-500/30 bg-blue-500/10 dark:bg-blue-500/20 flex-shrink-0"
    >
        <div className="flex items-center gap-4">
            <button onClick={clearSelection} className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors">
                <CloseIcon className="w-5 h-5" />
            </button>
            <span className="font-semibold text-sm">{selectedMessages.size} selected</span>
        </div>
        <div className="flex items-center gap-4">
            <button onClick={handleCopySelected} className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors">
                {isCopySuccess ? <CheckIcon className="w-5 h-5 text-green-500"/> : <CopyIcon className="w-5 h-5" />}
            </button>
            <button onClick={handleDeleteSelected} className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors">
                <ClearIcon className="w-5 h-5" />
            </button>
        </div>
    </motion.header>
  );

  return (
    <div 
      className="relative w-full  h-[100vh] flex flex-col bg-light-card dark:bg-dark-card rounded-2xl shadow-2xl overflow-hidden border border-light-border dark:border-dark-border"
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <ConfirmationDialog 
        isOpen={isConfirmOpen} 
        onClose={() => setIsConfirmOpen(false)} 
        {...confirmProps}
      />
      <AnimatePresence>
        {isDragging && (
           <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/10 dark:bg-white/10"
          >
            <div className="flex flex-col items-center justify-center w-[calc(100%-2rem)] h-[calc(100%-2rem)] border-4 border-dashed border-blue-500 rounded-2xl bg-light-card/80 dark:bg-dark-card/80 backdrop-blur-sm">
              <UploadIcon className="w-16 h-16 text-blue-500" />
              <p className="mt-4 text-xl font-bold text-light-text dark:text-dark-text">Drop file to upload</p>
              <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">Release to start the upload</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      <AnimatePresence mode="wait">
          {isSelectionMode ? <SelectionToolbar key="selection-toolbar" /> : <Header key="header" />}
      </AnimatePresence>

      <div ref={scrollContainerRef} className="flex-1 p-6 overflow-y-auto space-y-2">
         <AnimatePresence>
            {messages.map((msg) => (
              <MessageItem 
                key={msg.id} 
                message={msg} 
                onRegenerate={regenerateMessage} 
                onSelect={toggleMessageSelection} 
                isSelected={selectedMessages.has(msg.id)}
                onToggleReaction={toggleReaction}
              />
            ))}
        </AnimatePresence>
      </div>

      <div className={`p-4 border-t border-light-border dark:border-dark-border flex-shrink-0 transition-opacity ${isSelectionMode ? 'opacity-50 pointer-events-none' : ''}`}>
        <div className="flex items-center bg-light-bg dark:bg-dark-bg rounded-xl border border-light-border dark:border-dark-border focus-within:ring-2 focus-within:ring-blue-500 transition-shadow">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-3 text-light-text-secondary dark:text-dark-text-secondary hover:text-blue-500 dark:hover:text-blue-400 transition-colors"
            aria-label="Upload file"
          >
            <UploadIcon className="w-6 h-6" />
          </button>
          <input type="file" ref={fileInputRef} onChange={onFileChange} className="hidden" />
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type your message..."
            rows={1}
            className="flex-1 bg-transparent p-3 outline-none resize-none max-h-32 text-light-text dark:text-dark-text placeholder-light-text-secondary dark:placeholder-dark-text-secondary"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim()}
            className="p-3 text-white bg-blue-500 rounded-lg m-1.5 hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            aria-label="Send message"
          >
            <SendIcon className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
};