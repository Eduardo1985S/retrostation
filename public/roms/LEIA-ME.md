# Jogos junto do site (GitHub)

Coloque os arquivos de jogo nesta pasta (`public/roms/`) e cadastre cada um em
`catalog.json`. O site lista esses jogos na seção "Jogos do site" e abre direto no
player, sem a pessoa precisar carregar arquivo.

Exemplo de `catalog.json`:

```json
[
  { "title": "Meu Jogo Homebrew", "file": "meu-jogo.nes", "core": "nes" },
  { "title": "Outro Jogo", "file": "outro-jogo.sfc", "core": "snes" }
]
```

Cores: `nes`, `snes`, `gb`, `gba`, `n64`, `nds`, `segaMD`, `segaMS`, `segaGG`,
`psx`, `arcade`.

Atenção: tudo que entra aqui vai junto no deploy da Vercel e fica acessível por URL
pública (`/roms/arquivo`), mesmo se o repositório do GitHub for privado. Use só
jogos seus, homebrew ou que você tenha direito de distribuir. ROM comercial em
site público é distribuição — pra essas, o caminho seguro é a biblioteca local
(cada pessoa carrega o próprio arquivo, que nunca sai do aparelho dela).

Limite prático do GitHub: arquivo acima de 100 MB é recusado no push comum.
Jogo grande (PS1, por exemplo) pede Git LFS ou hospedagem separada.
