# Treino de mira FPS

Treinador de mira em 3D que roda direto no navegador, sem instalar nada.

## Modos

- **Vão entre paredes:** um boneco cruza o vão correndo, cada vez numa velocidade. Dá para escolher a distância (perto, média, longe) ou deixar variar a cada boneco. A mira fica parada e você dá um tiro só, na hora em que a cabeça chega. Cada erro mostra quantos milissegundos foi cedo ou tarde.
- **Alvos aleatórios:** esferas aparecem num painel (três juntas, uma por vez ou sumindo rápido).

## Armas

Primeiro se escolhe o jogo, depois a arma:

- **Hunt:** Mosin e Uppercut
- **Valorant:** Vandal e Ghost
- **CS2:** AK-47 e Desert Eagle
- **Outras:** pistola simples ou sem arma

São só visuais: não mudam a cadência nem a pontuação. Projeto pessoal de fã, com modelos feitos do zero, sem ligação com a Crytek, a Riot Games ou a Valve.

## Como usar

Abra o `index.html` no Chrome ou no Edge, de preferência no computador e com mouse. Botão esquerdo atira, botão direito usa a mira de ferro da arma. `Esc` pausa.

Em **Ajustes** dá para copiar a sensibilidade de Valorant, CS2, Hunt: Showdown, Apex, Overwatch 2, Call of Duty ou Fortnite, além de mudar campo de visão, mira, cor do alvo e volume. O **Modo FPS** troca o cenário por um mapa limpo, de cores lisas, sem sombras nem texturas. Os recordes ficam salvos no próprio navegador.

## Conta e ranking

Na entrada dá para **jogar como convidado** (recordes só no navegador) ou **entrar com Google**. Com login, toda rodada conta: a melhor marca de cada modo vai sozinha para o ranking. Cada acerto vale conforme a dificuldade da configuração, então todos disputam a mesma lista.

### Privacidade e segurança

- O login acontece na janela do próprio Google: o site nunca vê a senha e não pede acesso a Gmail, Drive ou contatos.
- O Google informa nome e e-mail ao sistema de login (Firebase Authentication). Eles não vão para o ranking nem para o banco, e outros jogadores não conseguem vê-los. O dono do projeto no Firebase consegue ver os e-mails das contas.
- O banco guarda só o apelido, a melhor marca de cada modo e a data. Cada pessoa só altera os próprios dados (`firestore.rules`).
- **Ranking > Apagar minha conta** exclui o e-mail do login, o apelido e as marcas.
- A página usa uma política de segurança (CSP) que bloqueia código de outros sites, e o login não abre dentro de páginas de terceiros.
- A `apiKey` do Firebase em `app.js` é um identificador público, não uma senha.

A pontuação é calculada no navegador, então o ranking não é à prova de trapaça.

## Código

`index.html` (página) e `app.js` (jogo), com WebGL 2 e sem etapa de build. O login e o ranking usam o SDK do Firebase.
