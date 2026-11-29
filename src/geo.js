// v5, parte 3 (M-01 a M-10, M-20, R-20 a R-62): terreno, rio e jazidas de cada território.
// Formato: 'Território': 'T[r] jazida,jazida'. T = terreno (TERR), r = rio. Geografia real e aproximada.
// v73 (MC-05): r = território cortado por rio de grande porte real (Natural Earth, escala até 2 no mapa-múndi, 3 nas Américas, 4 nos mapas regionais).
const GEO = {
  mundo: {
    'Alasca': 't pel,our,pei', 'Canadá Oeste': 'fr mad,pel,gas,ura', 'Canadá Leste': 'fr mad,pel,fer', 'Groenlândia': 't pei,trr',
    'EUA Oeste': 'hr our,cob,pet,ura,trr', 'EUA Leste': 'pr tri,car,alg', 'México': 'd pra,mil,pet,arg', 'América Central': 's acu,caf',
    'Cuba': 'p acu,tab', 'Antilhas': 's acu,esp,bau', 'Norte Andino': 'm our,caf,gem', 'Peru e Bolívia': 'mr pra,est,cob,arg,gas',
    'Brasil Norte': 'sr mad,esp,bau', 'Brasil Sul': 'pr caf,gad,fer,trr', 'Prata': 'cr gad,tri,cav', 'Chile': 'm cob,sli,pei',
    'Ilhas Britânicas': 'c car,fer,pei,arg', 'França': 'pr tri,vin,bau', 'Ibéria': 'h vin,pra,cob', 'Benelux': 'w pei,car,gas',
    'Alemanha': 'pr car,fer,arg', 'Itália': 'h vin,ped,arg', 'Escandinávia': 'f mad,fer,pei,gas,trr', 'Europa Central': 'pr tri,sal,ura',
    'Polônia': 'pr tri,sal', 'Finlândia': 'f mad', 'Bálticos': 'f mad,pei', 'Bálcãs': 'mr ped,cob',
    'Grécia': 'h vin,ped,arg,bau', 'Romênia e Bulgária': 'pr tri,pet', 'Ucrânia': 'pr tri,car,fer', 'Rússia': 'fr mad,pel',
    'Urais': 'm fer,cob,gem,bau', 'Sibéria': 'tr mad,pel,our,gas', 'Extremo Oriente': 'tr mad,pel,pei', 'Ásia Central': 'er cav,alg,gas,ura',
    'Mongólia': 'er cav,gad', 'Cáucaso': 'm pet', 'Turquia': 'h ped,cob,arg', 'Levante': 'd inc,vin',
    'Iraque': 'dr tri,pet,arg', 'Irã': 'h pet,sed,gas', 'Arábia': 'd inc,pet,gas', 'Afeganistão': 'm gem',
    'Egito': 'dr tri,alg,arg', 'Líbia': 'd pet', 'Magrebe': 'h tri,fer,gas', 'Sahel': 'e gad,our,ura',
    'África Ocidental': 's our,esp,arg,bau', 'Sudão': 'er alg,gad', 'Chifre da África': 'd inc,caf', 'Congo': 'sr gem,mad,ura',
    'África Oriental': 'cr gad,caf', 'Angola': 's gem,pet', 'Moçambique': 's acu,esp', 'África Austral': 'h our,gem,car,ura',
    'Madagascar': 's esp', 'Índia': 'pr alg,esp,arr,arg,bau', 'Paquistão': 'dr tri,alg,gas', 'China Norte': 'pr tri,car,fer,trr',
    'Manchúria': 'f fer,car,tri', 'China Sul': 'pr arr,sed,caf,arg,bau', 'Taiwan': 'h acu,arr', 'Coreia do Norte': 'm car,fer',
    'Coreia do Sul': 'h arr,pei,arg', 'Japão': 'h arr,pei,pra,arg', 'Indochina': 'sr arr,mad,bau', 'Sião e Birmânia': 'sr arr,gem,mad,trr',
    'Malásia': 's est,esp,trr', 'Filipinas': 's acu,per', 'Índias Orientais': 's esp,pet,gas', 'Nova Guiné': 's our,mad',
    'Austrália Oeste': 'd our,fer,gas,ura,trr', 'Austrália Leste': 'c gad,car,our,bau', 'Nova Zelândia': 'h gad,pei',
  },
  europa1805: {
    'França': 'pr tri,vin,fer,arg', 'Países Baixos': 'wr pei,tri,arg', 'Espanha': 'h pra,vin,cav,arg', 'Portugal': 'h vin,pei',
    'Grã-Bretanha': 'c car,fer,pei,arg', 'Irlanda': 'c gad', 'Suíça': 'mr ped', 'Renânia': 'hr car,vin',
    'Baviera e Saxônia': 'fr pra,mad,arg', 'Prússia': 'p tri,cav', 'Áustria': 'mr ped,sal', 'Boêmia': 'h car,pra,arg',
    'Hungria': 'pr tri,cav,vin', 'Itália do Norte': 'pr tri,sed,arg', 'Nápoles': 'h vin,sal', 'Polônia': 'pr tri,sal',
    'Prússia Oriental': 'f mad,per', 'Bálticos': 'f mad,pei', 'Bielorrússia': 'wr mad', 'Ucrânia': 'pr tri,cav',
    'São Petersburgo': 'fr mad,pei', 'Moscou': 'fr mad,pel', 'Rússia Meridional': 'er cav,tri', 'Dinamarca': 'p pei,gad',
    'Noruega': 'm mad,pei', 'Suécia': 'f fer,cob,mad', 'Finlândia': 'f mad,pel', 'Croácia': 'hr mad,pei',
    'Bósnia e Sérvia': 'mr fer,gad', 'Grécia e Albânia': 'h vin,ped', 'Bulgária': 'hr tri,gad', 'Valáquia': 'pr tri,sal',
    'Constantinopla': 'h sed,pei', 'Anatólia': 'hr cav,cob,arg', 'Marrocos': 'h tri,sal', 'Argel e Túnis': 'd tri,vin',
  },
  europa1914: {
    'França Norte': 'pr tri,car,fer,arg', 'França Sul': 'h vin,tri,ura,bau', 'Bélgica': 'p car,fer', 'Holanda': 'wr pei,tri,arg,gas',
    'Reino Unido': 'c car,fer,pei,arg', 'Irlanda': 'c gad', 'Renânia': 'hr car,fer', 'Berlim': 'p tri,sal',
    'Saxônia e Baviera': 'hr car,mad,arg,ura', 'Prússia Oriental': 'f mad,tri', 'Polônia': 'pr tri,car', 'Bálticos': 'f mad,pei',
    'Bielorrússia': 'wr mad', 'Escandinávia': 'f fer,mad,pei,trr', 'Finlândia': 'f mad', 'Ucrânia': 'pr tri,car,fer,ura',
    'Petrogrado': 'fr mad,pei', 'Moscou': 'fr mad,tri', 'Rússia Meridional': 'er cav,tri', 'Cáucaso': 'm pet,cob,gas',
    'Suíça': 'mr ped', 'Espanha': 'h fer,pra,vin,arg', 'Portugal': 'h vin,pei,ura', 'Áustria': 'mr sal,ped',
    'Boêmia': 'h car,fer,ura', 'Hungria': 'pr tri,cav,bau', 'Galícia': 'p pet,sal,gas', 'Croácia e Bósnia': 'm fer,mad,bau',
    'Sérvia': 'hr gad,cob', 'Albânia': 'm ped', 'Grécia': 'h vin,pei,arg,bau', 'Bulgária': 'hr tri,tab',
    'Romênia': 'pr pet,tri,gas', 'Itália Norte': 'pr tri,sed,arg,gas', 'Itália Sul': 'h vin,sli', 'Constantinopla': 'h sed,pei',
    'Anatólia': 'hr cav,cob,arg,trr', 'Síria': 'dr tri,alg', 'Palestina': 'd vin,sal', 'Mesopotâmia': 'dr pet,tri,arg',
    'Arábia': 'd inc,pet,gas', 'Pérsia': 'h pet,sed,gas', 'Egito': 'dr alg,tri,arg', 'Líbia': 'd sal',
    'Argélia e Tunísia': 'h tri,fer,vin,gas', 'Marrocos': 'h fer,sal',
  },
  eua1861: {
    'Nova Inglaterra': 'f mad,pei', 'Nova York': 'pr tri,fer', 'Pensilvânia': 'hr car,fer,pet', 'Maryland': 'p tab,pei',
    'Virgínia Ocidental': 'mr car,sal', 'Kentucky': 'hr tab,cav,car', 'Missouri': 'pr tri,fer,arg', 'Ohio': 'pr tri,car,arg',
    'Indiana': 'pr tri,mil', 'Illinois': 'pr mil,tri,car', 'Michigan': 'f mad,cob,fer', 'Wisconsin': 'f mad,gad',
    'Minnesota': 'f fer,mad', 'Iowa': 'pr mil,gad', 'Virgínia': 'h tab,sli', 'Carolina do Norte': 'h tab,mad',
    'Carolina do Sul': 'w alg,arr,arg', 'Geórgia': 'p alg,mad,arg', 'Flórida': 'w acu,pei', 'Tennessee': 'hr fer,cav',
    'Alabama': 'p alg,fer', 'Mississippi': 'pr alg', 'Luisiana': 'wr acu,alg,sal', 'Arkansas': 'fr alg,mad',
    'Texas': 'cr gad,alg,pet', 'Kansas': 'cr tri,gad', 'Território Indígena': 'cr gad,cav', 'Nebraska': 'cr gad,tri',
    'Dakota': 'er our,gad', 'Colorado': 'mr our,pra', 'Novo México': 'dr pra,cob', 'Território de Washington': 'fr mad,pei',
    'Oregon': 'fr mad,pei', 'Califórnia': 'h our,vin,tri', 'Nevada e Utah': 'd pra,sal',
  },
  brasil1835: {
    'Alto Amazonas': 'sr mad,esp', 'Grão-Pará': 'sr esp,mad,pei,arg', 'Maranhão': 'w alg,arr', 'Piauí': 'e gad',
    'Ceará': 'e gad,sal', 'Rio Grande do Norte': 'e sal,alg', 'Paraíba': 'h acu,alg', 'Pernambuco': 'pr acu,alg,arg',
    'Alagoas': 'p acu', 'Sergipe': 'pr acu', 'Bahia': 'hr acu,tab,gem', 'Goiás': 'cr our,gad',
    'Mato Grosso': 'wr our,gad', 'Minas Gerais': 'mr our,fer,gem', 'Espírito Santo': 'h caf,mad', 'Corte (Rio de Janeiro)': 'h caf,acu',
    'São Paulo': 'h caf,acu,arg', 'Curitiba': 'fr mad,caf', 'Santa Catarina': 'h pei,mad,arg', 'Rio Grande do Sul': 'c gad,cav,sal',
  },
  cinzas: {
    'Vale Rubro': 'pr tri,vin,arg', 'Lago Prata': 'p pei,pra', 'Bosque Sombrio': 'f mad,pel', 'Matagal': 'c gad,cav',
    'Garganta': 'm fer,ped', 'Moinhos': 'pr tri,arg', 'Rochedo': 'm fer,pei', 'Ilha Tormenta': 'h pei',
    'Recife Sangrento': 'h per', 'Farol Quebrado': 'h pei', 'Baía das Velas': 'c pei,mad', 'Dunas de Âmbar': 'd gem',
    'Oásis Partido': 'd inc,tri', 'Salinas Negras': 'd sal', 'Cabo Serpente': 's esp,pei', 'Vinhedo Real': 'h vin',
    'Campos de Ouro': 'p tri,our', 'Palmeiral': 's acu,esp', 'Trono de Cinzas': 'hr ped,tri', 'Porto Régio': 'p pei,sed,arg',
    'Colina dos Reis': 'h vin,cav', 'Sete Sinos': 'p tri', 'Ponte Velha': 'pr tri,gad,arg', 'Muralha Real': 'h ped',
    'Passo do Falcão': 'm fer', 'Fortenorte': 't fer,mad', 'Gelo-Fundo': 't pel', 'Torre do Lobo': 'f pel,mad',
    'Bruma Alta': 'm pra', 'Vau dos Corvos': 'fr mad', 'Pedra-Alva': 'm ped,pra', 'Escarpa Branca': 't pel,pei',
  },
  runas: {
    'Sylvaren': 'f mad,vin', 'Folha-Lua': 'f mad,esp', 'Bosque Eterno': 'f mad,pel', 'Clareira Prata': 'c pra,cav',
    'Lago dos Espelhos': 'pr pei,gem,arg', 'Vale dos Ecos': 'pr tri,arg', 'Garra Rubra': 'e fer,cav', 'Ermo Cinzento': 'e gad',
    'Fosso dos Ossos': 'd sal', 'Planície Uivante': 'e cav,gad', 'Charneca': 'w pel,arg', 'Fenda Escura': 'm fer,car',
    'Pedrafunda': 'm fer,ped', 'Martelo Alto': 'm cob,est', 'Forja Rubra': 'm fer,car', 'Minas Fundas': 'm our,gem',
    'Passo dos Gigantes': 'm ped', 'Pico do Dragão': 'm our,gem', 'Ilha Âmbar': 'h acu,gem', 'Coroa do Mar': 'p pei,per',
    'Recife Prateado': 'h per,pei', 'Dunas Sussurrantes': 'd inc', 'Torre Velada': 'h gem', 'Cidadela das Runas': 'h ped',
    'Ilha das Névoas': 'f mad,pei', 'Círculo de Pedra': 'c ped,gad', 'Altamar': 'p pei,tri', 'Porto Claro': 'pr pei,sed,arg',
    'Campos de Trigo': 'p tri,gad,arg', 'Muralha Branca': 'h ped,fer', 'Templo Solar': 'p vin,inc', 'Brejo das Almas': 'w pel',
  },
  ondaril: { // A Era da Sombra (FN-02)
    'Grannhal': 'm fer,ped', 'Bigorna Alta': 'm fer,car', 'Passo do Martelo': 'h ped,cob', 'Salão das Runas': 'm our,gem',
    'Pico Cinzento': 'm pra', 'Garganta Funda': 'm fer', 'Portão de Pedra': 'h ped,est',
    'Alvenor': 'pr tri,cav', 'Campos de Linho': 'p tri,arg', 'Torre Alva': 'c cav,gad', 'Planície Ventosa': 'p cav,tri', 'Vau do Cervo': 'pr tri,pei',
    'Colina das Bandeiras': 'h vin,ped', 'Mosteiro da Aurora': 'h inc,vin', 'Aldeia dos Moinhos': 'pr tri,arg',
    'Sarn': 'e cav,gad', 'Mar de Capim': 'c cav,gad', 'Pedra do Khagan': 'e ped,pel', 'Poço dos Cavalos': 'e cav',
    'Colinas Vermelhas': 'h cob,fer', 'Kurgan Antigo': 'e our', 'Rio Seco': 'd sal',
    'Escarnegra': 'h fer,car', 'Brejo de Cinza': 'w pel', 'Borda da Cratera': 'm fer,gem', 'Campo de Vidro': 'd gem',
    'Torre da Brasa': 'h car,fer', 'Vale das Fumaças': 'w sal', 'Charco Fundo': 'w pel,arg',
    'Ribamar': 'pr pei,sed,arg', 'Foz Dourada': 'pr pei,tri', 'Ponte dos Mercadores': 'pr tri,vin', 'Porto Salgado': 'c pei,sal',
    'Vinhas do Sul': 'h vin', 'Feira de Lúmen': 'p tri,esp', 'Eclusa Velha': 'pr arg,pei',
    'Elarion': 'f mad,esp', 'Árvore-Mãe': 'f mad,gem', 'Clareira da Lua': 'c pra,cav', 'Bosque Cantante': 'f mad,pel',
    'Riacho de Prata': 'fr pra,pei', 'Lago das Garças': 'w pei,pel',
    'Farol do Ocaso': 'h pei', 'Ilha das Gaivotas': 'c pei,gad', 'Recife Azul': 'h per', 'Ilha da Bruma': 'f mad', 'Baía Quieta': 'p pei,tri',
  },
  halvorn: { // A Maré de Sal (FN-03)
    'Invernal': 'h fer,pel', 'Fiorde Branco': 't pei,pel', 'Pinhal Negro': 'f mad,pel', 'Pico Gelado': 'm fer,ped',
    'Vigia do Norte': 't pel,pei', 'Lagoa Fria': 'tr pei,mad', 'Passo Nevado': 'm ped',
    'Dique Norte': 'w pei', 'Polder Alto': 'pr tri', 'Grande Dique': 'w pei,sal', 'Polder Verde': 'pr tri,gad',
    'Polder Fundo': 'w arg', 'Dique Sul': 'w sal,pei', 'Comporta Velha': 'pr tri,arg',
    'Ostrelha': 'pr tri,gad', 'Vau das Garças': 'pr pei,tri', 'Moinho Real': 'p tri', 'Ribeira Clara': 'pr arg,tri',
    'Campos de Trigo': 'p tri,cav', 'Ponte de Junco': 'pr pei', 'Várzea Mansa': 'p tri,vin',
    'Vasteira': 'pr pei,sal,arg', 'Mercado Novo': 'p esp,tri', 'Colina dos Regentes': 'h vin', 'Porta do Sal': 'c sal,pei',
    'Pedra Dourada': 'h our,ped', 'Minas Fundas': 'm fer,car', 'Colina do Touro': 'h gad,cob', 'Forja de Calder': 'h fer,car',
    'Vale do Cobre': 'hr cob,tri', 'Monte Alto': 'm gem', 'Penhasco Leste': 'h ped,pei',
    'Solenne': 'e cav,inc', 'Poço do Sol': 'd sal', 'Dunas Rubras': 'd gem', 'Estância Seca': 'e cav,gad',
    'Arroio das Pedras': 'c cav,ped', 'Cabo do Sul': 'e pei,sal', 'Vinhas Altas': 'h vin,esp',
    'Draemar': 'c pei,mad', 'Ilha do Farol': 'h pei', 'Vela Rota': 'c pei', 'Porto das Âncoras': 'c pei,sal',
    'Ilha do Sargaço': 'c pei,esp', 'Rochedo Sul': 'h pei,ped',
  },
  mediterraneo: {
    'Lusitânia': 'h vin,pei', 'Gallaecia': 'm est,our', 'Tarraconense': 'h vin,pra', 'Bética': 'pr pra,cob,vin,arg',
    'Aquitânia': 'pr vin,tri', 'Lugdunense': 'pr tri,gad', 'Narbonense': 'h vin,sal,arg', 'Bélgica': 'fr mad,gad',
    'Britânia': 'c est,fer,gad', 'Caledônia': 'm gad,pel', 'Hibérnia': 'c gad', 'Germânia Ocidental': 'fr mad,fer',
    'Germânia Norte': 'f mad,per', 'Récia e Nórica': 'mr fer,sal', 'Marcomânia': 'fr mad,pel', 'Vístula': 'fr per,pel',
    'Gália Cisalpina': 'pr tri,cav', 'Itália Central': 'h vin,ped,arg', 'Magna Grécia': 'h tri,vin', 'Sicília': 'h tri,sli',
    'Sardenha e Córsega': 'h pra,pei', 'Dalmácia': 'hr fer,pei', 'Panônia': 'pr tri,cav', 'Dácia': 'mr our,sal',
    'Mésia': 'hr tri,gad', 'Trácia': 'p tri,cav', 'Macedônia': 'm pra,our', 'Acaia': 'h vin,ped,arg',
    'Ásia': 'h vin,sed,arg', 'Galácia e Capadócia': 'e cav,cob', 'Armênia': 'mr cob,fer', 'Síria': 'dr sed,vin',
    'Judeia': 'd vin,sal', 'Mesopotâmia': 'pr tri,alg,arg', 'Arábia': 'd inc,esp', 'Pérsia': 'h sed,pra',
    'Pártia': 'e cav,tri', 'Cítia': 'er cav,our', 'Sarmácia': 'er cav,gad', 'Cáucaso': 'm our,fer',
    'Mauritânia': 'h cav,tri', 'Numídia': 'h cav,tri', 'África': 'p tri,vin,arg', 'Tripolitânia': 'd tri,sal',
    'Cirenaica': 'd tri,inc', 'Egito': 'dr tri,alg,ped,arg',
  },
  nordico: {
    'Islândia': 't pei,pel', 'Órcadas e Shetland': 'c pei,gad', 'Vestlandet': 'm pei,mad', 'Viken': 'f mad,fer',
    'Hålogaland': 't pel,pei', 'Götaland': 'f fer,mad', 'Svealand': 'f fer,cob', 'Norrland': 't pel,mad',
    'Dinamarca': 'p pei,gad,per', 'Wessex': 'p tri,gad', 'Gales': 'm est,cob', 'Mércia': 'p tri,fer,arg',
    'Ânglia Oriental': 'w pei,sal,arg', 'Nortúmbria': 'c gad,car', 'Escócia': 'm gad,pel', 'Ulster': 'c gad',
    'Dublin e Munster': 'c gad,our', 'Frísia': 'wr pei,gad', 'Nêustria': 'pr tri,vin', 'Aquitânia': 'h vin,sal',
    'Francia Média': 'hr vin,fer,arg', 'Saxônia': 'fr mad,pra', 'Francia Oriental': 'fr mad,sal', 'Wendland': 'wr pei,per',
    'Polânia': 'pr tri,sal', 'Curlândia': 'f per,pel', 'Finlândia': 'f pel,mad', 'Novgorod': 'fr pel,mad',
    'Biarmia': 'tr pel', 'Rostov': 'fr pel,tri', 'Kiev': 'pr tri,mad,arg', 'Estepe Cazar': 'er cav,sed',
  },
  americas: {
    'Aridoamérica': 'd pra,gad', 'Michoacán': 'h cob,mil', 'Vale do México': 'h mil,pra,arg', 'Golfo': 's caf,mil',
    'Oaxaca': 'm our,mil,arg', 'Chiapas': 's caf,mad', 'Yucatán': 'f sal,mil', 'Petén': 's mad,caf,arg',
    'Istmo': 's caf,our', 'Cuba': 'p tab,mil', 'Hispaniola': 'h our,mil', 'Muiscas': 'mr gem,our,sal',
    'Caribes': 'sr mad,pei', 'Guianas': 's mad,esp', 'Quito': 'm our,mil', 'Chimor': 'dr pei,alg,mil,arg',
    'Chincha': 'd pei,alg', 'Cuzco': 'mr pra,mil', 'Collasuyo': 'mr pra,est,cob', 'Atacama': 'd cob,sli,sal',
    'Mapuche': 'f mad,pei', 'Diaguitas': 'm cob,mil', 'Pampas': 'cr gad', 'Guaranis': 'fr caf,mil',
    'Amazônia': 'sr mad,esp,arg', 'Jês do Cerrado': 'er mil', 'Tupinambás': 's mad,pei,mil',
  },
  japao: {
    'Satsuma': 'h tab,our', 'Hyuga': 'm mad', 'Higo': 'pr arr,cav', 'Hizen': 'h pei,arr,arg',
    'Chikuzen': 'p arr,car', 'Bungo': 'h cob,pei', 'Tosa': 'm mad,pei', 'Iyo e Sanuki': 'h sal,arr',
    'Nagato e Suo': 'h cob,pei,arg', 'Aki': 'h pei,arr', 'Izumo e Iwami': 'm pra,fer', 'Bizen e Mimasaka': 'h fer,arr,arg',
    'Harima': 'p arr,sal', 'Yamashiro e Ōmi': 'pr arr,sed', 'Settsu e Kii': 'h mad,pei', 'Owari e Ise': 'pr arr,pei,arg',
    'Mino': 'h arr,mad,arg', 'Mikawa e Tōtōmi': 'p arr,cav', 'Suruga': 'h caf,pei', 'Kai': 'm our,cav',
    'Shinano': 'm cav,mad', 'Echizen': 'h arr,pei', 'Kaga e Etchu': 'pr arr,our', 'Echigo': 'pr arr,pet',
    'Sagami e Musashi': 'pr arr,cav', 'Kazusa e Awa': 'p pei,arr', 'Hitachi e Shimotsuke': 'p arr,cav', 'Aizu e Dewa': 'm mad,pra',
    'Mutsu Sul': 'f cav,our', 'Oshu Norte': 'f cav,pel', 'Ezo': 't pel,pei',
  },
};
// Terrenos (M-01 a M-10): comida, produção, ouro e defesa. def: 'f' +1 com 3+ tropas, 'h' +1, 'm' +1 e atacante perde empates, 'w' atacante usa 1 dado a menos.
const TERR = {
  p: { n: 'Planície fértil', ic: '🌾', c: '#7d9a3e', food: 3, prod: 1, gold: 0 },
  c: { n: 'Pradaria e campos', ic: '🌿', c: '#93a24a', food: 2, prod: 1, gold: 0 },
  f: { n: 'Floresta', ic: '🌲', c: '#2f6b3a', food: 1, prod: 2, gold: 0, def: 'f' },
  s: { n: 'Selva', ic: '🌴', c: '#1f5a36', food: 1, prod: 1, gold: 1, def: 'f' },
  h: { n: 'Colinas', ic: '⛰', c: '#9a8452', food: 1, prod: 2, gold: 0, def: 'h' },
  m: { n: 'Montanhas', ic: '🏔', c: '#7b7268', food: 0, prod: 2, gold: 0, def: 'm' },
  d: { n: 'Deserto', ic: '🏜', c: '#c9a85e', food: 0, prod: 1, gold: 1 },
  e: { n: 'Estepe e semiárido', ic: '🐎', c: '#b0a064', food: 1, prod: 1, gold: 0 },
  t: { n: 'Tundra e taiga', ic: '❄', c: '#7f95a3', food: 1, prod: 1, gold: 0 },
  w: { n: 'Pântano e alagado', ic: '🪷', c: '#4f6f5f', food: 1, prod: 0, gold: 0, def: 'w' },
};
// Jazidas (R-20 a R-62, parte): z = zona que explora; y = rendimento extra quando explorada;
// lux = luxo (conta por tipo para a estabilidade); era = só aparece a partir desse nível de era (0 antiga, 2 pólvora, 3 séc. XX).
const DEP = {
  tri: { n: 'Trigo', ic: '🌾', z: 'agr', y: { food: 2 } }, arr: { n: 'Arroz', ic: '🍚', z: 'agr', y: { food: 2 } },
  mil: { n: 'Milho', ic: '🌽', z: 'agr', y: { food: 2 } }, gad: { n: 'Gado', ic: '🐄', z: 'pec', y: { food: 2 } },
  pei: { n: 'Peixe', ic: '🐟', z: 'pes', y: { food: 2 } }, cav: { n: 'Cavalos', ic: '🐎', z: 'pec', y: { prod: 1 } },
  mad: { n: 'Madeira', ic: '🪵', z: 'flo', y: { prod: 1 } }, ped: { n: 'Pedra', ic: '🪨', z: 'min', y: { prod: 1 } },
  cob: { n: 'Cobre', ic: '🟤', z: 'min', y: { prod: 1, gold: 1 } }, est: { n: 'Estanho', ic: '⚪', z: 'min', y: { prod: 1 } },
  fer: { n: 'Ferro', ic: '⛓', z: 'min', y: { prod: 1 } }, car: { n: 'Carvão', ic: '⚫', z: 'min', y: { prod: 2 }, era: 2 },
  sli: { n: 'Salitre', ic: '🧂', z: 'min', y: { gold: 1 }, era: 2 }, pet: { n: 'Petróleo', ic: '🛢', z: 'min', y: { gold: 2 }, era: 3 },
  our: { n: 'Ouro', ic: '🥇', z: 'min', y: { gold: 2 } }, pra: { n: 'Prata', ic: '🥈', z: 'min', y: { gold: 2 } },
  sal: { n: 'Sal', ic: '🧂', z: 'min', y: { food: 1, gold: 1 } }, gem: { n: 'Pedras preciosas', ic: '💎', z: 'min', y: { gold: 1 }, lux: 1 },
  esp: { n: 'Especiarias', ic: '🌶', z: 'agr', y: { gold: 1 }, lux: 1 }, sed: { n: 'Seda', ic: '🧵', z: 'agr', y: { gold: 1 }, lux: 1 },
  vin: { n: 'Vinho', ic: '🍷', z: 'agr', y: { gold: 1 }, lux: 1 }, inc: { n: 'Incenso', ic: '🕯', z: 'agr', y: { gold: 1 }, lux: 1 },
  acu: { n: 'Açúcar', ic: '🍬', z: 'agr', y: { gold: 1 }, lux: 1 }, caf: { n: 'Café, chá e cacau', ic: '☕', z: 'agr', y: { gold: 1 }, lux: 1 },
  tab: { n: 'Tabaco', ic: '🍂', z: 'agr', y: { gold: 1 }, lux: 1 }, alg: { n: 'Algodão', ic: '☁', z: 'agr', y: { gold: 1 }, lux: 1 },
  // v84 (R-63 a R-67): fx = o que a jazida explorada barateia ou libera; hid = só aparece para quem tem a tecnologia de REVEAL
  arg: { n: 'Argila', ic: '🏺', z: 'min', y: { prod: 1 }, fx: 'Olaria no território; oficina, celeiro e aqueduto 25% mais baratos no império.' },
  gas: { n: 'Gás natural', ic: '💨', z: 'min', y: { gold: 1 }, era: 3, hid: 1, fx: 'Abastece a termelétrica a gás sem precisar de refinaria.' },
  ura: { n: 'Urânio', ic: '☢', z: 'min', y: { gold: 1 }, era: 3, hid: 1, fx: 'Usina nuclear 25% mais barata.' },
  bau: { n: 'Bauxita (alumínio)', ic: '🔩', z: 'min', y: { prod: 1 }, era: 3, hid: 1, fx: 'Base aérea 25% mais barata.' },
  trr: { n: 'Terras raras', ic: '🧲', z: 'min', y: { sci: 1 }, era: 3, hid: 1, fx: 'Fábrica de chips e parque solar e eólico 25% mais baratos.' },
  pel: { n: 'Peles', ic: '🦊', z: 'flo', y: { gold: 1 }, lux: 1 }, per: { n: 'Pérolas e âmbar', ic: '🦪', z: 'pes', y: { gold: 1 }, lux: 1 },
};
const ERA_LV = { ant: 0, pre: 0, med: 1, jap: 1, fan: 1, pol: 2, w1: 3, w2: 3, gf: 3 };

// ---------- parte 12: eras industrial a informação (K-60 a K-117 e o resto da lista da parte 12) ----------
// e = 3 Revolução Industrial, 4 Era Moderna, 5 Era Atômica, 6 Era da Informação
TECH.push(
  T7('vap', 3, 13, ['cie', 'mec'], 'Máquina a vapor', 'K-60: mina profunda; navios a vapor (+1 travessia).'),
  T7('tear', 3, 13, ['vap'], 'Tear mecânico', 'K-61: zona industrial e manufatura têxtil.'),
  T7('sid', 3, 14, ['vap', 'ferr'], 'Siderurgia', 'K-62: siderúrgica (aço).'),
  T7('frv', 3, 15, ['sid'], 'Ferrovia', 'K-63: ferrovia e zona turística.'),
  T7('qui', 3, 14, ['cie'], 'Química', 'K-64: indústria química.'),
  T7('mdc', 3, 15, ['qui'], 'Medicina', 'K-65: +1 saúde em todos os territórios.'),
  T7('din', 3, 15, ['qui'], 'Dinamite', 'K-66: canal e Grande Canal Marítimo.'),
  T7('rif', 3, 15, ['msq', 'sid'], 'Rifles', 'K-67: infantaria de linha.'),
  T7('arqe', 3, 14, ['cie', 'dra'], 'Arqueologia', 'K-68: museu.'),
  T7('edp', 3, 14, ['imp', 'eco'], 'Educação pública', 'K-69: escola pública e Exposição Universal.'),
  T7('vul', 3, 14, ['qui'], 'Vulcanização', 'K-70: seringal (borracha).'),
  T7('ele', 4, 17, ['cie', 'sid'], 'Eletricidade', 'K-80: zona energética, termelétricas, hidrelétrica e estádio.'),
  T7('ref', 4, 17, ['qui', 'ele'], 'Refino', 'K-81: poço de petróleo e refinaria (combustível).'),
  T7('mot', 4, 18, ['ref'], 'Motor a combustão', 'K-82: montadora; infantaria motorizada e blindados.'),
  T7('aut', 4, 18, ['mot', 'vul'], 'Automóvel', 'K-83: rodovia.'),
  T7('voo', 4, 18, ['mot'], 'Voo motorizado', 'K-84: base aérea.'),
  T7('rad', 4, 17, ['ele'], 'Rádio', 'K-85: o jornal vira rádio (+1 prestígio) e libera a propaganda dos espiões.'),
  T7('snt', 4, 17, ['mdc', 'ele'], 'Saneamento moderno', 'K-86: saneamento rende +1 saúde a mais.'),
  T7('fert', 4, 17, ['qui', 'ele'], 'Fertilizantes', 'K-87: agroindústria.'),
  T7('conc', 4, 18, ['sid', 'ele'], 'Concreto armado', 'K-88: bairro residencial e Estátua Monumental.'),
  T7('mtr', 4, 18, ['rif', 'mot'], 'Metralhadora e trincheiras', 'K-89: quem fica parado se entrincheira com +2 em vez de +1.'),
  T7('ideo', 4, 19, ['edp', 'rad'], 'Ideologias', 'K-90: polícia e guarda civil; governos modernos pela árvore cívica.'),
  T7('avi', 5, 21, ['voo'], 'Aviação', 'K-100: aeroporto e porta-aviões.'),
  T7('radr', 5, 21, ['rad', 'avi'], 'Radar', 'K-101: antiaéreo.'),
  T7('fis', 5, 22, ['ele', 'cie'], 'Fissão', 'K-102: usina nuclear. Com a opção Armas nucleares ligada, abre o programa nuclear (v109).'),
  T7('fog', 5, 22, ['avi', 'qui'], 'Foguetes', 'K-103: programa espacial e zona aeroespacial.'),
  T7('tv', 5, 20, ['rad'], 'Televisão', 'K-104: o rádio vira TV (+1 cultura).'),
  T7('pla', 5, 21, ['ref', 'qui'], 'Plásticos', 'K-105: plataforma marítima e fábrica de bens de consumo.'),
  T7('atb', 5, 20, ['mdc'], 'Antibióticos', 'K-106: +2 saúde em todos os territórios e farmacêutica.'),
  T7('dipm', 5, 21, ['ideo'], 'Diplomacia moderna', 'K-107: Sede das Nações e Congresso Mundial.'),
  T7('cmp', 6, 25, ['radr', 'pla'], 'Computadores', 'K-110: zona tecnológica, laboratório e Rede Mundial de Dados.'),
  T7('semi', 6, 25, ['cmp'], 'Semicondutores', 'K-111: eletrônica (eletrônicos).'),
  T7('net', 6, 26, ['cmp', 'tv'], 'Internet', 'K-112: centro de pesquisa avançada e rota digital.'),
  T7('sat', 6, 26, ['fog', 'cmp'], 'Satélites', 'K-113: +1 saber em cada zona científica e tecnológica.'),
  T7('bio', 6, 25, ['atb', 'cmp'], 'Biologia e genética', 'K-116: aquicultura.'),
  T7('ecol', 6, 25, ['bio', 'tv'], 'Ecologia', 'K-115: reserva florestal e parque nacional.'),
  T7('ren', 6, 26, ['semi', 'ecol'], 'Energia renovável', 'K-114: parque solar e eólico.'),
  T7('msg', 6, 27, ['fog', 'semi'], 'Mísseis guiados', 'K-117: silo de mísseis.'),
);
TECH.sort((a, b) => a.e - b.e || a.cost - b.cost);
TECH.forEach(t => { t.t = t.e + 1; TK[t.k] = t; });
// tecnologias que cada cenário já conhece no início: eras anteriores à dele
const KNOW = { ant: 0, pre: 0, med: 1, jap: 1, fan: 1, pol: 2, w1: 4, w2: 5, gf: 6 };
// bens manufaturados (R, cadeias da parte 12): produzidos por construções (mk), não por jazidas
Object.assign(DEP, {
  aco: { n: 'Aço', ic: '🔩', y: {}, mk: 1 }, maq: { n: 'Máquinas', ic: '⚙', y: {}, mk: 1 }, qmi: { n: 'Químicos', ic: '⚗', y: {}, mk: 1 },
  cmb: { n: 'Combustível', ic: '⛽', y: {}, mk: 1 }, tex: { n: 'Tecidos', ic: '🧶', y: {}, mk: 1 }, ene: { n: 'Energia', ic: '⚡', y: {}, mk: 1 },
  elt: { n: 'Eletrônicos', ic: '💾', y: {}, mk: 1 }, bcs: { n: 'Bens de consumo', ic: '🛍', y: {}, mk: 1 }, bor: { n: 'Borracha', ic: '🛞', y: {}, mk: 1 },
});
Object.assign(ZONE, { cul: 'Cultural', ind: 'Industrial', enr: 'Energética', tur: 'Turística', tcn: 'Tecnológica', aes: 'Aeroespacial' });
Object.assign(STRUCT, {
  // Z-12 a Z-17: zonas novas
  zcu: { pc: 8, z: 'cul', lv: 2, tech: 'dra', y: { pre: 1 }, cu: 3, ic: '🎭', fx: 'Zona cultural (Z-12): +3 cultura e +1 prestígio.', n: 'Distrito Cultural' },
  zin: { pc: 10, z: 'ind', lv: 2, tech: 'tear', y: { prod: 4 }, plu: 1, ic: '🏭', fx: 'Zona industrial (Z-13): +4 produção, −1 saúde. Base das fábricas.', n: 'Distrito Industrial' },
  zen: { pc: 10, z: 'enr', tech: 'ele', y: { prod: 1 }, ic: '⚡', fx: 'Zona energética (Z-14): base das usinas.', n: 'Distrito Energético' },
  ztu: { pc: 8, z: 'tur', tech: 'frv', near: 'mhf', y: { gold: 2 }, hp: 2, ic: '🏖', fx: 'Zona turística (Z-15): +2 ouro e +2 felicidade. Perto de colina, montanha ou floresta.', n: 'Polo Turístico' },
  ztc: { pc: 14, z: 'tcn', lv: 4, need: 'uni', tech: 'cmp', good: ['ene'], y: { sci: 3, gold: 2 }, ic: '💻', fx: 'Zona tecnológica (Z-16): +3 saber e +2 ouro. Metrópole com universidade e energia.', n: 'Polo Tecnológico' },
  zae: { pc: 14, z: 'aes', lv: 4, need: 'zin', tech: 'fog', y: { prod: 2, sci: 2 }, ic: '🚀', fx: 'Zona aeroespacial (Z-17): +2 produção e +2 saber. Metrópole com zona industrial.', n: 'Polo Aeroespacial' },
  // campo e extração
  aqc: { pc: 8, need: 'psq', tech: 'bio', y: { food: 3 }, ic: '🐠', fx: 'Aquicultura (C-13): +3 comida.', n: 'Aquicultura' },
  agi: { pc: 10, need: 'faz', tech: 'fert', good: ['ene'], y: { food: 4 }, ic: '🚜', fx: 'Agroindústria (C-14): +4 comida. Exige energia.', n: 'Agroindústria' },
  srg: { pc: 6, tech: 'vul', near: 's', y: { gold: 1 }, mk: 'bor', ic: '🌳', fx: 'Seringal (C-22): +1 ouro e borracha. Perto de selva.', n: 'Seringal' },
  rsv: { pc: 6, tech: 'ecol', near: 'fst', y: { stab: 1 }, hp: 2, hl: 1, plu: -2, ic: '🌲', fx: 'Reserva florestal (C-23): +2 felicidade, +1 saúde e −2 de poluição.', n: 'Reserva Florestal' },
  mpr: { pc: 10, need: 'mna', tech: 'vap', good: ['car'], y: { prod: 3 }, plu: 1, ic: '⛏', fx: 'Mina profunda (C-27): +3 produção. Exige carvão.', n: 'Mina Profunda' },
  poc: { pc: 10, tech: 'ref', dep: ['pet'], y: { gold: 1 }, mk: 'pet', ic: '🛢', fx: 'Poço de petróleo (C-28): extrai o petróleo do território e +1 ouro.', n: 'Poço de Petróleo' },
  plt: { pc: 14, tech: 'pla', coast: 1, need: 'por', y: { gold: 2 }, mk: 'pet', ic: '🛢', fx: 'Plataforma marítima (C-29): petróleo do mar e +2 ouro.', n: 'Plataforma Marítima' },
  sln: { pc: 5, dep: ['sal'], y: { gold: 1, food: 1 }, ic: '🧂', fx: 'Salina (C-30): +1 ouro e +1 comida.', n: 'Salina' },
  // indústria (exigem zona industrial no território)
  txt: { pc: 10, need: 'zin', tech: 'tear', good: ['alg', 'gad'], y: { gold: 2 }, mk: 'tex', ic: '🧵', fx: 'Manufatura têxtil (C-45): tecidos e +2 ouro.', n: 'Tecelagem' },
  sdr: { pc: 14, need: 'zin', tech: 'sid', good: ['fer+car'], y: { prod: 2 }, mk: 'aco', plu: 2, ic: '🔥', fx: 'Siderúrgica (C-46): aço, +2 produção, −2 saúde.', n: 'Siderúrgica' },
  mtl: { pc: 14, need: 'zin', tech: 'sid', good: ['aco+ene'], y: { prod: 2 }, mk: 'maq', pm: .25, plu: 1, ic: '⚙', fx: 'Metalúrgica (C-47): máquinas e +25% de produção no território.', n: 'Metalúrgica' },
  qim: { pc: 14, need: 'zin', tech: 'qui', good: ['sli', 'pet'], y: { prod: 1 }, mk: 'qmi', plu: 1, ic: '⚗', fx: 'Indústria química (C-48): químicos.', n: 'Indústria Química' },
  rfn: { pc: 12, tech: 'ref', good: ['pet'], y: { gold: 1 }, mk: 'cmb', plu: 2, ic: '🛢', fx: 'Refinaria (C-49): combustível.', n: 'Refinaria' },
  mnt: { pc: 16, need: 'zin', tech: 'mot', good: ['maq+bor+cmb'], y: { prod: 2 }, mk: 'bcs', plu: 1, ic: '🚗', fx: 'Montadora (C-50): bens de consumo; libera blindados.', n: 'Montadora' },
  fbc: { pc: 12, need: 'zin', tech: 'pla', good: ['tex+maq'], hp: 3, mk: 'bcs', ic: '🛍', fx: 'Fábrica de bens de consumo (C-51): +3 felicidade.', n: 'Fábrica de Bens de Consumo' },
  frm: { pc: 12, tech: 'atb', good: ['qmi'], ic: '💊', fx: 'Farmacêutica (C-52): +2 saúde em todo o império.', n: 'Farmacêutica' },
  elc: { pc: 16, need: 'ztc', tech: 'semi', good: ['ene'], y: { sci: 2 }, mk: 'elt', ic: '💾', fx: 'Eletrônica (C-53): eletrônicos e +2 saber.', n: 'Fábrica de Chips' },
  // comércio, ciência, cultura, cidade
  shp: { pc: 8, need: 'mer', tech: 'pla', good: ['bcs'], y: { gold: 2 }, hp: 2, ic: '🏬', fx: 'Shopping (C-66): +2 ouro e +2 felicidade.', n: 'Shopping' },
  epb: { pc: 8, tech: 'edp', lv: 2, ic: '🏫', fx: 'Escola pública (C-74): +1 saber por nível do território.', n: 'Escola Pública', sciLv: 1 },
  lab: { pc: 14, need: 'uni', tech: 'cmp', good: ['ene'], y: { sci: 5 }, ic: '🔬', fx: 'Laboratório de pesquisa (C-75): +5 saber.', n: 'Laboratório' },
  cpa: { pc: 18, need: 'lab', tech: 'net', good: ['elt'], y: { sci: 7 }, ic: '🧪', fx: 'Centro de pesquisa avançada (C-76): +7 saber.', n: 'Centro de Pesquisa' },
  mus: { pc: 10, tech: 'arqe', lv: 2, y: { pre: 1 }, cu: 3, lg: 1, ic: '🏺', fx: 'Museu (C-86): +3 cultura e +1 prestígio.', n: 'Museu' },
  mid: { pc: 6, tech: 'imp', lv: 2, y: { pre: 1 }, ic: '📰', fx: 'Jornal, rádio e TV (C-87): +1 prestígio; com Rádio +1 a mais; com Televisão +1 cultura.', n: { ant: 'Jornal', med: 'Jornal', pol: 'Jornal', mod: 'Rádio e TV', fan: 'Arauto' } },
  etd: { pc: 12, tech: 'ele', lv: 3, hp: 3, ic: '🏟', fx: 'Estádio (C-88): +3 felicidade.', n: 'Estádio' },
  pqn: { pc: 8, tech: 'ecol', near: 'mf', hp: 2, y: { gold: 1 }, ic: '🏞', fx: 'Parque nacional (C-89): +2 felicidade e +1 ouro.', n: 'Parque Nacional' },
  agn: { pc: 12, up: 1, tech: 'rad', lv: 2, sd: 1, ic: '🕵', fx: 'Agência de inteligência (C-151): +1 agente.', n: 'Agência de inteligência' },
  cri: { pc: 14, up: 1, tech: 'cmp', lv: 2, sd: 1, ic: '🔐', fx: 'Centro de criptografia (C-152): +1 contra espiões neste território e nos seus a até 2 passos.', n: 'Centro de criptografia' },
  plc: { pc: 8, tech: 'ideo', lv: 2, y: { stab: 1 }, sd: 2, ic: '👮', fx: 'Polícia e guarda civil (C-95): +5 de estabilidade local e +2 contra espiões.', n: 'Polícia' },
  brs: { pc: 10, tech: 'conc', lv: 3, y: { food: 3 }, ic: '🏘', fx: 'Bairro residencial (C-96): +3 comida para crescer.', n: 'Bairro Residencial' },
  // militar
  bae: { pc: 12, up: 1, need: 'qua', tech: 'voo', good: ['cmb'], air: 1, rf: 1, ic: '🛩', fx: 'Base aérea (C-107): +1 tropa de reforço; +1 unidade aérea nas eras com aviação.', n: 'Base Aérea' },
  aaa: { pc: 8, tech: 'radr', def: 1, ic: '📡', fx: 'Antiaéreo e radar (C-108): +1 no maior dado de defesa.', n: 'Antiaéreo' },
  sil: { pc: 16, up: 2, need: 'qua', tech: 'msg', good: ['elt'], ic: '🎯', fx: 'Silo de mísseis (C-109, A-66): uma vez por turno, ataque a até 4 passos (8 com Satélites) mata 2 tropas inimigas, 1 na metade final do alcance. Custa 5 ouro.', n: 'Silo de Mísseis' },
  // energia (exigem zona energética no território)
  tcv: { pc: 10, need: 'zen', tech: 'ele', good: ['car'], mk: 'ene', plu: 2, ic: '🏭', fx: 'Termelétrica a carvão (C-110): energia, +2 de poluição.', n: 'Termelétrica a Carvão' },
  hid: { pc: 14, need: 'zen', needA: 'rep', tech: 'ele', rioReq: 1, mk: 'ene', y: { prod: 1 }, ic: '💧', fx: 'Hidrelétrica (C-111): energia limpa e +1 produção. Exige rio e uma Represa no território.', n: 'Hidrelétrica' },
  tgs: { pc: 10, need: 'zen', tech: 'ref', good: ['cmb', 'gas'], mk: 'ene', plu: 1, ic: '🔥', fx: 'Termelétrica a gás (C-112): energia, +1 de poluição. Exige combustível ou gás natural explorado.', n: 'Termelétrica a Gás' },
  nuc: { pc: 20, need: 'zen', tech: 'fis', mk: 'ene', y: { prod: 2 }, ic: '☢', fx: 'Usina nuclear (C-113): energia e +2 produção; pequeno risco de acidente.', n: 'Usina Nuclear' },
  sol: { pc: 10, need: 'zen', tech: 'ren', mk: 'ene', y: { gold: 1 }, plu: -1, ic: '☀', fx: 'Parque solar e eólico (C-114): energia limpa, +1 ouro e −1 de poluição.', n: 'Parque Solar e Eólico' },
  // transporte
  frv: { pc: 10, road: 3, need: 'est', tech: 'frv', good: ['aco'], y: { prod: 2 }, ic: '🚂', fx: 'Ferrovia (C-123): pela linha as tropas andam até 4 territórios; +2 produção.', n: 'Ferrovia' },
  rdv: { pc: 8, road: 2, need: 'est', tech: 'aut', good: ['cmb'], y: { gold: 1 }, ic: '🛣', fx: 'Rodovia (C-124): até 3 territórios pela estrada e +1 ouro.', n: 'Rodovia' },
  tav: { pc: 16, road: 5, need: 'frv', tech: 'ele', good: ['ene'], lv: 3, y: { sci: 2, gold: 2 }, ic: '🚄', fx: 'Trem de alta velocidade (C-125): até 6 territórios; +2 saber e +2 ouro.', n: 'Trem de Alta Velocidade' },
  cnl: { pc: 14, tech: 'din', coast: 1, nav: 1, y: { gold: 1 }, ic: '⛴', fx: 'Canal (C-128): +1 travessia e +1 ouro.', n: 'Canal' },
  apt: { pc: 12, tech: 'avi', good: ['cmb'], lv: 3, y: { gold: 1 }, ic: '🛫', fx: 'Aeroporto (C-129): ponte aérea de tropas entre aeroportos seus no remanejamento e rota aérea de carga.', n: 'Aeroporto' },
  // v65: água (C-130 a C-135). noRio = só onde não há rio; needA = exige também esta obra no território; ag = peso extra para a IA
  pco: { pc: 3, tech: 'mnr', noRio: 1, hl: 1, dry: 1, ag: .9, ic: '🪣', fx: 'Poço (C-130): +1 saúde e protege o estoque de comida na seca. Só em território sem rio.', n: { ant: 'Poço', med: 'Poço', pol: 'Poço Artesiano', mod: 'Poço Artesiano', fan: 'Fonte da Aldeia' } },
  acq: { pc: 8, need: 'faz', tech: 'irr', noRio: 1, dry: 1, y: { food: 2 }, ic: '🏞', fx: 'Açude (C-131): +2 comida e protege da seca. É a irrigação de quem não tem rio.', n: 'Açude' },
  rsa: { pc: 10, tech: 'eng', lv: 2, hl: 1, dry: 1, y: { food: 1 }, ag: .6, ic: '🫙', fx: 'Reservatório (C-132): +1 comida, +1 saúde e protege da seca. Exige vila ou maior.', n: { ant: 'Reservatório', med: 'Reservatório', pol: 'Reservatório', mod: 'Caixa-d\'Água', fan: 'Cisterna Rúnica' } },
  rdg: { pc: 8, need: 'ofi', tech: 'rda', rioReq: 1, y: { prod: 2 }, ic: '🎡', fx: 'Roda d\'água (C-133): +2 produção. Exige oficina e rio.', n: 'Roda d\'Água' },
  rep: { pc: 16, tech: 'din', rioReq: 1, dry: 1, flood: 1, y: { food: 1 }, ag: .3, ic: '🌊', fx: 'Represa (C-134): +1 comida, acaba com as enchentes e protege da seca no território. É a base da Hidrelétrica. Exige rio.', n: 'Represa' },
  ete: { pc: 12, tech: 'ecol', need: 'san', lv: 3, hl: 1, plu: -2, ag: .8, ic: '♻', fx: 'Estação de tratamento (C-135): +1 saúde e −2 de poluição. Exige saneamento e cidade.', n: 'Estação de Tratamento' },
  // v66: obras militares (C-136 a C-140). sup = base de suprimento; seaDef = +1 na defesa contra ataque pelo mar
  dps: { pc: 5, tech: 'rod', sup: 1, ic: '📦', fx: 'Depósito de suprimentos (C-136): base de suprimento, como o quartel e o porto. Mantém os 3 dados de ataque longe da capital. Não recruta.', n: { ant: 'Depósito de Suprimentos', med: 'Depósito de Suprimentos', pol: 'Depósito de Suprimentos', mod: 'Centro Logístico', fan: 'Depósito de Suprimentos' } },
  btc: { pc: 10, up: 1, tech: 'art', coast: 1, seaDef: 1, ag: .7, ic: '🎯', fx: 'Bateria costeira (C-137): +1 no maior dado de defesa contra ataques vindos do mar. Exige litoral.', n: 'Bateria Costeira' },
  fmu: { pc: 12, up: 1, need: 'zin', tech: 'rif', good: ['aco'], atk: 1, ic: '💥', fx: 'Fábrica de munições (C-138): ataques saindo daqui somam +1 ao maior dado. Exige distrito industrial aqui e aço na rede.', n: 'Fábrica de Munições' },
  acn: { pc: 12, up: 1, need: 'stl', tech: 'hdg', nav: 1, y: { pre: 1 }, ic: '⚓', fx: 'Academia naval (C-139): +1 travessia marítima por turno e +1 prestígio. Exige estaleiro.', n: 'Academia Naval' },
  hml: { pc: 10, up: 1, need: 'qua', tech: 'mdc', hl: 1, y: { stab: 1 }, ag: .4, ic: '🏥', fx: 'Hospital militar (C-140): +1 saúde e +1 estabilidade. Exige quartel.', n: 'Hospital Militar' },
  // v67: transporte fluvial (C-141). O cais fluvial entra na rede de bens como um porto (netOf)
  cfl: { pc: 6, tech: 'pesc', rioReq: 1, y: { gold: 1 }, ag: .5, ic: '🛶', fx: 'Cais fluvial (C-141): +1 ouro e hidrovia. Liga o território à rede de bens junto com os seus outros cais fluviais e portos, sem precisar de estrada. Exige rio.', n: { ant: 'Cais Fluvial', med: 'Cais Fluvial', pol: 'Cais Fluvial', mod: 'Terminal Hidroviário', fan: 'Cais Fluvial' } },
  // v68: transporte (C-142 a C-145). terReq = terreno do próprio território
  pnt: { pc: 6, need: 'est', tech: 'civ', rioReq: 1, y: { gold: 1 }, ag: .3, ic: '🌉', fx: 'Ponte (C-142): +1 ouro, e as tropas que saem daqui no remanejamento andam 1 território a mais pela estrada. Exige estrada e rio.', n: 'Ponte' },
  tun: { pc: 12, need: 'est', tech: 'din', terReq: 'mh', y: { gold: 1 }, ag: .3, ic: '🚇', fx: 'Túnel (C-143): +1 ouro, e as obras daqui deixam de custar mais por causa do relevo. Exige estrada; só em colina ou montanha.', n: 'Túnel' },
  efv: { pc: 10, up: 1, need: 'frv', tech: 'frv', lv: 2, y: { gold: 2 }, ag: .3, ic: '🚉', fx: 'Estação ferroviária (C-144): +2 ouro e base de suprimento, como o quartel e o porto. Exige ferrovia.', n: 'Estação Ferroviária' },
  pct: { pc: 14, up: 1, need: 'por', tech: 'cmp', lv: 3, y: { gold: 3, prod: 1 }, ic: '🏗', fx: 'Porto de contêineres (C-145): +3 ouro e +1 produção. Exige porto.', n: 'Porto de Contêineres' },
  // v70: mais obras militares (C-146 a C-149), só com campos que já existiam (def, defMin, hl, y)
  tvg: { pc: 5, up: 1, tech: 'alv', def: 1, defMin: 3, ag: .3, ic: '🗼', fx: 'Torre de vigia (C-146): +1 no maior dado de defesa com 3 ou mais tropas no território.', n: { ant: 'Torre de Vigia', med: 'Torre de Vigia', pol: 'Posto de Observação', mod: 'Posto de Observação', fan: 'Torre de Vigia' } },
  rdr: { pc: 12, up: 1, need: 'aer', tech: 'radr', def: 1, ag: .3, ic: '📡', fx: 'Estação de radar (C-147): alerta antecipado, +1 no maior dado de defesa. Exige aeródromo.', n: 'Estação de Radar' },
  abg: { pc: 8, up: 1, tech: 'avi', lv: 2, hl: 1, y: { stab: 1 }, ag: .3, ic: '🛡', fx: 'Abrigo antiaéreo (C-148): +1 saúde e +1 estabilidade.', n: 'Abrigo Antiaéreo' },
  // v91: obras militares do alcance e do mar (C-153 a C-156)
  hng: { pc: 10, up: 1, need: 'aer', tech: 'avi', ag: .4, ic: '🛬', fx: 'Hangar (C-153): +1 unidade aérea por turno, e os aviões que saem daqui alcançam 1 passo a mais. Exige aeródromo.', n: 'Hangar' },
  bnv: { pc: 12, up: 1, need: 'por', tech: 'vap', coast: 1, nav: 1, ag: .4, ic: '⛴', fx: 'Base naval (C-154): +1 travessia ou navio por turno, e suas esquadras nos mares desta costa somam +1 no maior dado ao defender. Exige porto.', n: 'Base Naval' },
  ccm: { pc: 14, up: 1, need: 'qua', tech: 'radr', lv: 2, ag: .3, ic: '🎖', fx: 'Centro de comando (C-155): +1 passo de alcance para todos os seus aviões e mísseis (vale um por facção). Exige quartel.', n: 'Centro de Comando' },
  cmn: { pc: 6, tech: 'din', coast: 1, ag: .3, ic: '💣', fx: 'Campo minado (C-156): desembarque inimigo pelo mar neste território perde 1 tropa antes da batalha.', n: 'Campo Minado' },
  mem: { pc: 10, need: 'qua', tech: 'arqe', lv: 2, y: { pre: 1, stab: 1 }, ic: '🕯', fx: 'Memorial de guerra (C-149): +1 prestígio e +1 estabilidade. Exige quartel.', n: 'Memorial de Guerra' },
  // maravilhas industriais e modernas (C-210 a C-215)
  gcn: { pc: 50, ww: 1, tech: 'din', coast: 1, nav: 1, y: { gold: 3 }, ic: '🌊', fx: 'Grande Canal Marítimo (C-210): +1 travessia e +3 ouro.', n: 'Grande Canal Marítimo' },
  exu: { pc: 45, ww: 1, tech: 'edp', y: { pre: 2 }, ic: '🎡', fx: 'Exposição Universal (C-211): +2 prestígio por turno e tecnologias industriais 20% mais baratas.', n: 'Exposição Universal' },
  etm: { pc: 45, ww: 1, tech: 'conc', y: { stab: 1, food: 2 }, ic: '🗽', fx: 'Estátua Monumental (C-212): +1 estabilidade e +2 comida (imigração).', n: 'Estátua Monumental' },
  sdn: { pc: 50, ww: 1, tech: 'dipm', y: { pre: 2 }, ic: '🕊', fx: 'Sede das Nações (C-213): +2 votos no Congresso Mundial e +2 prestígio.', n: 'Sede das Nações' },
  pep: { pc: 60, ww: 1, tech: 'fog', need: 'zae', y: { sci: 3 }, ic: '🛰', fx: 'Programa Espacial (C-214): +3 saber; primeira etapa da vitória científica.', n: 'Programa Espacial' },
  rmd: { pc: 60, ww: 1, tech: 'cmp', y: { sci: 2 }, ic: '🌐', fx: 'Rede Mundial de Dados (C-215): +10% de saber e de ouro.', n: 'Rede Mundial de Dados' },
});
['gcn', 'exu', 'etm', 'sdn', 'pep', 'rmd'].forEach(k => { STRUCT[k].lg = 5; STRUCT[k].wonder = 1; });
['zcu', 'zin', 'zen', 'ztu', 'ztc', 'zae', 'mus', 'lab', 'cpa', 'tav', 'frv'].forEach(k => { STRUCT[k].lg = STRUCT[k].lg || 1; });
// tropas industriais e modernas (A-08 a A-12) e de mar e ar (A-25 a A-29)
Object.assign(ARMY, {
  lin: { n: 'Infantaria de linha', tech: 'rif', good: ['aco'], fx: '+1 no ataque e na defesa; anula o bônus da cavalaria inimiga' },
  mot: { n: 'Infantaria motorizada', tech: 'mot', good: ['cmb'], fx: 'move 1 território a mais no remanejamento' },
  bld: { n: 'Blindados', tech: 'mot', good: ['aco+cmb'], needE: 'mnt', fx: '+2 no maior dado de ataque fora de montanha, floresta, selva e pântano' },
  mec: { n: 'Infantaria mecanizada', tech: 'cmp', good: ['elt+cmb'], fx: '+2 no maior dado de ataque e de defesa' },
  fes: { n: 'Forças especiais', tech: 'net', good: ['elt'], needE: 'acm', fx: 'ignoram as construções de defesa do alvo' },
  enc: { n: 'Encouraçados', tech: 'sid', good: ['aco'], needE: 'stl', fx: 'ataque pelo mar mata 1 defensor com 5 ou 6 antes do combate' },
  sub: { n: 'Submarinos', tech: 'semi', good: ['elt+cmb'], needE: 'stl', fx: 'cortam 1 em 3 rotas marítimas de quem está em guerra com você' },
  pta: { n: 'Porta-aviões', tech: 'avi', good: ['aco+cmb'], needE: 'stl', fx: '+1 unidade aérea nas eras com aviação' },
});
// governos modernos (G-09 a G-11), cívicas modernas e tarifas (T-19)
CIVIC.push(
  { k: 'c_nac', e: 3, cost: 58, req: ['c_ilu'], n: 'Nacionalismo' },
  { k: 'c_ide', e: 4, cost: 72, req: ['c_nac'], n: 'Ideologias de massa' },
  { k: 'c_glo', e: 6, cost: 96, req: ['c_ide'], n: 'Globalização' },
  // v80 (G-83 a G-86): quatro cívicas de ramo, que nenhuma outra exige
  { k: 'c_cid', e: 0, cost: 12, req: ['c_lei'], n: 'Cidadania' },
  { k: 'c_dma', e: 1, cost: 24, req: ['c_est'], n: 'Direito marítimo' },
  { k: 'c_suf', e: 3, cost: 54, req: ['c_ilu'], n: 'Sufrágio' },
  { k: 'c_amb', e: 5, cost: 84, req: ['c_ide'], n: 'Ambientalismo' },
  { k: 'c_ope', e: 3, cost: 56, req: ['c_nac'], n: 'Movimento operário' }, // v85: G-106
);
CIVIC.forEach(c => { CK[c.k] = c; });
Object.assign(GOV, {
  ppu: { n: 'Nacionalismo', c: 'c_ide', s: { mil: 3, eco: 2 }, fx: '+25% de produção e sem cansaço de guerra; −15% de saber e −50% de prestígio.' },
  pce: { n: 'Comunismo', c: 'c_ide', s: { eco: 2, mil: 2, civ: 1 }, fx: 'construções industriais 25% mais baratas; −50% do ouro das rotas com outras facções.' },
  tcn: { n: 'Tecnocracia corporativa', c: 'c_glo', s: { eco: 4, civ: 1 }, fx: '+1 ouro por rota e por filial; sem bens de consumo na rede, −3 de felicidade.' },
});
POL.tar = { n: 'Tarifas', t: 'eco', c: 'c_nac', fx: '+1 ouro por rota com outra facção; −5 de relação com os parceiros.' };

// v80 (G-80 a G-82, G-87 a G-105): governos, políticas, panteões e princípios novos
Object.assign(GOV, {
  oli: { n: 'Oligarquia', c: 'c_cid', s: { eco: 2, mil: 1 }, fx: '+1 ouro por rota com outra facção; −1 de estabilidade por turno.' },
  imp: { n: 'Império', c: 'c_vas', s: { mil: 2, eco: 1, rel: 1 }, fx: 'corrupção por distância pela metade; −1 ouro por turno a cada 5 territórios.' },
  mcn: { n: 'Monarquia constitucional', c: 'c_suf', s: { mil: 1, eco: 2, civ: 1, rel: 1 }, fx: '+2 de estabilidade por turno e +15% de ouro.' },
});
// v85 (G-107 a G-111): cinco governos do século XX
Object.assign(GOV, {
  jun: { n: 'Junta militar', c: 'c_nac', s: { mil: 4, eco: 1 }, fx: '+2 tropas nos reforços e tropas 1 ouro mais baratas; −1 de estabilidade por turno e −10% de ouro.' },
  soc: { n: 'Socialismo', c: 'c_ope', s: { mil: 1, eco: 2, civ: 2 }, fx: '+2 de felicidade e +10% de saber; −10% de ouro.' },
  fun: { n: 'Fundamentalismo religioso', c: 'c_ide', s: { mil: 2, civ: 1, rel: 2 }, fx: '+2 de estabilidade por turno e +1 prestígio por templo; −25% de saber.' },
  sdm: { n: 'Social-democracia', c: 'c_ide', s: { mil: 1, eco: 2, civ: 2 }, fx: '+10% de ouro e de saber e +1 de felicidade; cansaço de guerra dobrado.' },
  ddi: { n: 'Democracia direta', c: 'c_glo', s: { eco: 1, civ: 3, rel: 1 }, fx: '+20% de saber e +3 de felicidade; plebiscito a cada 10 turnos: com o povo infeliz, perde as políticas.' },
});
// v85 (G-118): blocos ideológicos. Mesmo bloco aproxima, blocos rivais afastam
const BLOC = { pce: 'v', soc: 'v', ppu: 'n', jun: 'n', fun: 'n', dem: 'l', mcn: 'l', sdm: 'l', ddi: 'l', tcn: 'l' };
const BLOCN = { v: 'bloco socialista', n: 'bloco nacionalista', l: 'bloco liberal' };
// ordem de preferência da IA, do mais simples ao mais avançado
const GOV_RANK = ['tri', 'oli', 'mon', 'rep', 'teo', 'feu', 'imp', 'rme', 'mcn', 'abs', 'dem', 'jun', 'soc', 'ppu', 'sdm', 'fun', 'pce', 'tcn', 'ddi'];
Object.assign(POL, {
  obr: { n: 'Obras públicas', t: 'eco', c: 'c_est', fx: 'construções 15% mais baratas (menos maravilhas); −2 ouro por turno.' },
  our: { n: 'Padrão ouro', t: 'eco', c: 'c_mer', fx: '+10% de ouro; −1 felicidade.' },
  ver: { n: 'Economia verde', t: 'eco', c: 'c_amb', fx: 'sua poluição cai pela metade; −5% de ouro.' },
  smp: { n: 'Serviço militar profissional', t: 'mil', c: 'c_abs', fx: 'cada território sustenta 2 tropas a mais sem custo; tropas 25% mais caras.' },
  cor: { n: 'Cartas de corso', t: 'mil', c: 'c_dma', fx: '+1 travessia marítima por turno.' },
  tol: { n: 'Tolerância religiosa', t: 'rel', c: 'c_fil', fx: 'cultura estrangeira tira só 5 de estabilidade local (em vez de 15); +1 felicidade.' },
  inq: { n: 'Inquisição', t: 'rel', c: 'c_teo', fx: 'outras fés não tomam o lugar da fé nos seus territórios e +1 de estabilidade por turno; −10% de saber.' },
  agr: { n: 'Reforma agrária', t: 'civ', c: 'c_cid', fx: '+1 comida por fazenda, lavoura ou arrozal; −1 prestígio por turno.' },
  cen: { n: 'Censo', t: 'civ', c: 'c_cid', fx: 'corrupção 25% menor.' },
  // v85 (G-112 a G-117)
  col: { n: 'Coletivização', t: 'eco', c: 'c_ope', fx: '+1 produção por fazenda, lavoura ou arrozal; −1 de felicidade.' },
  bes: { n: 'Bem-estar social', t: 'civ', c: 'c_ope', fx: '+3 de felicidade; −1 ouro a cada 3 territórios.' },
  cul: { n: 'Culto ao líder', t: 'civ', c: 'c_ide', fx: '+2 de estabilidade por turno; −5 de relação com todos.' },
  lrl: { n: 'Lei religiosa', t: 'rel', c: 'c_ide', fx: '+1 de felicidade e +1 prestígio a cada 2 templos; −15% de saber.' },
  sin: { n: 'Serviço de inteligência', t: 'mil', c: 'c_nac', fx: 'espiões rivais são pegos mais vezes nos seus territórios (+2 de defesa) e os seus correm menos risco (−1).' },
  mob: { n: 'Mobilização total', t: 'mil', c: 'c_ide', fx: '+50% de reforços; −2 de felicidade e −10% de ouro.' },
});
Object.assign(PANT, {
  mtn: { n: 'Vigias da montanha', fx: '+1 produção em colinas e montanhas.' },
  rio: { n: 'Barqueiro do rio', fx: '+1 produção em territórios com rio.' },
  cmr: { n: 'Patrono das caravanas', fx: '+1 ouro por turno por rota comercial ativa.' },
  grr: { n: 'Senhora das lanças', fx: '+1 tropa nos reforços de cada turno.' },
});
Object.assign(PRIN, {
  esm: { n: 'Esmolas', t: 'f', fx: '+1 de estabilidade por turno a cada 4 territórios que seguem a fé (até +3).' },
  scr: { n: 'Escrituras', t: 'f', fx: '+1 saber por turno a cada 3 territórios que seguem a fé.' },
  rlq: { n: 'Relíquias', t: 'f', fx: '+1 cultura por turno a cada 3 territórios que seguem a fé.' },
  tdv: { n: 'Trabalho devoto', t: 's', fx: '+1 produção nos territórios com templo que seguem a fé.' },
  esg: { n: 'Estudo sagrado', t: 's', fx: '+1 saber nos territórios com templo que seguem a fé.' },
  prt: { n: 'Partilha', t: 's', fx: '+1 comida nos territórios com templo que seguem a fé.' },
});

// ---------- parte 13: projetos da vitória científica (V-03), em sequência no território do Programa Espacial ----------
Object.assign(STRUCT, {
  sp1: { pc: 40, need: 'pep', tech: 'sat', y: { sci: 1 }, lg: 5, vic: 1, ic: '🛰', fx: 'Satélite (V-03): 1ª etapa da vitória científica.', n: 'Lançamento de Satélite' },
  sp2: { pc: 50, need: 'sp1', tech: 'net', y: { sci: 1 }, lg: 5, vic: 1, ic: '👨‍🚀', fx: 'Pouso tripulado (V-03): 2ª etapa da vitória científica.', n: 'Pouso Tripulado' },
  sp3: { pc: 60, need: 'sp2', tech: 'ren', y: { sci: 1 }, lg: 5, vic: 1, ic: '🪐', fx: 'Colônia espacial (V-03): última etapa; vence pela ciência.', n: 'Colônia Espacial' },
});

// ---------- parte 15: era 8, futuro próximo (K-120 a K-122) ----------
TECH.push(
  T7('ia', 7, 30, ['semi', 'net'], 'Inteligência artificial', 'K-120: +20% de saber.'),
  T7('fus', 7, 30, ['fis', 'semi'], 'Fusão', 'K-121: usina de fusão, energia limpa e farta.'),
  T7('cle', 7, 32, ['sat', 'fus'], 'Colonização espacial', 'K-122: libera a colônia espacial, última etapa da vitória científica.'),
);
TECH.sort((a, b) => a.e - b.e || a.cost - b.cost);
TECH.forEach(t => { t.t = t.e + 1; TK[t.k] = t; });
STRUCT.fsn = { pc: 24, need: 'zen', tech: 'fus', mk: 'ene', y: { prod: 3, gold: 1 }, ic: '🔆', fx: 'Usina de fusão (K-121): energia limpa, +3 produção e +1 ouro.', n: 'Usina de Fusão' };
STRUCT.sp3.tech = 'cle';

// ---------- v38 (plano v28): árvore mais funda (KN-01 a KN-20) ----------
// Ramos novos nas eras com menos tecnologias (Idade Média, Idade Moderna, Era Atômica, da Informação e futuro próximo).
// Cada uma melhora uma construção que já existe: b = construção, r = recurso, v = quanto a mais por construção ativa.
const BN = { faz: 'fazenda', cas: 'castelo', por: 'porto', hos: 'hospital', moi: 'moinho', ban: 'banco', cel: 'celeiro', aqu: 'aqueduto', arm: 'armazém alfandegário', apt: 'aeroporto', tri: 'tribunal', mnt: 'montadora', agi: 'agroindústria', bol: 'bolsa de valores', lab: 'laboratório', elc: 'fábrica de chips', brs: 'bairro residencial', ztc: 'polo tecnológico' };
const TN = (k, e, cost, req, n, b, r, v, id) => ({ ...T7(k, e, cost, req, n, `${id}: +${v} ${{ food: 'comida', prod: 'produção', gold: 'ouro', sci: 'saber', pre: 'prestígio', stab: 'estabilidade' }[r]} em cada ${BN[b]}.`), by: [b, r, v] });
TECH.push(
  TN('rot', 1, 8, ['irr', 'feu'], 'Rotação de culturas', 'faz', 'food', 1, 'KN-01'),
  TN('her', 1, 7, ['feu'], 'Heráldica', 'cas', 'pre', 1, 'KN-02'),
  TN('crt', 1, 8, ['ast', 'cos'], 'Cartografia', 'por', 'gold', 1, 'KN-03'),
  TN('hrb', 1, 7, ['teo'], 'Herbalismo', 'hos', 'food', 1, 'KN-04'),
  TN('rda', 1, 9, ['mec'], "Rodas d'água", 'moi', 'prod', 1, 'KN-05'),
  TN('ana', 2, 10, ['edu', 'hrb'], 'Anatomia', 'hos', 'sci', 1, 'KN-06'),
  TN('ctb', 2, 10, ['bnc', 'imp'], 'Contabilidade', 'ban', 'gold', 1, 'KN-07'),
  TN('agn', 2, 11, ['rot', 'cie'], 'Nova agricultura', 'cel', 'food', 1, 'KN-08'),
  TN('urb', 2, 11, ['civ', 'eco'], 'Urbanismo', 'aqu', 'stab', 1, 'KN-09'),
  TN('hdg', 2, 11, ['oce'], 'Hidrografia', 'arm', 'gold', 1, 'KN-10'),
  TN('lgm', 5, 21, ['avi', 'ref'], 'Logística moderna', 'apt', 'prod', 1, 'KN-11'),
  TN('adp', 5, 21, ['dipm'], 'Administração pública', 'tri', 'gold', 1, 'KN-12'),
  TN('mdp', 5, 21, ['atb'], 'Medicina preventiva', 'hos', 'stab', 1, 'KN-13'),
  TN('rob', 6, 26, ['cmp', 'semi'], 'Robótica', 'mnt', 'prod', 2, 'KN-14'),
  TN('gnm', 6, 26, ['bio'], 'Genômica', 'agi', 'food', 1, 'KN-15'),
  TN('fdg', 6, 26, ['net'], 'Finanças digitais', 'bol', 'gold', 2, 'KN-16'),
  TN('qtc', 7, 31, ['ia'], 'Computação quântica', 'lab', 'sci', 2, 'KN-17'),
  TN('nan', 7, 31, ['semi', 'fus'], 'Nanotecnologia', 'elc', 'sci', 2, 'KN-18'),
  TN('agv', 7, 31, ['gnm', 'ren'], 'Agricultura vertical', 'brs', 'food', 2, 'KN-19'),
  TN('cid', 7, 32, ['ia', 'net'], 'Cidades inteligentes', 'ztc', 'gold', 2, 'KN-20'),
);
// ---------- v96 (FN-02): magia, ramo próprio dos cenários com `magic: 1` ----------
// Doze artes em três círculos (Runas, Natureza, Arcano), quatro em cada, em sequência. `mg: 1` tira a arte dos outros
// cenários e da lista de tecnologias conhecidas no início; a janela de tecnologias as mostra numa seção "Magia".
const TM = (k, c, i, cost, req, n, fx, by) => ({ ...T7(k, 1 + Math.min(2, i >> 1), cost, req, n, `${c}: ${fx}`), mg: 1, ...(by ? { by } : {}) });
TECH.push(
  TM('mrp', 'Runas', 0, 6, [], 'Runas de Pedra', 'golens de pedra (+1 no maior dado de defesa).'),
  TM('mrf', 'Runas', 1, 8, ['mrp'], 'Forja Rúnica', '+1 produção em cada oficina.', ['ofi', 'prod', 1]),
  TM('mrg', 'Runas', 2, 10, ['mrf'], 'Runas de Guarda', '+1 no maior dado de defesa nos territórios com bastião.'),
  TM('mrc', 'Runas', 3, 13, ['mrg'], 'Runa da Coroa', '+2 tropas de reforço por turno.'),
  TM('mnv', 'Natureza', 0, 6, [], 'Voz das Árvores', 'círculo de pedra (+2 comida e +1 produção).'),
  TM('mnc', 'Natureza', 1, 8, ['mnv'], 'Cura dos Bosques', '+1 comida em cada fazenda.', ['faz', 'food', 1]),
  TM('mfl', 'Natureza', 2, 10, ['mnc'], 'Arqueiros da Floresta', 'arqueiros (+1 no maior dado de ataque).'),
  TM('mnb', 'Natureza', 3, 13, ['mfl'], 'Bênção da Colheita', '+2 comida em cada celeiro.', ['cel', 'food', 2]),
  TM('mae', 'Arcano', 0, 6, [], 'Estudo Arcano', 'torre de magos (+2 saber).'),
  TM('mal', 'Arcano', 1, 8, ['mae'], 'Luz Sagrada', 'santuário da luz (+2 estabilidade e +1 prestígio).'),
  TM('mfg', 'Arcano', 2, 10, ['mal'], 'Biblioteca Astral', '+1 saber em cada torre de magos.', ['tmg', 'sci', 1]),
  TM('mdr', 'Arcano', 3, 14, ['mfg'], 'Domar Dragões', 'dragões de brasa (+2 no maior dado de ataque).'),
);
Object.assign(STRUCT, {
  tmg: { pc: 10, up: 1, tech: 'mae', y: { sci: 2 }, ag: .8, ic: '🔮', fx: 'Torre de magos (v96): +2 saber por turno.', n: 'Torre de Magos' },
  slz: { pc: 9, up: 1, tech: 'mal', y: { stab: 2, pre: 1 }, ag: .7, ic: '✨', fx: 'Santuário da luz (v96): +2 estabilidade e +1 prestígio por turno.', n: 'Santuário da Luz' },
  cpd: { pc: 7, up: 1, tech: 'mnv', y: { food: 2, prod: 1 }, ag: .9, ic: '🪨', fx: 'Círculo de pedra (v96): +2 comida e +1 produção.', n: 'Círculo de Pedra' },
});
Object.assign(ARMY, {
  gol: { n: 'Golens de pedra', tech: 'mrp', good: [], fx: '+1 no maior dado de defesa' },
  aqf: { n: 'Arqueiros da floresta', tech: 'mfl', good: [], fx: '+1 no maior dado de ataque' },
  drb: { n: 'Dragões de brasa', tech: 'mdr', good: [], fx: '+2 no maior dado de ataque' },
});
TECH.sort((a, b) => a.e - b.e || a.cost - b.cost);
TECH.forEach(t => { t.t = t.e + 1; TK[t.k] = t; });
const TBY = {}; TECH.filter(t => t.by).forEach(t => (TBY[t.by[0]] = TBY[t.by[0]] || []).push(t));
