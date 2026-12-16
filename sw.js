// Service worker: guarda cópias dos arquivos para o app abrir sem internet.
const CACHE = "fin-v3";   // nome da "gaveta" de cópias; aumente o número (fin-v4, fin-v5...) para forçar uma atualização geral
const ARQUIVOS = ["./", "./index.html", "./manifest.json", "./config.js", "./icon-192.png", "./icon-512.png"];

// 1. Instalação: na primeira vez, guarda as cópias dos arquivos do app.
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: "reload" })))));   // "reload" = busca a versão mais nova, ignorando cópias antigas do navegador
  self.skipWaiting();
});

// 2. Ativação: apaga gavetas de versões antigas.
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(nomes => Promise.all(nomes.filter(n => n !== CACHE).map(n => caches.delete(n)))));
  self.clients.claim();
});

// 3. A cada pedido: tenta a internet primeiro (para você sempre ver a versão mais nova).
//    Se não houver internet, entrega a cópia guardada.
//    Só mexe nos arquivos do próprio app e na biblioteca do Supabase (cdn.jsdelivr.net).
//    Os pedidos ao Supabase (login e seus dados financeiros) passam direto: nunca são guardados no aparelho.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const u = new URL(e.request.url);
  const meu = u.origin === self.location.origin;
  if (!meu && u.hostname !== "cdn.jsdelivr.net") return;
  e.respondWith(
    fetch(e.request, meu ? { cache: "no-cache" } : undefined).then(resposta => {   // no-cache = confere com o servidor, sem usar a cópia de 10 min do GitHub
      if (resposta.ok) { const copia = resposta.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
      return resposta;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
