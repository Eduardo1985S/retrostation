# RetroStation

Site em **React (Vite)** que roda um emulador de videogame retrô **direto no navegador**,
pronto pra publicar na **Vercel**.

## Como funciona

- A interface (biblioteca, arrastar-e-soltar, seletor de console) é React.
- O emulador é o [EmulatorJS](https://emulatorjs.org/) (cores do RetroArch compilados
  pra WebAssembly), rodando num **iframe isolado** (`public/player.html`) — é o jeito que
  a documentação oficial recomenda pra React/SPA, porque ele mexe no DOM da página.
- A ROM que a pessoa carrega fica **só no aparelho dela** (IndexedDB do navegador).
  Nada é enviado pra servidor e o site **não distribui nenhum jogo**.
- Saves e save states ficam no navegador, separados por jogo (`EJS_gameID`).
- Teclado, controle USB/Bluetooth e botões na tela (celular) vêm do próprio emulador.

Consoles no piloto: NES, Super Nintendo, Game Boy/Color, Game Boy Advance, Nintendo 64,
Nintendo DS, Mega Drive, Master System, Game Gear, PlayStation 1 e Arcade.
A detecção é pela extensão; `.zip`, `.iso` e `.bin` pedem escolher o console no seletor.
PS1/arcade podem exigir BIOS/arquivos específicos do core — o piloto não embute BIOS.

## Jogos junto no GitHub

Dá pra deixar os jogos junto do código: arquivos em `public/roms/` + cadastro em
`public/roms/catalog.json` (instruções e exemplo em `public/roms/LEIA-ME.md`).
Eles aparecem na seção "Jogos do site" e abrem direto no player. Só coloque jogos
seus/homebrew ou que você possa distribuir: no deploy eles ficam em URL pública,
mesmo com repositório privado. Arquivo acima de 100 MB o GitHub recusa no push comum.

## Rodar local

```bash
npm install
npm run dev
```

## Publicar na Vercel

O `vercel.json` já fixa framework Vite, `npm run build` e saída em `dist`.
Basta importar o repositório/pasta na Vercel ou rodar `vercel deploy` na raiz do projeto.
Não precisa de variável de ambiente nem de backend: é site estático, o custo de
servidor é zero e quem emula é o navegador do visitante.

## Limites conhecidos do piloto

- Os cores são baixados do CDN oficial do EmulatorJS na primeira abertura de cada
  console (depois ficam em cache). Pra ficar 100% independente, dá pra hospedar a
  pasta `data/` do EmulatorJS no próprio projeto depois.
- PSP/3DS ficam de fora por enquanto: esses cores exigem threads
  (`SharedArrayBuffer` + headers COOP/COEP), que também podem bloquear o CDN.
- Desempenho de N64/DS/PS1 depende do aparelho; 8/16 bits roda liso em praticamente tudo.
