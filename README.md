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

Abra o `index.html` no Chrome ou no Edge, de preferência no computador e com mouse. `Esc` pausa.

Em **Ajustes** dá para copiar a sensibilidade de Valorant, CS2, Hunt: Showdown, Apex, Overwatch 2, Call of Duty ou Fortnite, além de mudar campo de visão, mira, cor do alvo e volume. O **Modo FPS** troca o cenário por um mapa limpo, de cores lisas, sem sombras nem texturas. Os recordes ficam salvos no próprio navegador.

## Conta e ranking

Na entrada dá para **jogar como convidado** (recordes só no navegador) ou **entrar com Google**. Com login, toda rodada conta: a melhor marca de cada modo vai sozinha para o ranking. Cada acerto vale conforme a dificuldade da configuração, então todos disputam a mesma lista.

No ranking aparece apenas o apelido escolhido; o banco guarda o apelido, a melhor marca de cada modo e a data. Dá para apagar tudo em **Ranking > Apagar meus dados**.

A pontuação é calculada no navegador, então o ranking não é à prova de trapaça. As regras do banco (Cloud Firestore) estão em `firestore.rules`.

## Código

Um único arquivo HTML com WebGL 2, sem etapa de build. O login e o ranking usam o SDK do Firebase.
