// Ten lessons on the history of Spain, two for each level, told by Clara in the places of epocas.js. Same way of writing as life.js.
// The Spanish grows with the level: short sentences in the present for A1, full opinions for C1.
import { e, F } from './life.js?v=20';

const SAYS = e`What does Clara say?`, WHAT = ['¿Cómo? Dímelo otra vez.', e`What? Tell me again.`];
const visit = (id, level, stop, es, when, pic, en, cams, at, things, play, n = 9) => ({
  id, level, stop, es, when, en, pic, n, room: 'viaje', out: 1, sets: [[id]], cast: { clara: { k: 'f3', n: 'Clara · historiadora', at, yaw: 0, voice: 1.08 } }, cams, things,
  async play(g) { await g.brief(F(e`Clara is a historian and takes you to {x}. The place is rebuilt in 3D, and you two are the only people in it. Look, listen and answer.`, { x: `${es} (${when})` })); await g.cam('clara'); const say = (a, b) => g.line('clara', a, b), hear = (a, b, q, opts, right = 0) => { const o = opts.map((s, i) => [s, i === right]).sort(() => Math.random() - .5); return g.hear({ who: 'clara', es: a, en: b, q, opts: o.map(x => x[0]), right: o.findIndex(x => x[1]) }) }, quiz = (q, opts) => { const o = [...opts].sort(() => Math.random() - .5); return g.quiz(q, o, o.indexOf(opts[0])) }, ask = (a, b, goal, ok, no, re = WHAT) => g.ask({ who: 'clara', es: a, en: b, goal, ok, no, re }); await play({ ...g, say, hear, quiz, ask }) },
});

export const HISTORIA = [
visit('altamira', 'A1', 2, 'La cueva de Altamira', 'hace 14.500 años', '🦬', e`See the oldest paintings of this trip by lamplight`,
  { start: [[0, 1.4, 2.9], [0, 2.7, -2]], clara: [[.1, 1.5, 1.9], [-.45, 1.62, -.6]], techo: [[.25, 1.3, 2.1], [0, 2.6, -1]], luz: [[.5, 1.35, .9], [1.3, .5, -.8]] }, [-.75, 0, -.5],
  [['el bisonte', e`the bison`, [0, 2.5, -.4], 'techo'], ['la lámpara', e`the lamp`, [1.25, .5, -.7], 'luz']],
  async g => {
    await g.say('Hola, soy Clara. Esto es Altamira, una cueva en Cantabria.', e`Hi, I’m Clara. This is Altamira, a cave in Cantabria.`);
    await g.say('Los dibujos son muy antiguos. Tienen catorce mil quinientos años.', e`The drawings are very old. They are 14,500 years old.`);
    await g.cam('techo'); await g.tap(e`Where is the bison? Tap it.`, [['el bisonte', [0, 2.5, -.4], 1], ['la pared', [-2.6, 1.3, -5]], ['el suelo', [1.4, .1, -2.6]]], ['clara', 'No, no. El bisonte está en el techo.', e`No, no. The bison is on the ceiling.`]);
    await g.cam('luz'); await g.hear('Aquí no hay luz. La gente usa fuego y pinta con rojo y negro.', e`There is no light here. People use fire and paint in red and black.`, e`Which colours do they use?`, ['Rojo y negro', 'Azul y verde', 'Blanco y amarillo']);
    await g.cam('clara'); await g.say('En 1879, una niña mira el techo y ve los bisontes. Se llama María y tiene ocho años.', e`In 1879, a girl looks at the ceiling and sees the bison. Her name is María and she is eight.`);
    await g.quiz(e`How old is María?`, ['Ocho años', 'Dieciocho años', 'Ochenta años']);
    await g.ask('Y tú, ¿qué ves?', e`And you, what can you see?`, e`Tell her you can see a red bison.`, ['Veo un bisonte rojo.', e`I can see a red bison.`], ['Soy un bisonte rojo.', 'Veo una vaca verde.']);
    await g.build({ goal: e`Say that the cave is very old.`, say: 'La cueva es muy antigua.', more: ['son', 'antiguo.'] });
    await g.say('Hoy la cueva está cerrada para casi todos. Al lado hay una copia, y es preciosa.', e`Today the cave is closed to almost everyone. There’s a copy next to it, and it’s beautiful.`);
  }, 10),
visit('acueducto', 'A1', 5, 'El acueducto de Segovia', 'siglo II', '🏛️', e`Stand under the Roman bridge that carried water`,
  { start: [[3, 1.6, 14], [0, 12, -13]], clara: [[.2, 1.6, 2.2], [.9, 1.9, -.6]], alto: [[1, 1.7, 11], [0, 15.5, -13]] }, [.9, 0, -.4],
  [['el arco', e`the arch`, [0, 24, -13], 'start'], ['las piedras', e`the stones`, [3.6, 6, -11.5], 'start']],
  async g => {
    await g.say('Estamos en Segovia. Esto es un acueducto romano: un puente para el agua.', e`We’re in Segovia. This is a Roman aqueduct: a bridge for water.`);
    await g.say('Es de piedra y no tiene cemento. ¡Y tiene casi dos mil años!', e`It’s made of stone and has no cement. And it’s almost two thousand years old!`);
    await g.cam('alto'); await g.tap(e`Where does the water go? Tap the place.`, [['arriba', [0, 27, -13], 1], ['en el centro', [3.6, 15, -12]], ['abajo', [-6, .8, -9.5]]], ['clara', 'No. El agua va por arriba.', e`No. The water goes along the top.`]);
    await g.hear('El acueducto tiene ciento sesenta y siete arcos.', e`The aqueduct has a hundred and sixty-seven arches.`, e`How many arches are there?`, ['167', '176', '67']);
    await g.say('Aquí mide veintiocho metros. Es más alto que un edificio de ocho pisos.', e`Here it’s twenty-eight metres high. It’s taller than an eight-storey building.`);
    await g.cam('clara'); await g.ask('¿De dónde viene el agua?', e`Where does the water come from?`, e`Tell her: from the mountains.`, ['Viene de la montaña.', e`It comes from the mountains.`], ['Viene de la nevera.', 'Va a la playa.']);
    await g.build({ goal: e`Say what the Romans do.`, say: 'Los romanos hacen un puente de piedra.', more: ['hace', 'una'] });
    await g.say('Los romanos viven aquí seis siglos y hablan latín. ¡El español viene del latín!', e`The Romans live here for six centuries and speak Latin. Spanish comes from Latin!`);
  }),
visit('cordoba', 'A2', 9, 'La Mezquita de Córdoba', 'siglo X', '🕌', e`Walk among the columns of al-Andalus`,
  { start: [[.2, 1.6, 3], [0, 3.2, -10]], clara: [[.1, 1.6, 2.2], [.8, 1.75, -.6]], arcos: [[1.7, 1.6, 2.4], [-3, 3.6, -6]] }, [.9, 0, -.4],
  [['la columna', e`the column`, [-3.1, 1.6, -2.5], 'arcos'], ['el techo', e`the ceiling`, [0, 8.6, -14], 'start']],
  async g => {
    await g.say('En el año 711 llegó un ejército musulmán desde el norte de África. Su país aquí se llamó al-Ándalus.', e`In 711 a Muslim army arrived from North Africa. Their country here was called al-Andalus.`);
    await g.say('Esta es la Mezquita de Córdoba. Empezaron a construirla hacia el año 785.', e`This is the Mosque of Córdoba. They started building it around 785.`);
    await g.cam('arcos'); await g.tap(e`Clara loves the arches. Tap one.`, [['los arcos', [-3.1, 4.9, -4.1], 1], ['una columna', [-3.1, 1.4, -5.6]], ['el techo', [1, 8.6, -12]]], ['clara', 'No, los arcos: esos rojos y blancos.', e`No, the arches: those red and white ones.`]);
    await g.hear('Hay más de ochocientas columnas. Muchas venían de edificios más antiguos.', e`There are more than eight hundred columns. Many came from older buildings.`, e`Where did many of the columns come from?`, ['De edificios más antiguos', 'De un barco', 'De una fábrica nueva']);
    await g.cam('clara'); await g.say('En el siglo diez, Córdoba era una de las ciudades más grandes de Europa. Tenía baños públicos y grandes bibliotecas.', e`In the tenth century Córdoba was one of the biggest cities in Europe. It had public baths and great libraries.`);
    await g.quiz(e`One of these words comes from Arabic. Which one?`, ['la almohada', 'la mesa', 'la ventana']);
    await g.ask('¿Qué palabras árabes usaste ayer en la cocina?', e`Which Arabic words did you use in the kitchen yesterday?`, e`Name three foods whose names came from Arabic.`, ['Azúcar, aceite y arroz.', e`Sugar, oil and rice.`], ['Pan, vino y queso.', 'Sándwich, kétchup y chips.'], ['Esas no vienen del árabe.', e`Those don’t come from Arabic.`]);
    await g.say('En 1236 la ciudad pasó a manos cristianas, y más tarde construyeron una catedral dentro. Por eso hoy ves las dos cosas.', e`In 1236 the city passed into Christian hands, and later they built a cathedral inside. That’s why you see both today.`);
  }),
visit('palos', 'A2', 13, 'Las tres naves de Palos', '1492', '⛵', e`See the three ships before they cross the ocean`,
  { start: [[2, 1.7, 7], [-1, 5, -11]], clara: [[.1, 1.6, 2.6], [.8, 1.8, -.2]], muelle: [[1.4, 1.9, 5.4], [-1.2, 4.2, -9]] }, [.9, 0, 0],
  [['la vela', e`the sail`, [-1.6, 9, -11], 'start'], ['el barril', e`the barrel`, [-4, .7, .5], 'muelle']],
  async g => {
    await g.say('Es agosto de 1492 y estamos en el puerto de Palos, en Huelva.', e`It’s August 1492 and we’re in the port of Palos, in Huelva.`);
    await g.say('El barco grande es la Santa María. Detrás están la Pinta y la Niña, que eran más pequeñas.', e`The big ship is the Santa María. Behind it are the Pinta and the Niña, which were smaller.`);
    await g.cam('muelle'); await g.tap(e`Without wind they don’t move. Tap what catches the wind.`, [['las velas', [-1.6, 8.4, -11], 1], ['los barriles', [-4, .7, .5]], ['las cuerdas', [2.6, .2, -1.1]]], ['clara', 'Eso no. El viento empuja las velas.', e`Not that. The wind pushes the sails.`]);
    await g.hear('Colón y unos noventa hombres salieron el tres de agosto. El doce de octubre vieron tierra.', e`Columbus and about ninety men left on 3 August. On 12 October they saw land.`, e`When did they see land?`, ['El 12 de octubre', 'El 3 de agosto', 'El 2 de diciembre']);
    await g.cam('clara'); await g.say('Buscaban un camino a Asia, pero llegaron a unas islas de América.', e`They were looking for a way to Asia, but they reached some islands in America.`);
    await g.say('Allí ya vivía mucha gente. Con la conquista, muchísimos murieron por las enfermedades, la guerra y el trabajo forzado.', e`Many people already lived there. With the conquest, a great many died from disease, war and forced labour.`);
    await g.ask('¿Colón sabía dónde estaba?', e`Did Columbus know where he was?`, e`Tell her he thought it was Asia.`, ['No, creía que estaba en Asia.', e`No, he thought he was in Asia.`], ['Sí, tenía un buen móvil.', 'No, es en Asia mañana.']);
    await g.build({ goal: e`Say when the ships left.`, say: 'Los barcos salieron de Palos en agosto.', more: ['salió', 'enero.'] });
    await g.say('Después de aquel viaje, el español cruzó el mar. Hoy lo hablan más de quinientos millones de personas.', e`After that voyage, Spanish crossed the sea. Today more than five hundred million people speak it.`);
  }, 10),
visit('corral', 'B1', 18, 'El corral de comedias', 'hacia 1630', '🎭', e`Go to the theatre in the days of Lope de Vega`,
  { start: [[0, 1.6, 3.8], [0, 2.6, -8]], clara: [[.1, 1.6, 2.2], [.8, 1.75, -.6]], fondo: [[1.4, 1.6, -3.4], [-.6, 3.3, 6]] }, [.9, 0, -.4],
  [['el telón', e`the curtain`, [0, 2.6, -7.9], 'start'], ['la barandilla', e`the railing`, [-4.6, 3.6, -3], 'start']],
  async g => {
    await g.say('Así eran los teatros del Siglo de Oro. El patio no tenía techo, así que actuaban de día.', e`This is what theatres were like in the Golden Age. The yard had no roof, so they performed by day.`);
    await g.say('Se parece al de Almagro, que es de 1628 y todavía funciona.', e`It’s like the one in Almagro, which dates from 1628 and is still in use.`);
    await g.cam('start'); await g.tap(e`Where did the actors perform? Tap the place.`, [['el escenario', [0, 1.4, -5.4], 1], ['el balcón', [-4.6, 3.7, -3.5]], ['el patio', [1.6, .1, -1.6]]], ['clara', 'No, desde ahí miraba el público.', e`No, that’s where the audience watched from.`]);
    await g.cam('fondo'); await g.hear('Los hombres con menos dinero veían la obra de pie, en el patio. Casi todas las mujeres se sentaban arriba, al fondo, en la cazuela.', e`Men with less money stood in the yard to watch. Almost all the women sat up at the back, in the “cazuela” (literally, the stewpot).`, e`Where did most women sit?`, ['En la cazuela', 'En el patio', 'En el escenario']);
    await g.cam('clara'); await g.say('Si la obra no les gustaba, los del patio silbaban y hacían ruido. Los autores les tenían miedo.', e`If they didn’t like the play, the men in the yard whistled and made a noise. Playwrights were afraid of them.`);
    await g.say('En España las mujeres ya podían ser actrices, mientras que en Londres los papeles de mujer los hacían chicos.', e`In Spain women could already be actresses, while in London boys played the women’s parts.`);
    await g.quiz(e`Who wrote for these theatres?`, ['Lope de Vega', 'Federico García Lorca', 'Camilo José Cela']);
    await g.ask('¿Desde dónde te gustaría ver la obra?', e`Where would you like to watch the play from?`, e`Choose a balcony and say why.`, ['Desde un balcón, porque se ve mejor.', e`From a balcony, because you can see better.`], ['Desde un balcón, para que veo mejor.', 'Desde el techo, porque no hay.']);
    await g.say('Lope contaba que había escrito mil quinientas comedias. Seguramente exageraba, pero nos han llegado cientos.', e`Lope claimed he had written fifteen hundred plays. He was probably exaggerating, but hundreds have come down to us.`);
  }, 10),
visit('monteleon', 'B1', 22, 'El Dos de Mayo', '1808', '💣', e`Stand at the gate where Madrid rose up`,
  { start: [[.5, 1.6, 5], [0, 3, -7]], clara: [[-.3, 1.6, 2.4], [-.9, 1.75, -.4]], cuadro: [[1.35, 1.6, 1.9], [2.35, 1.35, .2]] }, [-1, 0, -.3],
  [['la puerta', e`the gate`, [0, 3, -7], 'start'], ['la rueda', e`the wheel`, [-3.4, .8, -3.3], 'start']],
  async g => {
    await g.say('Es el 2 de mayo de 1808. El ejército de Napoleón ha ocupado Madrid y la gente se ha levantado contra él.', e`It’s 2 May 1808. Napoleon’s army has occupied Madrid and the people have risen up against it.`);
    await g.say('Esta es la puerta del cuartel de Monteleón. Estaba en la actual plaza del Dos de Mayo, en Malasaña.', e`This is the gate of the Monteleón barracks. It stood in what is now Plaza del Dos de Mayo, in Malasaña.`);
    await g.cam('start'); await g.tap(e`They took the guns out to the street. Tap one.`, [['el cañón', [-2.7, 1, -3.1], 1], ['el arco', [0, 5.5, -7]], ['el muro', [8, 3.5, -7]]], ['clara', 'Eso no dispara. Busca un cañón.', e`That doesn’t fire. Look for a cannon.`]);
    await g.cam('clara'); await g.hear('Los capitanes Daoíz y Velarde tenían órdenes de no luchar, pero desobedecieron y abrieron la puerta a los vecinos.', e`Captains Daoíz and Velarde had orders not to fight, but they disobeyed and opened the gate to the locals.`, e`What did the captains do?`, ['Desobedecer y ayudar a los vecinos', 'Cumplir las órdenes', 'Marcharse a Francia']);
    await g.say('Resistieron unas horas. Los dos murieron, y con ellos muchos vecinos, hombres y mujeres.', e`They held out for a few hours. Both died, and with them many locals, men and women.`);
    await g.cam('cuadro'); await g.say('Esa noche y al día siguiente fusilaron a muchos madrileños. Goya lo pintó seis años después, y el cuadro está en el Prado.', e`That night and the next day many people from Madrid were shot. Goya painted it six years later, and the picture is in the Prado.`);
    await g.quiz(e`What began that day?`, ['La guerra de la Independencia', 'La Guerra Civil', 'La Primera Guerra Mundial']);
    await g.cam('clara'); await g.ask('¿Tú qué habrías hecho?', e`What would you have done?`, e`Say you would have helped the locals.`, ['Habría ayudado a los vecinos.', e`I would have helped the locals.`], ['Había ayudado los vecinos.', 'Ayudaré ayer a los vecinos.']);
    await g.say('La guerra duró hasta 1814. Por eso el 2 de mayo es fiesta en la Comunidad de Madrid.', e`The war lasted until 1814. That’s why 2 May is a holiday in the Madrid region.`);
  }, 10),
visit('alcala', 'B2', 24, 'La Puerta de Alcalá', '1778', '👑', e`See the famous gate when it was new and stood at the edge of town`,
  { start: [[0, 1.7, 6], [0, 7, -20]], clara: [[.1, 1.6, 2.4], [.8, 1.85, -.4]], coche: [[1.6, 1.6, 2.6], [4.6, 1.8, -6]] }, [.9, 0, -.2],
  [['la farola', e`the street lamp`, [3.4, 3.4, -2.6], 'coche'], ['el carruaje', e`the carriage`, [6.6, 1.6, -6.4], 'coche']],
  async g => {
    await g.say('Estamos en 1778 y esta puerta se acaba de inaugurar. Donde hoy hay una rotonda, entonces se acababa Madrid.', e`It’s 1778 and this gate has just been opened. Where there’s a roundabout today, Madrid used to end.`);
    await g.say('La encargó Carlos III a Francesco Sabatini. Es más antigua que la Puerta de Brandeburgo y que el Arco de Triunfo de París.', e`Charles III commissioned it from Francesco Sabatini. It’s older than the Brandenburg Gate and the Arc de Triomphe in Paris.`);
    await g.cam('coche'); await g.tap(e`The king had oil lamps put up all over town. Tap one.`, [['la farola', [3.4, 3.45, -2.6], 1], ['el carruaje', [6.6, 1.4, -6.4]], ['un arco', [0, 7.5, -20]]], ['clara', 'Eso no da luz, que yo sepa.', e`That doesn’t give any light, as far as I know.`]);
    await g.cam('clara'); await g.hear('Cuando el rey llegó de Nápoles, le horrorizó la suciedad: la gente vaciaba los orinales por la ventana al grito de «¡agua va!».', e`When the king arrived from Naples he was horrified by the filth: people emptied their chamber pots out of the window, shouting “water coming!”`, SAYS, ['Que las calles estaban asquerosas', 'Que faltaba agua para beber', 'Que al rey le encantó la ciudad']);
    await g.say('Mandó empedrar las calles, organizar la limpieza y plantar un paseo con árboles donde hoy está el Prado.', e`He had the streets paved, organised the cleaning and planted a tree-lined promenade where the Prado is today.`);
    await g.say('Era un rey ilustrado: confiaba en la ciencia y la razón, siempre que siguiera mandando él. Lo llamaban «todo para el pueblo, pero sin el pueblo».', e`He was an enlightened king: he trusted science and reason, as long as he stayed in charge. It’s summed up as “everything for the people, but without the people”.`);
    await g.ask('¿Y a ti qué te parece esa idea?', e`And what do you make of that idea?`, e`Agree in part: improving life is good, as long as people have a say.`, ['Está bien que mejoren la ciudad, siempre que cuenten con la gente.', e`It’s good that they improve the city, as long as people have a say.`], ['Está bien que mejoran la ciudad, siempre que cuentan con la gente.', 'Está bien que cuenten hasta diez.']);
    await g.build({ goal: e`Say it in the passive: the king ordered it built.`, say: 'Fue construida por orden de Carlos III.', more: ['Estuvo', 'construido'] });
    await g.say('Fíjate algún día: las dos caras son distintas. Cuentan que el rey aprobó dos diseños a la vez y que Sabatini no se atrevió a preguntarle cuál.', e`Have a look some day: the two sides are different. The story goes that the king approved two designs at once and Sabatini didn’t dare ask him which.`);
  }, 10),
visit('chamberi', 'B2', 29, 'El primer metro', '1919', '🚇', e`Wait for one of Madrid’s first underground trains`,
  { start: [[-1.2, 1.65, 5], [.6, 1.8, -10]], clara: [[-1.7, 1.6, 2.2], [-1, 1.7, -.6]], via: [[-1.5, 1.65, 3.6], [1.2, 1.3, -6]], pared: [[-.9, 1.6, -1], [-3.1, 1.7, -4.6]] }, [-.9, 0, -.4],
  [['el andén', e`the platform`, [-1.4, 0, -3], 'start'], ['el azulejo', e`the wall tile`, [-3.1, .8, -2.2], 'pared']],
  async g => {
    await g.say('Octubre de 1919. Madrid estrena metro: una sola línea, de Sol a Cuatro Caminos, con ocho estaciones.', e`October 1919. Madrid opens its underground: a single line, from Sol to Cuatro Caminos, with eight stations.`);
    await g.say('Las diseñó Antonio Palacios. Las llenó de azulejos blancos para que hubiera luz y a nadie le diera miedo bajar.', e`Antonio Palacios designed them. He filled them with white tiles so that there would be light and nobody would be afraid to come down.`);
    await g.cam('pared'); await g.tap(e`How do you know which station this is? Tap it.`, [['el letrero', [-3.05, 1.75, -4], 1], ['el banco', [-2.75, .5, -3]], ['el anuncio', [-3, 1.6, -7.6]]], ['clara', 'Ahí no pone el nombre de la estación.', e`The name of the station isn’t written there.`]);
    await g.cam('via'); g.act('train'); await g.wait(2600); await g.say('¡Mira, ya viene! Un trayecto que en tranvía suponía media hora se hacía en diez minutos.', e`Look, here it comes! A journey that took half an hour by tram was done in ten minutes.`);
    await g.cam('clara'); await g.hear('El billete costaba quince céntimos, y el primer día viajaron más de cincuenta mil personas.', e`A ticket cost fifteen cents of a peseta, and more than fifty thousand people travelled on the first day.`, e`How much was a ticket?`, ['15 céntimos', '50 céntimos', '5 céntimos']);
    await g.say('En los años sesenta alargaron los trenes. Como esta estación estaba en curva y no se podía ampliar, la cerraron en 1966.', e`In the sixties they made the trains longer. As this station was on a bend and couldn’t be extended, they closed it in 1966.`);
    await g.ask('Si pudieras subirte a ese tren, ¿qué harías?', e`If you could get on that train, what would you do?`, e`Say you would sit by the window.`, ['Me sentaría junto a la ventana.', e`I’d sit by the window.`], ['Me sentaré junto a la ventana ayer.', 'Me sentara junto a la ventana.']);
    await g.build({ goal: e`Say what would be true if they hadn’t closed it.`, say: 'Si no la hubieran cerrado, seguiría en uso.', more: ['habían', 'siguió'] });
    await g.say('Hoy es un museo y conserva sus anuncios de azulejo. Los que ves aquí son inventados: ve a conocer los de verdad.', e`Today it’s a museum and still has its tiled advertisements. The ones you see here are made up: go and see the real ones.`);
  }, 10),
visit('campus', 'C1', 33, 'El frente de la universidad', '1936', '📚', e`Look at the Civil War from a front line full of books`,
  { start: [[0, 1.6, 5], [0, 4, -13]], clara: [[.1, 1.6, 2.4], [.8, 1.8, -.4]], ventanas: [[-1.2, 1.7, 1.5], [-4, 2.6, -13]] }, [.9, 0, -.2],
  [['los sacos', e`the sandbags`, [-4.6, .6, -3.4], 'ventanas'], ['la alambrada', e`the barbed wire`, [-6, .9, -8.3], 'ventanas']],
  async g => {
    await g.say('Noviembre de 1936. En julio, parte del ejército se había sublevado contra el Gobierno de la República. El golpe fracasó en media España y desembocó en una guerra civil.', e`November 1936. In July, part of the army had risen against the government of the Republic. The coup failed in half of Spain and led to a civil war.`);
    await g.say('El frente se detuvo aquí, en la Ciudad Universitaria, y apenas se movió hasta marzo de 1939. Se combatía de una facultad a otra.', e`The front stopped here, on the university campus, and barely moved until March 1939. They fought from one faculty building to the next.`);
    await g.cam('ventanas'); await g.tap(e`Look at the windows. What did they block them with?`, [['con libros', [-4.5, 1.8, -12.9], 1], ['con sacos', [-4.6, .6, -3.4]], ['con alambre', [-7.5, 1, -8.3]]], ['clara', 'Eso está en el suelo. Fíjate en las ventanas.', e`That’s on the ground. Look at the windows.`]);
    await g.hear('Quienes defendían la Facultad de Filosofía levantaron parapetos con los tomos más gruesos de la biblioteca: un buen libro frenaba una bala.', e`Those defending the Faculty of Philosophy built barricades with the thickest volumes in the library: a good book could stop a bullet.`, SAYS, ['Que los libros les sirvieron de protección', 'Que quemaron la biblioteca para calentarse', 'Que nadie llegó a pisar la facultad']);
    await g.cam('clara'); await g.say('Hubo crímenes contra civiles en los dos bandos, y las muertes se cuentan por cientos de miles. Los historiadores siguen afinando las cifras y discutiendo las responsabilidades.', e`There were crimes against civilians on both sides, and the dead number in the hundreds of thousands. Historians are still refining the figures and debating who was responsible for what.`);
    await g.say('Vencieron los sublevados. Franco gobernó como dictador hasta su muerte, en 1975, y cientos de miles de personas tuvieron que exiliarse.', e`The rebels won. Franco ruled as a dictator until his death in 1975, and hundreds of thousands of people had to go into exile.`);
    await g.quiz(e`What is “la retaguardia” in a war?`, ['La zona alejada del frente', 'La primera línea', 'El tratado de paz']);
    await g.ask('En muchas familias aún cuesta hablar de ello. ¿Cómo preguntarías tú?', e`In many families it’s still hard to talk about. How would you ask?`, e`Ask with tact.`, ['Si no te importa contármelo, ¿cómo lo vivió tu familia?', e`If you don’t mind telling me, what was it like for your family?`], ['Venga, suéltalo: ¿de qué bando erais?', 'No sería para tanto, ¿no?'], ['Uf. Así no te va a contar nada nadie.', e`Ouch. Nobody will tell you anything that way.`]);
    await g.say('Hoy por aquí solo corren los que llegan tarde a clase. No está de más saber qué suelo pisan.', e`Today the only people running here are late for class. It does no harm to know what ground they’re treading.`);
  }, 10),
visit('congreso', 'C1', 38, 'La Constitución', '1978', '🗳️', e`Go to the vote on Spain’s democratic Constitution`,
  { start: [[0, 1.7, 7], [0, 6, -15]], clara: [[-.1, 1.6, 2.4], [-.8, 1.8, -.4]], urna: [[.7, 1.7, 1.5], [1.4, 1, -1.1]] }, [-.9, 0, -.2],
  [['la urna', e`the ballot box`, [1.25, 1, -1.1], 'urna'], ['la columna', e`the column`, [-1.5, 6, -13.6], 'start']],
  async g => {
    await g.say('6 de diciembre de 1978. Han pasado tres años desde la muerte de Franco y los españoles votan una Constitución.', e`6 December 1978. Three years have passed since Franco’s death and Spaniards are voting on a Constitution.`);
    await g.say('Se redactó a base de cesiones: en la misma mesa se sentaron desde un antiguo ministro de la dictadura hasta un comunista.', e`It was drafted by giving ground: at the same table sat everyone from a former minister of the dictatorship to a communist.`);
    await g.cam('urna'); await g.tap(e`Where do the votes go? Tap it.`, [['la urna', [1.25, 1.02, -1.1], 1], ['la mesa', [2.1, .5, -.8]], ['la escalinata', [-1.5, .9, -10]]], ['clara', 'Ahí no te lo cuentan. En la urna.', e`They won’t count it there. In the ballot box.`]);
    await g.hear('Votó que sí casi el 88 % de quienes acudieron a las urnas, si bien un tercio del censo se quedó en casa.', e`Almost 88% of those who went to the polls voted yes, although a third of the electorate stayed at home.`, SAYS, ['Que ganó el sí, pero un tercio no votó', 'Que votó todo el mundo', 'Que ganó el no por los pelos']);
    await g.cam('clara'); await g.say('Hay quien ve en la Transición un modelo de acuerdo, y hay quien le reprocha que dejara heridas sin cerrar.', e`Some see the Transition as a model of agreement, and others fault it for leaving wounds open.`);
    await g.quiz(e`What kind of state does the Constitution set up?`, ['Una monarquía parlamentaria', 'Una república federal', 'Una monarquía absoluta']);
    await g.ask('¿Tú con qué te quedas?', e`Which view do you lean towards?`, e`Give a balanced answer: it was a pact of its time, and it can be revised.`, ['Fue un pacto de su tiempo, lo cual no impide que se revise.', e`It was a pact of its time, which doesn’t mean it can’t be revised.`], ['Fue un pacto de su tiempo, lo que no impide que se revisa.', 'Me quedo con los leones, que son de bronce.']);
    await g.build({ goal: e`Say what might have happened without that agreement.`, say: 'De no haber habido acuerdo, quizá todo habría sido distinto.', more: ['hubo', 'fuera'] });
    await g.say('Desde entonces, el 6 de diciembre es fiesta. Y tú has venido andando desde Altamira: más de catorce mil años. Enhorabuena.', e`6 December has been a holiday ever since. And you’ve walked all the way from Altamira: more than fourteen thousand years. Congratulations.`);
  }, 10),
];
