// src/app/upload/page.tsx
"use client";

import { useState } from "react";
import { processPdfFile } from "./action";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loader2, Upload, FileText, CheckCircle2, XCircle } from "lucide-react";

export default function PDFUpload() {
  const [isLoading, setIsLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [message, setMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const handleFileUpload = async (file: File) => {
    if (!file.type.includes("pdf")) {
      setMessage({
        type: "error",
        text: "Please upload a PDF file",
      });
      return;
    }

    setSelectedFile(file);
    setIsLoading(true);
    setMessage(null);

    try {
      const formData = new FormData();
      formData.append("pdf", file);

      const result = await processPdfFile(formData);

      if (result.success) {
        setMessage({
          type: "success",
          text: result.message || "PDF processed successfully",
        });
      } else {
        setMessage({
          type: "error",
          text: result.error || "Failed to process PDF",
        });
      }
    } catch (err) {
      setMessage({
        type: "error",
        text: "An error occurred while processing the PDF",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileUpload(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileUpload(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-purple-500 to-blue-600 rounded-2xl shadow-lg mb-4">
            <Upload className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Upload Documents
          </h1>
          <p className="text-gray-600">
            Upload PDF files to build your knowledge base
          </p>
        </div>

        {/* Upload Card */}
        <Card className="border-2 shadow-xl bg-white/80 backdrop-blur-sm">
          <CardContent className="pt-6">
            <div className="space-y-6">
              {/* Drag & Drop Area */}
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                className={`relative border-2 border-dashed rounded-2xl p-12 transition-all duration-200 ${
                  isDragging
                    ? "border-blue-500 bg-blue-50 scale-[1.02]"
                    : "border-gray-300 hover:border-gray-400 hover:bg-gray-50"
                }`}
              >
                <input
                  id="pdf-upload"
                  type="file"
                  accept=".pdf"
                  onChange={handleChange}
                  disabled={isLoading}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                />
                <div className="flex flex-col items-center text-center">
                  <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-4 transition-colors ${
                    isDragging ? "bg-blue-100" : "bg-gray-100"
                  }`}>
                    {isLoading ? (
                      <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
                    ) : (
                      <FileText className={`w-10 h-10 ${
                        isDragging ? "text-blue-600" : "text-gray-400"
                      }`} />
                    )}
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    {isLoading ? "Processing..." : "Drop your PDF here"}
                  </h3>
                  <p className="text-gray-500 mb-4">
                    or click to browse files
                  </p>
                  <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-blue-600 text-white rounded-lg text-sm font-medium">
                    <Upload className="w-4 h-4" />
                    Select PDF File
                  </div>
                </div>
              </div>

              {/* Selected File Info */}
              {selectedFile && !isLoading && (
                <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <FileText className="w-5 h-5 text-gray-600 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {(selectedFile.size / 1024).toFixed(2)} KB
                    </p>
                  </div>
                </div>
              )}

              {/* Status Messages */}
              {message && (
                <Alert
                  variant={message.type === "error" ? "destructive" : "default"}
                  className="border-2"
                >
                  <div className="flex items-center gap-2">
                    {message.type === "error" ? (
                      <XCircle className="h-5 w-5" />
                    ) : (
                      <CheckCircle2 className="h-5 w-5" />
                    )}
                    <AlertTitle className="mb-0">
                      {message.type === "error" ? "Upload Failed" : "Success!"}
                    </AlertTitle>
                  </div>
                  <AlertDescription className="mt-2">
                    {message.text}
                  </AlertDescription>
                </Alert>
              )}

              {/* Info Text */}
              <div className="text-center text-sm text-gray-500">
                <p>Supported format: PDF • Max size: 10MB</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}