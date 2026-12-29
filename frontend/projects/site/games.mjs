// O que o site diz de cada jogo além do nome, da descrição e do guia, que vêm do `i18n`.
// Um parágrafo em português, inglês e espanhol. Um teste cobra todos os jogos.
export const KINDS = ['party', 'coop', 'teams', 'board', 'quiz', 'speed'];

export const GAME_PAGES = {
  stop: [
    'O Stop de papel e caneta, também chamado de adedonha ou adedanha, sem papel nem caneta. O aparelho guarda as respostas, junta as repetidas e soma os pontos; a discussão sobre o que vale continua por conta de vocês.',
    'The classic categories game, also known as Stop or City Country River, without pen and paper. Everyone’s devices collect the answers, match the repeated ones and add up the points; arguing about what counts is still up to you.',
    'El Basta de toda la vida, también llamado Tutti Frutti o Stop, sin papel ni lápiz. El dispositivo guarda las respuestas, junta las repetidas y suma los puntos; discutir qué vale sigue siendo cosa de ustedes.',
  ],
  shirts: [
    'Desenhos ruins e frases sem sentido viram camisetas, no estilo de Tee K.O. Ninguém combina as próprias criações, então o resultado surpreende até quem desenhou. O dedo na tela do aparelho basta para desenhar.',
    'Bad drawings and nonsense lines become shirts, in the style of Tee K.O. Nobody combines their own creations, so the result surprises even the artist. A finger on the screen is all you need to draw.',
    'Dibujos malos y frases sin sentido se vuelven camisetas, al estilo de Tee K.O. Nadie combina sus propias creaciones, así que el resultado sorprende hasta a quien dibujó. Para dibujar basta un dedo en la pantalla del dispositivo.',
  ],
  tales: [
    'Um jogo de cartas ilustradas, no estilo de Dixit, com 72 desenhos feitos para o Muvuki. A graça está na pista: óbvia demais ou estranha demais, ela não vale nada. Cada pessoa guarda a própria mão no aparelho.',
    'A game of illustrated cards in the style of Dixit, with 72 drawings made for Muvuki. The fun is in the clue: too obvious or too strange and it is worth nothing. Everyone keeps their hand on their own device.',
    'Un juego de cartas ilustradas, al estilo de Dixit, con 72 dibujos hechos para Muvuki. La gracia está en la pista: demasiado obvia o demasiado rara, no vale nada. Cada persona guarda su mano en el dispositivo.',
  ],
  quips: [
    'Um jogo de respostas engraçadas em que a piada é de quem joga. As frases são anônimas até a votação, então a pessoa mais quieta da sala costuma ser a que mais faz rir.',
    'A funny answers game where the jokes come from the players. Lines stay anonymous until the vote, so the quietest person in the room is often the one who gets the biggest laughs.',
    'Un juego de respuestas graciosas en el que el chiste lo pone cada persona. Las frases son anónimas hasta la votación, así que quien menos habla suele ser quien más hace reír.',
  ],
  groups: [
    'Um quebra-cabeça de associação de palavras com pegadinhas: rosa é cor ou flor? Os tabuleiros são sorteados na hora e têm sempre uma única solução, para jogar quantas vezes quiser.',
    'A word association puzzle full of traps: is rose a color or a flower? Boards are drawn on the spot and always have a single solution, so you can play as often as you like.',
    'Un rompecabezas de asociación de palabras lleno de trampas: ¿rosa es color o flor? Los tableros se sortean al momento y siempre tienen una sola solución, para jugar cuanto quieras.',
  ],
  queens: [
    'Lógica pura, sem chute: cada tabuleiro nasce na hora, tem uma solução só e cresce a cada rodada. Serve para jogar a sós, em silêncio, ou em uma corrida com a sala inteira.',
    'Pure logic, no guessing: every board is made on the spot, has exactly one solution and grows each round. Play it alone and in silence, or as a race with the whole room.',
    'Lógica pura, sin adivinar: cada tablero nace al momento, tiene una sola solución y crece en cada ronda. Sirve para jugar a solas y en silencio o en una carrera con toda la sala.',
  ],
  mimic: [
    'A mímica de sempre, com cartas novas no aparelho e um cronômetro que ninguém precisa segurar. O time rival também vê a carta e entrega quem abrir a boca.',
    'Classic charades with fresh cards on your device and a timer nobody has to hold. The other team also sees the card and calls out anyone who opens their mouth.',
    'La mímica de siempre, con cartas nuevas en el dispositivo y un cronómetro que nadie tiene que sostener. El equipo rival también ve la carta y delata a quien abra la boca.',
  ],
  whoami: [
    'O jogo do papel na testa, sem papel e sem testa: o nome aparece no aparelho de todos, menos no seu. Também funciona à distância, por chamada de voz.',
    'The sticky note on the forehead game, without the note or the forehead: the name shows on every device but yours. It works remotely too, over a voice call.',
    'El juego del papel en la frente, sin papel ni frente: el nombre aparece en todos los dispositivos menos en el tuyo. También funciona a distancia, por llamada de voz.',
  ],
  suns: [
    'Um quebra-cabeça binário com sóis e luas. As regras cabem em uma frase, cada céu tem uma única solução, e todo mundo resolve o mesmo ao mesmo tempo.',
    'A binary logic puzzle with suns and moons. The rules fit in one sentence, every sky has a single solution, and everyone solves the same one at the same time.',
    'Un rompecabezas binario con soles y lunas. Las reglas caben en una frase, cada cielo tiene una única solución y todos resuelven el mismo a la vez.',
  ],
  sudoku: [
    'O quebra-cabeça de números mais famoso do mundo, em um tabuleiro de seis por seis que cabe entre dois jogos da festa. Todo mundo recebe o mesmo, com uma única solução.',
    'The most famous number puzzle in the world, on a six by six board that fits between two party games. Everyone gets the same one, with a single solution.',
    'El rompecabezas de números más famoso del mundo, en un tablero de seis por seis que cabe entre dos juegos de la fiesta. Todos reciben el mismo, con una única solución.',
  ],
  slide: [
    'O jogo das peças que deslizam, aquele que vinha de brinde, agora em corrida. Começa com oito peças e vai a quinze nas rodadas seguintes, sempre com solução.',
    'The sliding tile toy everyone had as a kid, now as a race. It starts with eight tiles, grows to fifteen in later rounds, and can always be solved.',
    'El juego de fichas deslizantes de toda la vida, ahora en carrera. Empieza con ocho fichas, sube a quince en las rondas siguientes y siempre tiene solución.',
  ],
  pipes: [
    'Um encanamento embaralhado e um toque por giro. Os canos vão ficando azuis conforme a água avança, e dá para ver no painel quem está mais perto de terminar.',
    'A scrambled set of pipes and one tap per turn. They light up blue as the water moves on, and the big screen shows who is closest to finishing.',
    'Una cañería mezclada y un toque por giro. Los caños se ponen azules a medida que avanza el agua, y en el panel se ve quién está más cerca de terminar.',
  ],
  flasks: [
    'Cores misturadas, dois frascos vazios e a regra mais simples do mundo: só cai sobre a mesma cor. Todos recebem os mesmos frascos, sempre com solução, e dá para desfazer à vontade.',
    'Mixed colors, two empty flasks and the simplest rule there is: same color on top of same color. Everyone gets the same flasks, there is always a solution, and you can undo as much as you like.',
    'Colores mezclados, dos frascos vacíos y la regla más simple del mundo: solo cae sobre el mismo color. Todos reciben los mismos frascos, siempre con solución, y se puede deshacer sin límite.',
  ],
  code: [
    'O clássico de quebrar a senha por eliminação. Cada pessoa testa as próprias combinações, no próprio aparelho, e a sala só vê quantas tentativas cada uma já gastou.',
    'The classic of cracking a code by elimination. Everyone tests their own combinations on their own device, and the room only sees how many tries each one has used.',
    'El clásico de descifrar una clave por eliminación. Cada persona prueba sus combinaciones en su dispositivo, y la sala solo ve cuántos intentos gastó cada una.',
  ],
  path: [
    'Um quebra-cabeça de ligar números com o dedo, sem deixar casa vazia. É rápido de aprender, bom para jogar a sós e tenso quando a sala inteira corre junto.',
    'A connect the numbers puzzle where no square can stay empty. Quick to learn, relaxing on your own and tense when the whole room is racing.',
    'Un rompecabezas de unir números con el dedo sin dejar casillas vacías. Se aprende rápido, relaja a solas y se vuelve tenso cuando corre toda la sala.',
  ],
  telephone: [
    'O telefone sem fio com desenhos: ninguém precisa desenhar bem, e quanto pior, melhor. O álbum no fim mostra, passo a passo, onde a frase original se perdeu.',
    'The telephone game with drawings: nobody needs to draw well, and the worse, the better. The album at the end shows, step by step, where the original line got lost.',
    'El teléfono descompuesto con dibujos: nadie necesita dibujar bien, y cuanto peor, mejor. El álbum del final muestra, paso a paso, dónde se perdió la frase original.',
  ],
  taboo: [
    'Um jogo de adivinhar palavras em times, com pressa e em voz alta. O time rival vê a carta e fiscaliza, e por isso todo mundo joga o tempo todo, mesmo fora da própria vez.',
    'A team word guessing game, fast and out loud. The other team sees the card and keeps watch, so everyone is playing all the time, even when it is not their turn.',
    'Un juego de adivinar palabras por equipos, con prisa y en voz alta. El equipo rival ve la carta y vigila, así que todos juegan todo el tiempo, incluso fuera de su turno.',
  ],
  boss: [
    'Um jogo cooperativo de perguntas para enfrentar em grupo: ninguém compete, todos somam ataques contra o mesmo robô. Bom para misturar crianças e adultos e para começar a festa com o pé direito.',
    'A co-op trivia battle for the whole group: nobody competes, everyone adds up attacks on the same robot. Great for mixing kids and adults, and a friendly way to open the party.',
    'Una batalla cooperativa de preguntas para todo el grupo: nadie compite, todos suman ataques contra el mismo robot. Ideal para mezclar niños y adultos y para abrir la fiesta.',
  ],
  guess: [
    'Perguntas cuja resposta é sempre um número: distâncias, datas, quantidades. Não precisa saber, só chutar melhor que os outros, e por isso funciona com qualquer turma.',
    'Questions whose answer is always a number: distances, dates, amounts. You do not have to know, just guess better than the others, so it works with any crowd.',
    'Preguntas cuya respuesta siempre es un número: distancias, fechas, cantidades. No hace falta saber, solo acercarse más que los demás, así que funciona con cualquier grupo.',
  ],
  quiz: [
    'O quiz clássico de conhecimentos gerais, com quatro alternativas e bônus para quem responde antes. A tela grande mostra a pergunta, e cada aparelho vira o botão de resposta.',
    'The classic general knowledge quiz, with four options and a bonus for answering first. The big screen shows the question and every device becomes a buzzer.',
    'El clásico quiz de cultura general, con cuatro opciones y un bono para quien responde antes. La pantalla grande muestra la pregunta y cada dispositivo se vuelve un pulsador.',
  ],
  truth: [
    'Verdadeiro ou falso com aposta: você decide também o tamanho da sua certeza. Quem arrisca demais perde pontos, então fatos absurdos que são verdade rendem as melhores discussões.',
    'True or false with a bet: you also decide how sure you are. Risk too much and you lose points, so absurd facts that turn out to be true start the best arguments.',
    'Verdadero o falso con apuesta: también decides qué tan seguro estás. Quien arriesga de más pierde puntos, y los datos absurdos que son ciertos dan las mejores discusiones.',
  ],
  taps: [
    'Uma disputa curta e barulhenta de quem toca mais vezes na tela. Não tem regra para explicar, serve para qualquer idade e resolve quem lava a louça.',
    'A short, loud contest to see who taps the screen the most. There are no rules to explain, it suits every age and it settles who does the dishes.',
    'Un duelo corto y ruidoso para ver quién toca más veces la pantalla. No hay reglas que explicar, sirve para cualquier edad y decide quién lava los platos.',
  ],
  memory: [
    'O jogo da memória com cartas na tela grande e o aparelho como mão. Dá para jogar sozinho, contra robôs ou com a família inteira olhando o mesmo tabuleiro.',
    'The classic matching pairs game, with the cards on the big screen and the device as your hand. Play alone, against robots or with the whole family watching one board.',
    'El clásico juego de memoria, con las cartas en la pantalla grande y el dispositivo como mano. Juega solo, contra robots o con toda la familia frente al mismo tablero.',
  ],
  lastcard: [
    'Um jogo de cartas de cores e números para descartar tudo antes dos outros. A mão fica escondida no aparelho, e a mesa, à vista de todos, sem baralho para embaralhar.',
    'A shedding card game of colors and numbers: get rid of everything before the others do. Your hand stays hidden on your device, the table is in plain sight, and nobody shuffles.',
    'Un juego de cartas de colores y números para quedarte sin nada antes que los demás. Tu mano queda oculta en el dispositivo, la mesa a la vista de todos, y nadie baraja.',
  ],
  blackjack: [
    'O vinte e um contra a banca, valendo só pontos da festa: sem dinheiro e sem apostas reais. Cada pessoa decide no aparelho se pede mais uma carta ou para.',
    'Twenty-one against the dealer, played only for party points: no money and no real betting. Each person decides on their device whether to hit or stand.',
    'El veintiuno contra la banca, solo por puntos de la fiesta: sin dinero ni apuestas reales. Cada persona decide en su dispositivo si pide otra carta o se planta.',
  ],
  word: [
    'Descubra a palavra de cinco letras com pistas de cor, mas ao mesmo tempo que os amigos: todos procuram a mesma palavra e veem o progresso dos rivais, sem ver as letras.',
    'Find the five-letter word using color hints, but at the same time as your friends: everyone hunts for the same word and sees how close the rivals are, without seeing their letters.',
    'Descubre la palabra de cinco letras con pistas de color, pero al mismo tiempo que tus amigos: todos buscan la misma palabra y ven el avance de los rivales, sin ver sus letras.',
  ],
  odd: [
    'Quatro palavras, três com algo em comum. Parece fácil até o relógio correr, e quase sempre alguém defende uma ligação que ninguém tinha imaginado.',
    'Four words, three with something in common. It looks easy until the clock runs, and someone will always defend a link nobody else had imagined.',
    'Cuatro palabras, tres con algo en común. Parece fácil hasta que corre el reloj, y siempre hay alguien que defiende una relación que nadie había imaginado.',
  ],
  reflex: [
    'Um teste de reflexo em grupo, medido em milissegundos. A tela muda de cor sem aviso, e quem se antecipa queima a largada na frente de todo mundo.',
    'A group reaction test measured in milliseconds. The screen changes color without warning, and anyone who jumps the gun does it in front of everybody.',
    'Una prueba de reflejos en grupo, medida en milisegundos. La pantalla cambia de color sin aviso, y quien se adelanta lo hace delante de todos.',
  ],
  sequence: [
    'Um jogo de memória com cores e ordem que cresce a cada rodada. Quem erra sai, e as últimas rodadas são um duelo silencioso de concentração.',
    'A memory game with colors and an order that grows every round. One mistake and you are out, and the last rounds become a silent duel of focus.',
    'Un juego de memoria con colores y un orden que crece en cada ronda. Un error y quedas fuera, y las últimas rondas son un duelo silencioso de concentración.',
  ],
  math: [
    'Contas de cabeça com quatro respostas e tempo curto, que começam simples e vão apertando. Serve de treino para crianças e de vergonha para adultos.',
    'Mental arithmetic with four answers and little time, starting simple and getting tighter. Practice for the kids, embarrassment for the grown-ups.',
    'Cálculo mental con cuatro respuestas y poco tiempo, que empieza simple y se va apretando. Práctica para los niños y vergüenza para los adultos.',
  ],
  colors: [
    'Baseado em um truque conhecido do cérebro: ler é tão automático que dizer a cor da tinta fica difícil. Rápido, engraçado e igual para todas as idades.',
    'Built on a well-known brain trick: reading is so automatic that naming the ink color gets hard. Quick, funny and equally tough at every age.',
    'Basado en un conocido truco del cerebro: leer es tan automático que decir el color de la tinta se vuelve difícil. Rápido, divertido e igual de duro a cualquier edad.',
  ],
  bomb: [
    'Batata quente com perguntas: só acertar tira a bomba da sua mão, e ninguém sabe quanto tempo resta. A música acelera a tensão, e a explosão sempre pega alguém no meio da frase.',
    'Hot potato with questions: only a right answer gets the bomb out of your hands, and nobody knows how much time is left. The blast always catches someone mid-sentence.',
    'La papa caliente con preguntas: solo acertar te quita la bomba de las manos, y nadie sabe cuánto tiempo queda. La explosión siempre sorprende a alguien a mitad de frase.',
  ],
  house: [
    'Seu próprio quiz: quem criou a sala escreve as perguntas e vira o apresentador. Perfeito para aniversário, despedida, aula ou reunião de família.',
    'Your own quiz: whoever created the room writes the questions and becomes the host. Perfect for birthdays, farewells, classes and family gatherings.',
    'Tu propio quiz: quien creó la sala escribe las preguntas y se vuelve presentador. Perfecto para cumpleaños, despedidas, clases o reuniones familiares.',
  ],
  escape: [
    'Uma sala de fuga em miniatura, sem sair do sofá. Cada aparelho guarda uma parte das pistas, então ninguém consegue abrir os cadeados sozinho.',
    'A miniature escape room without leaving the couch. Each device holds part of the clues, so nobody can open the locks alone.',
    'Una sala de escape en miniatura sin levantarse del sofá. Cada dispositivo guarda parte de las pistas, así que nadie puede abrir los candados solo.',
  ],
  maze: [
    'Um só personagem, várias mãos: cada pessoa controla uma ou duas direções. Chegar à saída exige falar na hora certa, e é aí que o grupo descobre quem manda demais.',
    'One character, many hands: each person controls one or two directions. Reaching the exit means speaking at the right moment, and that is when you learn who bosses people around.',
    'Un solo personaje y muchas manos: cada persona controla una o dos direcciones. Llegar a la salida exige hablar en el momento justo, y ahí se descubre quién manda demasiado.',
  ],
  silent: [
    'Um jogo cooperativo em que falar é proibido: o grupo precisa soltar os números em ordem só pela sensação do tempo. Estranho no começo, viciante quando encaixa.',
    'A co-op game where talking is forbidden: the group has to release its numbers in order using nothing but a sense of timing. Odd at first, addictive once it clicks.',
    'Un juego cooperativo en el que hablar está prohibido: el grupo debe soltar sus números en orden solo con la sensación del tiempo. Raro al principio, adictivo cuando encaja.',
  ],
  ship: [
    'Caos cooperativo em voz alta: a ordem aparece no seu aparelho, mas o botão está no de outra pessoa. Todos falam juntos, e a nave só aguenta se alguém escutar.',
    'Loud co-op chaos: the order shows up on your device, but the button is on somebody else’s. Everybody talks at once, and the ship only holds if someone listens.',
    'Caos cooperativo en voz alta: la orden aparece en tu dispositivo, pero el botón está en el de otra persona. Todos hablan a la vez, y la nave solo aguanta si alguien escucha.',
  ],
  tycoon: [
    'Compra e aluguel de terrenos em uma cidade pequena, com todos andando ao mesmo tempo. É a sensação dos jogos de tabuleiro de negócios em minutos, e não em uma tarde inteira.',
    'Buying and renting lots in a small city, with everybody moving at the same time. It has the feel of a property board game in minutes instead of a whole afternoon.',
    'Compra y alquiler de terrenos en una ciudad pequeña, con todos moviéndose a la vez. Tiene el sabor de los juegos de mesa de negocios en minutos, y no en toda una tarde.',
  ],
  auction: [
    'Um leilão às cegas em que cada pessoa sabe um pedaço da verdade sobre o baú. Blefar em voz alta é permitido, e pagar caro por pouco é quase inevitável.',
    'A blind auction where each person knows one piece of the truth about the chest. Bluffing out loud is allowed, and overpaying for very little is almost inevitable.',
    'Una subasta a ciegas en la que cada persona sabe una parte de la verdad sobre el cofre. Mentir en voz alta está permitido, y pagar de más es casi inevitable.',
  ],
  detective: [
    'Um mistério de dedução com suspeitos, objetos e salas, e o bloco de anotações já pronto no aparelho. O crime é leve: alguém levou o bolo da festa.',
    'A deduction mystery with suspects, objects and rooms, and the notepad already on your device. The crime is a light one: somebody took the party cake.',
    'Un misterio de deducción con sospechosos, objetos y salas, y la libreta ya lista en el dispositivo. El crimen es leve: alguien se llevó el pastel de la fiesta.',
  ],
  treasure: [
    'Uma ilha, um tesouro e pistas divididas entre os aparelhos. Cada uma elimina lugares do mapa, e o grupo só acha o ponto certo quando junta todas em voz alta.',
    'One island, one treasure and clues split between the devices. Each one rules out places on the map, and the group only finds the spot by putting them all together out loud.',
    'Una isla, un tesoro y pistas repartidas entre los dispositivos. Cada una descarta lugares del mapa, y el grupo solo halla el punto exacto al juntarlas en voz alta.',
  ],
  race: [
    'Uma corrida de tabuleiro sem dado: todos escolhem um número em segredo, e quem repete anda menos. Ganha quem adivinha o que os outros vão evitar.',
    'A board race without dice: everyone secretly picks a number, and anyone who repeats one moves less. The winner is whoever guesses what the others will avoid.',
    'Una carrera de tablero sin dados: todos eligen un número en secreto, y quien repite avanza menos. Gana quien adivina lo que los demás van a evitar.',
  ],
  sumo: [
    'Três passos programados em segredo e revelados ao mesmo tempo, em uma plataforma que encolhe. Metade estratégia, metade desastre, com gargalhada garantida na tela grande.',
    'Three steps planned in secret and revealed at the same time, on a shrinking platform. Half strategy, half disaster, and always good for a laugh on the big screen.',
    'Tres pasos programados en secreto y revelados al mismo tiempo, en una plataforma que se encoge. Mitad estrategia, mitad desastre, con risas aseguradas en la pantalla grande.',
  ],
  domino: [
    'O dominó de sempre, com a mesa em uma tela e as suas peças escondidas no aparelho. O jogo mostra o que encaixa, compra por você e conta os pontos no fim.',
    'Dominoes as you know them, with the table on one screen and your tiles hidden on your device. The game shows what fits, draws for you and counts the points at the end.',
    'El dominó de siempre, con la mesa en una pantalla y tus fichas ocultas en el dispositivo. El juego muestra lo que encaja, roba por ti y cuenta los puntos al final.',
  ],
  fleet: [
    'Batalha naval em equipe: cada time combina onde atirar, e todos os tiros caem de uma vez. Planejar baixinho para o outro time não ouvir faz parte.',
    'Team battleships: each side agrees on where to fire, and all the shots land at once. Whispering so the other team cannot hear the plan is part of the game.',
    'Batalla naval por equipos: cada lado acuerda dónde disparar, y todos los tiros caen a la vez. Planear en voz baja para que el otro equipo no escuche es parte del juego.',
  ],
  cave: [
    'Um jogo de coragem e ganância: todos exploram a mesma caverna e decidem em segredo, a cada passo, se seguem ou saem com o tesouro. Quem fica divide mais, até a maldição acordar.',
    'A game of nerve and greed: everyone explores the same cave and secretly decides, step by step, whether to go deeper or leave with the treasure. Staying pays more, until the curse wakes up.',
    'Un juego de valor y codicia: todos exploran la misma cueva y deciden en secreto, paso a paso, si siguen o salen con el tesoro. Quedarse paga más, hasta que despierta la maldición.',
  ],
  bridge: [
    'Uma ponte de vidros iguais em que só metade aguenta o peso. Ir na frente rende pontos e tombos, e vir atrás exige boa memória, porque o vidro quebrado volta inteiro.',
    'A bridge of identical glass panes where only half can take the weight. Going first earns points and falls, and following takes a good memory, because broken panes come back whole.',
    'Un puente de cristales iguales en el que solo la mitad aguanta el peso. Ir delante da puntos y caídas, y seguir a los demás exige memoria, porque el cristal roto vuelve entero.',
  ],
  chairs: [
    'O clássico das festas de criança, agora sem empurrão. A música para de repente, as cadeiras aparecem espalhadas, e cada pessoa procura a sua no próprio aparelho.',
    "The children's party classic, now without the shoving. The music stops out of nowhere, the chairs show up all over the place, and everyone looks for one on their own device.",
    'El clásico de las fiestas infantiles, ahora sin empujones. La música para de repente, las sillas aparecen repartidas, y cada persona busca la suya en su dispositivo.',
  ],
  statue: [
    'Batatinha frita, um, dois, três! A corrida é de segurar um botão, e o segredo é saber a hora de soltar. Quem tem pressa volta ao começo, e quem tem medo chega por último.',
    'Red light, green light! You run by holding a button, and the trick is knowing when to let go. The hasty go back to the start and the timid arrive last.',
    '¡Luz verde, luz roja! Se corre manteniendo un botón, y el truco es saber cuándo soltarlo. Quien tiene prisa vuelve al principio y quien tiene miedo llega último.',
  ],
  cups: [
    'O truque das feiras, sem trapaça: a bolinha está mesmo onde deveria. Os olhos é que se perdem quando cinco copos trocam de lugar ao mesmo tempo que a sala inteira palpita.',
    'The street fair trick without the cheating: the ball really is where it should be. It is your eyes that get lost when five cups swap places while the whole room shouts guesses.',
    'El truco de feria, pero sin trampas: la bolita está donde debe. Los que se pierden son tus ojos, cuando cinco vasos cambian de lugar mientras toda la sala opina.',
  ],
  slap: [
    'O jogo de baralho que machucava a mão, agora só machuca o orgulho. A contagem embala, a mão coça, e metade da sala bate na carta errada.',
    'The card game that used to hurt your hand now only hurts your pride. The count lulls you, your hand itches, and half the room slaps the wrong card.',
    'El juego de cartas que dejaba la mano roja ahora solo hiere el orgullo. La cuenta te lleva, la mano pica, y media sala golpea la carta equivocada.',
  ],
  snakes: [
    'A cobrinha de antigamente, só que com a sala inteira na mesma arena. Não há comida para pegar: o prato principal é o espaço dos outros.',
    "The snake game you grew up with, except the whole room shares one arena. There is no food to grab: the main course is everyone else's space.",
    'La serpiente de toda la vida, pero con toda la sala en la misma arena. No hay comida: el plato principal es el espacio de los demás.',
  ],
  greed: [
    'Dados e coragem. Parar com 300 pontos é sensato, e ver o vizinho parar com 1200 é insuportável. É desse sentimento que o jogo vive.',
    'Dice and nerve. Stopping at 300 points is sensible, and watching your neighbor stop at 1200 is unbearable. The game lives on that feeling.',
    'Dados y valor. Parar con 300 puntos es sensato, y ver a tu vecino parar con 1200 es insoportable. De ese sentimiento vive el juego.',
  ],
  letters: [
    'Todo mundo sabe o nome de vinte animais, até faltarem dez segundos e só sobrarem o F e o V. As letras fáceis queimam primeiro, e o silêncio que vem depois é a melhor parte.',
    'Everybody can name twenty animals, until ten seconds are left and only F and V remain. The easy letters burn first, and the silence that follows is the best part.',
    'Todos sabemos veinte animales, hasta que quedan diez segundos y solo están la F y la V. Las letras fáciles se queman primero, y el silencio que sigue es lo mejor.',
  ],
  unique: [
    'A regra cabe em uma frase: escolha um número que ninguém mais escolha. Números altos valem mais, e é por isso que todo mundo pensa neles. Ótimo para começar a festa.',
    'The rule fits in one sentence: pick a number nobody else picks. High numbers are worth more, which is why everyone thinks of them. A great way to start the party.',
    'La regla cabe en una frase: elige un número que nadie más elija. Los números altos valen más, y por eso todos piensan en ellos. Ideal para empezar la fiesta.',
  ],
  rps: [
    'Um mata-mata de pedra, papel e tesoura com chave e torcida: quem perde passa a torcer por quem o venceu. Em poucos minutos a sala inteira está gritando por duas pessoas.',
    'A rock paper scissors knockout with a bracket and a crowd: losers start cheering for whoever beat them. Within minutes the whole room is shouting for two people.',
    'Un torneo eliminatorio de piedra, papel o tijera con hinchada: quien pierde pasa a apoyar a quien le ganó. En minutos toda la sala grita por dos personas.',
  ],
  four: [
    'O quatro em linha, com todas as duplas jogando ao mesmo tempo e trocando de rival a cada rodada. Ninguém fica esperando a vez no sofá.',
    'Four in a row, with every pair playing at the same time and switching rivals each round. Nobody sits on the couch waiting for a turn.',
    'Cuatro en línea, con todas las parejas jugando a la vez y cambiando de rival en cada ronda. Nadie se queda en el sofá esperando su turno.',
  ],
  golf: [
    'Todo mundo taca ao mesmo tempo no mesmo campo: arraste no aparelho para mirar, solte a força e veja as bolas correndo no painel. Tem lago, areia, tabela nas paredes e pinos que devolvem a bola, em campos que mudam a cada partida.',
    'Everyone putts at once on the same course: drag on your device to aim, set the power and watch the balls roll on the panel. Lakes, sand, bank shots and bumpers, on courses that change every match.',
    'Todos golpean a la vez en el mismo campo: arrastra en tu dispositivo para apuntar, da la fuerza y mira las bolas rodar en el panel. Hay lagos, arena, rebotes en las paredes y topes, en campos que cambian en cada partida.',
  ],
  truco: [
    'O truco paulista de bar e de família, com vira, manilha, mão de onze e muito blefe. Joga em duplas ou um contra um, em várias mesas ao mesmo tempo, e o pedido aparece grande no painel para todo mundo ouvir a pressão.',
    'Brazil’s loudest card game: turned card, manilhas, the hand of eleven and plenty of bluffing. Play in pairs or one on one, at several tables at once, with every raise shown big on the panel so everyone feels the pressure.',
    'El truco brasileño de bar y de familia, con carta volteada, manilhas, mano de once y mucho farol. Se juega en parejas o uno contra uno, en varias mesas a la vez, y cada pedido aparece grande en el panel.',
  ],
  donkey: [
    'O Burro das férias na praia, sem ninguém machucar a mão. As cartas rodam cada vez mais rápido, os olhos vão da mão para o painel, e de repente alguém bate. Quem bate por último leva uma letra, e a mesa inteira ri.',
    'The classic card-passing slam game, with no bruised hands. Cards go around faster and faster, eyes jump from your hand to the panel, and suddenly somebody slams. The last one gets a letter, and the whole table laughs.',
    'El Burro de las vacaciones, sin que nadie se lastime la mano. Las cartas giran cada vez más rápido, los ojos van de la mano al panel, y de repente alguien golpea. El último se lleva una letra, y toda la mesa se ríe.',
  ],
  bingo: [
    'Bingo de festa junina na sala de casa: o painel sorteia as bolas, e cada aparelho é uma cartela diferente. Aqui ninguém marca por você, então olho no painel e dedo pronto para gritar.',
    'Village-fair bingo in your living room: the panel draws the balls, and every device is a different card. Nobody marks it for you, so keep your eyes on the panel and your finger ready to shout.',
    'Bingo de feria en tu sala: el panel sortea las bolas, y cada dispositivo es un cartón distinto. Aquí nadie marca por ti, así que ojos en el panel y dedo listo para gritar.',
  ],
  hangman: [
    'A Forca do caderno da escola, com todo mundo na mesma palavra ao mesmo tempo. A dica é igual para todos, os erros são só seus, e o painel mostra quem está por um fio.',
    'Notebook hangman, with everyone on the same word at the same time. The hint is shared, the misses are all yours, and the panel shows who is hanging by a thread.',
    'El Ahorcado del cuaderno de la escuela, con todos en la misma palabra al mismo tiempo. La pista es igual para todos, los errores son solo tuyos, y el panel muestra quién pende de un hilo.',
  ],
  mill: [
    'Um clássico de mais de dois mil anos, riscado em pedra desde os romanos. Ponha as suas nove peças, forme trilhas para tirar as do outro e não fique sem saída. Curto, elegante e cheio de armadilhas.',
    "A classic more than two thousand years old, carved in stone since Roman times. Place your nine pieces, form mills to remove your rival's and never get stuck. Short, elegant and full of traps.",
    'Un clásico de más de dos mil años, tallado en piedra desde los romanos. Coloca tus nueve piezas, forma molinos para quitar las del otro y no te quedes sin salida. Corto, elegante y lleno de trampas.',
  ],
  bowling: [
    'Uma pista de boliche para cada pessoa. Trave o lado, trave a direção e veja a bola rolar no seu aparelho, enquanto o painel mostra os pinos de todo mundo. O pino do canto que balança e não cai continua irritando igual.',
    'A bowling lane for each person. Lock the side, lock the direction and watch the ball roll on your device, while the panel shows everyone’s pins. The corner pin that refuses to fall is just as annoying as ever.',
    'Una pista de bolos para cada persona. Fija el lado, fija la dirección y mira rodar la bola en tu dispositivo, mientras el panel muestra los bolos de todos. El bolo de la esquina que no cae sigue molestando igual.',
  ],
  pegs: [
    'O quebra-cabeça de madeira da casa dos avós, agora com plateia. Todos começam com o mesmo tabuleiro, e o painel mostra quantos pinos sobram em cada um. Dá para desfazer, mas o relógio não volta.',
    'The wooden puzzle from your grandparents’ house, now with an audience. Everyone starts with the same board, and the panel shows how many pegs each one has left. You can undo moves, but not the clock.',
    'El rompecabezas de madera de la casa de los abuelos, ahora con público. Todos empiezan con el mismo tablero, y el panel muestra cuántas fichas le quedan a cada uno. Puedes deshacer, pero el reloj no vuelve.',
  ],
  hearts: [
    'O Copas do computador antigo, agora com gente de verdade em volta. Cada pessoa vê só a própria mão, o aparelho mostra o que pode jogar, e o painel conta quem levou o quê. Entregar a dama de espadas para alguém nunca foi tão pessoal.',
    'The Hearts from your old computer, now with real people around you. Everyone sees only their own hand, your device shows what you can play, and the panel tracks who took what. Handing over the queen of spades has never been this personal.',
    'El Corazones del computador viejo, ahora con gente de verdad alrededor. Cada persona ve solo su mano, tu dispositivo muestra lo que puedes jugar, y el panel cuenta quién se llevó qué. Regalar la reina de picas nunca fue tan personal.',
  ],
  bids: [
    'O jogo de baralho que o Brasil conhece como Fodinha, com um nome que dá para falar na frente das crianças. Todos dizem quantas vazas vão levar ao mesmo tempo, e o painel mostra quem está cumprindo a promessa.',
    'The trick-taking classic also known as Oh Hell. Everyone calls their number at the same time on their own device, and the panel shows who is keeping the promise and who is about to be ruined by one extra trick.',
    'El juego de bazas conocido como Oh Hell o Pocha. Todos dicen su número a la vez en su dispositivo, y el panel muestra quién cumple la promesa y a quién le va a sobrar justo una baza.',
  ],
  sevenhalf: [
    'O Sete e Meio das festas de família, primo do Vinte e Um e muito mais traiçoeiro. A primeira carta de cada pessoa fica escondida no aparelho, e o painel mostra o resto: quem parou cedo está bem ou está fingindo?',
    'A Mediterranean cousin of Twenty-One, and a much sneakier one. Everyone keeps their first card hidden on their device while the panel shows the rest, so an early stop might be a great hand or a great bluff.',
    'El Siete y Medio de las fiestas en familia, primo del Veintiuno y mucho más traicionero. La primera carta de cada persona queda oculta en su dispositivo y el panel muestra las demás: ¿se plantó por buena mano o por farol?',
  ],
  trumps: [
    'O jogo de comparar cartas do recreio, com quarenta bichos de verdade. Quem está na vez escolhe entre peso, velocidade, vida e tamanho, e todos jogam uma carta ao mesmo tempo. Dá para vencer sabendo bicho e dá para aprender perdendo.',
    'The schoolyard card comparison game with forty real animals. The caller picks weight, speed, lifespan or size, and everyone plays a card at the same moment. Knowing your animals wins games, and losing teaches you a few new ones.',
    'El juego de comparar cartas del recreo, con cuarenta animales de verdad. Quien tiene el turno elige entre peso, velocidad, vida y tamaño, y todos juegan una carta a la vez. Se gana sabiendo de animales y se aprende perdiendo.',
  ],
  escopa: [
    'A Escopa dos avós italianos, em duelos ao mesmo tempo. O aparelho mostra tudo o que cada carta pode levar, então ninguém perde uma soma de 15, e o painel conta as cartas e as escopas de cada mesa.',
    'The Italian fishing card game in its fifteen version, with every duel at the same time. Your device shows what each card can take, so nobody misses a sum, and the panel counts the cards and sweeps on every table.',
    'La Escoba del quince de los abuelos, en duelos simultáneos. Tu dispositivo muestra todo lo que cada carta puede llevarse, así nadie pierde una suma, y el panel cuenta las cartas y las escobas de cada mesa.',
  ],
  cheat: [
    'O jogo de cartas de quem sabe mentir. Jogue as cartas viradas, diga o que são e segure a risada. Todos julgam ao mesmo tempo no próprio aparelho, e o painel abre as cartas na frente de todo mundo.',
    'The card game for good liars, also known as BS or I Doubt It. Play your cards face down, say what they are and hold your laughter. Everyone judges at once on their own device, and the panel opens the cards in front of the whole room.',
    'El juego de cartas de quien sabe mentir. Juega las cartas boca abajo, di qué son y aguanta la risa. Todos juzgan a la vez en su dispositivo, y el panel abre las cartas delante de todo el mundo.',
  ],
  oldmaid: [
    'O Mico da infância, com o macaco e tudo. Puxe uma carta escondida, torça por um par e não deixe ninguém perceber quem está com o mico. De três a doze pessoas, e os pares saem da mão sozinhos.',
    'The Old Maid of your childhood, with a monkey in the leading role. Draw a hidden card, hope for a pair and never let anyone notice who is holding the monkey. Three to twelve people, and pairs leave your hand on their own.',
    'La Mona de la infancia, con mona y todo. Roba una carta oculta, cruza los dedos por una pareja y que nadie note quién la tiene. De tres a doce personas, y las parejas salen solas de la mano.',
  ],
  rummy: [
    'O Pife de domingo, sem ninguém para embaralhar. O aparelho organiza a sua mão e destaca as trincas e sequências prontas, o painel mostra o monte e o descarte, e a rodada acaba no instante em que alguém fecha as nove cartas.',
    'Sunday Rummy, with nobody stuck shuffling. Your device sorts your hand and highlights the sets and runs you already have, the panel shows the stock and the discard pile, and the round ends the moment someone matches all nine cards.',
    'El Rummy de los domingos, sin nadie condenado a barajar. Tu dispositivo ordena la mano y destaca los tríos y escaleras listos, el panel muestra el mazo y el descarte, y la ronda termina en cuanto alguien cierra las nueve cartas.',
  ],
  briscola: [
    'A Bisca das tardes em família, em duelos ao mesmo tempo. A sua mão fica só no seu aparelho, e o painel mostra as mesas, o trunfo e os pontos. Guardar o sete para a hora certa é meio jogo.',
    'The Mediterranean card classic, in duels all at once. Your hand stays on your device, and the panel shows the tables, the trump and the points. Saving your seven for the right moment is half the game.',
    'La Brisca de las tardes en familia, en duelos simultáneos. Tu mano queda solo en tu dispositivo, y el panel muestra las mesas, el triunfo y los puntos. Guardar el siete para el momento justo es medio juego.',
  ],
  darts: [
    'O alvo do bar no seu painel. A mira balança no aparelho: um toque trava o lado, outro trava a altura, e o dardo crava na tela grande com a sua cor. O terceiro é sempre o mais difícil.',
    'The pub dartboard on your panel. The aim swings on your device: one tap locks the side, another locks the height, and the dart lands on the big screen in your color. The third one is always the hardest.',
    'La diana del bar en tu panel. La mira oscila en el dispositivo: un toque fija el lado, otro fija la altura, y el dardo se clava en la pantalla grande con tu color. El tercero siempre es el más difícil.',
  ],
  ludo: [
    'O ludo da infância em versão rápida: duas peças por pessoa, volta mais curta e nada de esperar uma eternidade pelo 6. O dado rola no seu aparelho, a peça anda no painel, e a captura dói do mesmo jeito. Com mais de quatro pessoas, abrem outras mesas ao mesmo tempo.',
    'Childhood ludo, sped up: two pieces each, a shorter lap and no endless wait for a 6. You roll on your device, the piece walks on the panel, and getting captured hurts just the same. With more than four people, extra tables open at once.',
    'El ludo de la infancia en versión rápida: dos piezas por persona, una vuelta más corta y sin esperar eternamente el 6. Tiras el dado en tu dispositivo, la pieza camina en el panel, y la captura duele igual. Con más de cuatro personas, se abren otras mesas a la vez.',
  ],
  mancala: [
    'Um dos jogos mais antigos do mundo, nascido na África, em partidas de dois minutos. Semeie, planeje jogadas em sequência e capture as sementes da frente. As regras cabem em três frases, e a estratégia dura a vida toda.',
    'One of the oldest games in the world, born in Africa, in two-minute matches. Sow, chain extra turns and capture the seeds across the board. The rules fit in three sentences, and the strategy lasts a lifetime.',
    'Uno de los juegos más antiguos del mundo, nacido en África, en partidas de dos minutos. Siembra, encadena turnos y captura las semillas de enfrente. Las reglas caben en tres frases, y la estrategia dura toda la vida.',
  ],
  penalty: [
    'Disputa de pênaltis com todo mundo junto: na mesma rodada você chuta contra uma pessoa e defende o chute de outra. Baixo e seguro, ou alto e arriscado? O painel mostra todas as cobranças ao mesmo tempo, e o grito de gol é por sua conta.',
    'A penalty shoot-out with everyone at once: in the same round you shoot against one person and keep goal against another. Low and safe, or high and risky? The panel shows every kick at the same time; the shouting is up to you.',
    'Una tanda de penaltis con todos a la vez: en la misma ronda disparas contra una persona y paras el tiro de otra. ¿Bajo y seguro, o alto y arriesgado? El panel muestra todos los tiros al mismo tiempo, y el grito de gol lo pones tú.',
  ],
  president: [
    'O jogo de cartas em que a sorte de uma rodada vira poder na outra. Livre-se de tudo antes dos outros, vire presidente e receba as melhores cartas de quem ficou por último. De três a doze pessoas, com troca automática e vaga garantida para a vingança.',
    'The card game where one round’s luck becomes the next round’s power. Shed your hand first, become president and collect the best cards from whoever came last. Three to twelve people, automatic swaps and plenty of revenge.',
    'El juego de cartas en el que la suerte de una ronda es poder en la siguiente. Líbrate de todo antes que los demás, sé presidente y recibe las mejores cartas de quien quedó último. De tres a doce personas, con cambio automático y mucha revancha.',
  ],
  yacht: [
    'O clássico jogo de dados com cartela, sem papel, caneta nem dado perdido embaixo do sofá. Todos jogam ao mesmo tempo no próprio aparelho, o painel mostra os dados rolando, e a conta de cada linha já vem pronta.',
    'The classic dice-and-scorecard game, with no paper, no pen and no die lost under the couch. Everyone rolls at once on their own device, the panel shows the dice, and every line is already added up.',
    'El clásico juego de dados con cartilla, sin papel, sin bolígrafo y sin dados perdidos bajo el sofá. Todos tiran a la vez en su dispositivo, el panel muestra los dados, y la cuenta de cada línea ya viene hecha.',
  ],
  liar: [
    'Cada pessoa vê só os próprios dados e aposta quantos há na mesa inteira. A aposta só sobe, até alguém ter coragem de duvidar. Aí o painel abre todos os dados e mostra quem mentiu. Para blefar olhando nos olhos.',
    'Everyone sees only their own dice and bids on the whole table. Bids only go up, until someone dares to doubt. Then the panel opens every die and shows who lied. Best played while looking people in the eye.',
    'Cada persona ve solo sus dados y apuesta cuántos hay en toda la mesa. La apuesta solo sube, hasta que alguien se atreve a dudar. Entonces el panel abre todos los dados y muestra quién mintió. Para farolear mirando a los ojos.',
  ],
  sticks: [
    'A porrinha da mesa de bar, sem precisar de palito. Todos escondem de zero a três, e um por vez arrisca o total da roda. O painel guarda os palpites, abre as mãos juntas e mostra quem leu melhor a mesa.',
    'A bar-table classic, no matchsticks needed. Everyone hides zero to three, then takes turns guessing the total. The panel keeps the guesses, opens all hands together and shows who read the table best.',
    'El juego de los chinos de toda la vida, sin necesidad de palillos ni monedas. Todos esconden de cero a tres y, por turnos, dicen el total. El panel guarda los números, abre las manos a la vez y muestra quién leyó mejor la mesa.',
  ],
  poker: [
    'Texas Hold’em com fichas de mentira, para até doze pessoas na mesma mesa. As cartas ficam no seu aparelho, a mesa no painel, e o jogo diz qual é a sua mão, então dá para jogar mesmo sem decorar as combinações.',
    'Texas Hold’em with pretend chips, for up to twelve people at one table. Your cards stay on your device, the table on the panel, and the game names your hand, so you can play without memorizing the rankings.',
    'Texas Hold’em con fichas de mentira, para hasta doce personas en la misma mesa. Tus cartas están en tu dispositivo, la mesa en el panel, y el juego te dice qué mano tienes, así que puedes jugar sin memorizar las combinaciones.',
  ],
  mines: [
    'O jogo que todo computador antigo tinha, virado do avesso. Em vez de fugir das minas, todos caçam as mesmas 21, e cada casa aberta sem querer entrega uma pista ao próximo.',
    'The game every old computer had, turned inside out. Instead of avoiding mines, everyone hunts the same 21, and every empty cell hands a clue to the next player.',
    'El juego que traía todo ordenador antiguo, del revés. En vez de huir de las minas, todos buscan las mismas 21, y cada casilla vacía le regala una pista al siguiente.',
  ],
  dots: [
    'O jogo do caderno, daqueles feitos no fim da aula. As primeiras linhas parecem de graça, até que cada uma entrega um quadrado, e o próximo fecha cinco de uma vez.',
    'The back-of-the-notebook classic. The first lines feel free, until each one gives a box away and the next player closes five in a row.',
    'El juego del cuaderno, el del final de la clase. Las primeras líneas parecen gratis, hasta que cada una regala un cuadro y el siguiente cierra cinco seguidos.',
  ],
  chess: [
    'Xadrez com a casa cheia: todas as duplas jogam ao mesmo tempo, com relógio curto em cada lance e um rival novo a cada rodada. Serve para quem está aprendendo, porque o aparelho mostra aonde cada peça pode ir.',
    'Chess with a full house: every pair plays at once, with a short clock on each move and a new rival every round. Good for beginners too, because your device shows where each piece can go.',
    'Ajedrez con la casa llena: todas las parejas juegan a la vez, con reloj corto en cada jugada y un rival nuevo en cada ronda. También sirve para quien aprende, porque el dispositivo muestra adónde puede ir cada pieza.',
  ],
  checkers: [
    'As damas da mesa da praça, com as regras brasileiras: tomar é obrigatório, a pedra toma também para trás e a dama atravessa o tabuleiro. O jogo já mostra quais peças podem mexer.',
    'Checkers with Brazilian rules: captures are mandatory, pieces also capture backwards and kings slide across the whole board. The game shows which pieces can move.',
    'Las damas con reglas brasileñas: capturar es obligatorio, la pieza también captura hacia atrás y la dama cruza todo el tablero. El juego muestra qué piezas se pueden mover.',
  ],
  reversi: [
    'Aprende-se em um minuto, e a liderança muda até a última peça. Uma jogada bem colocada vira uma linha inteira, e quem conquista os cantos costuma rir por último.',
    'It takes a minute to learn, and the lead changes until the last disc. One good move flips a whole line, and whoever takes the corners usually laughs last.',
    'Se aprende en un minuto, y el liderato cambia hasta la última ficha. Una buena jugada da la vuelta a una línea entera, y quien toma las esquinas suele reír el último.',
  ],
  ultimate: [
    'Nove jogos da velha dentro de um maior: cada jogada decide em qual tabuleiro o rival joga depois. Parece brincadeira de papel, até você mandar o outro para o lugar errado.',
    'Nine tic-tac-toes inside a bigger one: each move decides which board your rival plays next. It feels like a paper doodle until you send them to the wrong place.',
    'Nueve tres en línea dentro de uno mayor: cada jugada decide en qué tablero juega después el rival. Parece un juego de papel, hasta que lo mandas al lugar equivocado.',
  ],
  conquest: [
    'Um quiz com mapa: cada resposta certa vale território, e dá para roubar o do outro time. O conhecimento abre caminho, mas quem escolhe bem as casas é que vence.',
    'A quiz with a map: each right answer is worth territory, and you can steal from the other team. Knowledge opens the way, but choosing the right cells is what wins.',
    'Un quiz con mapa: cada acierto vale territorio, y se puede robar el del otro equipo. El conocimiento abre camino, pero gana quien elige bien las casillas.',
  ],
  tug: [
    'Cabo de guerra movido a respostas: cada acerto puxa a corda para o seu lado. Rápido, barulhento e com virada até o último segundo.',
    'Tug of war powered by answers: each right one pulls the rope to your side. Fast, loud and open to a comeback until the last second.',
    'Tira y afloja movido por respuestas: cada acierto jala la cuerda hacia tu lado. Rápido, ruidoso y con remontadas hasta el último segundo.',
  ],
  duel: [
    'Dois no palco, o resto na torcida apostando: quem vence fica e enfrenta a próxima pessoa. Um jeito simples de descobrir quem é o rei ou a rainha da festa.',
    'Two on stage, everyone else in the crowd placing bets: the winner stays and faces the next challenger. A simple way to crown the king or queen of the party.',
    'Dos en el escenario y el resto apostando en la tribuna: quien gana se queda y enfrenta a la siguiente persona. Una forma simple de coronar al rey o la reina de la fiesta.',
  ],
  spies: [
    'Um jogo de associação de palavras em times: uma pessoa dá uma dica que serve para várias palavras, e o time tenta ler a mente dela. Rende discussões longas e ótimas histórias.',
    'A word association game for teams: one person gives a clue that fits several words, and the team tries to read their mind. It brings long debates and great stories.',
    'Un juego de asociación de palabras por equipos: una persona da una pista que sirve para varias palabras, y el equipo intenta leerle la mente. Da largos debates y grandes historias.',
  ],
  draw: [
    'Desenhar e adivinhar, com o dedo no aparelho e o resultado ao vivo para todos. Não precisa saber desenhar: os piores desenhos são sempre os mais lembrados.',
    'Draw and guess, with your finger on the device and the result live for everyone. You do not need to know how to draw: the worst drawings are the ones people remember.',
    'Dibujar y adivinar, con el dedo en el dispositivo y el resultado en vivo para todos. No hace falta saber dibujar: los peores dibujos son los que más se recuerdan.',
  ],
  defuse: [
    'Uma pessoa mexe na bomba e as outras têm o manual, mas ninguém pode mostrar a tela. Descrever bem, perguntar bem e não entrar em pânico: é só isso, com o relógio correndo.',
    'One person handles the bomb, the others hold the manual, and nobody may show their screen. Describe well, ask well and do not panic: that is all, with the clock running.',
    'Una persona maneja la bomba, las demás tienen el manual y nadie puede mostrar su pantalla. Describir bien, preguntar bien y no entrar en pánico, con el reloj corriendo.',
  ],
  tune: [
    'Quão quente é um café? E um deserto? Uma pessoa dá a dica, e o grupo discute até concordar em um ponto da escala. Um jogo calmo, de conversa, bom para depois do jantar.',
    'How hot is a coffee? And a desert? One person gives the clue and the group debates until it agrees on a point of the scale. A calm talking game, good for after dinner.',
    '¿Qué tan caliente es un café? ¿Y un desierto? Una persona da la pista y el grupo debate hasta acordar un punto de la escala. Un juego tranquilo de conversación para la sobremesa.',
  ],
  friends: [
    'Cada pessoa escreve uma pergunta sobre si, e os outros tentam acertar. Serve para quebrar o gelo de quem acabou de se conhecer e para desmascarar amigos de dez anos.',
    'Each person writes a question about themselves and the others try to get it right. An icebreaker for people who just met, and a way to expose friends of ten years.',
    'Cada persona escribe una pregunta sobre sí misma y los demás intentan acertar. Rompe el hielo entre quienes se acaban de conocer y desenmascara a amigos de diez años.',
  ],
  bluff: [
    'Uma frase estranha com um pedaço faltando: invente uma mentira que pareça verdade e veja quem cai. Quem escreve bem engana todo mundo, e a verdade costuma ser a mais absurda.',
    'A strange sentence with a missing piece: make up a lie that sounds true and see who falls for it. Good writers fool everybody, and the truth is usually the weirdest option.',
    'Una frase extraña con un hueco: inventa una mentira que parezca verdad y mira quién cae. Quien escribe bien engaña a todos, y la verdad suele ser lo más absurdo.',
  ],
  impostor: [
    'Dedução social em poucos minutos: todos sabem a palavra secreta, menos uma pessoa, que precisa fingir. Dicas vagas demais e dicas perfeitas demais levantam a mesma suspeita.',
    'Social deduction in a few minutes: everyone knows the secret word except one person, who has to fake it. Clues that are too vague and clues that are too good look equally suspicious.',
    'Deducción social en pocos minutos: todos saben la palabra secreta, menos una persona, que debe fingir. Las pistas demasiado vagas y las demasiado buenas despiertan la misma sospecha.',
  ],
  likely: [
    'Quem é mais provável de perder o próprio voo? A turma vota em segredo, e o resultado aparece de uma vez. Ninguém precisa pensar muito, e todo mundo tem algo a comentar.',
    'Who is most likely to miss their own flight? The group votes in secret and the result shows up all at once. Nobody has to think hard, and everyone has something to say.',
    '¿Quién es más probable que pierda su propio vuelo? El grupo vota en secreto y el resultado aparece de golpe. Nadie tiene que pensar mucho, y todos tienen algo que comentar.',
  ],
  rather: [
    'Dilemas rápidos em que o objetivo é pensar como a maioria. As escolhas são bobas, mas as justificativas depois do resultado são a melhor parte.',
    'Quick dilemmas where the goal is to think like the majority. The choices are silly, but the explanations after the result are the best part.',
    'Dilemas rápidos en los que el objetivo es pensar como la mayoría. Las opciones son tontas, pero las explicaciones después del resultado son la mejor parte.',
  ],
};
