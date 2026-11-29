# Histórico de versões

## v110 — 29/11/2026 · Cenários de desafio (DS-01 a DS-03)

- **Aba nova, Desafios,** na escolha de cenário, com dois cenários de regra própria no mapa-múndi. Desenho: documento "Soberania v110: cenários de desafio".
- **Corrida pelo Petróleo (1973)** (DS-02): Estados Unidos, Europa Ocidental, União Soviética, Japão e OPEP disputam os 10 campos de petróleo (🛢).
  - Cada campo rende por turno o preço do petróleo em ouro. O preço começa em 2 e muda com os choques: embargo de 1973 e revolução iraniana (4), contrachoque de 1986 (1), invasão do Kuwait (3).
  - Estados Unidos, Europa e Japão dependem de petróleo: com menos de 2 campos e preço alto, perdem estabilidade.
- **Crise Hídrica (2040)** (DS-03): futuro hipotético com cinco blocos inventados das grandes bacias (Nilo, Mesopotâmia, Indo, Ganges, Mekong).
  - A seca sobe de 1 a 4 com o tempo e tira comida de todo território sem rio; deserto sofre o dobro, celeiro, poço, açude e reservatório cortam pela metade.
  - Sem estoque, o território perde população e o dono perde estabilidade.
- **Objetivo** (DS-01): reunir 5 dos territórios marcados (campos ou grandes rios), com ícone e nome próprios no mapa e no painel. Um indicador no topo mostra o preço do petróleo ou o nível da seca.
- Equilíbrio (3 partidas curtas por facção, 15 por desafio): OPEP e Aliança do Nilo, que começam perto do objetivo, saem com menos tropas na capital. Petróleo: OPEP 6, Estados Unidos 5, União Soviética 4. Água: Nilo 7, Indo 4, Mekong 2, Mesopotâmia 1, Ganges 1.
- Regras com um parágrafo sobre os desafios; testes novos para a renda e o choque do petróleo, a seca, os refugiados, o reservatório e a aba.

## v109 — 29/11/2026 · Programa nuclear, desligado por padrão (A-68 a A-71)

- **Nova opção na criação da partida:** Armas nucleares, Desligadas (padrão) ou Ligadas, com explicação no resumo. Desligadas, nada muda: a usina nuclear só dá energia.
- **Programa nuclear** (A-68, K-102, C-113): com Fissão e uma Usina Nuclear, o item ☢ Programa nuclear em Militar, Ordens começa o enriquecimento em segredo (12 ouro, depois 2 por turno, 8 turnos).
  - A cada turno há 6% de chance de o mundo descobrir. Descoberto, todas as facções perdem 40 de relação com quem enriquece e ganham motivo de guerra contra ele.
- **Arsenal e dissuasão** (A-69): o teste é público; depois nasce uma ogiva a cada 6 turnos, até 3, por 3 ouro e 1 de estabilidade por turno. A IA evita atacar quem tem a bomba, a menos que também tenha ou tenha acabado de perder terra para ele.
- **Bomba atômica** (A-70): pelo silo, no alcance dos mísseis, com confirmação. Arrasa o território (1 tropa, −2 níveis, obras perdidas, 20 turnos inutilizável) e corta pela metade as tropas vizinhas. Todas as facções passam a odiar quem usou e ganham motivo de guerra; o mundo todo perde estabilidade. A IA só usa depois de perder a capital.
- **Espionagem** (A-71, R-45): nova missão Vigiar programa nuclear, que revela um programa secreto.
- Textos de Fissão, da era Guerra Fria e das regras atualizados. Teste novo cobre o padrão desligado, o enriquecimento, a dissuasão, a bomba, a descoberta e uma partida inteira da IA com a bomba; `NK=1` em `test3.js` roda as partidas simuladas com as armas ligadas.

## v108 — 29/11/2026 · App instalável e sem internet (UI-64)

- **Instalar o jogo** (UI-64, plataformas do escopo):
  - O site publicado agora é um app: tem nome, ícone próprio (escudo com territórios e uma capital) e abre em tela cheia, sem a barra do navegador.
  - No Android e no computador, a tela inicial mostra o botão Instalar o jogo quando o navegador permite.
  - No iPhone e no iPad, a tela inicial explica o caminho: Compartilhar e depois Adicionar à Tela de Início.
- **Sem internet:** depois da primeira visita, o jogo fica guardado no aparelho e abre mesmo offline. Os salvamentos continuam no navegador, como antes.
  - Quando há internet, a página vem sempre da rede, então as atualizações chegam na hora.
  - Cada versão nova troca o cache e apaga o antigo.
- Os arquivos ficam em `pwa/` (manifesto, ícones e `sw.js`). O workflow de publicação põe o manifesto e os ícones no cabeçalho, copia `pwa/` e grava a versão do `package.json` no nome do cache.
- Aberto como arquivo (`index.html` local), nada muda.
- Conferência nova, `node tools/pwa-check.js`: monta o site como na publicação, serve em localhost e confere o service worker, o manifesto e uma partida aberta sem internet.

## v107 — 29/11/2026 · Criador de líder (F-62)

- **Criar um líder** (F-62, escopo "Criador de líder e equilíbrio"): na etapa Escolha o líder, o botão Criar um líder abre o criador. Você escolhe o nome, uma frase sobre o líder, um traço, até 4 poderes e até 2 defeitos.
  - **Orçamento fixo de 10 pontos.** Os custos foram calibrados pelos 273 líderes prontos, avaliados com a mesma tabela: a mediana custa 9, o quarto mais forte custa 10 ou mais, e o mais caro custa 13. Assim, o líder criado nunca fica acima dos prontos.
  - **Defeitos devolvem pontos, no máximo 4.** Os defeitos que todo império sente valem 2: Impopular, Avesso ao saber, Gastador e Exército mal pago. Os fáceis de evitar valem 1: Mau negociante, Odeia a guerra e Desconfiado.
  - **Teto de 7 pontos por área** (militar, economia, cultura). O traço conta na área dele.
  - **Pares proibidos:** um poder e o defeito sobre a mesma coisa, Recrutador com Exército mal pago, Carismático com Impopular, e poderes de conquista com Odeia a guerra.
  - O quadro mostra os pontos que restam e explica por que o líder ainda não está pronto. O líder fica guardado neste navegador, aparece como mais um cartão em qualquer facção e vai para o salvamento da partida. Os rivais nunca o usam.
- Os textos dos poderes passam a mostrar o sinal (−1 estabilidade por turno, cansaço de guerra pesa 50% mais), porque os defeitos são poderes com valor negativo.
- Do escopo ficam para depois a agenda pessoal escolhida (hoje ela vem do nome, como nos líderes prontos) e a habilidade de mandato, que ainda não existe no jogo.
- As regras ganham o parágrafo "Criar um líder". Um teste novo cobre o orçamento, a devolução dos defeitos, o teto, os pares proibidos, os textos e uma partida com o líder criado.

## v106 — 29/11/2026 · Pendências: energia da IA, governos do século XX, espionagem no celular, relevo do mundo gerado

- **Energia da IA** (R-09, Z-14): a IA que já tem Eletricidade e ainda não tem energia passa a abrir uma zona energética (uma por vez, contando as que estão na fila).
  - Guerra Fria (72 partidas, semente 65): facções com Eletricidade que têm energia no fim passaram de 12 em 33 para 33 em 36; usinas por partida, de 1,9 para 10,1.
  - Uma primeira versão sem contar a fila exagerava (41 usinas por partida).
- **Governos do século XX** (G-40, G-107 a G-111): 1914, 1939 e Guerra Fria começam com as cívicas da sua era e com o governo histórico de cada facção.
  - 1914: monarquias constitucionais, a França em Democracia liberal, Rússia e Otomanos em Monarquia absoluta.
  - 1939: Alemanha e Itália em Nacionalismo, Japão, China e Polônia em Junta militar, União Soviética em Comunismo, França e Estados Unidos em Democracia liberal, Reino Unido em Monarquia constitucional.
  - Guerra Fria: Estados Unidos em Democracia liberal, Europa Ocidental em Social-democracia, União Soviética, Cuba e China em Comunismo.
  - Antes, todas começavam com o último governo da lista que já conheciam. Os outros cenários não mudam.
- **Espionagem no celular** (F-30): as missões que não dá para fazer agora ficam recolhidas em "N missão(ões) indisponível(is) agora"; a lista aberta mostra só as possíveis.
- **Relevo do mundo gerado** (MC-05): o Modo Civilização ganha a visão Relevo e o sombreado do terreno, feitos no navegador com a mesma receita dos mapas inventados (serras, colinas, costa baixa, cores de deserto, tundra, mata e alagado). Leva cerca de 0,6 s ao abrir o mapa.
- **Tela de nova partida**: os botões de Guerra naval e Líderes rivais não mostravam qual estava escolhido (a escolha valia, mas o botão não acendia). Agora acendem como os de Dificuldade e Duração, e o Resumo explica a opção escolhida de cada um (antes a explicação só aparecia ao passar o mouse, invisível no celular).
- **Quadro do turno** (UI-37, pedido do Flavio): o quadro Distribuir · Atacar · Remanejar não fica mais sempre aberto sobre o mapa.
  - Ele mora no tema Militar da barra de baixo. Abre sozinho no começo do seu turno, quando há reforços para distribuir, e você fecha ou reabre quando quiser. Tocar no mapa não o fecha, porque é no mapa que se distribui e ataca.
  - As ordens militares (Recrutar, Mercenários, cartas, aviação) ficam no botão ⚔ Ordens, na fileira das etapas, para a lista não cobrir o mapa durante a distribuição.
  - Encerrar turno virou um botão da barra de baixo, ao lado de Buscar, sempre à vista (atalho Enter). Enquanto faltam reforços ele fica apagado e, tocado, abre o quadro militar e explica o que falta.
  - As regras do turno não mudam: distribuir primeiro, atacar a qualquer momento, e ao começar o remanejamento os ataques do turno terminam (obras, pesquisa, governo e o resto seguem liberados). Regras e tutorial explicam onde fica cada coisa.
- Equilíbrio (121 partidas simuladas por semente, v105 → v106): vitórias por fé 35 → 32 e 31 → 28; dominação 37 → 26 e 25 → 28; objetivo 40 → 44 e 45 → 43; cultura 2 → 6 e 2 → 8 (os governos do século XX favorecem a cultura); rodadas em média 30,3 → 31,8 e 32,3 → 31,0.
- Teste novo confere os governos históricos dos três cenários.

## v105 — 29/11/2026 · Resistência à fé dominante (V-07)

- **Resistência** (V-07): quando uma fé chega a 75% da vitória por fé, o povo das outras facções começa a resistir.
  - A cada turno, cada território de outra facção que segue essa fé tem 10% de chance de voltar à fé do dono (ou a nenhuma, se o dono não fundou fé).
  - A chance sobe para 30% com templo no território ou se o dono usa a Inquisição.
  - Quando isso acontece com você, um aviso diz quantos territórios deixaram a fé.
  - A regra vale igual para o jogador e para a IA.
- Uma primeira tentativa só com templo ou Inquisição (25%) quase não mudou nada (−1 vitória por fé em cada semente), por isso a resistência passou a valer em todo território.
- Vitórias por fé nas 121 partidas simuladas por rodada: de 36 para 35 na semente 65 e de 40 para 31 na semente 66. Conquista 34 → 37 e 20 → 25; objetivo 41 → 40 e 47 → 45; rodadas em média 30,6 → 30,3 e 31,7 → 32,3.
- Regras ganham o trecho "Resistência" no parágrafo da Fé. Teste novo cobre a resistência longe e perto da vitória, com e sem templo.

## v104 — 29/11/2026 · A intriga da corte (FN-03)

- **Intriga** (FN-03): três missões de espionagem novas, só nos cenários de casas nobres (A Maré de Sal). Elas pedem um agente instalado no território da casa, como as outras.
  - **Comprar juramento** (rede 2): por 8 turnos a casa reconhece você para a vitória do Trono.
  - **Forjar carta** (rede 2): rompe o casamento ou a aliança da casa com outra, e as duas passam a se estranhar (−30 de relação de parte a parte).
  - **Envenenar herdeiro** (rede 3, só na capital da casa): o líder morre e a sucessão começa, pelo mesmo caminho da morte por velhice.
- A IA compra juramentos de quem ainda não a reconhece e envenena o líder de casas com quem está em guerra.
- Fora de Halvorn as missões de corte não aparecem, nem como bloqueadas.
- Regras ganham o trecho "Intriga" em Casas nobres. Teste novo cobre a liberação por cenário, o reconhecimento comprado, a validade de 8 turnos e o veneno.
- Vitórias em 72 partidas de Halvorn (semente 65): Regentes de Vasteira 19, Ostrel 17, Varn 15, Solenne 12, Calder 6, Draemar 3. O Trono decidiu 16.

## v103 — 29/11/2026 · O Juramento à Sombra (FN-02)

- **Juramento** (FN-02, `sc.oath`): em A Era da Sombra, uma coroa fraca pode jurar à Sombra. Fraca quer dizer estabilidade abaixo de 40 ou até 5 territórios.
  - Quem jura vira aliada da Hoste, ganha +4 tropas na capital, +15 de estabilidade e +1 reforço por turno.
  - As outras coroas rompem os tratados com ela e entram em guerra.
  - A Sombra cobre as terras de quem jurou (e conta para a vitória da Hoste), mas não tira comida e estabilidade nem as vira para a Hoste.
  - Escarnegra sai do objetivo de quem jurou. Não tem volta.
- O jogador jura pelo botão "Jurar à Sombra" na linha da Hoste, na Diplomacia, com uma janela que diz as consequências. O botão explica por que está desligado quando a coroa ainda é forte.
- A IA jura quando está fraca, encosta na Sombra e a Hoste tem pelo menos uma vez e meia o seu tamanho (10% por turno, 25% com estabilidade abaixo de 25).
- Regras e o passo do tutorial da Era da Sombra mencionam o Juramento. Teste novo cobre quem pode jurar, os efeitos e a Sombra sem peso para quem jurou.
- Em 72 partidas simuladas (semente 65), a Hoste passou de 5 para 13 vitórias, com as coroas que juram ao seu lado. Ribamar 23, Elarion 17, Grannhal 9, Alvenor 7, Sarn 3.

## v102 — 29/11/2026 · Fantasia sem programa espacial e equilíbrio final (FN-02, FN-03)

- **Vitória por Ciência fora da fantasia**: o programa espacial não faz sentido nos quatro cenários de fantasia (O Trono de Cinzas, Crônicas das Runas, A Era da Sombra e A Maré de Sal). Ali a vitória por Ciência deixa de existir e some da janela de vitórias. Nos demais cenários, nada muda.
- **Ondaril**: Ribamar vencia pelo objetivo (14 de 72) e pela fé (13).
  - O objetivo da Liga passa a pedir 21 territórios, e não 18.
  - O Doge Aurelio Vasto perde o ouro extra por região e mantém o ouro das rotas.
  - As tropas iniciais voltam a 3.
  - Vitórias em 72 partidas (semente 65): Elarion 22, Ribamar 20, Alvenor 9, Grannhal 9, Sarn 7, Hoste 5. Na v101: Ribamar 25, Elarion 20, Hoste 11, Grannhal 6, Sarn 6, Alvenor 4.
- **Halvorn**: Calder começa com 6 tropas e 75 de estabilidade. Vitórias: Ostrel 22, Regentes de Vasteira 16, Varn 13, Solenne 10, Calder 7, Draemar 4. Na v101: Solenne 21, Ostrel 15, Varn 14, Regentes 11, Draemar 7, Calder 4.
- Ferramenta: `XW=1` no `test3.js` mostra quem venceu por qual caminho (por exemplo, `rb:rel` para Ribamar pela fé).
- Teste: a vitória por Ciência existe fora da fantasia e não existe dentro dela.

## v101 — 29/11/2026 · Equilíbrio dos cenários de fantasia e tutorial (FN-02, FN-03)

- **Tutorial**: em A Era da Sombra e em A Maré de Sal, o tutorial ganha um passo próprio antes de "Como vencer", que explica as regras do cenário (Sombra, magia e artefatos; estações, diques, Trono e casamento).
- **Equilíbrio de Halvorn** (72 partidas simuladas, semente 65). Antes, Solenne e os Regentes de Vasteira venciam quase metade, e Draemar quase nunca.
  - Calder ficou com mais tropas e estabilidade (5 e 70), e o objetivo virou só território, sem exigir Vasteira.
  - Draemar ficou com mais tropas, frota e estabilidade (5, 3 e 70), e o objetivo virou só território.
  - Solenne começa com 2 tropas, e os Regentes de Vasteira com 45 de estabilidade.
  - Vitórias por casa: Solenne 21, Ostrel 15, Varn 14, Regentes de Vasteira 11, Draemar 7, Calder 4. Antes era 23, 10, 14, 22, 1 e 2.
- **Equilíbrio de Ondaril**: Ribamar perde frota (1) e estabilidade (45); Alvenor ganha tropas e estabilidade (4 e 70). Ribamar caiu de 39 para 25 vitórias em 72; Elarion 20, Hoste 11, Grimm 6, Sarn 6, Alvenor 4.
- **Revisão de usabilidade** (jogada no PC, 1366×768, e no celular, 390×844):
  - Esc na tela de abertura agora começa a partida. Antes ele apertava o último botão, "Como jogar", e abria as regras.
  - A abertura diz "Líder: …" em vez de "liderado por …", que saía no gênero errado para casas e ligas.
  - Em A Maré de Sal e em A Era da Sombra, a abertura explica em uma linha a vitória própria do cenário (Trono ou Sombra) e aponta o tutorial.
  - Na janela de vitórias, as vitórias próprias do cenário (Trono, Sombra) aparecem primeiro, e não no fim da lista.
- Observação: o número de territórios do objetivo tem um piso (o território inicial mais 20% do mapa), por isso baixar esse número quase não muda nada. Ribamar segue o mais forte de Ondaril, e Calder o mais fraco de Halvorn.

## v100 — 29/11/2026 · Estações e os Grandes Diques (FN-03)

- **Estações** (FN-03, `sc.seasons`): em A Maré de Sal o ano tem verão (4 rodadas), outono (2), inverno (3) e primavera (2). A estação aparece ao lado da rodada, e o registro avisa quando uma começa.
  - Verão: +1 comida em cada território.
  - Inverno: −1 comida em cada território, ou −2 na tundra e nas montanhas. O celeiro rende +1 ouro. Tropas acima de 4 acampadas no frio perdem 1 por turno.
- **Grandes Diques** (`sc.wall`): Dique Norte, Grande Dique e Dique Sul.
  - No começo de cada outono vem a tempestade. Um dique com menos tropas que o necessário pode romper (60% de chance). O necessário é 4 no primeiro ano, mais 1 a cada ano.
  - O dique rompido vira rebeldes do Povo das Marés (4 tropas, mais 2 por ano). A costa baixa vizinha fica alagada por 3 rodadas (−2 comida).
  - Quem guarnece um dique com tropas suficientes ganha +1 prestígio por turno.
- O evento "A Primeira Grande Tempestade" vira "O Inverno Longo", porque as tempestades agora vêm do calendário.
- Regras ganham o parágrafo "Estações e Diques". O teste cobre o ciclo do ano, a comida do inverno, o prestígio do dique e a tempestade.

## v99 — 29/11/2026 · O Trono de Sal, a sucessão e os casamentos (FN-03)

- **Vitória do Trono** (FN-03, `sc.throne`): vence quem segura Vasteira e é reconhecido por 3 casas vivas, ou por todas as que restarem se forem menos de 3. Uma casa reconhece a outra se as duas forem:
  - aliadas;
  - casadas;
  - ou estiverem em trégua com relação de 20 ou mais.
  A janela de vitórias mostra o progresso.
- **Casamento** (`sc.wed`): acordo novo de diplomacia, só em Halvorn, com até 2 por casa.
  - As duas casas se reconhecem para o Trono e ganham +1 estabilidade por turno.
  - A sucessão fica garantida.
  - Romper um casamento custa 10 de estabilidade e relação com todas as casas.
  - A IA propõe casamentos antes dos outros acordos. O evento "O Casamento Proposto" agora casa Ostrel e Calder.
- **Sucessão** (`sc.heirs`): os líderes envelhecem um ano por rodada e, a partir dos 55 anos, podem morrer.
  - Na primeira morte, o outro líder da casa herda, e a estabilidade cai 5.
  - Depois disso assume um herdeiro sem poderes. Sem casamento, pretendentes rivais tomam um território e a estabilidade cai 15; com casamento, cai só 8.
- **A paz do rei**: as seis casas começam em trégua entre si, e cabe a elas rompê-la.
- Regras ganham o parágrafo "Casas nobres".
- Em 72 partidas simuladas de Halvorn (semente 65), a vitória do Trono decide 27. Antes, Varn vencia 36 de 72; agora as vitórias ficam assim:
  - Regentes 22, Solenne 20, Varn 17 e Ostrel 11.
  - Calder 2 e Draemar 0: o acerto fica para a v101.

## v98 — 29/11/2026 · A Maré de Sal: o mapa de Halvorn (FN-03)

- **Cenário novo, A Maré de Sal** (FN-03): o rei de Halvorn morreu sem herdeiro e seis casas disputam o Trono de Sal. Mundo original de intriga feudal, na era Fantasia, sem magia nem Sombra.
- **Mapa desenhado à mão** com o gerador da v96 (`maps/desenho.mjs`), 45 territórios:
  - Fiordes no norte frio e um cabo a nordeste.
  - Costa oeste baixa e quase reta: a linha dos Grandes Diques, com uma península ao sul.
  - O estuário de Vasteira entrando pela costa sul, a Baía do Touro a leste e o arquipélago de Draemar ao largo.
  - 9 mares com nome, relevo, estradas e terreno em todos os territórios.
- **Seis casas**, com dois líderes cada:
  - Casa Varn, no norte: defesa.
  - Casa Ostrel, nos vales: comida e diplomacia.
  - Casa Calder, nas colinas de minas: ouro e tropas.
  - Casa Solenne, no sul semiárido: ataque.
  - Casa Draemar, nas ilhas: frota.
  - Regentes de Vasteira, na capital: saber e diplomacia.
- As **Terras dos Diques** começam neutras.
- **Seis eventos**:
  - O Rei Morto.
  - O Torneio de Vasteira.
  - O Casamento Proposto.
  - A Dívida Cobrada.
  - A Primeira Grande Tempestade.
  - O Dique Rompido. Neste e no anterior, o Povo das Marés desembarca como rebeldes.
- O ataque de longo alcance do cenário são os **Trabucos**.
- Joga-se com as regras atuais. Trono, sucessão e casamentos chegam na v99; estações, os Diques e a maré, na v100.
- Originalidade: os brasões do plano que lembravam uma série conhecida (polvo nas ilhas, sol e lança no sul) não entraram no jogo.

## v97.1 — 29/11/2026 · Equilíbrio da Sombra (FN-02)

- A Sombra se espalha mais rápido: 10% por vizinho (antes 6%). Territórios fracos cedem à Hoste com 8% de chance por turno (antes 4%).
- A Sombra alimenta a Hoste: +1 tropa de reforço a cada 4 territórios alheios cobertos.
- A vitória Sombra passa a exigir metade do mundo (antes 60%).
- Resultado em 72 partidas simuladas de Ondaril (semente 65):
  - Hoste: de 1 para 6 vitórias.
  - Ribamar: de 30 para 20 vitórias.
  - Elarion fica em 19 e Sarn em 11.
- Ribamar e Elarion ainda vencem mais que os outros. O acerto fino fica para a parte de equilíbrio (v101).

## v97 — 29/11/2026 · A Sombra e os artefatos em A Era da Sombra (FN-02)

- **Sombra** (FN-02): as terras da Hoste de Escarnegra estão sempre na Sombra, e no turno da Hoste ela se espalha para os vizinhos (6% por vizinho, 30% disso perto de um Santuário da Luz).
  - Território na Sombra que não é da Hoste perde 1 de comida e 1 de estabilidade.
  - Território vizinho da Hoste, na Sombra e com 2 tropas ou menos pode ceder e passar para a Hoste (4% por turno). Capitais e territórios com Santuário da Luz nunca cedem.
  - Como limpar: o Santuário da Luz limpa o território, a Luz Sagrada limpa 20% por turno, e tomar um território da Hoste o limpa na hora.
  - A Hoste ganha uma vitória própria, **Sombra**, ao cobrir 60% do mundo.
- **Artefatos** (FN-02): seis relíquias em territórios fixos, marcadas com ◆ no mapa. Quem controla o território tem o poder:
  - Coroa do Primeiro Rei: +2 estabilidade e +1 prestígio.
  - Lâmina do Alvorecer: +1 no maior dado de ataque.
  - Cálice das Marés: +1 travessia e +1 ouro por rota.
  - Martelo das Fundações: +1 produção em cada território com obra na fila.
  - Semente da Árvore-Mãe: crescimento com 20% menos comida.
  - Olho da Estrela: +15% de saber.
- Nova lente **Sombra** e ícone ☁ nos territórios cobertos. O painel do território explica a Sombra e o artefato.
- O Juramento previsto no plano fica para depois.

## v96 — 29/11/2026 · Magia em A Era da Sombra (FN-02)

- **Magia** (FN-02): nos cenários com magia (por enquanto só A Era da Sombra), a janela de tecnologias ganha a seção **Magia** com doze artes em três círculos de quatro, cada uma exigindo a anterior.
  - **Runas**: Runas de Pedra (golens de pedra, +1 no maior dado de defesa), Forja Rúnica (+1 produção por oficina), Runas de Guarda (+1 na defesa onde há bastião) e Runa da Coroa (+2 tropas de reforço).
  - **Natureza**: Voz das Árvores (Círculo de Pedra, +2 comida e +1 produção), Cura dos Bosques (+1 comida por fazenda), Arqueiros da Floresta (+1 no maior dado de ataque) e Bênção da Colheita (+2 comida por celeiro).
  - **Arcano**: Estudo Arcano (Torre de Magos, +2 saber), Luz Sagrada (Santuário da Luz, +2 estabilidade e +1 prestígio), Biblioteca Astral (+1 saber por torre) e Domar Dragões (dragões de brasa, +2 no maior dado de ataque).
- A IA pesquisa as artes pelo mesmo critério das outras tecnologias. Nos outros cenários nada muda: as artes não aparecem nem podem ser pesquisadas.
- Regras ganham o parágrafo "Magia".
- **Mapa de Ondaril redesenhado** (FN-02): o mapa da v95 (um bloco redondo cortado em fatias) foi trocado por um mapa desenhado à mão. A costa é recortada, com o Golfo das Lanternas entrando até Alvenor, o Mar de Cinza separando Ribamar de Escarnegra, a Baía dos Cavalos a leste, a península de Foz Dourada, quatro ilhas do Ocaso e o lago da cratera da Estrela. As fronteiras são sinuosas e os territórios têm tamanhos desiguais: as estepes de Sarn são largas e as montanhas de Grannhal, apertadas. Novo território: Planície Ventosa (Alvenor), num total de 47. Mares, relevo e estradas foram refeitos. O gerador fica em `maps/desenho.mjs` e serve para os próximos mapas inventados.

## v95 — 28/11/2026 · A Era da Sombra: o mapa de Ondaril (FN-02)

- **Cenário novo, A Era da Sombra** (FN-02): no continente inventado de Ondaril, uma estrela caiu há mil anos e abriu a cratera de Escarnegra, de onde desperta o Rei de Brasa. São 46 territórios em 7 regiões, 7 mares com nome (um lago no meio da cordilheira), relevo, estradas e cidades.
- **Seis facções jogáveis**, cada uma com dois líderes para escolher: Reino de Alvenor (planícies do norte), Elarion (bosques do noroeste), Fortalezas de Grannhal (cordilheira no centro), Liga de Ribamar (rio e portos do oeste), Cavaleiros de Sarn (estepe do leste) e a Hoste de Escarnegra (cratera do sul). As Ilhas do Ocaso começam neutras.
- **Seis eventos**: o Despertar, o Conselho de Ribamar, a Passagem Cai, a Traição na Estepe, o Dragão de Brasa e o Pacto das Cinco Coroas.
- Nesta parte o cenário usa as regras de sempre. Magia (v96), Sombra, artefatos e Juramento (v97) chegam nas próximas versões.
- **Ferramenta**: os mapas inventados saíram de `maps/maps-build.mjs` para `maps/fantasia.mjs`, com a geometria comum em `maps/geom.mjs`. `node maps/fantasia.mjs ondaril` refaz só esse mapa sem as fontes reais e guarda os mares já calculados. Trono de Cinzas e Terra das Runas saem idênticos. Uma região pode ser o miolo do continente (`core`), como a cordilheira de Grannhal.

## v94 — 28/11/2026 · Trono de Cinzas mais original (FN-01)

- **Revisão de originalidade** (FN-01): o Trono de Cinzas tinha três pontos parecidos demais com uma série conhecida e eles saem.
  - "As Bodas Rubras" vira **O Arauto Assassinado**: o arauto da paz é morto na Ponte Velha e cada casa culpa a outra.
  - O Rei-Corsário das Ilhas de Ferro vira a **Almirante-Mercadora Ysmera Krag**, da liga mercante do **Arquipélago das Marés**, que cobra pedágio de todo navio.
  - Os ovos de pedra que viravam dragões no deserto viram **Os Grifos das Dunas**: domadores amansam grifos selvagens. A arma aérea do cenário passa a se chamar Grifos.
  - Os Andarilhos da Névoa do Longo Inverno viram **Clãs da Geada**.
- Regras, números e mapa continuam iguais; só mudam nomes e textos.
- Novo bloco no levantamento, **Cenários de fantasia originais** (FN-01 a FN-03), com os dois cenários planejados.

## v93 — 28/11/2026 · Relevo nos mapas inventados (UI-63, UI-40)

- **Relevo de fantasia** (UI-63): o Trono de Cinzas e a Terra das Runas ganham relevo sombreado, cor de terreno e estradas, como os mapas reais. As cidades e a cor translúcida das facções (UI-40) passam a ficar sobre esse relevo.
- **Como é feito**: `node maps/relevo.js <mapa> fant <exagero> [semente]` gera a elevação a partir do terreno de cada território. Montanhas viram cordilheiras, colinas ondulam, planícies e pântanos ficam baixos e tudo desce até a costa. A divisa entre terrenos segue um ruído, para não mostrar a reta do polígono. Custa cerca de 190 KB no arquivo do jogo.
- O mundo gerado (civ) ainda não tem relevo, porque muda a cada partida.

## v92 — 28/11/2026 · Vitória por fé mais difícil (V-07)

- **Fé** (V-07): além de ser a maioria em todas as facções vivas, a fé precisa seguir 80% dos territórios do mundo (eram 70%). Escolha do Flavio entre três caminhos (IA reagir, regra mais dura ou deixar como estava).
- **Efeito medido**: vitórias por fé de 40 para 35 em 109 partidas na semente 65, e de 39 para 37 na semente 66. Nas Guerras Púnicas, Cartago caiu de 4 para 2 vitórias na semente 65 e ficou em 3 na 66. O efeito é moderado porque a outra metade da regra (maioria em todas as facções) costuma ser a que segura a vitória.

## v91 — 28/11/2026 · Mísseis por alcance e obras militares do mar e do ar (A-66, A-67, C-153 a C-156)

- **Mísseis por alcance** (A-66): o silo alcança 4 passos, ou 8 com Satélites, pelo mesmo caminho do ar (territórios e mares). Mata 2 tropas, 1 na metade final do alcance; continua 1 lançamento por turno por 5 ouro, e o Congresso ainda pode proibir. Passar sobre quem está em paz sem acordo custa motivo de guerra e 30 de opinião, com aviso no botão. Antes o alcance era 3 territórios por terra em qualquer era.
- **Defesa antimíssil** (A-67): cada radar inimigo no caminho ou no alvo derruba o míssil com 6 no dado.
- **Obras novas**: Hangar (C-153, +1 avião e +1 passo saindo dali), Base naval (C-154, +1 travessia ou navio e +1 no maior dado das suas esquadras defendendo nos mares da costa), Centro de comando (C-155, +1 passo para todos os aviões e mísseis) e Campo minado (C-156, desembarque inimigo perde 1 tropa).
- O painel do território mostra a distância do silo, o efeito e os radares no caminho. A IA mira o alvo com mais tropas dentro do alcance.
- **Equilíbrio com duas sementes**: na semente 65 nada mudou de forma relevante contra a v90. Na semente 66, contra a v89, a Alemanha não venceu nenhuma Grande Guerra e os Estados Unidos venceram 3 de 5 Guerras Frias nas duas versões; o "5 de 5" da v90 era da semente. Cartago vence de 3 a 4 Guerras Púnicas desde antes da v89, quase sempre pela fé. Uma Roma com 5 tropas iniciais piorou isso (5 de 5) e foi desfeita.

## v90 — 28/11/2026 · Ataque aéreo por alcance e quatro missões (A-60 a A-65)

- **Alcance em passos** (A-60): um passo é um território ou um mar. Alcance 2 na Grande Guerra, 4 na Segunda Guerra, 6 na Guerra Fria (fantasia mantém o seu). Bases: capitais que você controla, aeródromos, bases aéreas e, com porta-aviões, os portos. Na metade final do alcance o ataque acerta com 1 a menos no dado.
- **Sobrevoo** (A-61): o caminho evita quem está em paz com você sem aliança nem acordo de passagem. Se só houver esse caminho, o cartão avisa antes, e o sobrevoado ganha motivo de guerra e perde 30 de opinião. Antiaéreo, aeródromo e base aérea inimigos no caminho e patrulhas inimigas rolam interceptação.
- **Cartão do alvo**: no modo aéreo, clicar num alvo abre um cartão com a distância, o caminho, as interceptações e cada missão com a chance de chegar e de fazer efeito. Um clique em Enviar dispara.
- **Missões** (A-62 a A-65): Bombardear tropas, Bombardeio estratégico (atrasa a obra da fila ou desliga as defesas por 2 turnos), Apoio aéreo (+1 no maior dado contra o alvo neste turno) e Patrulha. A IA faz bombardeio estratégico quando não há tropas a bombardear e põe em patrulha os aviões que sobram.
- **Correção**: duas obras com chave repetida apagavam outras. A Agência de inteligência da v87 apagava a Agroindústria (C-14), e o Abrigo antiaéreo da v70 apagava o Antiaéreo (C-108). Agora são `agn` e `abg`, e um teste novo acusa chave repetida.
- O `test3.js` conta os ataques aéreos por contador (antes contava no registro, que guarda só 80 linhas); o número "ar" não é comparável com o das versões anteriores.

## v89 — 28/11/2026 · Dois modos de guerra naval para escolher (D-20 a D-23)

- **Escolha na nova partida** (D-20): a tela inicial ganha a opção "Guerra naval", com **Travessias** (padrão) e **Esquadras**. O modo vale a partida inteira e fica no salvamento.
- **Travessias pelos mares** (D-21, vale nos dois modos): qualquer costa de um mar ataca ou remaneja para qualquer outra costa do mesmo mar. No modo Travessias isso gasta 1 travessia do turno, como antes.
- **Esquadras** (D-22): os navios (o mesmo total das travessias, por portos, navegação e estaleiros) ficam nos mares e aparecem no mapa com a cor da facção. Clique no nome de um mar ou numa esquadra para abrir o mar: quem está lá, navegar para um mar vizinho ou trazer navios para cá. Entrar onde há navios inimigos gera batalha naval (quem chega rola até 3 dados, quem está rola até 2 e vence o empate). Cada navio leva 1 desembarque ou travessia por turno a uma costa do seu mar ou de um mar vizinho, se a esquadra inimiga ali não for maior. Mais navios que o defensor no mar valem a vantagem de desembarque (D-17). Navio perdido volta, 1 por turno, no mar da capital ou de um porto. A barra do turno mostra os navios e o botão Frota; a aba Fronteiras mostra os mares do território.
- **Bloqueio** (D-23, L-10): no modo Esquadras, território cujos mares têm todos mais navios inimigos perde metade do ouro.
- **IA**: junta a frota no mar onde mais costas inimigas encontram as suas e ataca esquadras inimigas menores nos mares vizinhos. Em 7 partidas napoleônicas simuladas no modo Esquadras houve em média 23 batalhas navais por partida.
- As ligações pelos mares valem só para atacar e remanejar (`G.AZ`). Fé, névoa, diplomacia, ameaça e o resto continuam com a vizinhança do mapa (`G.A`), para a fé não se espalhar mais rápido.
- Equilíbrio (semente 65, modo Travessias): rodadas médias 32,1 → 30,7; vitórias por fé 37 → 38, por objetivo 33 → 39. Os vencedores ficaram mais variados (Sengoku e Crise do séc. III deixam de ter um favorito tão forte), mas nas Guerras Púnicas Cartago venceu as 5 partidas, e elas ficaram mais curtas (40,6 → 26,6 rodadas). Fica para o equilíbrio da v91.
- Teste novo (v89) e `NV=esq` no `test3.js` para simular no modo Esquadras. O teste v77 passou a escolher o cais (não a estrada até ele).

## v88 — 28/11/2026 · Mares com nome em todos os mapas (M-27, M-28)

- **Mares** (M-27): a água de cada um dos 11 mapas está dividida em zonas marítimas com nome (de 4 no Brasil de 1835 a 23 no mapa-múndi), como Canal da Mancha, Mar Báltico, Mar Interior de Seto ou Estreito do Farol. A divisão anda pela água a partir de pontos com nome (`maps/zonas-sementes.json`), por isso um mar não atravessa penínsulas. Cada território com costa pertence a um ou mais mares.
- **Vizinhança entre mares** (M-28): mares que se tocam ficam ligados. No mapa-múndi o Pacífico liga as duas bordas. É a base das frotas da v89.
- **Mundo gerado**: os mares nascem junto com o mundo, a partir das células de mar, com nomes originais (Mar das Gaivotas, Estreito dos Corsários…). O resto do mundo da mesma semente não muda.
- **Lente Mares**: nova lente do mapa com o nome de cada mar e o litoral pintado (costa em um mar ou em dois ou mais). No painel do território, em Detalhes, o litoral diz em quais mares ele está.
- Ferramenta `maps/zonas.js` (Chromium) gera os mares e grava em `maps.json`; precisa rodar de novo se o mapa for refeito.
- Teste novo (v88): mares em todo cenário, vizinhança simétrica, litorais com mar, lente e painel.

## v87 — 28/11/2026 · Doze missões novas, caçada a espiões e obras de inteligência (F-50 a F-63, C-151, C-152)

- **Doze missões novas** (F-50 a F-61), liberadas por tecnologia ou cívica de quem espiona: Mapear defesas, Interceptar planos (Imprensa: mostra o próximo ataque do dono), Falsificar moeda (Bancos: −10% do ouro guardado), Subornar governador (Moeda), Sabotar defesas (obras de defesa param por 2 turnos), Incitar greve (Ideologias de massa: produção pela metade por 2 turnos), Vazamento (Internet: mostra todos os agentes do dono), Destruir estrutura (Pólvora), Desacreditar líder (Imprensa: −15 de opinião de todos sobre o dono), Envenenar suprimentos (Química: −1 tropa por turno por 2 turnos), Sabotar base (Voo motorizado: aeródromo, base aérea e silo param por 2 turnos) e Ciberataque (Computação: apagão de 3 turnos nas construções com manutenção). São 18 missões no total.
- **Caçar espiões** (F-63): o agente em casa faz uma missão de contraespionagem (3 ouro). Cada agente rival no território e nos vizinhos tem 50% de chance de ser capturado (+10% por nível do seu agente). Quem é pego perde o agente e você ganha motivo de guerra contra ele.
- **Mais agentes** (F-62): +1 com Imprensa, além de 1 com Escrita, 1 a cada 6 cívicas e 1 por Agência de inteligência.
- **Obras novas:** Agência de inteligência (C-151, Rádio: +1 agente, até 2) e Centro de criptografia (C-152, Computação: +1 contra espiões no território e nos seus a até 2 passos).
- A tela mostra só as missões já liberadas e diz quantas ainda chegam. Botão apagado diz o motivo (rede, ouro ou falta de biblioteca).
- A IA caça espiões de vez em quando e, contra quem está em guerra com ela, prefere ciberataque, destruição, greve e sabotagem.
- Teste da v86 ampliado: 18 missões, as duas obras, a criptografia e a greve.

## v86 — 28/11/2026 · Espiões viram agentes com rede (F-40 a F-48)

- **Agentes** (F-40): 1 com Escrita e mais 1 a cada 6 cívicas. Cada agente em campo custa 1 ouro por turno.
- **Rede no alvo** (F-42, F-43): enviado pela aba Fronteiras, o agente leva de 1 a 3 turnos para se instalar (mais longe da capital, mais tempo). A rede começa em 1 e cresce 1 ponto a cada 3 turnos, até 3. Com acordo comercial, na capital do parceiro ele chega na hora, já com rede 2. Missões só com agente instalado; a força da missão virou a rede mínima que ela pede.
- **Chances antes do clique** (F-44): cada missão mostra a chance de sucesso e a de o agente ser pego. Quatro resultados: sucesso, falha sem rastro, agente pego (perdido e motivo de guerra para o alvo; com acordo comercial, o acordo cai e a opinião cai o dobro) e agente virado (por 5 turnos o alvo pega os seus agentes com mais facilidade).
- **Níveis** (F-41): novato, experiente (2 missões cumpridas) e mestre (5). O nível baixa o risco.
- **Contraespionagem** (F-46): agente em casa protege o território e os vizinhos (+2 contra espiões) e a cada turno pode desmontar uma rede rival ali (15%).
- **Custo** (F-45): 3 ouro por missão, como antes, mais 1 ouro por turno por agente em campo.
- **Tela** (F-48): aba Espiões em Personagens, com o nível, o lugar e a rede de cada agente e o botão Chamar de volta. O bloco de espionagem do território mostra a rede, a defesa do alvo e o motivo de cada missão apagada.
- **Mestre Espião**: agentes começam experientes, chegam 1 turno antes e a rede cresce a cada 2 turnos.
- A IA manda o 1º agente ao rival mais adiantado e usa os outros para proteger a capital; só arrisca missões com menos de 35% de chance de ser pega.
- Regras ganham um parágrafo sobre espiões. Teste novo confere agentes, rede, chances, a aba Espiões e a contraespionagem.

## v85 — 28/11/2026 · Governos do século XX e blocos ideológicos (G-106 a G-118)

- **Cívica nova:** Movimento operário (G-106), depois do Nacionalismo.
- **Cinco governos novos:** Junta militar (G-107: +2 tropas nos reforços e tropas mais baratas; perde estabilidade e ouro), Socialismo (G-108: +2 felicidade e +10% de saber; −10% de ouro), Fundamentalismo religioso (G-109: +2 estabilidade por turno e prestígio pelos templos; −25% de saber), Social-democracia (G-110: +10% de ouro e saber e +1 felicidade; cansaço de guerra dobrado) e Democracia direta (G-111: +20% de saber e +3 felicidade; plebiscito a cada 10 turnos).
- Os dois regimes de Ideologias de massa trocam de nome: **Nacionalismo** (antes Regime de partido único) e **Comunismo** (antes Planejamento central). Efeitos iguais.
- **Seis políticas novas:** Coletivização (G-112), Bem-estar social (G-113), Culto ao líder (G-114), Lei religiosa (G-115), Serviço de inteligência (G-116, mais defesa e menos risco na espionagem) e Mobilização total (G-117, +50% de reforços).
- **Blocos ideológicos** (G-118): socialista (Socialismo, Comunismo), nacionalista (Nacionalismo, Junta, Fundamentalismo) e liberal (Democracia liberal e direta, Monarquia constitucional, Social-democracia, Tecnocracia). Mesmo bloco: +10 de relação; blocos rivais: −10. Aparece na lista de motivos da diplomacia.
- A IA escolhe um bloco por facção e segue nele ao chegar às eras modernas, em vez de todas irem para o mesmo governo.
- Correção: o mundo gerado (cenário Mundo novo) agora também tem argila, nas margens dos rios; o teste da v84 acusava a falta.
- Teste novo confere os governos, as políticas, os nomes novos e os blocos na opinião.

## v84 — 28/11/2026 · Cinco jazidas novas com posição real (R-63 a R-67, C-150)

- **Argila** (🏺) em todos os 11 mapas, de todas as eras: 71 territórios onde a cerâmica e o tijolo têm base histórica (Mesopotâmia, Egito, vale do Pó, Jingdezhen no sul da China, Staffordshire nas Ilhas Britânicas, Arita em Hizen, olarias do Grão-Pará e de Pernambuco). Explorada, dá +1 produção, libera a **Olaria** (C-150: +1 produção e +1 ouro) e deixa oficina, celeiro e aqueduto 25% mais baratos no império.
- **Gás natural** (💨, 20 territórios), **urânio** (☢, 13), **bauxita** (🔩, 14) e **terras raras** (🧲, 10) nos mapas do século XX (Mundo e Europa 1914), em jazidas reais: Sibéria, golfo Pérsico, Groningen na Holanda, Ploiești na Romênia; Athabasca no Canadá, Cazaquistão, Níger, Congo, Boêmia; Jamaica, Guiné, Austrália, Provença (a bauxita tem o nome da cidade de Les Baux); Bayan Obo no norte da China, Mountain Pass nos EUA.
- As quatro modernas só aparecem para quem tem a tecnologia que as revela: Refino (gás), Fissão (urânio), Voo motorizado (bauxita) e Semicondutores (terras raras). Antes disso o território não mostra a jazida na lente Recursos nem na ficha.
- Efeitos: o gás abastece a termelétrica a gás sem refinaria; urânio barateia a usina nuclear; bauxita, a base aérea; terras raras, a fábrica de chips e o parque solar e eólico (25% cada). Todas entram na Mina. A ficha do território diz o que cada jazida faz.
- Teste novo confere as cinco jazidas, os descontos, a olaria, a argila em todos os mapas e a revelação por tecnologia.

## v83 — 28/11/2026 · Pasto no terreno e estrada até o cais (UI-62)

- **Pecuária** redesenhada como as outras obras rurais da v76: um campo de contorno irregular com tons de capim, cerca só na frente, cinco animais de pelagens diferentes, cocho, curral e árvore. Sai a placa retangular.
- **Estrada até o cais:** a cidade com porto ou pesca ganha um caminho de terra do portão até o ancoradouro na costa (v77). O traço é refeito a cada zoom, junto com a posição do cais, e para pouco antes do barco.
- A lista de facções no celular já rolava até o fim, por baixo da barra de comandos: conferido de novo, sem mudança.
- Teste novo confere o caminho até o cais e o pasto sem a placa antiga.

## v82 — 28/11/2026 · Passada de primeira partida e regras em dia (UI-60, UI-61)

Parte 7 do plano da análise, a última.

- **Correção:** a agenda dos rivais (v81) saía quase da cor do fundo na lista de facções e não dava para ler. Agora usa a cor do texto. O teste passa a conferir que ela não tem a cor do fundo.
- **Regras em dia:** cinco parágrafos novos em Regras explicam o que entrou nas partes 5 e 6: governo, políticas e cívicas; fé; governadores e veteranos; eventos com escolha e a obra que evita cada desastre; rivais com agenda.
- **Tutorial:** os passos de Personagens e de Diplomacia citam o veterano e a agenda (🎯).
- **Passada de primeira partida** no celular (390 px) e no computador (1366 px): primeiro turno, Regras e lista de facções sem transbordo lateral e sem erro de script.
- **Equilíbrio (semente 65, 17 cenários):** da v78 à v81 as vitórias por conquista foram de 32 para 24, as por objetivo ficaram em 39 a 41 e a duração média ficou entre 31,2 e 31,7 rodadas. Nenhum ajuste de número foi necessário nesta parte.

## v81 — 28/11/2026 · Governadores com carreira e rivais com agenda (F-06, F-07, IA-23)

Parte 6 do plano da análise.

- **Seis governadores** (eram três): entram o Comandante (+1 no maior dado de defesa do território), o Magistrado (corrupção do território pela metade) e o Erudito (+2 de saber por turno).
- **Experiência.** Depois de 8 turnos no mesmo posto o governador vira veterano e o efeito cresce: obras 40% mais rápidas, +20 de estabilidade, +3 de ouro ou saber, território sem corrupção, e o Comandante passa a formar 1 tropa a cada 4 turnos. Trocar o tipo recomeça a contagem. A ficha diz quantos turnos faltam.
- **Agenda para todo líder da IA**, em qualquer cenário (antes só no modo Civilização). São 8 agendas, 4 novas: valoriza parceiros de comércio, zela pela própria fé, desconfia de impérios em expansão e honra a palavra dada. A mesma pessoa tem sempre a mesma agenda, que aparece na lista de facções e nos motivos da relação.
- A IA escolhe o governador pelo lugar: Comandante na fronteira, Magistrado longe da capital, Erudito onde há biblioteca ou universidade.
- A escolha de líder já mostrava os líderes lado a lado com os números de cada poder (v40); não mudou.
- Ficaram fora desta parte os recursos novos (urânio, alumínio, terras raras, gás, argila): eles pedem posição real em 348 territórios de 11 mapas e só pesam nos 3 cenários modernos. Seguem na lista de pendências.
- Teste novo cobre os seis governadores, o nível de veterano e as agendas.

## v80 — 28/11/2026 · Mais escolha no governo, na fé e nos eventos (G-80 a G-105, E-50 a E-60)

Parte 5 do plano da análise. A base de governo era boa, mas curta: a vaga religiosa tinha uma política só, toda fé acabava igual e só 2 eventos pediam decisão.

- **9 políticas novas (22 no total).** Obras públicas, Padrão ouro, Economia verde, Serviço militar profissional, Cartas de corso, Tolerância religiosa, Inquisição, Reforma agrária e Censo. Toda vaga tem agora 3 opções ou mais.
- **3 governos novos (14 no total).** Oligarquia (ouro das rotas, menos estabilidade), Império (metade da corrupção por distância, custo por tamanho) e Monarquia constitucional (estabilidade e ouro). Império e Monarquia constitucional trazem vaga religiosa, que antes só a Teocracia tinha.
- **4 cívicas de ramo (19 no total):** Cidadania, Direito marítimo, Sufrágio e Ambientalismo. Nenhuma outra cívica depende delas, então são escolha de verdade.
- **Fé com mais caminhos.** 4 panteões novos (8) e 6 princípios novos (12). A tela de fundar a fé troca os 9 botões combinados por duas listas, uma de fundador e uma de seguidor, com o efeito escrito em cada opção.
- **11 eventos novos com escolha (13 no total):** epidemia, grande incêndio, safra recorde, descoberta de jazida, heresia, greve, cometa, embaixada estrangeira, pirataria, fuga de cérebros e crise bancária. Os desastres dizem qual obra os teria evitado (hospital ou saneamento, aqueduto, porto, banco). A chance de evento por turno passou de 12% para 16%.
- **Troca de governo com números.** Cada governo liberado mostra quanto ouro, saber, cultura e felicidade por turno mudariam no seu império de hoje.
- A IA conhece tudo: escolhe panteão pelo terreno, sorteia os princípios, usa as políticas novas e segue uma ordem própria de governos (`GOV_RANK`).
- Correção de texto: "Vagas militars" e "Vagas civils" viraram "militares" e "civis".
- Teste novo: toda vaga com 3 políticas, efeitos dos governos e políticas novos, IA com todas as opções e as duas saídas de cada evento.

## v79 — 28/11/2026 · Cartas de gestão: quem joga em paz também tem mão (CT-20 a CT-31)

Parte 4 do plano da análise. As cartas tinham parado no desenho da v3: 12 efeitos, todos de guerra ou de estabilidade, ganhos só ao conquistar.

- **12 cartas de gestão novas**, com nome próprio em cada era (84 nomes): obra adiantada em 3 turnos, +8 de comida, ouro de caravana (+8, ou +12 com rota ativa), metade da pesquisa em andamento, +10 de cultura, fé num território vizinho, +20 de relação com uma facção, estrada pronta na hora, fim do cansaço de guerra, relatório de um rival (ouro, pesquisa, cartas e obras em fila), mercenários por 4 turnos e censo (+1 de ouro por território, até 10).
- **Dois baralhos.** Conquistar rende carta de guerra, como antes. Adotar uma cívica ou concluir uma maravilha rende carta de gestão. A mão continua com 5, e cada carta mostra de qual baralho veio (⚔ ou 🏛).
- **Duas cartas fortes ajustadas.** A que tirava metade das tropas agora tira no máximo 3. A que tomava um território com até 3 tropas só funciona contra facção com estabilidade abaixo de 50 (neutros e rebeldes seguem valendo).
- Quando uma carta não pode ser usada, o aviso diz o motivo (sem obra na fila, sem pesquisa escolhida, facção estável demais).
- A IA usa as cartas de gestão no começo do turno e descarta a que não tem uso quando a mão enche.
- A carta "+1 ação" da análise ficou de fora: as ações já não são limitadas. No lugar entrou o censo.
- Regras, tutorial e ajuda do comando Cartas atualizados. Teste novo cobre os 12 efeitos, os dois ajustes, os baralhos e o uso pela IA.

## v78 — 28/11/2026 · Atacar direto pelo território, sem etapa nem declaração (D-19, UI-43)

Pedido do Flavio: não há necessidade de botão de declarar campanha; basta selecionar o seu território e atacar o inimigo.

- O botão de declarar campanha já tinha saído na v62. O que ainda travava era a ordem: com reforços por distribuir, o clique no inimigo só mostrava "Distribua os reforços antes de atacar".
- **Agora o ataque sai em dois cliques.** Território seu e depois o vizinho inimigo. Se ainda houver reforços por distribuir, o jogo pergunta se pode colocá-los todos no território que ataca e abre a batalha; "Voltar e distribuir" mantém tudo como estava.
- Os botões de ataque na ficha da região e a lista de frentes já ficam disponíveis com reforços pendentes (`atkWhy(..., soft)`).
- Textos sem "declarar" e sem "campanha": a crônica diz que a facção "parte para o ataque" e a barra mostra "atacando".
- Teste novo com o fluxo completo; conferido com cliques reais em 1366 × 768 e 390 × 844.

## v77 — 28/11/2026 · Porto e pesca na costa de verdade; obras rurais sempre em terra (UI-42)

Continuação do pedido do Flavio de cidades e obras integradas ao mapa.

- **Porto e pesca no mar.** Em território com costa, porto e pesca saem dos pontos fixos em volta da cidade e vão para o mar junto à costa mais próxima do centro (`coastPt`), desenhados sobre a água do próprio mapa: cais, navio e barco com rede, sem lâmina d'água própria. A posição é fixa no mapa em qualquer zoom (`cstPlace`). Sem costa desenhada, vale o desenho antigo.
- **Obras rurais em terra.** Cada posição é testada contra o contorno do território; se cairia no mar ou no vizinho, recua em direção ao centro (`svp`).
- Teste novo: porto fora do contorno do território e obras rurais dentro dele.

## v76 — 28/11/2026 · Fila vazia deixa de ser pendência; obras rurais como parcelas no terreno (P-14, UI-41)

Pedido do Flavio: o "só produzir" não funcionava na prática, porque região que já tinha terminado as obras continuava aparecendo como ociosa.

- **Causa.** A v74 só tirava o aviso depois de um toque em "Só produzir" em cada região, e quase sempre sobra alguma obra possível (a França do cenário napoleônico tem 29), então a região voltava a cobrar. Mesmo com tudo construído, a ficha da região ainda abria o texto "Não quer construir aqui?" e a barra dizia "fila vazia".
- **Regra nova.** Fila vazia não é pendência. Região sem obra produz o foco dela, sem aviso, sem ponto na barra e sem exigir escolha. Saem o item do conselheiro, o estado "A decidir", o destaque amarelo e os botões "Só produzir", "deixar as regiões só produzindo" e "Voltar a avisar".
- **Obras.** Os indicadores viram Em obra, Produzindo e Com obra possível (informativo). Cada região sem obra mostra o que produz e cinco botões para trocar o foco ali mesmo, com o ganho de cada um; "Construir aqui" só aparece onde há o que construir, e região completa diz "Tudo construído por aqui".
- **Barra.** O estado de Obras mostra "só produzindo" quando não há fila.
- **Obras rurais no terreno.** Fazenda vira um retalho de lavouras, floresta um arvoredo de copas redondas e mina uma pedreira em degraus, sem o desenho de montanha; as posições variam de um território para outro.
- **Território pequeno.** A cidade encolhe quando o centro fica perto da costa (raio livre medido no contorno), para passar menos da borda em ilhas e faixas estreitas.
- Teste da v74 reescrito para a regra nova, incluindo região toda construída.

## v75 — 28/11/2026 · Cidades assentadas no relevo e cores de facção translúcidas (UI-40)

Pedido do Flavio: as cidades continuavam parecendo peças soltas; ele quer a cidade dentro do mapa, mesclada e interligada ao relevo, as cores das facções mais transparentes e um visual mais próximo de um mapa de civilização. Arte original, sem copiar nada de outros jogos.

- **Relevo à mostra na lente Dono.** Nos mapas com relevo, a lente Dono passa a mostrar o relevo colorido por baixo; a cor da facção vira um véu translúcido (36%; neutros 16%, rebeldes 50% com hachura) e a fronteira ganha a faixa na cor do dono. Névoa e territórios fora do cenário seguem opacos. As demais lentes não mudam.
- **Cidade assentada no terreno.** Sai o prato oval com contorno; entra uma mancha urbana irregular que se desfaz no chão, com duas vias principais que atravessam a cidade e continuam pelos caminhos, anel viário nas cidades grandes, quarteirões de casas pequenas com sombra, praça diante do marco e lotes para as obras urbanas.
- **Arrabaldes, hortas e arvoredo.** Casas fora dos muros ao longo das vias, canteiros na borda e árvores conforme o terreno do território (mais em floresta e selva, nenhuma no deserto).
- **Muralha que acompanha a cidade.** Muro baixo poligonal com torre em cada canto e portão onde a via sai, no lugar do anel oval grosso.
- **Traço mais leve.** Contorno fino nas construções e nas obras rurais, que agora pousam num chão que se desfaz no terreno; caminhos contínuos no lugar do tracejado. Arranha-céus mais altos no centro nas eras industrial e moderna.
- **Cidade maior de perto.** O teto de ampliação da cidade com o zoom subiu de 3,3 para 5,5, sempre limitado ao tamanho do território.
- Teste novo na bateria para o véu translúcido, a faixa de fronteira e a cidade sem prato.

## v74 — 27/11/2026 · Gestão do turno pela barra de baixo, painel sob demanda, região que só produz e formato para tablet (UI-39, P-14)

Pedido do Flavio: a gestão estava repetida, tudo ficava na lateral com rolagem enorme, a barra de baixo quase não era usada e região sem obra cobrava uma escolha mesmo quando a ideia era só produzir.

- **Construir deixou de ser obrigação.** Escolher um foco (alimentação, riqueza, ciência, cultura ou festividades) numa região sem obra agora é uma decisão: ela passa a só produzir e some dos avisos do conselheiro, do ponto na barra e do destaque nas filas. Em Obras há um botão para deixar todas as regiões sem obra só produzindo, e cada linha tem os dois caminhos lado a lado: Escolher obra ou Só produzir. Dá para desfazer na ficha da região. Território conquistado volta a pedir a decisão.
- **O painel lateral abre só quando você pede.** Ele começa fechado e o mapa ocupa a tela. Abre ao tocar num território ou pela barra de baixo: etapas do turno, Obras, Império e Cartas. No lugar das três abas há um título e um ✕. Esc fecha.
- **Indicadores sempre à vista, uma vez só.** Ouro, saber, prestígio, estabilidade, felicidade e legado saíram do painel e ficam numa faixa no topo. A barra parou de repetir esses números: Governo mostra a forma de governo, Economia as rotas, Império o avanço do objetivo.
- **Barra como centro.** Vitórias virou Império e reúne caminhos de vitória, objetivo e líder, facções e crônica. Militar ganhou Cartas. Novidades do turno e pendências aparecem na barra também no celular. Com um território seu selecionado, a barra oferece pôr todos os reforços nele.
- **Menos repetição.** O aviso de pesquisa parada aparecia em quatro lugares e agora fica na barra e no conselheiro. O título do território não se repete. Distribuir reforços não abre o painel a cada toque.
- **Menos rolagem.** Na ficha da região, cada obra ocupa uma linha com nome, custo, prazo, efeito resumido e o botão Construir; tocar abre o texto inteiro. O foco fica recolhido quando há fila. Medido no cenário napoleônico, primeiro turno, computador: Obras da França de 2023 para 1377 px de altura; filas do império de 1574 para 1197 px. Ainda rolam, mas bem menos.
- **Formato para tablet.** Pedido do Flavio. Deitado (821 a 1180 px de largura): o cabeçalho cabe em uma linha, o painel fica um pouco mais estreito e o mapa ganha a altura que o cabeçalho quebrado tomava. Em pé (600 a 820 px): mapa em metade da tela com o painel embaixo, barra com o estado de cada tema por escrito, etapas numeradas, indicadores com nome e menus centralizados. Conferido em 768 × 1024 e 1024 × 768, com toque.
- Corrigido: no celular, com o painel aberto, a página ficava mais larga que a tela e cortava texto à direita. As caixas da ficha da região ocupam a largura toda.
- Tutorial, regras e testes acompanham as mudanças. Nada muda para a IA nem no equilíbrio.

## v73 — 27/11/2026 · Rio grande de verdade vira regra do jogo (MC-05)

- **Mais territórios com rio na regra, pelo mundo real.** Escolha do Flavio. Passa a contar como "com rio" todo território cortado por um rio de grande porte real. Eram 68 de 348, agora são 148. Os 68 antigos continuam.
- **O que isso muda para quem joga.** Nesses 80 territórios novos valem o bônus de rio (+1 comida, +1 ouro, +1 saúde) e as obras de rio: irrigação, moinho, roda d'água, cais fluvial, ponte e represa. Poço e açude, que são obras de quem não tem rio, deixam de aparecer neles.
- **Critério único.** Rio grande é o de escala até 2 no mapa-múndi, até 3 no mapa das Américas e até 4 nos mapas regionais, na base Natural Earth, com trecho dentro do território pelo menos do tamanho mínimo usado no desenho. Exemplos novos: Danúbio na Áustria, Sérvia e Bulgária; Reno na Holanda e na Suíça; Don na Rússia Meridional; Ohio e Missouri no meio-oeste dos EUA; São Francisco na Bahia, Minas e Pernambuco; Araguaia e Tocantins em Goiás; Amazonas no Peru; Ob, Ienissei e Lena na Sibéria.
- **Por mapa (antes e depois):** mundo 21 e 31 de 75; Europa 1805 8 e 19 de 36; Europa 1914 10 e 21 de 46; Mediterrâneo 7 e 19 de 46; nórdico 4 e 12 de 32; Américas 3 e 9 de 27; EUA 1861 7 e 22 de 35; Brasil 1835 2 e 9 de 20; Japão 6 e 6 de 31 (a base mundial quase não tem rio japonês; ficam os já marcados).
- **Equilíbrio medido.** Bateria completa com a mesma semente (65), antes e depois: partidas de 32,2 para 31,2 rodadas em média, obras por partida de 327 para 334, vitórias por domínio de 26 para 32 em 109 partidas, dentro da variação já vista entre sementes (24 a 33). Medido com uma semente só.
- O desenho dos rios não mudou. A dica ao passar o cursor agora aparece nos 148.

## v72 — 27/11/2026 · Rios reais em todas as regiões de todos os mapas (MC-05, UI-38)

- **Todos os rios do mundo real, em todas as regiões.** Antes só os territórios que a regra marca com rio (68 de 348) tinham rio desenhado. Agora 337 de 348 territórios dos 9 mapas mostram os seus rios reais. Pedido do Flavio.
- **De onde vem o traçado.** Da Natural Earth, base aberta de rios do mundo na escala 1:10 milhões (domínio público), projetada igual a cada mapa: Reno, Danúbio, Tejo, Volga, Mississippi e afluentes, São Francisco, Tocantins, Xingu, Paraná, Congo, Níger, Ganges, Yangtzé e centenas de outros. A largura segue o porte do rio.
- **Onde a base não chega, entra o relevo.** No Japão, que tem um só rio nessa base, e em regiões pequenas de rios curtos (Ceará, Paraíba, Sicília, Dinamarca), o rio é calculado pelo escoamento na elevação real, como na v71.
- **Sem rio inventado.** Arábia, Líbia, Tripolitânia, Cirenaica e Groenlândia ficam sem rio. Rios reais que cruzam desertos, como o Nilo, aparecem. No mapa-múndi, Cuba e Taiwan são pequenos demais para a escala.
- **Regra inalterada.** Quais territórios contam como "com rio" para bônus e obras não mudou. A dica ao passar o cursor aparece só nesses.
- Em cada mapa entram os rios do porte que a escala comporta; se com isso um território ficaria vazio, entram os rios menores que ele tem de verdade.

## v71 — 27/11/2026 · Rios que seguem o relevo de verdade (MC-05, UI-38)

- **O traçado dos rios agora sai da elevação real**, a mesma que desenha o relevo do mapa. Antes era uma curva inventada entre dois pontos do território, e por isso cortava serras. Pedido do Flavio.
- **Como é calculado (`maps/rios.js`).** O terreno é enchido a partir do mar, cada ponto escoa para o vizinho mais baixo e a vazão se acumula rio abaixo. Em cada território com rio saem o rio principal, os maiores afluentes e, quando existe, um segundo rio de outra bacia. O curso corre pelos vales, serpenteia nas planícies, engrossa rumo à foz e continua no território vizinho.
- **Resultado.** Nos mapas reais aparecem os grandes sistemas no lugar certo: Amazonas com Negro e Madeira, Mississippi com Ohio e Missouri, Nilo, Danúbio, Vístula, Loire, Shinano.
- **Largura constante na tela.** O traço do rio não engrossa com o zoom: de perto continua uma linha fina sobre o vale, de longe continua visível.
- Vale para os 9 mapas com relevo. Os rios seguem só nas lentes Relevo e Terreno. Não muda regra: quais territórios têm rio continua igual.
- As projeções dos mapas saíram de `maps/relevo.js` para `maps/proj.js`, usado pelo relevo e pelos rios.

## v70 — 27/11/2026 · Mais obras militares (C-146 a C-149)

- **Torre de vigia (C-146).** +1 no maior dado de defesa com 3 ou mais tropas no território. Tecnologia: Alvenaria.
- **Estação de radar (C-147).** +1 no maior dado de defesa. Exige aeródromo. Tecnologia: Radar.
- **Abrigo antiaéreo (C-148).** +1 saúde e +1 estabilidade. Nível 2. Tecnologia: Aviação.
- **Memorial de guerra (C-149).** +1 prestígio e +1 estabilidade. Exige quartel e nível 2. Tecnologia: Arqueologia.
- Equilíbrio da v68 conferido com uma segunda semente: as vitórias por conquista foram de 33 para 28 (semente 65), depois de terem ido de 24 para 32 (semente 66). A variação é da semente, não da estação ferroviária.

## v69 — 27/11/2026 · Rios só nos mapas com relevo e cidade assentada no terreno (MC-05, UI-38)

- **Rios só nas lentes Relevo e Terreno.** Na lente Dono, das cores das facções, e nas de Zonas, Recursos e Rede o rio não aparece mais. Pedido do Flavio.
- **Cidade sem disco.** A cidade ficava sobre um disco claro com sombra, como uma peça pousada no mapa. Agora o chão da cidade se desfaz no terreno em volta, sem borda e sem sombra de disco.

## v68 — 27/11/2026 · Ponte, túnel, estação ferroviária e porto de contêineres (C-142 a C-145)

- **Ponte (C-142).** +1 ouro, e as tropas que saem do território no remanejamento andam 1 território a mais pela estrada. Exige estrada e rio. Tecnologia: Construção civil.
- **Túnel (C-143).** +1 ouro, e as obras do território deixam de custar mais por causa do relevo. Exige estrada; só em colina ou montanha. Tecnologia: Dinamite.
- **Estação ferroviária (C-144).** +2 ouro e base de suprimento, como o quartel e o porto. Exige ferrovia e nível 2. Tecnologia: Ferrovia.
- **Porto de contêineres (C-145).** +3 ouro e +1 produção. Exige porto e nível 3. Tecnologia: Computadores.
- O cais fluvial (C-141) passa a exigir Pesca e barcos, da primeira era, em vez da doutrina de navegação.
- O catálogo mostra o requisito novo "só em colina ou montanha".

## v67 — 27/11/2026 · Rios desenhados no mapa e cais fluvial (MC-05, C-141)

- **Os rios aparecem no mapa (MC-05).** Antes o rio era só uma informação do território. Agora cada território com rio mostra o curso d'água: ele nasce na divisa com o vizinho mais alto (montanha, depois colina), passa ao lado da cidade em meandros e deságua no litoral. O desenho fica sob o sombreado do relevo, como parte do terreno, e não sai dos limites do território. Passar o cursor sobre o rio diz o que ele permite construir.
- **Cais fluvial (C-141).** +1 ouro e hidrovia: o território entra na rede de bens junto com os seus outros cais fluviais e portos, sem precisar de estrada. Exige rio. Tecnologia: Navegação.
- O traçado é calculado uma vez por mapa e é sempre o mesmo para o mesmo mapa. Não muda regra nem equilíbrio; só o cais fluvial é obra nova.
- Teste novo: todo território com rio tem rio desenhado, e o cais liga à rede e exige rio.

## v66 — 27/11/2026 · Quartel com nome único e obras militares novas (C-136 a C-140)

- **Quartel existe com esse nome.** A obra mudava de nome por era (Acampamento, Quartel, Base Militar, Caserna), enquanto as regras, o manual e outras obras falavam sempre em "quartel". Agora se chama Quartel em todas as eras.
- **Depósito de suprimentos (C-136).** Base de suprimento barata, sem manutenção, para manter os 3 dados de ataque longe da capital. Tecnologia: Roda.
- **Bateria costeira (C-137).** +1 na defesa contra ataques vindos do mar. Tecnologia: Artilharia; exige litoral.
- **Fábrica de munições (C-138).** +1 nos ataques que saem do território. Exige distrito industrial e aço na rede. Tecnologia: Rifles.
- **Academia naval (C-139).** +1 travessia e +1 prestígio. Exige estaleiro. Tecnologia: Hidrografia, que passa a liberar uma obra.
- **Hospital militar (C-140).** +1 saúde e +1 estabilidade. Exige quartel. Tecnologia: Medicina, que passa a liberar uma obra.
- Manual e teste novo. O plano da análise ganhou uma seção de obras militares para as próximas partes.

## v65 — 27/11/2026 · Água: poço, açude, reservatório, roda d'água, represa e tratamento (C-130 a C-135)

Parte 1 do plano da análise completa.

- **Poço (C-130).** Só em território sem rio: +1 saúde. Tecnologia: Mineração.
- **Açude (C-131).** Só sem rio, sobre uma fazenda: +2 comida. É a irrigação de quem não tem rio. Tecnologia: Irrigação.
- **Reservatório (C-132).** Vila ou maior: +1 comida e +1 saúde. Tecnologia: Engenharia.
- **Roda d'água (C-133).** Oficina e rio: +2 produção. A tecnologia Rodas d'água passa a liberar uma obra.
- **Represa (C-134).** Com rio: +1 comida e fim das enchentes no território. **A Hidrelétrica passa a exigir uma Represa** no mesmo território. Tecnologia: Dinamite.
- **Estação de tratamento (C-135).** Cidade com saneamento: +1 saúde e −2 de poluição. Tecnologia: Ecologia.
- **Seca e enchente com prevenção.** Poço, açude, reservatório e represa protegem o estoque de comida na seca, como o celeiro; a represa impede a enchente. O aviso do evento diz qual obra teria evitado a perda.
- A IA constrói as obras novas (peso próprio, e a represa vale mais quando falta energia).
- **Correção.** O catálogo dizia "colina ou montanha" para toda obra que depende de terreno vizinho, mesmo as de selva e floresta (Seringal, Reserva Florestal, Parque Nacional). Agora mostra o terreno certo.
- Hidrelétricas já construídas em partidas salvas continuam funcionando.

## v64 — 27/11/2026 · Foco de produção da IA só no Difícil; simulações com semente (P-14, IA-22)

- **Dificuldade.** No Difícil, os impérios da IA também aproveitam a produção das regiões sem obra, sempre em comida. No Fácil e no Normal, só o jogador tem o foco. O resumo da escolha de dificuldade explica a diferença.
- **Simulações repetíveis (IA-22).** `SEED=n node test3.js` repete exatamente as mesmas partidas simuladas, o que permite comparar o equilíbrio antes e depois de uma mudança. Sem `SEED`, a semente é sorteada e impressa no começo.
- Análise completa do conteúdo (construções, tecnologias, recursos, cartas, governos, líderes, mapa) e plano em 7 partes em documento separado.

## v63 — 27/11/2026 · Foco de produção: região sem obra não fica parada (P-14)

- **Produção nunca se perde.** Território com a fila vazia passa a converter a produção ⚒ no foco escolhido: Alimentação (comida da região, sempre disponível), Riqueza (ouro, exige Comércio, rende 50% a mais na república mercantil), Ciência (saber, exige Escrita), Cultura (exige Alvenaria) ou Festividades (estabilidade, exige Construção civil, até +3 por turno no império). Antes, essa produção era desperdiçada.
- **Sem pedido de obra impossível.** Quando nada cabe na região, o painel deixa de mostrar "Construir aqui" e "Escolher obra": aparece só o foco, com o ganho por turno. A obra volta a ser oferecida quando uma tecnologia, zona ou construção a liberar.
- **Aba Obras.** O indicador "Ociosos" virou "Sem obra" e conta só os territórios em que há algo a construir. Os demais aparecem no fim da lista com o foco e o rendimento.
- **Um toque para todos.** Botão "Usar este foco em todas as regiões"; focos bloqueados mostram o cadeado e a tecnologia que falta.
- O foco vale para o império do jogador e entra no salvamento. Os impérios da IA seguem como antes: em 109 partidas simuladas, as vitórias por domínio foram 20 na v62, 33 com o foco ligado para todos e 26 com o foco só no jogador. A variação entre rodadas é grande, mas por cautela o foco ficou de fora da IA.
- Texto da doutrina de conquista atualizado (não existe mais "declarar campanha").
- Manual e teste novo (P-14).

## v62 — 27/11/2026 · Turno livre, etapas na barra e ataque sem declarar campanha (D-19, UI-37)

O turno tinha três fases fechadas: nada de obras ou governo antes de pôr os reforços, nada de gestão durante o remanejamento, e para atacar era preciso abrir um menu e declarar campanha.

- **Turno livre.** Obras, pesquisa, governo, diplomacia, comércio e recrutamento valem do começo ao fim do turno. Só a parte militar tem ordem: distribuir os reforços, atacar, remanejar. Atacar e remanejar são opcionais.
- **Única obrigação:** distribuir os reforços. Sem isso não dá para atacar, remanejar nem encerrar o turno, e o jogo diz isso por escrito.
- **Atacar sem declarar campanha.** Com os reforços distribuídos, basta clicar num território seu e num vizinho. O primeiro ataque do turno põe o império em campanha (é o que soma cansaço de guerra); turno sem ataque não soma.
- **Aviso antes de romper tratado.** Atacar quem está em trégua ou é aliado deixou de ser bloqueado: abre um aviso com as consequências daquele caso (estabilidade, acordos que acabam, opinião da facção e das outras, quem entra na guerra por defesa mútua, motivo de guerra quando houver) e a chance de vencer. Esc ou "Não atacar" não rompe nada.
- **Etapas do turno na barra inferior:** Distribuir, Atacar, Remanejar e Encerrar turno, com a etapa atual destacada, a concluída marcada e uma linha dizendo o que fazer agora. Tocar numa etapa abre os detalhes dela no painel lateral.
- **Frentes abertas.** A etapa Atacar lista no painel os melhores ataques possíveis, com tropas dos dois lados e chance de vencer; um toque abre a batalha.
- **Recusas explicadas.** Todo ataque negado diz o motivo: reforços por distribuir, remanejamento já iniciado, menos de 2 tropas, limite de conquistas do turno, frota sem travessias, capital protegida na abertura. O motivo também aparece ao lado do botão na lista de fronteiras. Antes, o limite de conquistas respondia só "Ataque indisponível agora".
- **Fronteiras revisadas.** Os 11 mapas foram comparados com o desenho, território por território. Faltava uma fronteira no mapa-múndi (Canadá Leste e EUA Oeste, que se tocam por 15 px), agora incluída. Nos demais, toda divisa desenhada é fronteira no jogo.
- **Mapa inteiro visível no computador.** O mapa agora termina acima da barra, então nenhum território fica coberto por ela. No celular a barra foi para o rodapé da tela e saiu de cima do mapa.
- **Painel lateral recolhível** (botão junto ao zoom): o mapa ocupa a largura toda e o painel reabre ao escolher algo na barra ou um território.
- **Encerrar com cuidado.** Se a pesquisa está parada ou há proposta diplomática sem resposta, encerrar o turno pede confirmação.
- Carta de reforços pode ser usada em qualquer momento antes do remanejamento. Tutorial, guia do iniciante, busca e manual reescritos para o fluxo novo.

## v61 — 27/11/2026 · Barra de comandos: estado, pendências, busca e teclado (UI-36)

A barra da v60 mostrava onde ficam os comandos. Faltava dizer como o império está, por que um tema pede atenção e ajudar quem não sabe em que tema procurar.

- **Estado em cada tema (computador):** sob o nome, o que importa agora: tropas ou "em campanha", obras na fila, avanço da pesquisa, estabilidade, prestígio ou propostas, ouro e saldo do turno, legado e meta. No celular, o estado aparece no alto do menu aberto.
- **Pendências dentro do menu:** o ponto dourado agora se explica. Ao abrir o tema, o aviso do conselheiro vem no alto, com o botão que resolve ("Há vaga de política livre", Ver políticas). Militar avisa de territórios em risco; Economia, de vaga de rota.
- **Busca (lupa, tecla B ou /):** escreva o que quer fazer com as suas palavras, como "atacar", "ouro", "paz" ou "construir", e a busca mostra os comandos que servem, com custo, explicação e motivo quando apagados. Sem acento e sem maiúscula também vale. Enter aciona o primeiro resultado. Tutorial, Regras e Salvar também são encontrados.
- **Teclado:** M abre Militar, E abre Economia, setas andam pelos itens, Esc fecha e devolve o foco ao tema. Os itens apagados agora recebem foco e são lidos por leitor de tela junto com o motivo (antes eram pulados).
- **Correção:** com muitos itens, as linhas do menu se espremiam e cortavam o texto no celular; agora o menu rola.
- Tutorial com o passo da busca (34 passos); atalhos novos na janela de atalhos.

## v60 — 27/11/2026 · Barra de comandos: tudo a um toque, com explicação (UI-35)

O painel tinha virado uma rolagem longa. Para declarar campanha era preciso estar na aba Império, na seção Ações, e rolar por baixo do conselheiro e do guia: numa tela de 1000 px de altura o botão ficava fora da vista. As janelas (tecnologias, governo, diplomacia) estavam numa fileira, as ações noutra, bem abaixo, sem dizer o que faziam a não ser passando o mouse.

- **Barra de comandos fixa sob o mapa**, sempre visível, em qualquer aba e também no celular: Militar, Obras, Pesquisa, Governo, Diplomacia, Economia e Vitórias.
- **Um toque abre o tema; cada item se explica.** Nome, custo, o que faz e, quando não dá para usar, o motivo por escrito ("Falta ouro: custa 4 e você tem 3", "Posicione os reforços primeiro"). Antes o motivo só aparecia ao passar o mouse, o que não existe no celular.
- **Ponto dourado** no tema que tem pendência: pesquisa não escolhida, território sem obra, vaga de política, governador sem posto, proposta diplomática.
- **Menos movimentos.** Declarar campanha, recrutar, festividades, impostos, rotas e as janelas de governo e diplomacia saíram de 3 a 4 movimentos com rolagem para 2 toques sem rolagem; Obras, Pesquisa e Vitórias, para 1.
- **Painel mais curto.** Saíram a fileira de janelas e o bloco "Ações do império"; a aba Império fica com indicadores, relatório, conselheiro e guia.
- Clique fora ou Esc fecha o menu; a caixa de batalha sobe para não cobrir a barra.
- Tutorial atualizado: os passos de cada tema abrem o menu correspondente e iluminam os itens (33 passos).

## v59 — 27/11/2026 · Rivais que reagem a quem domina o mapa (IA-20, IA-21)

Até aqui cada rival jogava sozinho: quem saía na frente crescia sem resposta, e isso vale também para o jogador que dispara. Agora os rivais leem o mapa.

- **Coalizão contra a potência dominante (IA-20).** Passada a abertura, quem tiver pelo menos 18% do mapa e 35% mais territórios que o segundo colocado vira a ameaça comum. Os rivais passam a mirar os territórios dela primeiro, procuram trégua entre si com mais frequência e aceitam mais fácil, e uma trégua antiga com ela (5 rodadas ou mais) pode ser rompida. Aliados dela ficam de fora.
- **O jogador é avisado.** Um aviso aparece na hora, a crônica registra e o topo das ações explica o que muda: se é você quem domina, reforce as fronteiras; se é um rival, é a hora de atacá-lo junto com os outros.
- **Capital guardada (IA-21).** O rival com a capital ameaçada põe os reforços nela antes de atacar.
- **Celular:** a fileira de lentes do mapa esmaece no fim, mostrando que rola para o lado.
- **Equilíbrio medido lado a lado (3 partidas por facção):** em Sengoku a distribuição de vencedores segue espalhada (7 clãs vencem, como antes). Em Regências os Farrapos continuam vencendo a maioria (13 de 15 antes, 11 a 13 de 15 depois): a coalizão não resolve esse cenário, cuja vantagem vem da posição inicial. Uma primeira versão, que proibia atacar a partir da capital ameaçada, travava as facções de um território só e foi descartada.

## v58 — 27/11/2026 · Jogar no celular sem perder o mapa de vista (UI-32 a UI-34)

Joguei turnos inteiros pela interface, no computador e numa tela de 390 px, anotando cada atrito. No computador o fluxo está redondo; os problemas reais estavam no celular e em duas telas comuns aos dois.

- **Celular: mapa preso no alto (UI-32).** Antes, ao tocar num território, a ficha e as fronteiras ficavam abaixo da dobra: era preciso rolar e o mapa sumia. Agora o mapa ocupa a parte de cima e fica fixo; o painel rola por baixo dele, com as abas Império, Obras e Região sempre à vista. A barra do alto ficou em duas linhas estáveis (o estado do turno encurta com reticências) e o botão de atalhos de teclado some no toque.
- **Tecnologias: o que dá para pesquisar vem primeiro (UI-33).** A tela abria com mais de vinte tecnologias já conhecidas antes da primeira pesquisável. As conhecidas agora ficam recolhidas numa linha por era ("22 já conhecidas"), que abre com um toque.
- **O turno abre onde importa (UI-34).** A partir da segunda rodada, a sua vez começa em Império, Ações, com o relatório "Desde o seu último turno" e o conselheiro; no celular a tela rola até o relatório.
- **Tutorial ajustado ao novo desenho:** no celular o foco iluminado não invade as abas nem a barra de ação, e o alvo nunca fica atrás do mapa.

## v57 — 27/11/2026 · Tutorial guiado (UI-31)

Um tutorial que ensina o jogo dentro do próprio jogo: a tela escurece e só a função explicada fica iluminada, com um cartão ao lado dizendo o que ela é e como usar.

- **31 passos, a tela inteira.** Barra da partida, mapa, marcador de território, lentes, zoom, as três etapas do turno (Reforços, Ações e guerra, Remanejar), as abas Império, Obras e Região, os seis indicadores, Tecnologias, Governo e fé, Diplomacia, Vitórias, Personagens, Comércio, Conselheiro, relatório da rodada, cartas, filas de obras, ficha e fronteiras do território e como vencer.
- **Onde abrir.** Botão "Tutorial guiado" na abertura de cada partida e botão "Tutorial" na barra do alto, a qualquer momento da sua vez.
- **Não mexe na partida.** O tutorial só troca de aba para mostrar cada coisa; ao sair, aba, seleção e zoom voltam ao que estavam.
- **Teclado e leitor de tela.** Setas ou Enter avançam, seta para a esquerda volta, Esc sai; o foco fica preso no cartão e cada passo é anunciado. Respeita a preferência por menos movimento.
- **Celular.** O cartão nunca sai da tela nem cobre o que explica: quando falta espaço, a página rola o alvo para junto do cartão.
- Os textos foram conferidos contra as regras do jogo (fila de 3 obras, 5 cartas, 8 portes, vitórias a partir de 1/3 da partida).
- O manual (Regras) ainda descrevia os quatro pontinhos de porte, retirados na v54; foi corrigido.

## v56 — 27/11/2026 · Mapa legível em qualquer zoom (UI-30)

A v54 trocou os pontinhos por placas escuras com nome e porte. De perto ficava bom; com o mapa inteiro na tela, as caixas cobriam as províncias, "ALDEIA" se repetia dezenas de vezes e as cidades miúdas viravam ruído, sobretudo no celular. Esta versão corrige isso com níveis de detalhe.

- **De longe:** só cores dos donos, tropas e nomes em texto com contorno, sem caixa. Nada cobre o formato das províncias.
- **Porte só quando informa.** "Vila", "Cidade" e "Metrópole" aparecem sob o nome; "Aldeia", que é o ponto de partida de quase todo território, não aparece mais no mapa (continua no painel e na dica do território).
- **Cidade só quando dá para ler.** O desenho da cidade e das melhorias de um território surge quando ele tem tamanho na tela para isso; antes disso não é desenhado.
- Conferido no mapa inteiro, em zoom médio e de perto, em três cenários (Sengoku, Segunda Guerra, Guerras Púnicas), no desktop e em tela de 390 px.

## v55 — 27/11/2026 · Relatório da rodada e abertura protegida (UI-29, D-18)

- **Desde o seu último turno (UI-29).** Quando a vez volta para você, o topo das ações traz um relatório do que aconteceu enquanto os rivais jogavam: territórios que você perdeu e para quem, ações contra você, territórios ganhos, o que mudou no seu império (obras, pesquisa, fome, deserção) e, no mundo, o saldo de cada rival ("Clã Takeda: 4 → 7 territórios"), quem foi eliminado e as três maiores potências. Antes, tudo isso ficava enterrado na Crônica e o jogador voltava ao turno sem saber o que tinha mudado.
- **Mapa mostra o que mudou.** Territórios seus que trocaram de mãos desde o último turno ficam com o marcador pulsando (ou com contorno fixo, para quem reduz animações).
- **Abertura protegida (D-18).** Capitais não podem ser atacadas nas primeiras rodadas: 4 na partida curta, 8 nas demais (antes, só na primeira). Jogando o Sengoku pela interface, clãs de um território só eram eliminados na rodada 3, antes de qualquer decisão fazer efeito. O aviso aparece no relatório e no motivo de recusa do ataque.
- **Placas sem sobreposição.** A placa que bateria em outra ou num marcador vizinho some até você aproximar o mapa. "Crescendo" virou uma seta ▲ ao lado do porte.

## v54 — 27/11/2026 · Cidade integrada: placa, obras urbanas e caminhos (UI-28)

- **Placa da cidade no lugar dos pontinhos (UI-28).** Os quatro pontinhos acima do número de tropas indicavam o porte da cidade (de 1 a 4), mas ninguém conseguia adivinhar isso. Saíram. Cada território tem agora uma placa com o nome e o porte por extenso (Aldeia, Vila, Cidade, Metrópole), com a borda na cor do dono; quando a cidade está a caminho do próximo porte, a placa diz "crescendo".
- **Obras urbanas dentro da cidade.** Templo, feira, oficina, quartel, aqueduto, observatório, anfiteatro e maravilha aparecem como prédios entre as casas, dentro da muralha. A cidade alarga para recebê-los.
- **Obras rurais ligadas por caminhos.** Campos, pasto, pesqueiro, mata, mina, porto e pista ficam espalhados pelo território, ligados ao portão da cidade por caminhos de terra. Um caminho desce do portão até a guarnição, onde chegam as estradas entre territórios.

## v53 — 27/11/2026 · Cidades e paisagem de verdade no mapa (UI-27)

- **Cidades no lugar dos ícones (UI-27).** Cada território povoado mostra uma cidade desenhada em volume sobre o terreno: casas, ruas de chão batido, árvores em volta e um marco no centro. A aldeia tem três casas; a metrópole, quinze, com muralha de pedra, torres e portão.
- **Estilo por época e cenário.** Antiguidade com casas de terraço e templo em degraus; Idade Média com telhados de barro e torre de menagem; Sengoku com telhados escuros e castelo de vários andares; era da pólvora com ardósia; guerras mundiais com quarteirões de alvenaria; Guerra Fria com torres de vidro.
- **Capital e muralha.** A capital hasteia bandeira. Castelo, forte ou muralha construídos no território viram a muralha da própria cidade, em vez de um ícone solto.
- **Melhorias na paisagem.** Campos lavrados, pasto cercado com gado, pesqueiro com barco, serraria na mata, mina com entrada e minério, oficina com chaminé, feira de tendas, porto com navio, templo de colunas, aqueduto, observatório, acampamento militar, anfiteatro, pista de pouso e monumento dourado para as maravilhas. Tudo original, desenhado em vetor.
- **Escala que cabe no território.** O tamanho de cada cidade segue a distância até o vizinho mais próximo, então nada invade a província ao lado em mapas apertados. Mapas com territórios pequenos (como a Europa no mapa-múndi) ganham zoom máximo maior, até 16 vezes.

## v52 — 26/11/2026 · Conselheiro de turno, chance e risco nas fronteiras (UI-25, UI-26)

- **Conselheiro de turno (UI-25).** No topo das ações do império, uma lista do que está parado ou esquecido neste turno, cada linha com o botão que resolve: pesquisa não escolhida, territórios sem obra, cívica que a cultura já paga, vaga de política livre, panteão disponível, governador sem território, grande figura à espera, vaga de rota comercial, proposta diplomática sem resposta e territórios em risco. A barra de ação mostra o número de pontos de atenção ao lado do botão de encerrar o turno, sem bloquear nada.
- **Chance antes de atacar (UI-26).** Na aba Região, cada botão Atacar traz a chance de vencer atacando até o fim, já com os bônus de dado dos dois lados, em verde, amarelo ou vermelho. Não é mais preciso abrir a batalha para saber.
- **Risco de perder.** Cada vizinho inimigo mostra o risco de ele tomar o seu território, e o cartão do território ganha a etiqueta "em risco" quando passa de 50%.
- **Perdas esperadas.** O painel de batalha diz quantas tropas sobram, em média, quando o ataque vence.
- **Diplomacia por escrito.** Cada facção tem um detalhe que diz o que cada proposta faz e, quando ela recusaria, o motivo. Antes isso só aparecia ao passar o mouse, o que não existe no celular.

## v51 — 26/11/2026 · Aba Obras, governo em abas, personagens e criação em passos (UI-21 a UI-24)

- **Aba Obras (UI-23).** O painel passa a ter três abas: Império, Obras e Região. As obras saíram do meio das ações do império e ganharam espaço próprio, com três seções:
  - **Filas:** todos os territórios, com os ociosos no topo e em destaque, a fila de cada um, apressar e retirar. Não é mais preciso "Ordenar obras" antes.
  - **Construir:** as obras por finalidade. Cada ficha mostra custo, manutenção, efeito, de onde ela vem e o que ela abre, e um botão por território onde cabe, já com o prazo em turnos. As bloqueadas dizem o que falta.
  - **Cadeias:** a árvore de cada obra base até as que dependem dela, com a tecnologia exigida e a marca do que você tem, do que pode construir e do que falta.
- **Governo, cultura e fé (UI-21).** A tela se divide em Governo, Políticas, Cívicas e Crenças. O governo atual fica no topo; cada outro governo mostra a diferença de vagas em relação ao atual e, se bloqueado, a cívica que falta com o custo. Políticas vêm agrupadas pelo tipo de vaga, com as vagas em uso, e as bloqueadas agora aparecem com o motivo. Cívicas mostram o que liberam, a que levam e em quantos turnos a cultura alcança o custo. Panteões e princípios da fé têm o efeito escrito, não só na dica.
- **Personagens (UI-22).** Três seções: Líder, Grandes figuras (barra de progresso, de onde vêm os pontos e o que cada uma faz ao ser usada) e Governadores. Os governadores são nomeados ali mesmo, território por território, com a indicação de quando cada tipo vale mais.
- **Criação da partida (UI-24).** Três passos numerados (facção, líder, ajustes) e um resumo que diz o que a dificuldade, a duração e os líderes rivais mudam.
- O botão Obras saiu dos atalhos do Império (a aba faz esse papel; a tecla O continua valendo) e as sub-abas do Império cabem numa linha só.

## v50 — 26/11/2026 · Painel por seções, fichas de construção, relevo e mar (UI-17 a UI-20, D-17, T-19)

- **Correção: facção sem território continuava viva.** No caso relatado (Sengoku, Clã Miyoshi com 0 territórios e em guerra), a eliminação só era marcada em conquista direta. Quem perdia o último território por revolta, influência ou evento ficava "vivo" e impedia a vitória. Agora a checagem é geral e roda a cada turno.
- **Motivo dos dados (UI-19).** Quando o ataque rola 2 ou 1 dado, o painel de batalha diz por quê e o que resolve: poucas tropas (1 fica de guarnição), desembarque pelo mar, longe do suprimento, pântano. A ofensiva contínua para sozinha quando os dados caem, e você decide se segue.
- **Painel por seções (UI-17).** Império ganhou quatro sub-abas: Ações, Objetivo, Facções e Era e crônica. Região ganhou três: Fronteiras, Obras e Detalhes (terreno, jazidas, saúde e rendimento). Reforçar e recrutar ficam sempre acima das sub-abas.
- **Fichas de construção (UI-20, C-300).** Na sub-aba Obras, as opções vêm agrupadas pela finalidade (zonas, comida, produção, ouro, saber, estabilidade, guerra, estradas e mar, cidade, maravilhas). Cada grupo explica quando vale a pena; cada ficha mostra custo, prazo neste território, manutenção, efeito e o que ela abre na cadeia. O que já existe no território aparece listado com o efeito. O catálogo completo segue os mesmos grupos.
- **Rotas (T-19).** A tela de comércio mostra as vagas, o rendimento de cada rota ativa e um botão Fechar: fechar é grátis e libera a vaga na hora, para trocar por outra melhor. Lista até 30 rotas possíveis e explica o que cada tipo pede e rende.
- **Guerra pelo mar (D-17).** Supremacia naval: com a frota pelo menos 2 travessias acima da do defensor, o desembarque rola 3 dados mesmo sem porto. Se a frota do defensor for maior que a sua, ele ganha +1 na defesa contra o desembarque. As fronteiras por mar e a linha da frota explicam travessias e regras na dica.
- **Mapa em relevo (UI-18).** Cidades e construções deixaram o medalhão escuro: são desenhos com contorno, volume e sombra sobre o terreno, e a cidade cresce com o porte, de aldeia a metrópole.

## v49 — 26/11/2026 · Abas Império e Região, fronteiras com ações (UI-15, UI-16)

- **Diagnóstico das fronteiras.** Conferi as divisas dos 11 mapas contra a geometria: toda divisa desenhada está na lista de vizinhos. O que falhava era a influência, que recusava com uma frase genérica. No caso relatado (Uesugi no Sengoku), Aizu e Dewa é cidade-estado e os outros vizinhos custavam mais prestígio do que havia.
- **Recusa com motivo.** A influência agora diz por que não vale: sem fronteira, capital, cidade-estado (só o suserano anexa) ou prestígio insuficiente, com o custo e o saldo. O ataque também: campanha não declarada, trégua, poucas tropas, sem frota, capital protegida na 1ª rodada.
- **Painel em duas abas (UI-15).**
  - **Império:** indicadores, alertas, pesquisa, objetivo, ações do império (campanha, festas, impostos, agitadores, câmbio, rotas, obras do império), cartas, tecnologia, facções e crônica.
  - **Região:** o território selecionado. Clicar no mapa abre esta aba; Esc ou a tecla I voltam para Império.
- **Fronteiras com ações (UI-16).** A aba Região lista todos os vizinhos, por terra e por mar, com dono, tropas e relação. Cada linha traz os botões que cabem: Atacar, Influenciar (com o custo) e Mover. Botão desligado explica o motivo na dica. Num território alheio, os vizinhos seus trazem "Atacar daqui". O nome do vizinho seleciona o território.
- **Ações dentro da região.** Reforçar (+1 ou todas), recrutar e construir direto no território, com a fila logo abaixo. Recrutamento e obras abrem sozinhos; não é mais preciso "Ordenar obras" antes.
- **Mapa.** As fronteiras do território selecionado ficam marcadas com contorno pontilhado. A seleção continua ao trocar de fase.
- O clique no mapa (território seu, depois o vizinho) continua funcionando como antes.

## v48 — 26/11/2026 · Painel de facções (UI-13)

- Cada facção mostra uma barra de poder (a fatia dela nos territórios das facções), tropas, estabilidade e cartas.
- A opinião sobre você aparece como número, com os motivos na dica: comércio, fé, fronteira, tratados e agravos.
- Quem está segurando o objetivo ou passou de 75% de uma vitória ganha o aviso "⚠" em vermelho.
- Relação, opinião e botões de diplomacia ficam numa segunda linha, e o nome não espreme mais.
- A IA já usa influência e diplomacia. O contador antigo das simulações lia só as 80 últimas linhas da crônica, por isso marcava quase zero.

## v47 — 26/11/2026 · Corrida ao objetivo (V-11)

- **Antes:** no modo Curto, o objetivo era cumprido antes da rodada 20 e a partida acabava assim que a vitória liberava.
- **Agora:** os turnos seguidos do objetivo só começam a contar quando a vitória libera. Ao cumprir o objetivo, a facção é anunciada a todos e vira alvo. A IA entra em campanha e mira a capital e os alvos dela.
- O objetivo pede 60% do legado da duração (eram 50%). No modo Curto, é preciso segurá-lo por 3 turnos (eram 2).
- **Simulações no modo Curto** (6 partidas por cenário, rodada final):

  | Cenário | v45 | v47 |
  |---|---|---|
  | Sengoku | 20 a 30, quase tudo por objetivo | 22, 25, 30, 30, 31, 46 (objetivo, dominação, econômica, legado) |
  | Vikings | 23 a 28, noruegueses 5 de 6 | 23, 28, 33, 35, 36, 37 (5 vencedores diferentes) |
  | Queda do Ocidente | Ocidente 6 de 7 | 32 a 58; Ocidente 3, Oriente 3 (na bateria do `npm test`, ainda Ocidente 6 de 7) |

## v46 — 26/11/2026 · Agitação saturada e cansaço do invadido (D-15, D-16)

- **Causa encontrada:** nas Regências, o Império perdia cerca de 40 de estabilidade por rodada. Quatro rivais pagavam agitadores e usavam a carta de agitação na mesma rodada, cada um tirando 15. Além disso, cada província perdida somava 2 de cansaço de guerra.
- **Agitação saturada (D-16):** na mesma rodada, só a primeira agitação contra uma facção (ação ou carta) vale inteira; as seguintes valem 1/3.
- **Cansaço do invadido (D-15):** perder territórios soma cansaço só uma vez por rodada.
- **Regências:** o Império volta a 3 tropas por província, porque com 4 o soldo não fechava e as tropas desertavam. Os Farrapos começam com estabilidade 60 (era 75).
- **Simulações no modo Médio** (8 partidas): a Queda teve 4 vencedores diferentes, e a Secessão passou a terminar entre as rodadas 8 e 79, com mediana perto de 30. Nas Regências, o Império voltou a vencer algumas partidas (3 de 10), mas os Farrapos ainda levam a maioria. O cenário original tem 14 rodadas, e quem derrota o rival principal cedo leva o mapa.

## v45 — 26/11/2026 · Equilíbrio de três cenários e última resistência (D-14)

- **Última resistência (D-14).** A capital de quem tem até 2 territórios defende com +1. Facções de uma só província não caem mais no primeiro ataque.
- **Queda do Ocidente.** As duas Romas não começam mais em trégua, então não formam aliança automática para vencer juntas. Roma Ocidental começa com 4 tropas na capital (era 6). Hunos, visigodos, vândalos e francos ganham 2 tropas cada.
- **Regências.** O Império começa com 4 tropas por província (era 3) e estabilidade 50 (era 40). Farrapos começam com 5 tropas (eram 7). Cabanos, balaios e sabinos com 6 (eram 8, 7 e 8).
- **Secessão.** União começa com 5 tropas por estado e Confederação com 6 (eram 3 e 4).
- **Simulações no modo Médio** (6 partidas por cenário). A rodada em que cada partida acabou e quem venceu:

  | Cenário | v43 | v45 |
  |---|---|---|
  | Queda do Ocidente | Ocidente vence 6 de 7 | 46 a 96; Ocidente 4, Oriente 2 |
  | Regências | 9 a 83; Farrapos 4 de 5 | 8, 9, 11, 27, 72, 121; Farrapos 4, Império 1, Balaios 1 |
  | Secessão | 8, 8, 10, 11, 43, 104 | 17, 21, 36, 38, 43, 121 |

- **Ainda em aberto:** os Farrapos ainda vencem a maioria nas Regências, e duas partidas de Regências terminaram antes da rodada 12.

## v44 — 26/11/2026 · Quadro de informações (UI-10, UI-13)

- **Quadro do império.** Cabeçalho com líder, traço e governo. Seis indicadores em blocos: ouro líquido, saber, prestígio, estabilidade (com cansaço), felicidade (com cultura) e legado (com a meta). Cada um tem dica com a explicação.
- **Alertas em destaque:** crise, instabilidade, cansaço de guerra, povo infeliz e ouro negativo aparecem num bloco próprio, com o que acontece.
- **Pesquisa e atalhos:** linha da pesquisa atual com botão "Escolher pesquisa"; botões de tecnologias, governo, diplomacia, vitórias, personagens, obras e rotas, com o atalho de teclado na dica. Os poderes do líder ficam num bloco recolhível.
- **Cartão do território.** Dono e relação com você em destaque; seis indicadores (tropas, porte, comida líquida com o consumo, produção, ouro, saber); fichas para capital, fortificação, ocupação, suprimento, movimento e recrutas; construções inativas marcadas.
- **Ordem do painel:** império, território, fase, cartas, tecnologia, facções e crônica. A tecnologia virou um resumo com link para a árvore e as regras da era.

## v43 — 26/11/2026 · Freios da conquista: desgaste da blitz e guerra defensiva (D-12, D-13)

Segunda entrega da revisão. Nas simulações da v41, várias partidas acabavam por dominação antes da rodada 10, mesmo no modo Médio de 120 rodadas.

- **Desgaste da blitz (D-12).** Os ataques continuam ilimitados.
  - As 3 primeiras conquistas de cada turno são livres.
  - A partir da 4ª, cada conquista custa estabilidade (4, depois 8, 12…) e deixa 1 tropa para trás.
  - A barra de ação mostra quantas conquistas você já fez e o custo da próxima. A janela de batalha avisa antes do ataque.
  - A IA para de avançar quando a estabilidade cairia abaixo de 45, salvo para tomar uma capital.
- **Guerra defensiva (D-13).** Antes, a facção invadida acumulava cansaço de guerra e parava de atacar. Agora, quem perdeu território na rodada anterior contra-ataca.
- **Regras e levantamento:** os dois freios entraram em "Freios da guerra" e no levantamento (D-12, D-13).
- **Simulações no modo Médio** (4 a 6 partidas por cenário). Antes e depois, a rodada em que cada partida acabou:

  | Cenário | v41 | v43 |
  |---|---|---|
  | Napoleônicas | 18, 41, 47, 53 | 44, 53, 54, 62 |
  | Regências | 7, 9, 10, 34 | 9, 20, 23, 58, 67, 83 |
  | Queda do Ocidente | 14, 26, 71, 105 | 84, 88, 105, 111 |
  | Sengoku | 28, 60, 74, 82 | 36, 55, 56, 68 |
  | Secessão | 6, 7, 14, 94 | 8, 8, 10, 11, 43, 104 |

- **Modo Curto, todas as facções:** a Secessão passou da média de 7,5 para 16,5 rodadas.
- **Ainda em aberto:**
  - A Secessão continua decidida cedo, porque são só duas facções.
  - O Império do Ocidente vence 6 de 7 na Queda.
  - Os Farrapos vencem 4 de 5 nas Regências.
  - No modo Curto, o objetivo costuma ser cumprido assim que a vitória é liberada, na rodada 20.

## v42 — 26/11/2026 · Revisão de usabilidade: ação do turno sempre à vista

Primeira entrega da revisão completa (UI-10 e UI-13 do levantamento, mais as regras de UX do projeto). A auditoria mediu contraste, alvos de toque, transbordo em 360 px, tempo de carga e erros de console nas telas de criação, abertura e turno.

- **Barra de ação fixa.** A fase atual, o que falta fazer e o botão principal ("Ir para as ações", "Remanejar", "Encerrar turno") ficam sempre visíveis: no rodapé do painel no computador e no rodapé da tela no celular. Antes, o botão ficava abaixo da dobra.
- **Atalhos de teclado.** Enter faz a ação da fase; Esc fecha janelas; 1 a 6 trocam a lente; + − 0 controlam o zoom; T, G, D, V, P, O, C, S e R abrem os painéis. A tecla ? e o botão ⌨ mostram a lista.
- **Painéis recolhíveis.** Cartas, Tecnologia, Facções e Crônica abrem e fecham pelo título, com teclado também. No celular, Cartas, Tecnologia e Crônica começam fechados. A escolha fica salva no navegador.
- **Celular.** O mapa ocupa 58% da tela e começa aproximado na sua capital.
- **Acessibilidade (WCAG AA).**
  - Foco do teclado visível em tudo.
  - Botões com pelo menos 28 px de altura, e 40 px em telas de toque.
  - Nenhum texto abaixo de 12 px.
  - Nomes de facção com cor escura são clareados até o contraste 4,5:1, na abertura e nas batalhas.
- **Tooltips:** na estabilidade, na rodada (quando a vitória é liberada) e nas linhas das facções.
- **Medições:** a página carrega em cerca de 0,3 s, sem erros no console. A auditoria não achou nenhum texto com contraste abaixo do AA.

## v41 — 26/11/2026 · Líderes em todos os cenários (L3, L4 e L5)

Partes L3 a L5 do levantamento dos líderes. Agora todas as 112 facções têm de 2 a 3 líderes.

- **Idade Média (L3):** 90 líderes em 40 facções.
  - Vikings: Haroldo Cabelo Belo, Ragnar, Ivar, Gutrum, Rurik, Olegue, Alfredo, o Grande, Odo de Paris.
  - Mongóis: Gêngis Khan, Subutai, Yelü Chucai, Jalal al-Din, Razia Sultana.
  - Cruzadas: Ricardo, Leonor da Aquitânia, Guilherme Marshal, Barbarossa, Saladino, Averróis.
  - América pré-colombiana: Axayácatl, Tlacaelel, Nezahualcóyotl, Pachacútec, Túpac Yupanqui, Zipa Saguamanchica.
  - Sengoku: Nobunaga, Hideyoshi, Shingen, Kenshin, Motonari, Kobayakawa.
- **Séculos XIX e XX (L4):** 78 líderes em 31 facções.
  - Secessão: Lincoln, Grant, Sherman, Lee, Jackson.
  - Regências: Feijó, o futuro Caxias, Araújo Lima, Garibaldi, Negro Cosme.
  - Grande Guerra: Hindenburg, Ludendorff, Mustafa Kemal, Clemenceau, Foch, Brusilov, Putnik.
  - Segunda Guerra: Churchill, Montgomery, de Gaulle, Jukov, Roosevelt, Eisenhower, Nimitz.
  - Guerra Fria: Kennedy, McNamara, Adenauer, Kruschev, Castro, Zhou Enlai.
- **Fantasia (L5):** 20 líderes originais nos dois mundos (O Trono de Cinzas e Crônicas das Runas).
- **Mundo gerado (L5):** cada facção recebe três líderes, tirados do nome dela. A mesma facção sempre dá os mesmos líderes.
- **Equilíbrio:**
  - Takeda Shingen ficou só com o crescimento mais rápido. Em 60 partidas simuladas do Sengoku, as vitórias dos Takeda caíram de 27 para 19.
  - Shimazu e os sassânidas ficam com poderes modestos.
## v40 — 26/11/2026 · Líderes escolhidos na criação da partida (L1 e L2)

Partes L1 e L2 do levantamento dos líderes. O Conselho de papéis da v37 sai do jogo.

- **Escolha do líder.** Na criação da partida, depois da facção, aparecem os cartões dos líderes. Cada cartão traz:
  - nome e anos;
  - retrato histórico;
  - traço (Gênio Tático, Defesa Tenaz e os outros);
  - poder próprio.

  O líder vale a partida toda. A sucessão só abre a crise de sucessão; não troca mais o líder nem o traço.
- **Biblioteca de 18 poderes (LD-ED a LD-CT):**
  - bônus por construção, terreno e capital;
  - rotas comerciais e abastecimento;
  - crescimento e saber, além do ramo militar mais barato;
  - reforços e dados de ataque ou defesa;
  - travessias, estabilidade e cansaço de guerra;
  - prestígio por turno ou por conquista;
  - maravilhas, obras na fila e governo sem anarquia;
  - diplomacia, ouro e cartas.

  Os bônus de região aparecem no Rendimento da região com ⚜ e o nome do líder.
- **Guerras Napoleônicas:** 19 líderes nas 7 facções. Por exemplo, Napoleão, Talleyrand e Carnot; Pitt, Nelson e Wellington; Kutuzov e Speransky; Selim III e Mahmud II. O primeiro líder de cada facção é o de antes.
- **Antiguidade (L2):** 42 líderes nas 18 facções.
  - Guerras Púnicas: Cipião, Fábio Máximo e Marcelo; Aníbal, Asdrúbal e Hanão.
  - Crise do século III: Galieno, Aureliano e Cláudio II; Zenóbia e Odenato.
  - Queda do Ocidente: Estilicão, Honório e Gala Placídia; Teodósio II, Antêmio e Pulquéria; Rugila e Átila; Alarico, Genserico.

  Os sassânidas, que já venciam muito, ficam com poderes modestos.
- **Outros cenários:** continuam com o líder de sempre até as partes L3 a L5.
- **Líderes rivais:** históricos (o primeiro da lista) ou sorteados, à escolha na criação.
- **Painel e Personagens:** mostram o poder do líder.
- **Regras:** novo parágrafo "Líderes".
- **Salvamento:** guarda o líder de cada facção. Salvamentos antigos carregam com o primeiro líder.
## v39 — 26/11/2026 · Revisão da interface

Parte v30 do plano de aprimoramento (revisão de interface).

- **Celular:**
  - o mapa ocupa a largura da tela, sem a faixa vazia embaixo;
  - as lentes ficam numa linha só, que rola de lado;
  - a legenda, os botões do topo e o título ficam menores.
- **Guia da primeira partida, terceira etapa:**
  - lentes e legenda;
  - Rendimento da região e Resumo do império;
  - Árvore de tecnologias;
  - Abastecimento.

  Os passos de qualquer etapa agora contam quando você clica no botão certo.
- **Regras:**
  - parágrafo novo "Regiões", sobre rendimento, os 8 portes, moradia, empregos e abastecimento;
  - a árvore explica a revelação gradual;
  - "No mapa" descreve os 8 portes e as construções desenhadas.
## v38 — 26/11/2026 · Árvore mais funda: 20 tecnologias novas

Parte v28 do plano de aprimoramento (pesquisa por passos), segunda etapa.

- **20 tecnologias novas (KN-01 a KN-20)** nas eras que tinham menos:
  - Idade Média: de 11 para 16;
  - Idade Moderna: de 9 para 14;
  - Era Atômica: de 8 para 11;
  - Era da Informação: de 8 para 11;
  - futuro próximo: de 3 para 7.
- **Cada uma melhora uma construção que já existe:**
  - Idade Média: Rotação de culturas (+1 comida por fazenda), Heráldica (+1 prestígio por castelo), Cartografia (+1 ouro por porto), Herbalismo (+1 comida por hospital), Rodas d'água (+1 produção por moinho).
  - Idade Moderna: Anatomia, Contabilidade, Nova agricultura, Urbanismo e Hidrografia.
  - Era Atômica: Logística moderna, Administração pública e Medicina preventiva.
  - Era da Informação: Robótica, Genômica e Finanças digitais.
  - Futuro próximo: Computação quântica, Nanotecnologia, Agricultura vertical e Cidades inteligentes.
- **Livro-razão:** o bônus aparece em cada região, com o nome da tecnologia.
- **Árvore:** as tecnologias novas entram na revelação gradual da v36, ligadas às existentes por pré-requisitos.
## v37 — 25/11/2026 · Conselho de papéis

Parte v29 do plano de aprimoramento. O levantamento está no documento "Soberania: levantamento do Conselho de papéis".

- **Opção ao criar a partida:** "Conselho de papéis", desligada por padrão.
- **A rodada:** com o Conselho ligado, cada rodada começa com as facções escolhendo um papel.
  - A ordem vai do maior prestígio ao menor. O desempate é pelo legado.
  - Cada papel só pode ser escolhido uma vez por rodada. Quem escolhe depois vê o que já foi tomado, mas não por quem.
- **Os 8 papéis**, que valem só naquela rodada:

  | Papel | Efeito |
  | --- | --- |
  | ⚔ General | +3 tropas de reforço |
  | 💰 Mercador | +3 ouro e +2 por rota comercial ativa |
  | 🏗 Arquiteto | +2 ⚒ em cada região com obra na fila |
  | 📜 Erudito | +50% de saber |
  | 🕊 Diplomata | +4 prestígio e +10 de relação com todos |
  | 🗝 Espião | anula o papel da facção que ele mirou e ganha uma carta |
  | 🕯 Sacerdote | +10 de estabilidade |
  | 🧺 Coletor | +1 ouro por região povoada |

- **Painel e registro:** o painel mostra o seu papel da rodada. O registro mostra o conselho inteiro e as anulações do Espião.
- **IA:** escolhe pelo que precisa.
  - Guerra ou ameaça pesam para o General.
  - Estabilidade baixa pesa para o Sacerdote.
  - Uma pesquisa quase pronta pesa para o Erudito.
  - Um rival à frente no legado pesa para o Espião.
- **Correção:** o meio-porte (v25) não era salvo. Agora é.
- Teste novo: papéis únicos por rodada e o efeito do Coletor. Simulação com o Conselho ligado em três cenários, sem erros.
## v36 — 25/11/2026 · Árvore de tecnologias revelada aos poucos

Parte v28 do plano de aprimoramento (pesquisa por passos), primeira etapa.

- **Revelação gradual:** a árvore mostra inteiro só o que você já sabe e o que pode pesquisar agora.
  - O passo seguinte aparece como silhueta tracejada: "❔ Por descobrir", com o custo e a tecnologia que falta.
  - O resto fica oculto. Cada era diz quantas tecnologias ainda estão escondidas.
- **Progresso à vista:** cada tecnologia que dá para pesquisar mostra quanto o saber acumulado já cobre e quantos turnos faltam.
- **Trocar de pesquisa não perde nada:** o saber fica guardado e vai para a próxima escolha. O painel agora diz isso.
- Teste novo: a árvore esconde o que está longe e as silhuetas não podem ser pesquisadas.
## v35 — 25/11/2026 · Rotas de abastecimento entre regiões

Parte v27 do plano de aprimoramento: rotas entre regiões.

- **Abastecimento:** uma região sua manda a sobra de 🍞 comida ou ⚒ produção para outra região sua.
  - Leva até 2 por turno, ou 3 com estrada nas duas pontas.
  - Só sai a sobra: comida acima do consumo da população, ou produção da região de origem. Quem recebe não repassa o que recebeu, então não há cadeias nem ciclos.
  - A comida entra no crescimento da região de destino. A produção entra na fila de obras dela.
- **Caminho:** por terra, até 6 passos por regiões suas não ocupadas, ou por mar, com porto nas duas pontas.
- **Corte:** se um inimigo ocupa a origem, o destino ou o caminho, a rota fica cortada até a ocupação acabar. No mapa, o arco fica vermelho.
- **Custo e limite:** abrir custa o mesmo ouro de uma rota comercial. O limite é 1 rota, mais 1 a cada 4 regiões, e não conta no limite de comércio.
- **Painel da região:** a nova seção "Abastecimento" abre e fecha as rotas. Mostra o que entra e o que sai, e o livro-razão lista cada rota com a sua causa.
- **No mapa:** arcos amarelos para comida e laranja para produção.
- **IA:** socorre com comida uma região sua que passa fome.
## v34 — 25/11/2026 · Legenda nas lentes do mapa

- As lentes **Terreno, Zonas, Recursos e Rede** ganham uma legenda no canto inferior esquerdo do mapa:
  - Terreno mostra só os tipos que aparecem no mapa, com ícone e cor.
  - Zonas mostra as zonas já construídas. Sem nenhuma, explica que fazendas, minas e mercados criam zonas.
  - Recursos separa luxo, jazidas comuns e territórios sem jazidas.
  - Rede separa núcleo, ligado, seu fora da rede e outros.
- A legenda some nas lentes Dono e Relevo.
- Teste novo cobre a legenda. O teste da lente de relevo aceita o relevo real (o Brasil agora tem relevo).
## v33 — 25/11/2026 · Mundo, EUA e Brasil com divisas reais e relevo

Com esta versão, os dez mapas históricos têm divisas reais e relevo. Agora entram o mapa-múndi (Segunda Guerra Mundial e outros cenários globais), os EUA de 1861 e o Brasil regencial.

- **Divisas reais** (Natural Earth admin-1 1:10m), tiradas das divisões atuais:
  - no mundo, a Sibéria, os Urais e o Extremo Oriente seguem os oblasts russos;
  - nos EUA, cada território segue a lista dos seus estados;
  - no Brasil, cada território segue as siglas das suas províncias.
- **Projeções reais:** Albers nos EUA, Mercator no Brasil e Natural Earth no mundo. É a mesma projeção do relevo, por isso serras e divisas se alinham.
- **Relevo real**, com estradas que contornam serras:
  - as Rochosas e os Apalaches;
  - a Serra do Mar e o Planalto Central;
  - os Andes, o Himalaia e o Tibete.
- **Desertos por caixas de longitude e latitude**, e não mais por faixa de latitude:
  - o Saara, a Arábia, o Irã e o Thar ficam cor de areia;
  - o interior da Austrália também;
  - a Índia, a China e o Mediterrâneo continuam verdes.
- `maps/real.mjs` aceita partes por lista de estados de um país e ganhou mais apelidos de países (RD Congo, Costa do Marfim, Timor-Leste e outros).
- Vizinhanças recalculadas; as travessias por mar foram mantidas.
## v32 — 25/11/2026 · Mediterrâneo, Nórdico e Américas com divisas reais e relevo

A reforma visual chega a mais três mapas: o Mediterrâneo (Guerras Púnicas, Crise do séc. III, Queda de Roma e Cruzadas), o Nórdico (Era Viking) e as Américas antes de Colombo.

- **Divisas reais** (Natural Earth admin-1 1:10m) em todos os três, com o mesmo método da Europa. Exemplos:
  - a Caledônia segue os condados da Escócia;
  - Gália e Hispânia seguem as regiões atuais;
  - os Andes, a Amazônia e o Cerrado seguem estados e departamentos.
- **Relevo real**, com estradas que contornam serras:
  - na Europa, os Alpes escandinavos, a Islândia e os Pireneus;
  - no Oriente, o Atlas, o Tauro e o Zagros;
  - na América do Sul, os Andes, com os picos nevados.
  - No Mediterrâneo, o Saara e a Arábia ficam cor de areia.
- **Correções do `maps/real.mjs`:**
  - Uma divisão entra no mapa pela posição dela no desenho, e não por um quadro lon/lat fixo. Assim a Caledônia e a Dinamarca, ao norte do quadro antigo, entram.
  - Divisões de um país que nenhuma caixa pegava (Rondônia, entre duas caixas) passam ao território do mesmo país mais próximo, até 1,5° de distância. Antes ficavam como buracos.
  - A terra de fundo usa só o que aparece na tela.
  - As definições de território desses mapas ficam em `maps/defs-real.mjs`, copiadas do `maps-build.mjs`.
- Vizinhanças recalculadas; as travessias por mar foram mantidas.
- O arquivo do jogo vai a cerca de 3 MB.
## v31 — 25/11/2026 · Europa com divisas reais e relevo de verdade

A reforma visual feita no Japão chega aos dois mapas da Europa: o de 1805 (cenário napoleônico) e o de 1914 (Grande Guerra).

- **Divisas reais.** Os territórios eram recortes retos de países por caixas de latitude e longitude. Agora são somas de divisões administrativas reais (departamentos, regiões, províncias; Natural Earth admin-1 1:10m, domínio público).
  - A divisão entra no território quando o seu centro cai no país e na caixa da definição antiga. Por isso as divisas internas (França Norte e Sul, as três Alemanhas, as Rússias, Itália, Turquia) seguem limites de verdade, em vez de linhas retas.
  - Ilhas distantes (Canárias, Açores, Svalbard) ficam de fora pelo quadro do mapa.
  - A terra fora do jogo (Rússia além dos Urais, Saara, Oriente Médio) também é desenhada com as divisões reais.
  - Novo script: `maps/real.mjs` (genérico; os próximos mapas entram por configuração).
- **Simplificação que respeita a topologia.** Os pontos são encaixados numa grade e simplificados por Douglas-Peucker, mas só entre as pontas de cada divisa. Assim os dois vizinhos simplificam a divisa do mesmo jeito e não sobram frestas. Cada mapa ficou com cerca de 160 KB.
- **Relevo real** (AWS Terrain Tiles), com estradas que contornam serras, nos dois mapas: Alpes, Pireneus, Cárpatos, Cáucaso, Atlas e os planaltos da Anatólia e do Irã.
- **Cinturão desértico.** Na visão Relevo, a terra baixa ao sul de 34°N puxa para a cor de areia (Saara e Arábia), em vez de verde. A transição é gradual e as montanhas mantêm as próprias cores.
- As vizinhanças foram recalculadas pelas divisas reais; as travessias por mar foram mantidas.
- O arquivo do jogo passa de 1,5 MB para 2,4 MB por causa dos desenhos e do relevo.
## v30 — 25/11/2026 · Japão sem faixas cinzas nem frestas

Correções que o Flavio apontou no mapa do Japão.

- **Faixas cinzas na costa:** a terra de fundo ("terra fora do jogo") ainda trazia o Japão no traçado antigo, mais grosseiro. Ela aparecia como faixas e manchas cinzas onde a costa velha passava da nova. Agora o fundo traz só os outros países.
- **Frestas entre províncias:** os dois lados das divisas cortadas (Owari/Mikawa e Tōtōmi/Suruga) recebiam linhas sinuosas sorteadas de forma diferente, e sobrava um corte entre eles. Agora os dois lados usam a mesma linha.
- **Simplificação do desenho:** agora os pontos são encaixados numa grade fina, então vizinhos que dividem uma divisa caem exatamente nos mesmos pontos.
- O relevo e o traçado das estradas foram recalculados sobre o desenho corrigido.
## v29 — 25/11/2026 · Construções desenhadas no mapa

Terceira etapa da reforma visual. O Flavio pediu que as construções deixassem de ser emojis listados lado a lado e quase sobrepostos, e que tivessem imagens condizentes.

- Cada território mostra as suas construções como pequenos desenhos em medalhões, distribuídos em volta do emblema e acima do nome.
  - São 16 desenhos: fazenda, pasto, pesca, floresta, mina, indústria, mercado, porto, templo, obras públicas, saber, exército, defesa, espetáculos, aviação e maravilha. A maravilha leva um medalhão dourado.
  - Todas as construções do jogo, de todas as eras, caem em uma dessas classes.
  - Construções da mesma classe viram um medalhão só, com o número ao lado.
  - Passar o mouse mostra a classe e a quantidade.
- A povoação também tem desenho, conforme o nível: aldeia (uma casa), vila (duas casas), cidade (casas e torre) e metrópole (prédios).
- Os medalhões crescem com o zoom (até 2,4 vezes) e somem na visão geral, quando os nomes somem, para não poluir o mapa.
- As visões Terreno, Zonas e Recursos continuam com os ícones próprios de cada uma.
- Novo teste: a capital tem o desenho da povoação, e toda construção tem desenho.
## v28 — 25/11/2026 · Estradas com traçado de verdade

Segunda etapa da reforma visual do mapa, a pedido do Flavio: estradas que não sejam retas e que contornem montanhas.

- No Japão, cada estrada entre dois vizinhos segue o caminho mais barato sobre a elevação real, por dentro dos dois territórios. Ela foge das encostas íngremes e dos picos e prefere vales, passos de montanha e a costa. O traçado é calculado uma vez pelo `maps/relevo.js` (novo arquivo `maps/relevo/japao-r.json`) e embutido pelo `build.js`.
- Nos mapas que ainda não têm relevo real, a estrada vira uma curva suave que cruza a divisa no ponto mais próximo da reta entre os centros.
- Cada tipo de estrada tem seu desenho, com contorno escuro por baixo:
  - trilha (estrada de terra) tracejada;
  - estrada pavimentada clara;
  - ferrovia com dormentes;
  - autoestrada larga e laranja.
- A largura das linhas não muda com o zoom.
- As rotas de comércio são desenhadas em arco, em vez de linha reta.
- Novo teste: as estradas saem com traçado curvo, e o Japão tem os traçados calculados.
## v27 — 25/11/2026 · Japão com divisas reais e relevo de verdade

Atende ao retorno do Flavio sobre as divisas ruins e o relevo "infantil". É a primeira etapa da reforma visual do mapa.

- Divisas reais no mapa do Japão. Antes as províncias eram recortes retos de caixas de latitude e longitude, o que gerava losangos como Bizen e Mimasaka. Agora cada território é a soma de províncias atuais do Japão (Natural Earth, 1:10 milhões, domínio público), agrupadas nas províncias do período Sengoku. Onde a divisa antiga corta uma província atual (Owari e Mikawa em Aichi; Tōtōmi e Suruga em Shizuoka), o corte segue a linha histórica aproximada, com traçado sinuoso. A costa ganhou o detalhe de 1:10 milhões. As vizinhanças foram recalculadas pelas divisas reais. Novo script: `maps/japao-real.mjs`.
- Relevo real: elevação de verdade (AWS Terrain Tiles, dados abertos), cerca de 1,2 km por pixel.
  - Em todas as visões, um sombreado de montanhas e vales fica sobre as cores dos donos.
  - Na visão Relevo, o terreno aparece colorido por altitude: planícies verdes, serras marrons e picos claros. Os impérios aparecem só pela faixa da fronteira.
  - Novo script: `maps/relevo.js`. As imagens ficam em `maps/relevo/` e o `build.js` as embute no arquivo do jogo.
- Terra neutra ficou mais clara quando há relevo, para o sombreado aparecer.
- Por enquanto só o Japão tem divisas reais e relevo real; os outros mapas vêm nas próximas versões. A v26 (visão Relevo simples) não chegou a ser publicada.
## v26 — 25/11/2026 · Visão de relevo e relevo que pesa

Quarta parte do plano de aprimoramento. A visão de relevo fica num botão, como o Flavio escolheu; o mapa político continua sendo o padrão.

- Nova visão Relevo (botão ao lado de Dono): cada território é desenhado com o seu terreno, com marcas próprias: montanhas, colinas, árvores, selva, dunas, estepe, tundra e alagado. Os impérios aparecem só por uma faixa da cor do dono por dentro da fronteira, sobre as linhas de divisa da v22.
- O relevo pesa mais:
  - Moradia: planície fértil +1; montanha, deserto, tundra e pântano −1.
  - Obras em montanha e pântano custam 25% a mais. As estradas continuam com o custo próprio de antes.
- A defesa por relevo continua como antes. Regras atualizadas e teste novo para a visão de relevo.
## v25 — 25/11/2026 · Oito portes, moradia e empregos

Terceira parte do plano de aprimoramento: mais níveis de cidade, cada um com ganhos e custos, e crescimento que depende de comida, moradia e empregos.

- 8 portes: aldeia, povoado, vila, vila grande, cidade, cidade grande, metrópole e megalópole. O território cresce um porte por vez, com metade do estoque de comida de antes por passo; o ritmo total até a metrópole é o mesmo. Os portes "grandes" dão +1 produção e +1 ouro (megalópole também +1 saber) e consomem 1 comida a mais.
- Moradia: quantos portes o território comporta. Base 3, +1 com rio, litoral ou capital, +2 com aqueduto, +2 com saneamento, +1 com hospital ou celeiro. Substitui a antiga exigência de aqueduto e saneamento para subir de nível; na prática, as mesmas obras continuam abrindo caminho para cidade e metrópole.
- Empregos: o nível dá alguns, cada zona dá 2 e cada obra que rende dá 1. Desempregados custam 1 ouro cada por turno e impedem o crescimento.
- Com fome, o território perde só um porte, não um nível inteiro.
- Painel da região: porte atual (de 8), o que falta para crescer e a conta de moradia e de empregos com as causas. O marcador do mapa mostra o meio passo com um ponto meio aceso.
- Regras atualizadas (o "+1 ação a cada 3 cidades" saiu, porque não há mais pontos de ação).
- Equilíbrio (partidas simuladas, curtas): Sengoku termina em média na rodada 24,1, e o modo Civilização na 52,4.
## v24 — 25/11/2026 · Turno sem limite de ações

Segunda parte do plano de aprimoramento. Atende ao pedido do Flavio de tirar o limite de ações por turno, no estilo dos jogos de império por turnos, com ataques ilimitados enquanto houver tropas (escolha dele no cartão de decisão).

- Acabaram os pontos de ação. Quem limita o turno agora é o ouro, as tropas e o prestígio.
- Ataques sem teto: acabou o limite de conquistas por turno. A campanha continua sendo declarada no turno, não custa nada e soma cansaço de guerra a cada turno em que fica ativa.
- Recrutar, ordenar obras e câmbio continuam com seus botões, agora sem custo.
- Algumas ações seguem valendo 1 vez por turno para não virarem repetição infinita: festividades e impostos extraordinários; agitadores contra cada facção; espião em cada território; enviado a cada cidade-estado.
- Regras, guia da primeira partida e textos dos botões atualizados.
- Equilíbrio (partidas simuladas, curtas): Sengoku termina em média na rodada 25,5 (antes 29,9). Ainda vencem com mais frequência Shimazu, Takeda e Uesugi. Napoleônico: rodada 25,9, vencedores variados. Crise do séc. III: rodada 51,6.
## v23 — 25/11/2026 · Região que mostra o que produz, resumo do império e cores distintas

Primeira parte do plano de aprimoramento (v23 a v30) pedido pelo Flavio: o império como soma das regiões.

- Painel da região com livro-razão: comida, produção, ouro, saber e prestígio, cada um com o líquido e a lista de causas: relevo, rio, litoral, capital, porte, cada obra (e as tecnologias, políticas e governo que a reforçam), jazidas exploradas, crença, rotas internas e maravilhas. As perdas aparecem em vermelho: consumo da população, corrupção pela distância da capital, estabilidade baixa e ocupação. Também diz quanto falta de comida para crescer e o que impede o crescimento.
- Resumo do império (botão no painel da região): tabela com o líquido de cada região, a soma, os ajustes que valem para o império todo (governo, felicidade, rotas, maravilhas, dificuldade) e o que entra por turno. Clicar numa região leva até ela no mapa.
- Cores das facções: nova paleta de 12 cores bem distantes entre si. Cada facção fica com a cor da paleta mais próxima da sua cor original. Antes havia 35 pares de facções com cores parecidas, como Oda e Ōtomo no Sengoku ou Aiúbidas e Almóadas nas Cruzadas; agora não há nenhum.
- Os rendimentos não mudaram: o cálculo é o mesmo, agora com o registro de cada causa (teste novo confere a soma).
## v22 — 25/11/2026 · Fronteiras desenhadas a partir das divisas reais

Atende ao retorno do Flavio sobre marcações sem nome e vizinhos que não contavam como fronteira (imagem do Sengoku).

- Marcações sem nome: eram partes de territórios desenhados em vários pedaços (Shinano, Goiás, Mato Grosso, Alto Amazonas e outros). As linhas entre os pedaços de um mesmo território sumiram; agora cada território aparece como uma peça só.
- Fronteiras calculadas: o mapa descobre de que lado de cada trecho de contorno está cada vizinho e desenha três tipos de linha. Costa em traço firme, divisa entre territórios do mesmo dono em pontilhado discreto e divisa entre impérios em traço forte com halo claro, para enxergar a extensão de cada império de longe.
- Vizinhanças que o desenho mostrava e a lista não tinha: Hyuga e Higo, Mino e Mikawa e Tōtōmi, Kai e Sagami e Musashi, Shinano e Echigo (Japão) e Germânia Ocidental e Marcomânia (Mediterrâneo). Nova varredura de todos os mapas: nenhuma divisa desenhada sem ligação.
## v21 — 25/11/2026 · Mapa mais claro: travessias, fronteiras e porte dos territórios

Atende ao retorno do Flavio sobre ligações entre vizinhos, demarcações e o tamanho dos territórios.

- Varredura de todos os mapas (16 cenários e o modo Civilização em quatro tamanhos): as vizinhanças por terra batem com o desenho. Os casos restantes são frestas de 2 a 7 unidades entre territórios que de fato fazem fronteira (Maranhão e Bahia, Mino e Echizen, entre outros), e a ligação foi mantida.
- Travessias por mar agora vão de costa a costa, do ponto de litoral mais próximo de cada lado. Antes a linha ia de centro a centro e cruzava terra (por exemplo, Grão-Pará até a Corte atravessando o Brasil), parecendo uma fronteira errada. Quando nem a linha de costa a costa escapa da terra, só os dois portos aparecem.
- Cada travessia tem dica ao passar o mouse ("Travessia por mar: A e B"). Conserto: a névoa de guerra escondia a travessia errada quando o mapa tinha ligação pela borda.
- Terra fora do jogo agora é hachurada e identificada, para não parecer um território sem demarcação.
- Porte do território no marcador: quatro pontos acima do número de tropas (1 aldeia, 2 vila, 3 cidade, 4 metrópole). A dica do território mostra nome, porte e tropas. Ermo vazio não mostra pontos.
- Nomes de territórios também não cobrem mais os marcadores vizinhos.
- Regras: novo parágrafo "No mapa" explica número, pontos, travessias e terra hachurada.

## v20 — 25/11/2026 · Guia da primeira partida e exportação no link online

Continuação das pendências da revisão (UI-12 completo).

- UI-12: guia em camadas no painel lateral. A etapa 1 acompanha o turno básico (reforços, campanha, ataque, obra, pesquisa, fim do turno); a etapa 2 apresenta comércio, diplomacia, governo e vitórias. Cada passo se marca sozinho quando você o faz, e o guia pode ser ocultado. O progresso fica guardado no navegador.
- Mapa: os nomes de territórios que se sobreporiam são escondidos, mostrando primeiro os seus e as capitais. Ao aproximar, os demais aparecem.
- Exportar arquivo agora funciona dentro do link online (pede confirmação antes de salvar). Fora dele, continua baixando direto.

## v19 — 25/11/2026 · Revisão geral de usabilidade

Revisão depois do roteiro completo, olhando o jogo no computador e no celular.

- Capitais não podem ser atacadas na primeira rodada. Antes, um povo podia ser eliminado antes de jogar a primeira vez.
- Reforços: o botão travado agora diz quantas tropas faltam posicionar ("Posicione 3 tropas para seguir").
- Reforços: bônus negativos aparecem como "-1", não mais "+-1".
- Sem pesquisa escolhida, o painel traz um botão "Escolher pesquisa" que abre a árvore.
- Celular: barra do topo mais compacta, abas da tela inicial quebram linha em vez de sair da tela, lentes do mapa não encostam no zoom.
- Fim de partida: o gráfico de pontos diz o intervalo de rodadas e que as cores são as da tabela.
- O texto do modo Civilização fala do futuro próximo (era 8), não mais da Era da Informação.

## v18 — 25/11/2026 · Acabamento (parte 15 do roteiro)

**Parte 15** (UI-09 a UI-12, UI-14, E-35, crises de era, S-23, T-21, K-120 a K-122)

- UI-11: o painel de batalha mostra a chance de vencer atacando até o fim, com os mesmos bônus de dado do combate.
- UI-09: o painel lateral traz as notícias desde o seu último turno (eventos do mundo e o que aconteceu com você).
- UI-14: no fim da partida, gráfico de pontos de cada facção ao longo das rodadas e linha do tempo dos marcos (eras, maravilhas, revoltas, capitais perdidas, vitórias à vista).
- UI-12: na primeira vez que você abre comércio, diplomacia, governo, personagens, vitórias, catálogo ou tecnologias, uma dica curta explica o sistema.
- UI-10: a dica do ouro separa a renda das rotas.
- T-21 (modo Civilização): mercado mundial na tela de comércio. Compre o acesso a um bem por 5 turnos; o preço sobe quando poucos produzem.
- S-23 (modo Civilização): classes sociais. Muitos eruditos sem universidade, mercadores sem rota, artesãos sem luxo ou camponeses sem templo custam felicidade. A dica da felicidade mostra as classes.
- Crises de era (modo Civilização): a cada virada de era, 10 rodadas de queda de impérios, invasões em ondas ou, da era industrial em diante, crise do petróleo.
- E-35: o acidente nuclear deixa o território inutilizável por 20 turnos.
- Era 8, Futuro próximo (K-120 a K-122): inteligência artificial (+20% de saber), fusão (usina de fusão) e colonização espacial, que agora é a tecnologia da colônia espacial.
- Fora desta versão: UI-12 em camadas por cenário (a dica de primeira vez cobre o essencial) e UI-13 em gaveta (o painel já se ajusta ao celular).

## v17 — 25/11/2026 · Modo Civilização (parte 14 do roteiro)

**Parte 14** (MC-01 a MC-08, MC-10 a MC-16, MC-20 a MC-24, S-26, F-17, E-01 a E-07, IA-09, IA-10)

- Nova aba **Civilização** na tela inicial. O mundo é gerado na hora:
  - MC-01: tamanho pequeno (40 territórios, 4 povos), médio (70, 6), grande (110, 8) ou enorme (160, 10).
  - MC-02: continentes, pangeia, arquipélago ou mar interior.
  - MC-03: territórios em polígonos de Voronoi, agrupados em regiões de 4 a 8.
  - MC-04 e MC-05: clima pela latitude (tundra nos polos, selva no equador, desertos nas faixas secas), serras por relevo e rios que descem delas.
  - MC-06: jazidas por terreno, e cada capital tem por perto terra boa, um estratégico e um luxo.
  - MC-07: maravilhas naturais (+2 ouro e +1 prestígio a quem as tiver).
  - MC-08: semente. O mesmo código gera o mesmo mundo, e o jogo salvo refaz o mundo pela semente.
- MC-10 a MC-13 e S-26: cada povo começa com uma vila e tropas; o resto é ermo. Funde aldeias (gasta 1 nível de uma vila vizinha) ou erga postos avançados (só ouro), com custo que sobe a cada fundação.
- MC-11: névoa de guerra. Você só vê o que é seu e o que faz fronteira com você; satélites revelam tudo.
- MC-14 e MC-15: tribos atacam os vizinhos e dão ouro quando dispersadas, e com o tempo algumas viram cidades-estado. Ruínas dão tesouro, tecnologia, tropas ou mapas a quem chega primeiro.
- MC-16: povos gerados com nome, cor, líder e uma cultura inicial (agrícola, marítima, nômade ou montanhesa) que dá uma habilidade.
- MC-21 e MC-22: calendário de 3000 a.C. até hoje, mais rápido no começo; dá para começar na Idade Média ou na Idade Moderna.
- E-01 a E-07: o mundo muda de era (nomes das cartas, aviação) quando alguém chega à tecnologia da era seguinte.
- F-17: grande explorador, que nasce das ruínas e revela o mapa.
- IA-09: cada líder tem uma agenda (admira maravilhas, teme exércitos grandes, aprecia a paz, respeita a ciência), que aparece no motivo da relação.
- A IA funda aldeias e corre atrás de ruínas, jazidas e maravilhas naturais. O modo entra no teste automático de partidas IA contra IA (IA-10).
- Fora desta versão: IA-01 a IA-05, IA-08 e IA-11 (a IA atual já cobre o básico); MC-25 (o jogo já roda todo no navegador); a era 8 fica para a parte 15.
- Consertos: soltar o dedo ou o mouse fora do mapa deixava o toque seguinte travado; o teste de interface clica no centro do território.

## v16 — 25/11/2026 · Vitórias completas (parte 13 do roteiro)

**Parte 13** (V-01 a V-08, V-10, aviso de ameaça)

- V-01, V-02 e V-08 continuam: dominação, objetivo do cenário e legado.
- V-03 **Ciência**: depois do Programa Espacial, três projetos em sequência no mesmo território: lançamento de satélite, pouso tripulado e colônia espacial. Quem toma o território leva o projeto.
- V-04 **Cultura**: o turismo (um quarto da cultura, maravilhas, museus, polos turísticos, parques e jogos mundiais) se acumula e precisa passar do dobro da cultura acumulada de cada rival, com mínimo de 250.
- V-05 **Diplomacia**: 20 pontos de favor no Congresso Mundial. Vale 1 por voto do lado vencedor, 2 por sediar os jogos e 1 por cidade-estado protegida a cada sessão.
- V-06 **Economia**: metade do ouro do mundo (reservas, e cada filial vale 5), com mínimo de 120, por 10 turnos; ou 4 monopólios de luxo.
- V-07 **Fé**: sua fé é a maioria dos territórios de todas as facções vivas e segue 70% dos territórios do mundo.
- V-10 **Ecológica**: o mundo fica 20 turnos com pouca poluição enquanto você lidera as energias limpas (parques solares, hidrelétricas e reservas, no mínimo 2).
- As vitórias novas só valem da metade da partida em diante.
- **Aviso de ameaça**: quem passa de 75% de uma vitória gera um alerta para todos, e as outras facções gostam menos dela (−20 de relação).
- Painel **Vitórias** com o seu progresso e o do líder em cada uma. O cenário pode escolher quais vitórias ficam ligadas.
- Conserto: o jogo salvo agora guarda todos os dados da facção (governo, cívicas, cultura, fé, personagens, vitórias). Antes, parte deles se perdia ao carregar.

## v15 — 25/11/2026 · Eras industrial a informação (parte 12 do roteiro)

**Parte 12** (K-60 a K-117, C-13, C-14, C-27 a C-30, C-45 a C-53, C-66, C-74 a C-76, C-86 a C-89, C-95, C-96, C-107 a C-114, C-123 a C-125, C-128, C-129, C-210 a C-215, A-08 a A-12, A-25 a A-29, L-06, L-09, L-10, T-04 a T-07, T-19 a T-22, S-15, G-09 a G-11, DP-40 a DP-42)

- K-60 a K-117: **38 tecnologias novas** em quatro eras (Revolução Industrial, Era Moderna, Era Atômica e Era da Informação), cada uma com seu grupo no painel de tecnologias. Os cenários da Grande Guerra, da Segunda Guerra e da Guerra Fria começam sabendo as eras anteriores à sua.
- **Bens manufaturados**: aço, máquinas, químicos, combustível, tecidos, energia, eletrônicos, bens de consumo e borracha saem de construções, não de jazidas, e entram na rede como qualquer bem. As cadeias são reais: a siderúrgica pede ferro e carvão, a metalúrgica pede aço e energia, a montadora pede máquinas, borracha e combustível.
- Z-12 a Z-17: zonas cultural, industrial, energética, turística, tecnológica e aeroespacial.
- **Construções novas**: aquicultura, agroindústria, seringal, reserva florestal, mina profunda, poço de petróleo, plataforma marítima e salina; tecelagem, siderúrgica, metalúrgica (+25% de produção), indústria química, refinaria, montadora, fábrica de bens de consumo, farmacêutica e fábrica de chips; shopping, escola pública, laboratório, centro de pesquisa, museu, rádio e TV, estádio, parque nacional, polícia e bairro residencial; base aérea, antiaéreo e silo de mísseis; termelétricas, hidrelétrica, usina nuclear e parque solar; ferrovia, rodovia, trem de alta velocidade, canal e aeroporto.
- C-210 a C-215: Grande Canal Marítimo, Exposição Universal (tecnologias industriais 20% mais baratas), Estátua Monumental, Sede das Nações (+2 votos), Programa Espacial e Rede Mundial de Dados (+10% de saber e ouro).
- C-123 a C-125 e L-06: pela ferrovia as tropas andam até 4 territórios, pelo trem de alta velocidade até 6; entre aeroportos seus há ponte aérea.
- A-08 a A-12 e A-25 a A-29: infantaria de linha (anula a cavalaria), motorizada (anda 1 a mais), blindados (+2 fora de terreno fechado), mecanizada (+2 no ataque e na defesa), forças especiais (ignoram as defesas construídas), encouraçados, submarinos, porta-aviões e mísseis. K-89: com trincheiras, quem fica parado ganha +2.
- L-09 e L-10: exército de 6+ em terra ocupada come da capital e, sem comida, perde tropa; frota inimiga maior ao lado corta suas rotas marítimas.
- T-04 a T-07: rota oceânica (+5 ouro), oleoduto, rota aérea de carga (não sofre bloqueio) e rede digital entre capitais (+2 saber de cada lado).
- T-19 a T-22: política de tarifas, monopólio de luxo (60% do mundo: +2 felicidade e +1 ouro por rota) e filiais de corporações pela bolsa de valores (+2 ouro cada).
- S-15 e E-25: **poluição** de indústrias e termelétricas tira saúde; reservas e renováveis limpam. Com muita poluição no mundo, o mar sobe e vêm secas.
- G-09 a G-11: regime de partido único, planejamento central e tecnocracia corporativa, com as cívicas Nacionalismo, Ideologias de massa e Globalização.
- DP-40 a DP-42: o **Congresso Mundial** nasce quando metade do mundo conhece a diplomacia moderna. A cada 15 rodadas vota duas resoluções (embargo ao líder, proibir mísseis, jogos mundiais, ajuda ao mais fraco, limite de poluição); você vota no painel de diplomacia.
- Usina nuclear tem pequeno risco de acidente. Armas nucleares ficam fora do jogo.
- A IA abre filiais e lança mísseis.
- Conserto: um comentário da parte 11 apagava sem querer o bônus de ouro da república e o ajuste de saber dos governos.
- Desempenho: tecnologias e tropas de cada facção ficam guardadas por turno, para a IA não recalcular tudo a cada obra que avalia.

## v14 — 25/11/2026 · Personagens e eventos (parte 11 do roteiro)

**Parte 11** (F-01 a F-03, F-10 a F-16, F-30 a F-38, E-10 a E-13, E-20 a E-34)

- F-01 e F-02: cada facção tem um **líder** com nome e o traço da facção. Nas monarquias, a sucessão vem a cada 25 a 40 turnos; nas repúblicas, há eleição a cada 20. O novo líder sorteia um traço. E-28: sucessão com estabilidade abaixo de 30 abre uma crise, e um quarto dos territórios apoia um pretendente rebelde.
- F-03: **governadores** (intendente: obras 25% mais rápidas; prefeito: +15 de estabilidade local; tesoureiro: +2 ouro). Você tem 1, mais 1 a cada 4 cívicas, e os nomeia no painel do território.
- F-10 a F-16: **grandes figuras**. Cientista, engenheiro, mercador, artista, general, almirante e profeta acumulam pontos com as construções certas (o general, com conquistas). Quem chega primeiro ao custo leva a figura, e o custo sobe 50% para todos. As figuras ficam no painel **Personagens** para usar quando quiser.
- F-30 a F-38: **espionagem** (exige Escrita; 1 ação e 3 ouro): ver obras e tropas, roubar tecnologia, sabotar obra, sabotar rota, fomentar revolta e propaganda (exige Imprensa). O dado precisa passar do risco mais a defesa do alvo (polícia secreta, tribunal, prefeito). O espião pego custa −20 de relação e dá motivo de guerra ao alvo.
- E-10 a E-13: **pontos de era** por marcos (maravilha, a primeira do mundo vale mais; fé fundada; capital tomada; rota marítima). A cada quarto da partida vem uma era de ouro (+1 ação e +5 de estabilidade local), sombria (−10 de estabilidade) ou heroica (de sombria direto a muitos pontos: +2 ações).
- E-20 a E-34: **eventos**. Quarentena na epidemia, peste continental na Idade Média, seca, enchente, terremoto, corrida do ouro, invenção inesperada, mecenas, crise financeira (eras industriais em diante), horda nômade na estepe e no deserto, e cisma da fé com reforma. A revolta camponesa e a migração em massa trazem escolhas para o jogador.
- A IA nomeia governadores, usa as figuras e rouba tecnologia de quem está à frente.
- Fora desta parte: E-25 (clima, parte 12). G-54 (cisma) entrou aqui.

## v13 — 25/11/2026 · Governo, cultura e fé (parte 10 do roteiro)

**Parte 10** (G-01 a G-08, G-20 a G-31, G-40, G-41, G-50 a G-53)

- R-05 e G-40: **cultura** por turno (templos, monumentos, teatros, anfiteatros, catedrais, mosteiros, maravilhas e cidades-estado culturais) e **árvore cívica** de 12 cívicas em três eras, que liberam governos e políticas. Adotar uma cívica não gasta ação.
- G-01 a G-08: **8 governos** com vagas de política e bônus próprios: Chefia tribal, Monarquia, República clássica, Teocracia, Feudalismo, República mercantil, Monarquia absoluta e Democracia liberal (com eleição a cada 20 turnos). Trocar de governo custa 1 ação e 2 turnos de anarquia, sem saber nem cultura. Cada facção começa com o melhor governo da sua era.
- G-20 a G-31: **12 políticas** em vagas militares, econômicas, civis e religiosas: conscrição, disciplina de ferro, estradas imperiais, livre comércio, protecionismo, mecenato, escola para todos, pão e circo, política ambiental, peregrinação, propaganda e polícia secreta. Trocar é grátis no turno de uma cívica nova; fora dele, cada política nova custa 1 ação.
- G-41: **influência cultural**. Facção com muito mais cultura que o vizinho conquista a lealdade de territórios dele; território leal e instável muda de lado sem guerra.
- G-50: **panteão** (Misticismo e 10 de cultura): colheitas, forja, marés ou lar.
- G-51 e G-52: **fundar uma fé** fictícia (panteão, templo, mosteiro e 30 de cultura) com um princípio de fundador (dízimo, sé luminosa, missões) e um de seguidor (hospitais da ordem, devoção, guerra santa).
- G-53: a fé se espalha pela vizinhança e pelas rotas; templos de outra fé resistem. Mesma fé dá +10 de relação.
- Painel **Governo e fé** com governo, políticas, cívicas e crenças. A IA adota cívicas, troca de governo, preenche políticas, escolhe panteão e funda fés.
- Fora desta parte: G-09 a G-11 (governos industriais, parte 12), G-42, G-43 (obras e turismo, parte 13), G-54 (cisma, parte 11).

## v12 — 25/11/2026 · Diplomacia (parte 9 do roteiro)

**Parte 9** (DP-01 a DP-08, DP-20 a DP-25, DP-30 a DP-32, IA-06, IA-07, UI-08)

- DP-01 a DP-03: guerra (padrão), trégua e paz seguem como na v4; a trégua agora é a base para os acordos.
- DP-04 a DP-08: **acordos** com quem está em trégua. **Passagem livre** (tropas atravessam as estradas do parceiro no remanejamento e ficam supridas ao lado dele), **acordo comercial** (+1 ouro por rota entre os dois), **pacto de pesquisa** (3 ouro de cada, +2 saber por turno por 10 turnos, exige biblioteca), **defesa mútua** (relação 40) e **aliança** (relação 60 e 10 turnos de trégua: ataques proibidos e dominação compartilhada).
- DP-20 e IA-07: **relação** de −100 a +100 com motivos visíveis que perdem força em 30 rodadas: território tomado, trégua rompida, presentes, acordos, comércio, fronteira, tributo.
- DP-21: romper trégua dá **agravo** com todos e desfaz os acordos com aquela facção. DP-22: exigência recusada dá **motivo de guerra**, que evita o agravo. DP-07: quem ataca um parceiro de defesa ou aliado entra em guerra com o outro.
- DP-23: a IA forte exige 5 ouro de tributo de quem está em trégua com ela; quem não paga no turno dá motivo de guerra.
- DP-24: **mesa de negociação** no painel Diplomacia: trégua, cada acordo e presente de 5 ouro. IA-06: cada botão mostra antes se a facção aceita e por quê ("não confiamos em vocês: rompeu a trégua conosco").
- DP-25: trégua com reparação de 5 ouro, mais fácil de aceitar.
- DP-30 a DP-32: um terço dos neutros vira **cidade-estado** (mercantil, científica, militar, religiosa, cultural ou portuária). A ação **Enviado** (1 ação, 2 ouro) dá influência; cumprir a missão dela vale o triplo. Quem tem mais influência (mín. 3) é o suserano, recebe o bônus e é o único que pode anexá-la por influência.
- UI-08: painel **Diplomacia** (botão no quadro de facções) com uma linha por facção: estado, relação e motivos, acordos e propostas; ofertas e exigências da IA aparecem nele.
- A IA propõe acordos e tréguas entre si e ao jogador, cobra tributo e manda enviados.

## v11 — 25/11/2026 · População e sociedade (parte 8 do roteiro)

**Parte 8** (S-10 a S-14, S-20 a S-22, S-24, S-26)

- S-10: a comida por território da v6 continua: cada nível come, a fome derruba o nível.
- S-11: **felicidade** do império. +2 por luxo ligado, +1 por templo, anfiteatro e teatro, +2 pela Grande Arena, +4 por 2 turnos depois de festividades, +1 com Misticismo; −1 por cidade ou metrópole, −1 a cada 4 de cansaço de guerra, −3 por 2 turnos depois de impostos. Abaixo de 0: −10% de ouro e saber. Abaixo de −10: −3 de estabilidade por turno.
- S-12: **saúde** do território: 2, +1 com rio, +1 no litoral, +2 por aqueduto, saneamento e hospital, −1 por nível de povoamento, −1 com mineração. Abaixo de 0, 1 chance em 10 por turno de epidemia (perde 1 nível e 1 tropa).
- S-13: **estabilidade local** = a do império, −15 com cultura estrangeira, −3 por passo além de 3 da capital, +15 com tribunal, +5 com 3 tropas ou mais. Abaixo de 30, o território rende metade do ouro e do saber; abaixo de 10, pode se separar como rebelde.
- S-14 e S-22: **cultura** de cada território. Território conquistado mantém a cultura antiga e a assimila em 8 turnos; templo, monumento e biblioteca aceleram.
- S-20: **corrupção**: cada território perde 5% de ouro e saber por passo até a capital (máximo 40%); tribunal ou estrada cortam pela metade.
- S-21: **migração**: império com felicidade 6 ou mais atrai 1 nível de população de um vizinho de facção infeliz (1 chance em 10 por turno).
- S-24: festividades dão também +4 de felicidade por 2 turnos e gastam 5 de comida da capital.
- S-26: ação **Colonos** (Sociedade, 3 ouro): uma cidade sua perde 1 nível e uma aldeia sua vizinha sobe 1.
- O painel do território mostra saúde, estabilidade local, corrupção e cultura; o painel da facção mostra a felicidade. A IA faz festividades quando o povo está infeliz.
- Correção: carta de sabotagem sem alvo não trava mais a partida da IA.

## v10 — 25/11/2026 · Tecnologias e tropas por era (parte 7 do roteiro)

**Parte 7** (K-01 a K-59, A-01 a A-07, A-43, A-45, A-47, UI-04)

- K-01 a K-59: **árvore de 49 tecnologias** em três eras (Antiguidade, Idade Média, Idade Moderna), com pré-requisitos. Cada uma libera construções, zonas ou tropas do catálogo. Moeda, Engenharia e Bússola viraram marcos da árvore (K-13, K-20, K-38); as outras 7 tecnologias da v4 viraram **doutrinas**, com novos pré-requisitos.
- No início, cada facção já conhece as tecnologias das eras anteriores à do cenário e as cinco básicas da Antiguidade. Só as tecnologias novas contam 2 de legado.
- Jazidas reveladas por tecnologia: cavalos (Domesticação), cobre e estanho (Mineração), ferro (Fundição do ferro).
- Efeitos novos: Guildas (+1 produção por oficina), Imprensa (+1 saber por universidade), Método científico (+10% de saber), Navegação oceânica (+1 travessia), Matemática (armas de cerco: construções de defesa valem 1 a menos contra você).
- A-01 a A-07: **tropas por era**. A melhor tropa da facção vale para todo o exército e exige a tecnologia e o bem na rede: lanceiros (defesa vence empates contra cavalaria), legiões (+1 no ataque), cavalaria leve e cavaleiros (+1 no ataque em terreno aberto; cavaleiros vencem empates nele), besteiros (+1 na defesa com muralha ou castelo), mosqueteiros (+1 no ataque e na defesa).
- K-53: **artilharia** (com salitre na rede): antes de cada ataque, 1 dado de canhão mata 1 defensor com 5 ou 6.
- A-43: **veteranos**. Tropas que conquistam 3 vezes seguidas ganham +1 no ataque.
- A-45: **entrincheirar**. Território com 2 ou mais tropas que não atacou nem recebeu tropas por conquista no turno ganha +1 na defesa até atacar.
- A-47: **mercenários** (Militar): 1 tropa na capital na hora, pelo dobro do preço, sem gastar ação, 1 vez por turno. A IA usa quando a capital está ameaçada.
- UI-04: a janela de tecnologias agrupa por era e mostra o que cada tecnologia libera e as tropas que você tem.
- IA pesquisa pelo valor do que a tecnologia libera. Duração curta medida: média de 44 rodadas.
- Fora desta parte: A-20 a A-24 e A-40 a A-42, A-44, A-46 (unidades de cerco separadas e generais ficam para a parte 11).

## v9 — 25/11/2026 · Comércio e rotas (parte 6 do roteiro)

**Parte 6** (T-01 a T-03, T-10 a T-14, T-16 a T-18)

- T-01 a T-03: três tipos de rota. **Rota interna** (mercado nas duas pontas, caminho por terra seu): +1 produção no destino e os bens dele contam na rede. **Caravana** (caravançará até um mercado de outra facção em paz, a até 4 territórios): +2 ouro para cada lado e 1 bem que lhe falta. **Rota marítima** (porto com armazém alfandegário até um porto de outra facção em paz): +3 ouro para cada lado e 2 bens.
- T-10: abrir custa 1 ação e 4 ouro, e a rota rende a partir do turno seguinte. T-11: 1 rota por mercado, porto e banco.
- T-12: a outra facção aceita sempre que está em paz e sem embargo (o ouro é dos dois lados).
- T-13: bens recebidos por rota contam como ligados para os requisitos das obras.
- T-14: rota com quem já tem uma tecnologia barateia essa pesquisa em 20%; caravana com facção mais adiantada dá +1 saber.
- T-16: quem conquista a ponta de uma rota alheia pilha o ouro de 2 turnos dela. Guerra, perda da ponta ou da construção desfazem a rota.
- T-17: rota marítima de quem tem menos de 2 travessias tem 1 chance em 6 por turno de ser atacada por piratas e não render.
- T-18: **embargo** no painel de facções corta e proíbe as rotas com aquela facção.
- Painel **Rotas** (em Economia) com as rotas ativas e as possíveis, e rotas no mapa como linhas animadas. A troca de recursos 2 por 1 virou **Câmbio**.
- IA abre rotas quando sobra ouro. Duração curta medida: média de 47 rodadas.
- Fora desta parte: T-15 (nós comerciais marcados no mapa).

## v8 — 24/11/2026 · Estradas, portos e rede de bens (parte 5 do roteiro)

**Parte 5** (C-120 a C-122, C-126, C-127, L-01 a L-05, L-07, L-08, L-11, UI-03)

- L-01, L-02: **rede de bens**. A capital, os territórios seus ligados a ela por **estrada** (C-121; os dois lados precisam ter) e os portos seus (C-126, ligados entre si) formam a rede. A **trilha** (C-120) liga ainda os vizinhos por terra de quem está na rede. Só os bens explorados na rede contam para requisitos de obras, reforços de ferro e cavalos, luxos e descontos de pedra e madeira.
- L-03: conquistar um território de passagem corta a rede (L-07: quem conquista fica com a estrada).
- L-04: no remanejamento, pela estrada as tropas andam até 2 territórios; com **estrada pavimentada** (C-122, exige engenharia), até 3.
- L-05: de um porto seu as tropas vão a qualquer outro porto seu no remanejamento.
- L-08: território na rede nunca fica sem suprimento; fora dela vale a distância da v5.
- L-11: estrada custa o dobro em montanha e pântano e 50% a mais em deserto.
- C-127: **estaleiro** (porto + madeira na rede): +1 travessia e +1 produção.
- UI-03: o catálogo diz quando o bem existe mas está fora da rede. O painel do território diz se ele está na rede, ligado por trilha ou fora. Estradas aparecem no mapa como linhas, e a nova lente **Rede** pinta a rede.
- IA: constrói estradas para ligar territórios com jazidas à rede.
- Fora desta parte: destruir estradas ao recuar (L-07, segunda metade), C-123 a C-125, C-128, C-129, L-06, L-09, L-10 (parte 12).

## v7 — 24/11/2026 · Catálogo de construções (parte 4 do roteiro)

**Parte 4: catálogo, eras 1 a 3** (C-01 a C-12, C-20 a C-26, C-40 a C-44, C-60 a C-65, C-70 a C-73, C-80 a C-85, C-90 a C-94, C-100 a C-106, C-200 a C-209)

- 44 construções novas em cadeia. A zona abre a sua família e não ocupa vaga a mais: lavouras → fazenda, celeiro, irrigação, moinho, arrozal, plantação, engenho; pastagens → estância, haras, charqueada; pesqueiros → pesqueiro, salga; serrarias → serraria, carvoaria; minas → pedreira, mina, garimpo, fundição; mercado → caravançará, banco, bolsa; porto → armazém, companhia de comércio; biblioteca → academia, observatório, universidade; templo → mosteiro, grande templo; quartel → arsenal, polvorinho, academia militar; muralha → castelo, fortaleza abaluartada. Fora das zonas: ferraria, monumento, anfiteatro e teatro, aqueduto, saneamento, hospital, tribunal, paliçada e linha fortificada.
- Quatro tipos de requisito: construção anterior no território, jazida no território (arroz, gado, cavalos, minério…), bem explorado no império (sal, bronze ou ferro, ferro e madeira, pedra, salitre) e era ou tecnologia. Rio, litoral, colina por perto e nível do território também contam.
- Efeitos novos: prestígio e estabilidade por construção, bônus de defesa somados, defesa que vence todos os empates (castelo), +1 no ataque saindo de arsenal ou polvorinho, reforços (haras, academia militar), travessias (companhia de comércio), território que nunca se revolta (tribunal), celeiro que segura o nível na fome.
- Povoamento: a vila só vira cidade com **aqueduto**, e a cidade só vira metrópole com **saneamento** (antes: mercado ou templo, e academia).
- C-200 a C-209: **10 maravilhas do mundo**, uma só no mapa inteiro. Quem termina primeiro fica com ela e as outras filas a perdem: Grandes Pirâmides, Jardins Suspensos, Grande Biblioteca (tecnologias que duas rivais já têm), Farol Monumental, Grande Arena, Grande Muralha, Catedral Gótica, Rede de Caminhos do Império, Castelo do Senhor da Guerra e Observatório Imperial. Cada uma tem a sua janela de eras.
- Interface: nas obras abertas só aparecem as que cabem em algum território seu; o botão **Catálogo** mostra todas, com custo, legado e o que falta.
- Legado: cada construção tem o seu valor (as de economia de base valem 0). Com mais obras no jogo, o legado para vencer subiu para 150, 220 e 300; duração curta medida em 64 partidas: média de 46 rodadas (antes 43).
- Nomes repetidos entre construções antigas e novas foram trocados (Scriptorium, Biblioteca Pública, Igreja, Igreja Matriz).

## v6 — 24/11/2026 · Terra, recursos e zonas (parte 3 do roteiro)

**Parte 3: recursos e zonas** (M-01 a M-10, M-20, M-21, M-26, R-01 a R-04, R-07, R-20 a R-62 em parte, Z-01 a Z-11, S-02 a S-05, UI-01)

- M-01 a M-10: os 412 territórios dos 11 mapas ganharam **terreno** (planície, pradaria, floresta, selva, colinas, montanhas, deserto, estepe, tundra, pântano), **rio** e **jazidas**, com geografia real nos mapas históricos (`src/geo.js`; `node tools/check-geo.js` confere).
- Terreno na defesa: colinas e montanhas +1 no maior dado; floresta e selva +1 com 3 ou mais tropas; em montanha o empate é sempre da defesa; quem ataca pântano usa 1 dado a menos.
- R-01 a R-04 e M-20, M-21: **rendimento por território**. Comida, produção, ouro e saber vêm do terreno, do rio (+1 comida e +1 ouro), do litoral (+1 comida), do nível, das zonas e das jazidas exploradas. O ouro deixou de ser "1 a cada 3 territórios".
- S-02 a S-05: **povoamento** em 4 níveis: aldeia, vila, cidade e metrópole. A comida que sobra enche o estoque; vila exige estoque, cidade também mercado ou templo, metrópole também academia. Cada nível consome mais comida, a fome faz encolher e a conquista tira um nível. Vila dá +1 ouro, cidade +1 saber, metrópole +1 ouro e +1 saber; a cada 3 cidades, +1 ponto de ação (até +2). Os reforços passam a contar a soma dos níveis.
- Z-01 a Z-11: **zonas**. Vagas por território = nível. Zonas de recurso novas: agrícola, pecuária, pesqueira, florestal e mineração, cada uma com o terreno certo. Mercado, academia (vila ou maior), quartel, templo e porto viraram as zonas comercial, científica, militar, religiosa e portuária. Oficina, fortificação, aeródromo e maravilha não ocupam vaga. **Polo**: cada vizinho seu com a mesma zona dá +1 no rendimento principal, até +3.
- R-20 a R-62 (parte) e R-07: jazidas só rendem quando a zona certa existe no território. Cada tipo de **luxo** explorado dá +1 de estabilidade por turno (até +4). Ferro e cavalos dão +1 tropa de reforço cada; pedra barateia muralha, templo e maravilha em 25%; madeira, porto, oficina e quartel. Carvão e salitre só aparecem da era da pólvora em diante; petróleo, no século XX.
- UI-01: **lentes do mapa** (Dono, Terreno, Zonas, Recursos) no canto do mapa. O painel do território mostra terreno, nível, vagas, jazidas (✓ = explorada), comida, estoque e o que falta para crescer.
- IA: avalia zonas de recurso pelo rendimento e pelas jazidas novas que passam a ser exploradas.
- Zonas de recurso não contam para o legado, para o ritmo não acelerar. Duração medida em 64 partidas curtas: média 46 rodadas (antes 44); médias: média 100 de 120.
- Fora desta parte: Z-12 a Z-17 (parte 12), M-11, M-22 a M-25 (sem dados de lago, delta, passo e estreito), R-05, R-06, R-08 a R-10 e estoques de bens estratégicos (parte 5). O texto de ajuda deixou de citar outro jogo pelo nome.

## v5 — 24/11/2026 · Partidas longas e obras em turnos (partes 1 e 2 do roteiro)

Pedido: partidas bem mais longas que 30 ou 40 rodadas, com versões curta, média e longa, e a implementação do levantamento de sistemas, começando pelas partes 1 e 2.

**Parte 1: partida mais longa** (D-01 a D-07, D-10, D-11, A-44, A-49, V-09)

- D-01: duração escolhida na tela inicial: **Curta (60 rodadas)**, **Média (120)** ou **Longa (250)**. Obras e tecnologias custam ×1, ×2 ou ×4. Os eventos do cenário se espalham pela primeira metade da partida.
- D-02: o objetivo ganhou uma segunda etapa: além da meta militar, ter metade do legado da vitória por legado.
- D-03: o objetivo precisa ficar cumprido por 2, 3 ou 4 turnos seguidos, conforme a duração.
- D-04: objetivo e legado só valem a partir de 1/3 da partida. Dominação vale sempre, mas uma aliança que fica sem inimigo antes disso se desfaz em trégua e os antigos aliados passam a disputar o mapa.
- D-05: território conquistado fica **ocupado** por 3 turnos: não conta para renda e reforços, produz metade e é o primeiro a se revoltar.
- D-06 e A-49: **cansaço de guerra**. Cada turno em campanha soma 1, perder território soma 2; turnos de paz tiram 2 e festividades tiram 3. A cada 5 pontos, −1 de estabilidade por turno.
- D-07: **linha de suprimento**. Atacar de um território a mais de 3 passos da capital, de um quartel ou de um porto custa 1 dado.
- D-10: a IA evita campanhas quando está cansada da guerra ou instável.
- A-44: **soldo**. Tropas acima de 3 por território custam 1 ouro a cada 3 por turno; sem ouro, desertam.
- D-11: 3 espaços de salvamento, exportar a partida em arquivo e importar de volta.
- V-09: no fim das rodadas continua vencendo quem mais cresceu (territórios ganhos, capitais, alvos do objetivo e legado).
- Freios extras de ritmo: cada facção conquista no máximo 1 território por turno (2 com a tecnologia de doutrina militar), e toda capital soma +1 ao maior dado de defesa em qualquer era.
- Legado para vencer: 90, 130 ou 180 conforme a duração, até o dobro em mapas grandes.

**Parte 2: construção em turnos e sem limite** (P-01 a P-04, P-08 a P-11, UI-02, UI-06)

- Fim do limite de 2 construções por território: agora vale uma de cada tipo.
- P-01: cada construção custa **produção ⚒**. Cada território produz 1 (+2 na capital, +2 com a nova **Oficina**), e a produção vai para a obra do topo da fila.
- P-02: fila de até 3 obras por território (5 com a tecnologia de administração); o excesso de produção passa à obra seguinte.
- P-03: a ação **Ordenar obras** (1 ponto de ação) abre todas as filas no turno: pôr, retirar e apressar quantas vezes quiser.
- P-04: apressar com ouro: 2 por ponto de produção que falta (3 na maravilha), nunca no turno em que a obra começou.
- P-08: quem conquista fica com metade do progresso das obras locais; maravilha em andamento se perde.
- P-09: a pesquisa anda em turnos. Escolher a tecnologia não gasta ação; o saber acumulado vai para ela.
- P-10: tropas recrutadas chegam no início do turno seguinte.
- P-11: **manutenção** das construções em ouro por turno; sem ouro, a mais cara fica desativada naquele turno.
- UI-02: o painel do território mostra produção, fila com barras de progresso, turnos restantes, ocupação, suprimento e recrutas a caminho.
- UI-06: painel **Obras do império** com todas as filas, apressar e retirar.
- A IA usa filas, escolhe pesquisa, apressa com o ouro que sobra e respeita a manutenção.

Ficaram para depois: P-05 (mutirão), P-06 (ajuda entre territórios, chega com as estradas da parte 5), P-07 (obra parada por falta de bem, chega com os recursos da parte 3), P-12 e P-13.

Equilíbrio medido com `npm test` (curta, IA contra IA): partidas entre as rodadas 20 e 61, média por cenário de 31 a 61. Na média, a maioria passa de 80 rodadas; na longa, quase todas vão até o fim. Salvamentos da v4 não são compatíveis.

## v4 — 24/11/2026 · Turno de governo

Pedido: a jogabilidade da v3 tinha pouca estratégia.

- Fase de governo com **3 pontos de ação** por turno.
- Recursos: 💰 ouro, 🔬 saber e ⭐ prestígio, produzidos por territórios e construções.
- Ações: campanha (sem ela não há ataque nem bombardeio), recrutar, construir, pesquisar, festividades, influenciar neutros, agitadores, impostos e comércio.
- 8 construções (mercado, academia, quartel, fortificação, templo, porto, aeródromo, maravilha), que trocam de dono na conquista.
- Árvore de 10 tecnologias em 3 níveis, com nomes da época.
- **3 caminhos de vitória:** objetivo militar, 30 pontos de legado (2 por tecnologia, 1 por construção, 5 por maravilha) ou domínio do mapa.
- Cartas de troca por tropas removidas; cartas de benefício passam a ser grátis (não gastam ação).
- IA aprendeu a usar as ações.

## v3 — 23/11/2026 · Regras evoluídas e novas eras

- Remanejamento: toda tropa sobrando move uma vez para um vizinho, podendo dividir; sempre fica 1. Tropas que chegaram por conquista não se movem de novo.
- Após vencer, move no máximo o número de dados usados. Defesa com até 3 dados.
- Reforços: territórios/2 (mínimo 3) + região completa + capitais.
- Cartas de território em conjuntos (4, 6, 8, 10, 12, 15, depois +5), troca obrigatória com 5 cartas, e 12 cartas especiais com nomes da era.
- Frotas: travessias por turno por facção; desembarque ataca com no máximo 2 dados.
- Aviação a partir de 1914 (ou dragões e grifos na fantasia): dado antiaéreo, depois bombardeio; enfraquece mas não conquista.
- Tecnologia por era (muralhas dão +1 de defesa às capitais na Antiguidade e Idade Média).
- 8 cenários novos (Púnicas, Crise do séc. III, Queda de Roma, Vikings, Mongóis, Cruzadas, Pré-colombiano, Sengoku) e 4 mapas (Mediterrâneo, nórdico, Américas, Japão). Total: 16 cenários.
- Salvar e continuar partida; filtro por era na tela inicial; no limite de rodadas vence quem mais cresceu.

## v2 — 21/11/2026 · Mapas reais e combate com dados

- Mapas reais: mundo, Europa, EUA e Brasil.
- Combate com dados no estilo do gênero, reforços, cartas de era e revoltas internas quando a estabilidade cai.
- 8 cenários: 1805, 1914, 1861, Regências de 1835, 1939, Guerra Fria e dois mundos de fantasia originais.

## v1 — 21/11/2026 · Primeiro protótipo

- Solo contra 2 a 4 IAs, mapa fixo de 30 territórios em 5 regiões, partidas de 15 ou 25 turnos.
- Economia (PIB, caixa, aprovação, rejeição, reputação), 7 recursos com mercado, 11 obras, energia suja/limpa/nuclear, religiões fictícias, diplomacia, agentes, níveis militares, 8 líderes e criador de líder.

O código das versões 1 a 3 não foi preservado; este repositório começa na v4.

## Publicação online · 27/11/2026

- Endereço próprio do jogo: https://fsalamoni.github.io/Soberania/ (GitHub Pages).
- Workflow `.github/workflows/pages.yml`: a cada push na `main` compila o `index.html` e publica, completando o cabeçalho (doctype, charset e viewport) que o formato de artifact omite. Também pode ser disparado à mão em Actions.
- Não muda regras nem a versão do jogo.
