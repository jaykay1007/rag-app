// src/app/chat/page.tsx
"use client";

import { Fragment, useState } from "react";
import { useChat } from "@ai-sdk/react";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputBody,
  type PromptInputMessage,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputTools,
} from "@/components/ai-elements/prompt-input";
import { Loader } from "@/components/ai-elements/loader";

export default function RAGChatBot() {
  const [input, setInput] = useState("");
  const { messages, sendMessage, status } = useChat();

  const handleSubmit = (message: PromptInputMessage) => {
    if (!message.text) {
      return;
    }
    sendMessage({
      text: message.text,
    });
    setInput("");
  };

  return (
    <div className="min-h-screen flex flex-col bg-linear-to-br from-blue-50 via-white to-purple-50 p-4">
      <div className="flex flex-col h-[calc(100vh-2rem)] max-w-5xl w-full mx-auto overflow-hidden rounded-2xl shadow-xl">
        {/* Header - Fixed height */}
        <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200 rounded-t-2xl px-6 py-4 shadow-sm shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center shadow-md">
              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">RAG Assistant</h1>
              <p className="text-sm text-gray-500">Ask me anything about your documents</p>
            </div>
          </div>
        </header>

        {/* Messages Container - Scrollable area */}
        <main className="flex-1 bg-white/60 backdrop-blur-sm overflow-hidden flex flex-col">
          {messages.length === 0 ? (
            <div className="h-full w-full flex items-center justify-center p-8">
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-linear-to-br from-blue-100 to-purple-100 rounded-2xl flex items-center justify-center mx-auto">
                  <svg className="w-8 h-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-800 mb-2">Start a conversation</h2>
                  <p className="text-gray-500 text-sm max-w-md">I&apos;ll search through your uploaded documents to provide accurate, relevant answers.</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full overflow-y-auto">
              <Conversation>
                <ConversationContent>
                  {messages.map((message) => (
                    <div key={message.id}>
                      {message.parts.map((part, i) => {
                        switch (part.type) {
                          case "text":
                            return (
                              <Fragment key={`${message.id}-${i}`}>
                                <Message from={message.role}>
                                  <MessageContent>
                                    <MessageResponse>{part.text}</MessageResponse>
                                  </MessageContent>
                                </Message>
                              </Fragment>
                            );
                          default:
                            return null;
                        }
                      })}
                    </div>
                  ))}
                  {/* Loader with consistent spacing */}
                  {(status === "submitted" || status === "streaming") && 
                    <div className="w-full flex justify-center py-2">
                      <Loader />
                    </div>
                  }
                </ConversationContent>
                <ConversationScrollButton />
              </Conversation>
            </div>
          )}
        </main>

        {/* Input Area - Fixed at bottom */}
        <footer className="bg-white/80 backdrop-blur-sm border-t border-gray-200 rounded-b-2xl shadow-lg shrink-0">
          <PromptInput onSubmit={handleSubmit} className="p-4">
            <PromptInputBody>
              <PromptInputTextarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your question here..."
                className="min-h-[60px] resize-none"
              />
            </PromptInputBody>
            <PromptInputFooter>
              <PromptInputTools />
              <PromptInputSubmit disabled={!input && !status} status={status} />
            </PromptInputFooter>
          </PromptInput>
        </footer>
      </div>
    </div>
  );
}