# Muvuki

Minigames de festa no navegador: a TV é o painel e os celulares são os controles.

1. Abra o site na TV ou em um monitor.
2. Escaneie o QR Code com o celular para entrar na sala.
3. Vote no minigame, dê ready e jogue.

Grátis, sem contas e sem instalar nada. Em desenvolvimento.

## Desenvolvimento

Requer Node 26. Na pasta `frontend`:

```bash
npm ci
npm run start:tv          # tela da TV em http://localhost:4200
npm test                  # testes do conversor de CSS
./tools/tv-chromium.sh    # baixa o Chromium 68, uma vez (Linux x64)
npm run check:tv          # build da TV e verificação no Chromium 68
```

- `projects/tv`: tela da TV. Compatível a partir do Chromium 68 (LG webOS 5.x, 2020).
- `projects/brand`: cores e fonte (Fredoka, licença OFL em `projects/brand/fonts/OFL.txt`).

O Angular 21 não dá suporte oficial ao Chromium 68. O `build:tv` converte o JavaScript e o CSS depois do build, e o CI barra qualquer mudança que quebre a TV.
