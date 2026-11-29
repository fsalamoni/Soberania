// v110: cenários de desafio (escopo, modos de jogo: "crise hídrica" e "corrida pelo petróleo"). chal = aba Desafios;
// relics = territórios do objetivo (relic = ícone e nomes); oil = regra do preço do petróleo; dry = regra da seca
SCEN.push(
  {
    id: 'oil', chal: 1, map: 'mundo', era: 'Histórico', tech: 'gf', yr: 1973, y: '1973', n: 'Corrida pelo Petróleo', turns: 16,
    d: 'Desafio. O embargo de 1973 mostra que o petróleo é a moeda do mundo. O preço sobe e desce com os choques, os dependentes sofrem quando ele dispara, e vence quem segura os campos.',
    neu: 2, neuT: { México: 4, Irã: 5, Angola: 3, 'Índias Orientais': 4, 'Romênia e Bulgária': 4, Índia: 4, 'China Norte': 4, 'China Sul': 4 },
    relics: ['EUA Oeste', 'México', 'Romênia e Bulgária', 'Cáucaso', 'Iraque', 'Irã', 'Arábia', 'Líbia', 'Angola', 'Índias Orientais'],
    relic: ['🛢', 'campo de petróleo', 'campos de petróleo'],
    oil: { p0: 2, dep: ['us', 'eu', 'jp'] }, vic: ['eco'],
    f: [
      { id: 'us', nav: 3, n: 'Estados Unidos', gv: 'dem', c: '#4f8fd6', L: 'Richard Nixon', ab: 'recrutador', cap: 'EUA Leste', tr: 3, ctr: 6, st: 60, t: ['EUA Leste', 'EUA Oeste', 'Alasca', 'Canadá Leste', 'Canadá Oeste'], obj: { any: 1, k: 5 } },
      { id: 'eu', nav: 2, n: 'Europa Ocidental', gv: 'sdm', c: '#3f6fd1', L: 'Willy Brandt', ab: 'carisma', cap: 'Alemanha', tr: 3, st: 65, t: ['Ilhas Britânicas', 'França', 'Benelux', 'Alemanha', 'Itália', 'Escandinávia'], obj: { any: 1, k: 5 } },
      { id: 'su', nav: 2, n: 'União Soviética', gv: 'pce', c: '#a3283a', L: 'Leonid Brejnev', ab: 'tenaz', cap: 'Rússia', tr: 3, ctr: 6, st: 60, t: ['Rússia', 'Ucrânia', 'Bálticos', 'Urais', 'Sibéria', 'Ásia Central', 'Cáucaso'], obj: { any: 1, k: 5 } },
      { id: 'jp', nav: 3, n: 'Japão', gv: 'dem', c: '#e0e0e0', L: 'Kakuei Tanaka', ab: 'almirante', cap: 'Japão', tr: 4, ctr: 6, st: 70, t: ['Japão', 'Coreia do Sul', 'Taiwan'], obj: { any: 1, k: 5 } },
      { id: 'op', nav: 1, n: 'OPEP', gv: 'abs', c: '#2f9a5a', L: 'Rei Faisal', ab: 'espiao', cap: 'Arábia', tr: 3, ctr: 5, st: 55, t: ['Arábia', 'Iraque', 'Líbia'], obj: { any: 1, k: 5 } },
    ],
    ev: [
      { t: 2, n: '1973 — Embargo do petróleo', d: 'Os exportadores cortam o petróleo de quem apoiou Israel. O preço quadruplica.', fx: [['oil', 4, 6], ['stab', 'us', -5], ['stab', 'eu', -5], ['stab', 'jp', -5]] },
      { t: 5, n: '1979 — Revolução Iraniana', d: 'O xá cai e a produção do Irã despenca. Segundo choque do petróleo.', fx: [['rebels', 'Irã', 6, 'Revolucionários'], ['oil', 4, 6]] },
      { t: 7, n: '1980 — Guerra Irã-Iraque', d: 'Oito anos de guerra no Golfo.', fx: [['stab', 'op', -10], ['troops', 'Iraque', -1]] },
      { t: 10, n: '1986 — Contrachoque', d: 'Sobra petróleo no mundo e o preço desaba.', fx: [['oil', 1, 6], ['stab', 'op', -10], ['stab', 'su', -5]] },
      { t: 13, n: '1990 — Invasão do Kuwait', d: 'Os campos do Golfo pegam fogo e o preço volta a subir.', fx: [['oil', 3, 4]] },
    ],
  },
  {
    id: 'agua', chal: 1, map: 'mundo', era: 'Histórico', tech: 'gf', yr: 2040, y: '2040', n: 'Crise Hídrica', turns: 16,
    d: 'Desafio em um futuro hipotético. A seca piora a cada década: território sem rio passa fome e perde gente, e os blocos das grandes bacias disputam os rios. Facções e líderes inventados.',
    neu: 2, neuT: { 'China Norte': 5, 'China Sul': 5, 'Ásia Central': 4, 'África Oriental': 4, Turquia: 4, Congo: 3, Irã: 4, 'Chifre da África': 3, Arábia: 3 },
    relics: ['Egito', 'Sudão', 'Iraque', 'Paquistão', 'Índia', 'Indochina', 'Sião e Birmânia', 'China Norte', 'China Sul', 'Ásia Central', 'África Oriental', 'Congo'],
    relic: ['💧', 'grande rio', 'grandes rios'],
    dry: { every: 8 }, vic: ['eco2', 'dip'],
    f: [
      { id: 'nil', nav: 1, n: 'Aliança do Nilo', gv: 'dem', c: '#d6b33a', L: 'Amina Farouk', ab: 'carisma', cap: 'Egito', tr: 3, ctr: 5, st: 60, t: ['Egito', 'Sudão'], obj: { any: 1, k: 5 } },
      { id: 'mes', nav: 1, n: 'Conselho da Mesopotâmia', gv: 'dem', c: '#2f9a5a', L: 'Karim Haddad', ab: 'tenaz', cap: 'Iraque', tr: 4, ctr: 6, st: 60, t: ['Iraque', 'Levante'], obj: { any: 1, k: 5 } },
      { id: 'ind', nav: 1, n: 'Liga do Indo', gv: 'dem', c: '#8a6bbf', L: 'Samira Qadir', ab: 'recrutador', cap: 'Paquistão', tr: 4, ctr: 6, st: 60, t: ['Paquistão', 'Afeganistão'], obj: { any: 1, k: 5 } },
      { id: 'gan', nav: 2, n: 'União do Ganges', gv: 'dem', c: '#d98a3a', L: 'Arjun Mehra', ab: 'tatico', cap: 'Índia', tr: 5, ctr: 7, st: 60, t: ['Índia'], obj: { any: 1, k: 5 } },
      { id: 'mek', nav: 2, n: 'Federação do Mekong', gv: 'dem', c: '#4f8fd6', L: 'Linh Vo', ab: 'espiao', cap: 'Indochina', tr: 4, ctr: 6, st: 60, t: ['Indochina', 'Sião e Birmânia'], obj: { any: 1, k: 5 } },
    ],
    ev: [
      { t: 2, n: '2041 — Ondas de calor', d: 'Verões recordes secam reservatórios em toda a região.', fx: [['stab', '*', -5]] },
      { t: 5, n: '2044 — A monção falha', d: 'As chuvas não chegam e a seca aperta antes da hora.', fx: [['dry', 1]] },
      { t: 8, n: '2047 — Cúpula das Águas', d: 'Os blocos assinam tréguas para dividir os rios. Por pouco tempo.', fx: [['truce', 'nil', 'mes'], ['truce', 'ind', 'gan'], ['truce', 'gan', 'mek']] },
      { t: 11, n: '2050 — Fim da trégua', d: 'A água não dá para todos. As tréguas caem.', fx: [['endtruce', 'nil', 'mes'], ['endtruce', 'ind', 'gan'], ['endtruce', 'gan', 'mek']] },
    ],
  },
);
