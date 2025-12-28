import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  console.log("🔥 CHAT HISTORY DESTEKLİ VERSİYON 🔥");

  try {
    const body = await req.json();
    const { history = [], newMessage } = body;
    const apiKey = process.env.GOOGLE_API_KEY;

    if (!apiKey) {
      console.error("❌ API ANAHTARI EKSİK");
      return NextResponse.json({ error: "API Key yok" }, { status: 500 });
    }

    const modelName = "gemini-2.5-flash";
    
    // History'yi Gemini formatına çevir
    const formattedHistory = history.map((msg: any) => ({
      role: msg.type === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }]
    }));

    // Yeni mesajı ekle
    const contents = [
      ...formattedHistory,
      {
        role: 'user',
        parts: [{ text: newMessage }]
      }
    ];

    console.log(`📡 İstek gönderiliyor: ${modelName}`);
    console.log(`📚 Geçmiş mesaj sayısı: ${history.length}`);

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents })
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("❌ GOOGLE HATASI:", JSON.stringify(errorData, null, 2));
      return NextResponse.json({ 
        error: `Google Hatası (${modelName}): ${errorData.error?.message || response.statusText}` 
      }, { status: 500 });
    }

    const data = await response.json();
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "Boş cevap döndü.";
    
    console.log("✅ BAŞARILI! Cevap:", reply.substring(0, 50));
    return NextResponse.json({ reply: reply });

  } catch (error: any) {
    console.error("🚨 SUNUCU HATASI:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
