# Monetização do RetroStation

Plano em ordem. O código já está pronto (slots, páginas de política,
robots/sitemap/ads.txt); o que falta é conta, domínio e tráfego.

## 1. Domínio próprio (pré-requisito do AdSense)

`retrostation-snowy.vercel.app` é subdomínio da Vercel — o AdSense aprova
site em domínio que você controla. Registrar um `.com.br` no Registro.br
(cerca de R$ 40/ano, conferir preço e disponibilidade na hora) ou um
`.gg`/`.games`/`.com` num registrador internacional, apontar pra Vercel
(Settings → Domains) e atualizar `robots.txt`/`sitemap.xml` com o domínio novo.

## 2. Conteúdo original (o que mais reprova)

O Google pede conteúdo próprio, substancial e útil; página só com o
emulador e fotos tende a ser recusada por "pouco conteúdo". Antes de pedir
revisão, publicar guias originais, por exemplo:

- "Como jogar Super Nintendo no navegador (sem instalar nada)"
- "Mega Drive vs Super Nintendo: qual emular primeiro"
- "Controle Bluetooth no celular: guia de pareamento pra emulador"
- Uma página por console com história, controles e dicas

Sobre, Privacidade, Termos e FAQ já estão no site.

## 3. AdSense

1. Criar a conta com a conta Google definitiva (só pode existir **uma**
   conta AdSense por pessoa — não criar segunda).
2. Adicionar o domínio, verificar (código/meta/ads.txt) e pedir revisão.
   A análise leva de dias a algumas semanas.
3. Aprovado: criar 2 blocos de anúncio responsivos e preencher na Vercel
   (Settings → Environment Variables) `VITE_ADSENSE_CLIENT`,
   `VITE_ADSENSE_SLOT_TOP` e `VITE_ADSENSE_SLOT_BOTTOM`, e trocar a linha
   do `public/ads.txt` pelo `pub-...` real. Redeploy e os anúncios aparecem
   nos dois slots já posicionados (depois da grade e no fim da página —
   nunca sobre o player).

## 4. Risco específico de site de emulador

Anúncio do Google não pode ficar em página que facilita pirataria.
A proteção do RetroStation é o desenho dele: **não distribui ROM**,
o arquivo é do usuário e fica no aparelho dele, e o catálogo do site só
aceita homebrew/próprio. Manter isso — nada de link "baixe ROMs aqui",
nada de jogo comercial no `public/roms/`. Se um dia entrar jogo comercial
no catálogo, a monetização por anúncio fica inviável.

## 5. Expectativa de receita (cenário, não promessa)

Anúncio paga por tráfego. Com RPM típico de site de games no Brasil
(estimativa grosseira de R$ 5–20 por mil visualizações de página):

| Visualizações/mês | Receita estimada/mês |
|---|---|
| 1.000 | R$ 5–20 |
| 10.000 | R$ 50–200 |
| 100.000 | R$ 500–2.000 |
| 1.000.000 | R$ 5.000–20.000 |

Ou seja: o gargalo não é o anúncio, é **tráfego**. Sem divulgação
(YouTube/TikTok/Instagram, SEO dos guias), a receita fica perto de zero
mesmo com tudo aprovado. O pagamento do AdSense sai a partir de US$ 100
acumulados.

## 6. Alternativas/complementos

- **Afiliados**: controle Bluetooth, mini console retrô, camiseta geek
  (Amazon/Mercado Livre/Shopee) — combina com o público e não depende
  de aprovação do AdSense. Exige declarar que é link de afiliado.
- **Produto próprio**: cruzar com a Codara/Kiwify (material de IA pra
  quem chegou pelo retrô) ou um ebook "guia do emulador no navegador".
- **Apoio direto**: Pix/apoia.se pra quem quer manter o site sem anúncio.
- **Redes alternativas de anúncio** (Adsterra, Monetag etc.): aprovam
  mais fácil e aceitam subdomínio, mas costumam empurrar pop-under e
  anúncio agressivo, que queima a confiança e pode derrubar o site no
  Google. Não recomendado como primeira opção.
