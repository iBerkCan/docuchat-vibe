'use client';

import { Plus, FileText, Send, Menu, Paperclip, Upload, X, Loader2, Trash2 } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';

interface Message {
  id: number;
  type: 'user' | 'ai';
  content: string;
  timestamp: string;
}

export default function ChatInterface() {
  const [message, setMessage] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      type: 'ai',
      content: 'Merhaba! PDF yüklendi. Ne sormak istersin?',
      timestamp: getCurrentTime()
    }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [pdfContent, setPdfContent] = useState<string>('');
  const [isPdfProcessing, setIsPdfProcessing] = useState(false);
  const [chatHistory, setChatHistory] = useState<Array<{ id: number; name: string; date: string }>>([]);
  const [activeFileName, setActiveFileName] = useState<string>('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Şu anki zamanı al (HH:MM formatında)
  function getCurrentTime() {
    const now = new Date();
    return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
  }

  // Mesajları en alta kaydır
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Yeni mesaj eklendiğinde otomatik scroll
  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  // Mesaj gönderme fonksiyonu
  const handleSendMessage = async () => {
    if (!message.trim()) return;

    const userMessageText = message.trim();

    // Kullanıcı mesajını ekle (UI'da sadece kısa soru görünsün)
    const userMessage: Message = {
      id: Date.now(),
      type: 'user',
      content: userMessageText,
      timestamp: getCurrentTime()
    };

    setMessages(prev => [...prev, userMessage]);
    setMessage(''); // Input'u temizle

    // AI "yazıyor" göstergesi
    setIsTyping(true);

    try {
      // Geçmiş mesajları hazırla (son eklenen kullanıcı mesajı hariç)
      // İlk karşılama mesajını da atlayalım (system message gibi)
      const chatHistory = messages.filter(msg => msg.id !== 1); // İlk mesajı çıkar
      
      // Yeni mesajı hazırla
      let newMessageToSend = userMessageText;
      
      // PDF içeriği varsa VE bu ilk kullanıcı mesajıysa, PDF'i ekle
      // (Token tasarrufu için sadece ilk mesajda PDF gönder)
      const isFirstUserMessage = chatHistory.filter(msg => msg.type === 'user').length === 0;
      
      if (pdfContent && pdfContent.trim().length > 0 && isFirstUserMessage) {
        newMessageToSend = `Aşağıdaki döküman içeriğine göre cevap ver ve bu bağlamı hatırla:

--- DÖKÜMAN BAŞLANGICI ---
${pdfContent}
--- DÖKÜMAN BİTİŞİ ---

Kullanıcı Sorusu: ${userMessageText}`;
        
        console.log('📄 PDF içeriği AI\'ya gönderiliyor (ilk mesaj):', pdfContent.length, 'karakter');
      }

      console.log('📚 Sohbet geçmişi gönderiliyor:', chatHistory.length, 'mesaj');

      // API'ye POST isteği gönder (history + newMessage)
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          history: chatHistory,
          newMessage: newMessageToSend 
        })
      });

      if (!response.ok) {
        throw new Error('API isteği başarısız oldu');
      }

      const data = await response.json();

      // AI cevabını ekle
      const aiMessage: Message = {
        id: Date.now() + 1,
        type: 'ai',
        content: data.reply,
        timestamp: getCurrentTime()
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error('API Hatası:', error);
      
      // Hata durumunda kullanıcıya bilgi ver
      const errorMessage: Message = {
        id: Date.now() + 1,
        type: 'ai',
        content: '⚠️ Bir hata oluştu. Lütfen tekrar deneyin.',
        timestamp: getCurrentTime()
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  // Enter tuşu ile gönder
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // PDF'den metin çıkarma fonksiyonu (Dinamik Import ile SSR sorunu çözümü)
  const extractTextFromPDF = async (file: File): Promise<string> => {
    try {
      // Dinamik import - sadece client-side'da çalışır
      const pdfjs = await import('pdfjs-dist');
      
      // Worker'ı unpkg CDN'den ayarla
      pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
      
      // PDF dosyasını ArrayBuffer'a çevir
      const arrayBuffer = await file.arrayBuffer();
      
      // PDF dokümanını yükle
      const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;
      
      console.log(`PDF yüklendi: ${pdf.numPages} sayfa`);
      
      let fullText = '';
      
      // Tüm sayfaları döngüyle gez
      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const textContent = await page.getTextContent();
        
        // Her sayfadan metinleri çıkar
        const pageText = textContent.items
          .map((item: any) => item.str)
          .join(' ');
        
        fullText += pageText + '\n\n';
        
        // İlerlemeyi logla
        if (pageNum % 5 === 0 || pageNum === pdf.numPages) {
          console.log(`Sayfa ${pageNum}/${pdf.numPages} işlendi`);
        }
      }
      
      return fullText.trim();
      
    } catch (error: any) {
      console.error('PDF okuma hatası:', error);
      
      // Detaylı hata mesajı
      if (error.message?.includes('Invalid PDF')) {
        throw new Error('Geçersiz PDF dosyası');
      } else if (error.message?.includes('password')) {
        throw new Error('PDF şifreli - şifreli PDF\'ler desteklenmiyor');
      } else {
        throw new Error(`PDF okunamadı: ${error.message || 'Bilinmeyen hata'}`);
      }
    }
  };

  // Dosya yükleme alanına tıklama
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  // Dosya seçildiğinde
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    
    if (!file) return;
    
    if (file.type !== 'application/pdf') {
      alert('Lütfen sadece PDF dosyası seçin!');
      return;
    }

    setUploadedFile(file);
    setIsPdfProcessing(true);
    
    try {
      console.log('PDF analiz ediliyor:', file.name);
      const extractedText = await extractTextFromPDF(file);
      setPdfContent(extractedText);
      console.log('PDF başarıyla analiz edildi! Toplam karakter:', extractedText.length);
      
      // Aktif dosya adını güncelle
      setActiveFileName(file.name);
      
      // Geçmiş sohbetlere ekle (en üste)
      const newChatEntry = {
        id: Date.now(),
        name: file.name,
        date: 'Şimdi'
      };
      setChatHistory(prev => [newChatEntry, ...prev]);
      
      // Başarı mesajı
      const successMessage: Message = {
        id: Date.now(),
        type: 'ai',
        content: `✅ PDF başarıyla yüklendi ve analiz edildi!\n\n📄 **${file.name}**\n📊 Toplam ${extractedText.length} karakter metin çıkarıldı.\n\nArtık PDF içeriği hakkında sorular sorabilirsiniz!`,
        timestamp: getCurrentTime()
      };
      setMessages(prev => [...prev, successMessage]);
      
    } catch (error) {
      console.error('PDF işleme hatası:', error);
      alert('PDF işlenirken bir hata oluştu. Lütfen tekrar deneyin.');
      setUploadedFile(null);
      setPdfContent('');
    } finally {
      setIsPdfProcessing(false);
    }
  };

  // Dosyayı sil
  const handleRemoveFile = () => {
    setUploadedFile(null);
    setPdfContent('');
    setActiveFileName('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Sohbeti tamamen temizle
  const handleClearChat = () => {
    if (confirm('Tüm sohbet geçmişi silinecek. Emin misiniz?')) {
      // Mesajları temizle (sadece ilk karşılama mesajı kalsın)
      setMessages([
        {
          id: 1,
          type: 'ai',
          content: 'Merhaba! PDF yükleyin ve sorularınızı sorun.',
          timestamp: getCurrentTime()
        }
      ]);
      
      // PDF'i temizle
      setUploadedFile(null);
      setPdfContent('');
      setActiveFileName('');
      
      // Input'u temizle
      setMessage('');
      
      // File input'u sıfırla
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      
      console.log('✨ Sohbet temizlendi');
    }
  };

  // Geçmiş sohbetten dosya seç
  const handleSelectFile = (fileName: string) => {
    setActiveFileName(fileName);
    console.log('📄 Aktif dosya:', fileName);
  };

  return (
    <div className="flex h-screen bg-[#0a0a0a] text-white overflow-hidden">
      {/* Sol Sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'w-80' : 'w-0'
        } transition-all duration-300 bg-[#171717] border-r border-white/10 flex flex-col overflow-hidden`}
      >
        <div className="p-4 border-b border-white/10">
          {/* Dosya Yükleme Alanı */}
          <div
            onClick={handleUploadClick}
            className="w-full py-6 px-4 border-2 border-dashed border-white/20 hover:border-purple-500/50 rounded-xl bg-white/5 hover:bg-white/10 transition-all duration-300 cursor-pointer group"
          >
            <div className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 rounded-full bg-purple-600/20 group-hover:bg-purple-600/30 flex items-center justify-center transition-colors">
                <Upload className="w-6 h-6 text-purple-400 group-hover:text-purple-300" />
              </div>
              <p className="text-sm font-medium text-gray-300 group-hover:text-white transition-colors">
                PDF Sürükle veya Seç
              </p>
              <p className="text-xs text-gray-500">
                Maksimum 10MB
              </p>
            </div>
          </div>

          {/* Gizli file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* PDF işleniyor göstergesi */}
          {isPdfProcessing && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 p-3 rounded-lg bg-blue-600/10 border border-blue-500/30 flex items-center gap-3"
            >
              <Loader2 className="w-4 h-4 text-blue-400 animate-spin flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm text-blue-300 font-medium">PDF Analiz Ediliyor...</p>
                <p className="text-xs text-gray-400 mt-0.5">Lütfen bekleyin</p>
              </div>
            </motion.div>
          )}

          {/* Yüklenen dosya göstergesi */}
          {uploadedFile && !isPdfProcessing && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 p-3 rounded-lg bg-purple-600/10 border border-purple-500/30 flex items-center justify-between"
            >
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <FileText className="w-4 h-4 text-purple-400 flex-shrink-0" />
                <span className="text-sm text-white truncate">
                  {uploadedFile.name}
                </span>
              </div>
              <button
                onClick={handleRemoveFile}
                className="p-1 hover:bg-red-500/20 rounded transition-colors flex-shrink-0"
              >
                <X className="w-4 h-4 text-red-400 hover:text-red-300" />
              </button>
            </motion.div>
          )}
        </div>

        {/* Geçmiş Sohbetler */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-4">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
              Geçmiş Sohbetler
            </h3>
            {chatHistory.length === 0 ? (
              <div className="text-center py-8 text-gray-500 text-sm">
                Henüz dosya yüklenmedi
              </div>
            ) : (
              <div className="space-y-1">
                {chatHistory.map((chat) => (
                  <button
                    key={chat.id}
                    onClick={() => handleSelectFile(chat.name)}
                    className={`w-full p-3 rounded-lg hover:bg-white/5 transition-colors text-left group border ${
                      activeFileName === chat.name 
                        ? 'border-purple-500/50 bg-purple-600/10' 
                        : 'border-transparent hover:border-white/10'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${
                        activeFileName === chat.name
                          ? 'bg-purple-600/40'
                          : 'bg-purple-600/20 group-hover:bg-purple-600/30'
                      }`}>
                        <FileText className="w-4 h-4 text-purple-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium truncate transition-colors ${
                          activeFileName === chat.name
                            ? 'text-purple-300'
                            : 'text-white group-hover:text-purple-300'
                        }`}>
                          {chat.name}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">{chat.date}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-white/10 space-y-3">
          {/* Sohbeti Temizle Butonu */}
          <button
            onClick={handleClearChat}
            className="w-full py-2.5 px-4 rounded-lg bg-red-600/10 border border-red-500/30 hover:bg-red-600/20 hover:border-red-500/50 transition-all duration-300 flex items-center justify-center gap-2 group"
          >
            <Trash2 className="w-4 h-4 text-red-400 group-hover:text-red-300" />
            <span className="text-sm font-medium text-red-400 group-hover:text-red-300">
              Sohbeti Temizle
            </span>
          </button>

          {/* Kullanıcı Bilgisi */}
          <div className="flex items-center gap-3 p-3 rounded-lg bg-white/5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-sm font-bold">
              DC
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">DocuChat</p>
              <p className="text-xs text-gray-500">Pro Plan</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Ana Alan */}
      <main className="flex-1 flex flex-col bg-[#0f0f0f]">
        {/* Üst Bar */}
        <header className="h-16 border-b border-white/10 flex items-center justify-between px-6 backdrop-blur-sm bg-[#0f0f0f]/80">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-white/5 rounded-lg transition-colors lg:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center shadow-lg shadow-purple-500/30">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-sm font-semibold text-white">
                  {activeFileName || 'Dosya Seçilmedi'}
                </h1>
                {activeFileName && uploadedFile && (
                  <p className="text-xs text-gray-500">
                    {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                )}
              </div>
            </div>
          </div>
          <button className="p-2 hover:bg-white/5 rounded-lg transition-colors">
            <Paperclip className="w-5 h-5 text-gray-400" />
          </button>
        </header>

        {/* Chat Mesajları Alanı */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <AnimatePresence>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-3xl ${
                    msg.type === 'user'
                      ? 'bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl rounded-br-md'
                      : 'bg-[#1a1a1a] border border-white/10 rounded-2xl rounded-bl-md'
                  } px-5 py-4 shadow-lg`}
                >
                  {msg.type === 'ai' && (
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-xs font-bold">
                        AI
                      </div>
                      <span className="text-xs font-semibold text-gray-400">DocuChat AI</span>
                    </div>
                  )}
                  
                  {/* AI mesajları için Markdown, kullanıcı mesajları için düz metin */}
                  {msg.type === 'ai' ? (
                    <div className="prose prose-invert prose-sm max-w-none">
                      <ReactMarkdown
                        components={{
                          // Listeler
                          ul: ({ node, ...props }) => (
                            <ul className="list-disc list-inside space-y-1 my-2" {...props} />
                          ),
                          ol: ({ node, ...props }) => (
                            <ol className="list-decimal list-inside space-y-1 my-2" {...props} />
                          ),
                          li: ({ node, ...props }) => (
                            <li className="text-white" {...props} />
                          ),
                          // Kalın yazı
                          strong: ({ node, ...props }) => (
                            <strong className="font-bold text-blue-300" {...props} />
                          ),
                          // Kod blokları
                          code: ({ node, inline, ...props }: any) => 
                            inline ? (
                              <code className="bg-gray-800 text-purple-300 px-1.5 py-0.5 rounded text-sm font-mono" {...props} />
                            ) : (
                              <code className="block bg-gray-900 text-green-300 p-3 rounded-lg my-2 overflow-x-auto font-mono text-sm" {...props} />
                            ),
                          pre: ({ node, ...props }) => (
                            <pre className="bg-gray-900 rounded-lg overflow-x-auto" {...props} />
                          ),
                          // Linkler
                          a: ({ node, ...props }) => (
                            <a className="text-blue-400 underline hover:text-blue-300 transition-colors" target="_blank" rel="noopener noreferrer" {...props} />
                          ),
                          // Paragraflar
                          p: ({ node, ...props }) => (
                            <p className="text-[15px] leading-relaxed my-2 text-white" {...props} />
                          ),
                          // Başlıklar
                          h1: ({ node, ...props }) => (
                            <h1 className="text-xl font-bold text-white mt-4 mb-2" {...props} />
                          ),
                          h2: ({ node, ...props }) => (
                            <h2 className="text-lg font-bold text-white mt-3 mb-2" {...props} />
                          ),
                          h3: ({ node, ...props }) => (
                            <h3 className="text-base font-bold text-white mt-2 mb-1" {...props} />
                          ),
                        }}
                      >
                        {msg.content}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <p className="text-[15px] leading-relaxed whitespace-pre-line">{msg.content}</p>
                  )}
                  
                  <p className="text-xs text-gray-500 mt-2 text-right">{msg.timestamp}</p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* AI Yazıyor Göstergesi */}
          {isTyping && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex justify-start"
            >
              <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl rounded-bl-md px-5 py-4 shadow-lg">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-xs font-bold">
                    AI
                  </div>
                  <span className="text-xs font-semibold text-gray-400">DocuChat AI</span>
                </div>
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </div>
              </div>
            </motion.div>
          )}

          {/* Scroll anchor */}
          <div ref={messagesEndRef} />
        </div>

        {/* Alt Bar - Mesaj Yazma */}
        <div className="border-t border-white/10 p-6">
          <div className="max-w-4xl mx-auto">
            {/* Yükleme durumu göstergesi */}
            {(isTyping || isPdfProcessing) && (
              <div className="mb-3 flex items-center justify-center gap-2 text-sm text-gray-400">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  {isPdfProcessing ? 'PDF analiz ediliyor...' : 'AI yanıt yazıyor...'}
                </span>
              </div>
            )}

            <div className="relative flex items-end gap-3">
              <div className="flex-1 relative">
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={handleKeyPress}
                  placeholder={
                    isPdfProcessing 
                      ? "PDF analiz ediliyor, lütfen bekleyin..." 
                      : isTyping 
                        ? "AI cevap yazıyor..." 
                        : "Mesajınızı yazın..."
                  }
                  rows={1}
                  className={`w-full px-5 py-4 pr-12 bg-white/5 border border-white/10 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none placeholder:text-gray-500 text-[15px] leading-relaxed transition-opacity ${
                    (isTyping || isPdfProcessing) ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                  style={{ minHeight: '56px', maxHeight: '200px' }}
                  disabled={isTyping || isPdfProcessing}
                />
              </div>
              <button
                onClick={handleSendMessage}
                className="w-12 h-12 rounded-xl bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 transition-all duration-300 flex items-center justify-center shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 hover:scale-105 active:scale-100 flex-shrink-0 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                disabled={!message.trim() || isTyping || isPdfProcessing}
              >
                {isTyping ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Send className="w-5 h-5" />
                )}
              </button>
            </div>
            <p className="text-xs text-gray-500 text-center mt-3">
              DocuChat AI yanlış bilgi verebilir. Önemli konularda doğrulama yapın.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
