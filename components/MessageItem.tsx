import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Message, SourceFile } from '../types';
import { Sender, MessageStatus } from '../types';
import { RegenerateIcon, FileIcon, AIIcon, UserIcon, CopyIcon, CheckIcon, ChevronDownIcon, DownloadIcon } from './Icons';

const EMOJI_REACTIONS = ['👍', '❤️', '😂', '🎉', '🤔'];

const EmojiPicker: React.FC<{ onSelect: (emoji: string) => void }> = ({ onSelect }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: 10 }}
    transition={{ duration: 0.2 }}
    className="absolute bottom-full mb-2 flex items-center gap-1 bg-light-card dark:bg-dark-card shadow-lg border border-light-border dark:border-dark-border rounded-full p-1"
  >
    {EMOJI_REACTIONS.map(emoji => (
      <button
        key={emoji}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(emoji);
        }}
        className="text-lg p-1 rounded-full hover:bg-light-border dark:hover:bg-dark-border transition-colors"
      >
        {emoji}
      </button>
    ))}
  </motion.div>
);

const SourceFileViewer: React.FC<{ files: SourceFile[] }> = ({ files }) => {
  const [openFiles, setOpenFiles] = useState<Set<string>>(new Set());
  const [copiedFile, setCopiedFile] = useState<string | null>(null);

  const toggleFile = (fileName: string) => {
    setOpenFiles(prev => {
      const newSet = new Set(prev);
      if (newSet.has(fileName)) {
        newSet.delete(fileName);
      } else {
        newSet.add(fileName);
      }
      return newSet;
    });
  };

  const handleCopy = (fileName: string, content: string) => {
    navigator.clipboard.writeText(content).then(() => {
      setCopiedFile(fileName);
      setTimeout(() => setCopiedFile(null), 2000);
    });
  };

  return (
    <div className="mt-2 w-full border-t border-light-border/50 dark:border-dark-border/50 pt-2">
        <h4 className="text-xs font-semibold text-light-text-secondary dark:text-dark-text-secondary mb-1 px-1">Source Files</h4>
        <div className="space-y-1">
            {files.map(file => {
                const isOpen = openFiles.has(file.name);
                return (
                    <div key={file.name} className="bg-light-bg dark:bg-dark-bg rounded-lg border border-light-border dark:border-dark-border overflow-hidden">
                        <button onClick={() => toggleFile(file.name)} className="w-full flex items-center justify-between p-2 text-xs font-medium text-left text-light-text dark:text-dark-text hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                            <div className="flex items-center gap-2">
                                <FileIcon className="w-4 h-4 text-light-text-secondary dark:text-dark-text-secondary" />
                                <span>{file.name}</span>
                            </div>
                            <ChevronDownIcon className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                        </button>
                        <AnimatePresence>
                        {isOpen && (
                            <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="relative overflow-hidden"
                            >
                                <div className="p-2 bg-black/5 dark:bg-white/5">
                                    <pre className="text-xs whitespace-pre-wrap break-all bg-transparent p-2 rounded-md max-h-48 overflow-auto scrollbar-thin">
                                        <code>{file.content}</code>
                                    </pre>
                                    <button onClick={() => handleCopy(file.name, file.content)} className="absolute top-2 right-2 p-1.5 bg-light-border dark:bg-dark-border rounded-full text-light-text-secondary dark:text-dark-text-secondary hover:scale-110 active:scale-95 transition-transform">
                                        {copiedFile === file.name ? <CheckIcon className="w-3 h-3 text-green-500" /> : <CopyIcon className="w-3 h-3" />}
                                    </button>
                                </div>
                            </motion.div>
                        )}
                        </AnimatePresence>
                    </div>
                );
            })}
        </div>
    </div>
  );
};

export const MessageItem: React.FC<{ 
  message: Message; 
  onRegenerate: (id: string) => void; 
  onSelect: (id: string) => void; 
  isSelected: boolean;
  onToggleReaction: (messageId: string, emoji: string) => void;
}> = ({ message, onRegenerate, onSelect, isSelected, onToggleReaction }) => {
  const isUser = message.sender === Sender.USER;
  const [isCopied, setIsCopied] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent selection when copying
    if (!message.text || isCopied) return;
    navigator.clipboard.writeText(message.text).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    });
  };
  
  const handleReactionClick = (e: React.MouseEvent, emoji: string) => {
    e.stopPropagation();
    onToggleReaction(message.id, emoji);
  };

  const renderContent = () => {
    // Image preview - user can click to see full image
    if (message.imagePreview && message.fileUrl) {
      return (
        <a href={message.fileUrl} target="_blank" rel="noopener noreferrer" title="View full image">
          <img src={message.imagePreview} alt={message.fileName} className="block rounded-lg max-w-xs max-h-64 object-cover" />
        </a>
      );
    }
    // Other file types - user can click to download
    if (message.fileName && message.fileUrl) {
      return (
        <a 
          href={message.fileUrl} 
          download={message.fileName}
          className="flex items-center gap-2 group/file"
        >
          <FileIcon className="w-5 h-5 flex-shrink-0" />
          <span className="truncate flex-1">{message.text}</span>
          <DownloadIcon className="w-5 h-5 flex-shrink-0 opacity-70 group-hover/file:opacity-100 transition-opacity" />
        </a>
      );
    }
    return message.text;
  };
  
  const renderStatus = () => {
    switch (message.status) {
      case MessageStatus.IN_PROGRESS:
        return <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse ml-2" />;
      case MessageStatus.FAILURE:
        return (
          <button onClick={(e) => { e.stopPropagation(); onRegenerate(message.id); }} className="ml-2 text-gray-400 hover:text-blue-500">
            <RegenerateIcon className="w-4 h-4" />
          </button>
        );
      case MessageStatus.UPLOADING:
        return <div className="w-4 h-4 border-2 border-dashed rounded-full animate-spin border-blue-500 ml-2" />;
      default:
        return null;
    }
  };
  
  const Avatar = () => (
    <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${isUser ? 'bg-blue-500 text-white' : 'bg-light-border dark:bg-dark-border text-light-text dark:text-dark-text'}`}>
      {isUser ? <UserIcon className="w-5 h-5" /> : <AIIcon className="w-5 h-5" />}
    </div>
  );

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      onClick={() => onSelect(message.id)}
      className={`group relative flex items-end gap-3 w-full p-2 rounded-lg cursor-pointer transition-colors ${isUser ? 'flex-row-reverse' : ''} ${isSelected ? 'bg-blue-500/10 dark:bg-blue-500/20' : 'hover:bg-black/5 dark:hover:bg-white/5'}`}
    >
      <Avatar />
      <div 
        className={`flex flex-col gap-1.5 w-full max-w-lg ${isUser ? 'items-end' : 'items-start'}`}
        onMouseEnter={() => !isUser && setShowEmojiPicker(true)}
        onMouseLeave={() => !isUser && setShowEmojiPicker(false)}
      >
        <div className="relative w-fit">
          <div 
            className={`p-3 rounded-2xl shadow-md text-sm break-words ${
              isUser 
              ? 'bg-blue-500 text-white rounded-br-none' 
              : 'bg-light-card dark:bg-dark-card text-light-text dark:text-dark-text rounded-bl-none'
            }`}
          >
            {renderContent()}
          </div>
          {!isUser && message.status === MessageStatus.SUCCESS && (
             <>
              <button
                onClick={handleCopy}
                className="absolute top-0 right-0 -mt-2 -mr-2 p-1.5 bg-light-border dark:bg-dark-border rounded-full text-light-text-secondary dark:text-dark-text-secondary opacity-0 group-hover:opacity-100 transition-all hover:scale-110 active:scale-95"
                aria-label="Copy message"
              >
                {isCopied ? <CheckIcon className="w-4 h-4 text-green-500" /> : <CopyIcon className="w-4 h-4" />}
              </button>
              {showEmojiPicker && (
                <EmojiPicker onSelect={(emoji) => onToggleReaction(message.id, emoji)} />
              )}
            </>
          )}
        </div>

        {!isUser && message.sourceFiles && message.sourceFiles.length > 0 && (
            <SourceFileViewer files={message.sourceFiles} />
        )}

        {message.reactions && message.reactions.length > 0 && (
          <div className="flex gap-1.5 flex-wrap pt-1">
            {message.reactions.map(reaction => (
              <button 
                key={reaction} 
                onClick={(e) => handleReactionClick(e, reaction)}
                className="text-xs bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-300 px-2 py-0.5 rounded-full hover:bg-blue-200 dark:hover:bg-blue-900 transition-colors"
              >
                {reaction} 1
              </button>
            ))}
          </div>
        )}
        <div className="flex items-center px-1">
          <span className="text-xs text-light-text-secondary dark:text-dark-text-secondary">
            {message.timestamp}
          </span>
          {message.tags && message.tags.length > 0 && (
            <div className="flex gap-1 ml-2">
              {message.tags.map(tag => (
                <span key={tag} className="text-xs bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded-full capitalize">{tag}</span>
              ))}
            </div>
          )}
          {renderStatus()}
        </div>
      </div>
    </motion.div>
  );
};