'use client';
import { useState, useRef } from "react";

const OPENROUTER_API_KEY = process.env.NEXT_PUBLIC_OPENROUTER_API_KEY;

async function gerarNomesComIA(temaBase: string): Promise<{ nomes: string[], fonte: string }> {
  try {
    if (!OPENROUTER_API_KEY) {
      throw new Error("API key do OpenRouter não configurada");
    }

    const prompt = `Liste 10 nomes criativos e modernos para ${temaBase}. Apenas os nomes, numerados de 1 a 10.`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout

    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
        "HTTP-Referer": window.location.origin,
        "X-Title": "Gerador de Nomes Criativos"
      },
      body: JSON.stringify({
        model: "mistralai/mistral-small-3.2-24b-instruct:free",
        messages: [
          { 
            role: "system", 
            content: "Você é um especialista em criar nomes para negócios. Responda APENAS com uma lista numerada de 10 nomes criativos, sem explicações adicionais." 
          },
          { role: "user", content: prompt }
        ],
        temperature: 0.9,
        max_tokens: 200
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      throw new Error(`OpenRouter retornou erro: ${res.status}`);
    }

    const data = await res.json();
    console.log("Resposta OpenRouter:", data);
    
    const texto = data.choices?.[0]?.message?.content || "";
    const nomes = texto
      .split(/\n/)
      .map(line => line.replace(/^\d+\.\s*|\-\s*|\*\s*|•\s*/, '').trim())
      .filter(nome => nome.length > 2 && nome.length < 50 && nome !== '')
      .slice(0, 10);

    if (nomes.length < 5) {
      throw new Error("Não foi possível gerar nomes suficientes");
    }

    return { nomes, fonte: "OpenRouter Mistral (Free)" };

  } catch (error) {
    console.log("OpenRouter falhou:", error);
    if (error.name === 'AbortError') {
      throw new Error("Timeout na API. Tente novamente.");
    }
    throw error;
  }
}

export default function Home() {
  const [tema, setTema] = useState("");
  const [nomes, setNomes] = useState<string[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [fonte, setFonte] = useState("");
  const nomesRef = useRef<HTMLDivElement>(null);

  async function handleGerar() {
    if (!tema.trim()) {
      setErro("Por favor, digite um tema.");
      return;
    }
    
    setCarregando(true);
    setErro("");
    setFonte("");
    setNomes([]);
    
    try {
      const resultado = await gerarNomesComIA(tema);
      setNomes(resultado.nomes);
      setFonte(`✨ ${resultado.fonte}`);
      
      setTimeout(() => {
        nomesRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } catch (error) {
      console.error("Erro ao gerar nomes:", error);
      if (error instanceof Error) {
        setErro(error.message);
      } else {
        setErro("Erro desconhecido ao gerar nomes.");
      }
    } finally {
      setCarregando(false);
    }
  }

  async function copiarTodos() {
    if (nomes.length === 0) return;
    try {
      const texto = nomes.join("\n");
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch (error) {
      console.error("Erro ao copiar:", error);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200/50 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent text-center">
            ✨ Gerador de Nomes Criativos
          </h1>
          <p className="text-gray-600 text-center mt-2">Powered by AI • Nomes únicos para seu negócio</p>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Input Section */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200/50 p-8 mb-8">
          <div className="max-w-2xl mx-auto">
            <h2 className="text-2xl font-semibold text-gray-800 mb-6 text-center">
              Descreva seu projeto ou negócio
            </h2>
            
            <div className="space-y-4">
              <input
                type="text"
                className="w-full px-6 py-4 text-lg border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all duration-200"
                placeholder="Ex: loja de roupas femininas, app de delivery, canal do YouTube..."
                value={tema}
                onChange={(e) => setTema(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !carregando && handleGerar()}
              />
              
              <button
                onClick={handleGerar}
                disabled={carregando || !tema.trim()}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold py-4 px-8 rounded-xl hover:from-blue-700 hover:to-purple-700 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed transform hover:scale-[1.02] transition-all duration-200 shadow-lg"
              >
                {carregando ? (
                  <div className="flex items-center justify-center space-x-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Criando nomes incríveis...</span>
                  </div>
                ) : (
                  "🚀 Gerar Nomes Criativos"
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {erro && (
          <div className="max-w-2xl mx-auto mb-8">
            <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-xl">
              <div className="flex items-center space-x-2">
                <span className="text-xl">⚠️</span>
                <span>{erro}</span>
              </div>
            </div>
          </div>
        )}

        {/* Results Section */}
        {nomes.length > 0 && (
          <div className="bg-white rounded-2xl shadow-xl border border-gray-200/50 p-8" ref={nomesRef}>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
              <div>
                <h2 className="text-2xl font-semibold text-gray-800 mb-1">
                  💡 Suas Sugestões de Nomes
                </h2>
                {fonte && (
                  <p className="text-sm text-gray-500">{fonte}</p>
                )}
              </div>
              <button
                onClick={copiarTodos}
                className="flex items-center space-x-2 bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg transition-colors duration-200 mt-4 sm:mt-0"
              >
                <span>{copiado ? "✓" : "📋"}</span>
                <span>{copiado ? "Copiado!" : "Copiar todos"}</span>
              </button>
            </div>
            
            <div className="grid gap-3">
              {nomes.map((nome, idx) => (
                <div
                  key={idx}
                  className="group bg-gradient-to-r from-gray-50 to-blue-50 hover:from-blue-50 hover:to-purple-50 p-4 rounded-xl border border-gray-200 hover:border-blue-300 transition-all duration-200 cursor-pointer"
                  onClick={() => navigator.clipboard.writeText(nome)}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-medium text-gray-800">{nome}</span>
                    <span className="opacity-0 group-hover:opacity-100 text-blue-600 text-sm transition-opacity duration-200">
                      Clique para copiar
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Ad Space */}
        <div className="mt-12">
          <div className="bg-gradient-to-r from-gray-100 to-gray-200 rounded-2xl border-2 border-dashed border-gray-300 p-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-gray-300 rounded-full mx-auto mb-4 flex items-center justify-center">
                <span className="text-2xl">📢</span>
              </div>
              <p className="text-gray-600 font-medium">Espaço para Publicidade</p>
              <p className="text-sm text-gray-500 mt-1">AdSense será integrado aqui</p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-gray-800 text-white py-8 mt-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <p className="text-gray-300">
            Feito com ❤️ usando Next.js 15 e Mistral AI
          </p>
        </div>
      </footer>
    </div>
  );
}