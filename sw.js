// Service worker: guarda cópias dos arquivos para o app abrir sem internet.
const CACHE = "fin-v2";   // nome da "gaveta" de cópias; troque para fin-v2 quando quiser forçar uma atualização geral
const ARQUIVOS = ["./", "./index.html", "./manifest.json", "./config.js", "./icon-192.png", "./icon-512.png"];

// 1. Instalação: na primeira vez, guarda as cópias dos arquivos do app.
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)));
  self.skipWaiting();
});

// 2. Ativação: apaga gavetas de versões antigas.
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(nomes => Promise.all(nomes.filter(n => n !== CACHE).map(n => caches.delete(n)))));
  self.clients.claim();
});

// 3. A cada pedido: tenta a internet primeiro (para você sempre ver a versão mais nova).
//    Se não houver internet, entrega a cópia guardada.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request).then(resposta => {
      if (resposta.ok) { const copia = resposta.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
      return resposta;
    }).catch(() => caches.match(e.request))
  );
});
