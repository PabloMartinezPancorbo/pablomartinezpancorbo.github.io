// Español Visual: the course. Five levels, eight stops each, along a walk through Madrid.
// A stop: [place, topic, words, grammar, what the guide says]
// words: "español|English|picture|example|memory hook (optional)"
// grammar: [title, explanation, [[pattern, example], ...], [["Sentence with the [answer].", "translation", "wrong,wrong,wrong"], ...]]
export const LEVELS = [
{ id: 'a1', name: 'A1', title: 'First steps', landmark: 'Puerta del Sol', stops: [
['Puerta del Sol', 'Greetings', `hola|hello|👋|Hola, ¿qué tal?
buenos días|good morning|🌅|Buenos días, señora.
buenas tardes|good afternoon|🌇|Buenas tardes a todos.
buenas noches|good night|🌙|Buenas noches, hasta mañana.
adiós|goodbye|🚶|Adiós, nos vemos.|A Dios: you leave someone “to God”.
por favor|please|🙏|Un café, por favor.
gracias|thank you|💐|Muchas gracias por todo.
perdón|sorry, excuse me|🙇|Perdón, ¿dónde está el metro?
¿qué tal?|how are things?|🙂|¡Hola! ¿Qué tal?
hasta luego|see you later|👋|Hasta luego, Marta.|Hasta = until, luego = later.`,
['Ser: who you are', 'Use ser for name, origin and job.', [['yo soy', 'Soy Ana.'], ['tú eres', 'Eres muy amable.'], ['él / ella es', 'Es médico.'], ['nosotros somos', 'Somos de Chile.']], [['Yo [soy] de Madrid.', 'I am from Madrid.', 'es,eres,somos'], ['¿Tú [eres] estudiante?', 'Are you a student?', 'es,soy,son'], ['Ella [es] profesora.', 'She is a teacher.', 'soy,eres,somos']]], '¡Hola! Bienvenido a Madrid. ¿Cómo te llamas?'],
['Calle Mayor', 'About you', `el nombre|name|📛|Mi nombre es Lucía.
el apellido|surname|🪪|Mi apellido es García.
la edad|age|🎂|¿Qué edad tienes?
el país|country|🌍|¿De qué país eres?
la ciudad|city|🏙️|Madrid es una ciudad grande.
vivir|to live|🏠|Vivo en Madrid.
trabajar|to work|💼|Trabajo en un hospital.
estudiar|to study|📚|Estudio español.
hablar|to speak|🗣️|Hablo un poco de español.
el número|number|🔢|¿Cuál es tu número de teléfono?`,
['Present tense: -ar verbs', 'Take off -ar and add the ending for the person.', [['yo -o', 'hablo'], ['tú -as', 'hablas'], ['él / ella -a', 'habla'], ['nosotros -amos', 'hablamos'], ['ellos -an', 'hablan']], [['Yo [estudio] español.', 'I study Spanish.', 'estudias,estudia,estudian'], ['Mis padres [trabajan] mucho.', 'My parents work a lot.', 'trabaja,trabajas,trabajamos'], ['Nosotros [hablamos] inglés.', 'We speak English.', 'hablan,habláis,hablo']]], '¿De dónde eres? Yo soy de aquí, de Madrid.'],
['Plaza de la Villa', 'Family', `la madre|mother|👩|Mi madre es enfermera.
el padre|father|👨|Mi padre cocina muy bien.
el hermano|brother|👦|Tengo un hermano.
la hermana|sister|👧|Mi hermana vive en Valencia.
el hijo|son|🧒|Su hijo tiene dos años.
la hija|daughter|👶|Mi hija se llama Inés.
los abuelos|grandparents|👵|Mis abuelos son de Sevilla.
el marido|husband|🤵|Su marido es argentino.
la mujer|wife, woman|👰|Mi mujer trabaja en casa.
el amigo|friend|🤝|Pablo es mi mejor amigo.|An amigo is amiable.`,
['Tener: to have, and age', 'Spanish uses tener for age: you have years.', [['yo tengo', 'Tengo 25 años.'], ['tú tienes', '¿Tienes hermanos?'], ['él / ella tiene', 'Tiene un gato.'], ['nosotros tenemos', 'Tenemos una casa.']], [['Mi hermano [tiene] veinte años.', 'My brother is twenty.', 'es,está,tengo'], ['Yo [tengo] dos hijas.', 'I have two daughters.', 'tienes,soy,tiene'], ['¿Cuántos años [tienes] tú?', 'How old are you?', 'eres,tiene,estás']]], 'Esta es mi familia. ¿Tú tienes hermanos?'],
['Mercado de San Miguel', 'Food and likes', `el pan|bread|🥖|Quiero pan, por favor.
el agua|water|💧|Un vaso de agua.|Feminine, but takes el in the singular.
la leche|milk|🥛|Café con leche.
la manzana|apple|🍎|Me gustan las manzanas.
el queso|cheese|🧀|El queso manchego es famoso.
el jamón|ham|🍖|Una ración de jamón.
el pescado|fish (as food)|🐟|Hoy comemos pescado.
la verdura|vegetables|🥦|La verdura es sana.
el arroz|rice|🍚|Arroz con verduras.
la cuenta|the bill|🧾|La cuenta, por favor.`,
['Me gusta, me gustan', 'The thing you like is the subject, so the verb agrees with it.', [['me gusta + one thing', 'Me gusta el queso.'], ['me gusta + verb', 'Me gusta cocinar.'], ['me gustan + several', 'Me gustan las peras.']], [['Me [gustan] las naranjas.', 'I like oranges.', 'gusta,gusto,gustas'], ['Me [gusta] comer en el mercado.', 'I like eating at the market.', 'gustan,gusto,gustamos'], ['A Juan [le] gusta el pan.', 'Juan likes bread.', 'me,te,se']]], '¡Qué rico huele! ¿Te gusta el jamón o prefieres el queso?'],
['Calle Arenal', 'Around town', `la calle|street|🛣️|La tienda está en esta calle.
la plaza|square|⛲|Quedamos en la plaza.
el banco|bank, bench|🏦|El banco está cerrado.
la farmacia|pharmacy|💊|¿Hay una farmacia cerca?
el supermercado|supermarket|🛒|Voy al supermercado.
el metro|underground|🚇|Voy en metro.
a la derecha|to the right|➡️|Gira a la derecha.
a la izquierda|to the left|⬅️|El bar está a la izquierda.|Izquierda is the longer word, like the long way round.
todo recto|straight ahead|⬆️|Sigue todo recto.
cerca|near|📍|Mi casa está cerca.`,
['Hay and está', 'Hay says something exists. Está says where a known thing is.', [['hay + un / una', 'Hay un parque.'], ['el / la + está', 'El parque está allí.'], ['los / las + están', 'Los bancos están cerca.']], [['En mi barrio [hay] un cine.', 'There is a cinema in my neighbourhood.', 'está,es,están'], ['El museo [está] a la derecha.', 'The museum is on the right.', 'hay,es,están'], ['¿Dónde [están] las llaves?', 'Where are the keys?', 'hay,está,son']]], 'Perdona, ¿buscas algo? El metro está ahí mismo.'],
['Ópera', 'Time and days', `la hora|hour, time|🕐|¿Qué hora es?
y media|half past|🕝|Son las dos y media.
y cuarto|quarter past|🕒|Es la una y cuarto.
menos cuarto|quarter to|🕞|Son las tres menos cuarto.
lunes|Monday|🌕|El lunes trabajo.|Lunes, from luna, the moon.
viernes|Friday|🎉|El viernes salgo.
el fin de semana|weekend|🏖️|¿Qué haces el fin de semana?
hoy|today|📅|Hoy es martes.
mañana|tomorrow, morning|⏭️|Mañana por la mañana.
ayer|yesterday|⏮️|Ayer fue domingo.`,
['Telling the time', 'Es la for one o’clock, son las for every other hour.', [['1:00', 'Es la una.'], ['2:15', 'Son las dos y cuarto.'], ['5:30', 'Son las cinco y media.'], ['6:45', 'Son las siete menos cuarto.']], [['[Son] las cuatro y media.', 'It is half past four.', 'Es,Está,Hay'], ['[Es] la una en punto.', 'It is one o’clock sharp.', 'Son,Están,Hay'], ['La clase empieza [a] las diez.', 'Class starts at ten.', 'en,de,por']]], 'El concierto es el viernes a las ocho y media.'],
['Palacio Real', 'Daily routine', `levantarse|to get up|🛏️|Me levanto a las siete.
ducharse|to shower|🚿|Me ducho por la mañana.
desayunar|to have breakfast|🥐|Desayuno café y tostadas.|Des-ayunar: to break the fast.
comer|to eat, have lunch|🍽️|Comemos a las dos.
cenar|to have dinner|🍲|Cenamos tarde.
salir|to go out|🚪|Salgo de casa a las ocho.
volver|to return|🔙|Vuelvo a las seis.
leer|to read|📖|Leo antes de dormir.
dormir|to sleep|😴|Duermo ocho horas.
acostarse|to go to bed|🌛|Me acuesto a las once.`,
['Reflexive verbs', 'The action comes back to you, so add me, te, se, nos.', [['yo me', 'me levanto'], ['tú te', 'te levantas'], ['él / ella se', 'se levanta'], ['nosotros nos', 'nos levantamos']], [['Yo [me] levanto temprano.', 'I get up early.', 'te,se,nos'], ['Carlos [se] ducha por la noche.', 'Carlos showers at night.', 'me,te,le'], ['Nosotros [nos] acostamos tarde.', 'We go to bed late.', 'se,me,os']]], '¿A qué hora te levantas? Yo, muy temprano.'],
['Plaza de España', 'Clothes and shopping', `la camisa|shirt|👔|Una camisa azul.
los pantalones|trousers|👖|Estos pantalones son caros.
los zapatos|shoes|👞|Busco zapatos negros.
el abrigo|coat|🧥|Hace frío, lleva abrigo.
la talla|size|📏|¿Qué talla usa?
caro|expensive|💎|Es demasiado caro.
barato|cheap|🏷️|Este es más barato.
rojo|red|🔴|El vestido rojo.
pagar|to pay|💳|¿Puedo pagar con tarjeta?
¿cuánto cuesta?|how much is it?|💶|¿Cuánto cuesta esta falda?`,
['This and that, agreeing', 'Demonstratives and adjectives match gender and number.', [['este abrigo', 'this coat'], ['esta camisa', 'this shirt'], ['estos zapatos', 'these shoes'], ['estas faldas', 'these skirts']], [['[Estos] zapatos son nuevos.', 'These shoes are new.', 'Este,Estas,Esta'], ['La camisa es [blanca].', 'The shirt is white.', 'blanco,blancos,blancas'], ['¿Cuánto [cuestan] los guantes?', 'How much are the gloves?', 'cuesta,cuesto,cuestas']]], 'Ese abrigo te queda muy bien. ¿Te lo llevas?']] },
{ id: 'a2', name: 'A2', title: 'Everyday life', landmark: 'Plaza Mayor', stops: [
['Plaza Mayor', 'What I have done', `viajar|to travel|✈️|He viajado mucho este año.
visitar|to visit|🏛️|Hemos visitado el museo.
conocer|to know, meet|🤝|¿Has conocido a Laura?
alguna vez|ever|❓|¿Has estado alguna vez en Toledo?
todavía no|not yet|⏳|Todavía no he comido.
ya|already|✅|Ya he terminado.
el recuerdo|memory, souvenir|🎁|Un recuerdo de Madrid.
la estatua|statue|🗿|La estatua está en el centro.
quedar|to arrange to meet|📆|Hemos quedado en la plaza.
divertido|fun|😄|Ha sido muy divertido.`,
['Pretérito perfecto', 'Haber in the present plus a participle: what you have done.', [['he, has, ha', 'He comido.'], ['hemos, habéis, han', 'Han salido.'], ['-ar → -ado', 'hablado'], ['-er, -ir → -ido', 'comido, vivido']], [['Hoy [he] desayunado churros.', 'Today I have had churros for breakfast.', 'ha,has,soy'], ['¿Alguna vez has [visto] el mar?', 'Have you ever seen the sea?', 'veído,vido,ver'], ['Todavía no hemos [hecho] la cena.', 'We have not made dinner yet.', 'hacido,haciendo,hacer']]], '¿Has estado alguna vez en esta plaza? Es preciosa de noche.'],
['La Latina', 'At the restaurant', `la tapa|small dish|🍢|Unas tapas para compartir.|A tapa was a lid put over a glass.
el camarero|waiter|🤵|El camarero es simpático.
pedir|to order, ask for|📝|Vamos a pedir.
el primer plato|starter|🥗|De primero, ensalada.
el postre|dessert|🍮|De postre, flan.
la propina|tip|🪙|Dejamos propina.
reservar|to book|📞|Quiero reservar una mesa.
rico|tasty|😋|¡Qué rico está!
la bebida|drink|🥤|¿Y de bebida?
sin|without|🚫|Sin hielo, por favor.`,
['Direct object pronouns', 'Lo, la, los, las replace a thing already named. They go before the verb.', [['el vino → lo', 'Lo pido.'], ['la sopa → la', 'La quiero.'], ['los platos → los', 'Los traigo.'], ['las tapas → las', 'Las compartimos.']], [['¿La cuenta? Ahora [la] traigo.', 'The bill? I will bring it now.', 'lo,le,los'], ['El postre [lo] tomo luego.', 'I will have dessert later.', 'la,le,se'], ['¿Las croquetas? Sí, [las] queremos.', 'The croquettes? Yes, we want them.', 'los,les,la']]], 'Aquí se viene de tapas. ¿Qué vas a pedir?'],
['El Rastro', 'Comparing', `el mercadillo|flea market|🧺|El domingo hay mercadillo.
antiguo|old, antique|🏺|Un reloj antiguo.
nuevo|new|✨|No es nuevo, pero está bien.
grande|big|🐘|Es el más grande.
pequeño|small|🐭|Un cuadro pequeño.
el precio|price|🏷️|El precio es justo.
regatear|to haggle|🤝|Aquí puedes regatear.
el euro|euro|💶|Son diez euros.
mejor|better, best|🥇|Este es mejor.
peor|worse, worst|🥈|Ese está peor.`,
['Comparisons', 'Más … que, menos … que, tan … como.', [['más + adj + que', 'más caro que'], ['menos + adj + que', 'menos útil que'], ['tan + adj + como', 'tan alto como'], ['irregular', 'mejor, peor, mayor, menor']], [['Este reloj es más caro [que] ese.', 'This watch is more expensive than that one.', 'como,de,a'], ['Ana es tan alta [como] su madre.', 'Ana is as tall as her mother.', 'que,de,cual'], ['Mi nota es [mejor] que la tuya.', 'My mark is better than yours.', 'más bien,más bueno,bien']]], 'Este es más antiguo que ese. ¡Y más barato!'],
['Lavapiés', 'Home', `el piso|flat, floor|🏢|Vivo en un piso pequeño.
la cocina|kitchen|🍳|La cocina es nueva.
el dormitorio|bedroom|🛏️|Hay dos dormitorios.
el baño|bathroom|🛁|El baño está al fondo.
el salón|living room|🛋️|Vemos la tele en el salón.
el alquiler|rent|🔑|El alquiler es alto.
el vecino|neighbour|🧑‍🤝‍🧑|Mi vecino toca la guitarra.
limpiar|to clean|🧹|Los sábados limpio.
el ascensor|lift|🛗|No hay ascensor.|Ascensor: it makes you ascend.
la llave|key|🗝️|He perdido la llave.`,
['Estar + gerund', 'What is happening right now.', [['-ar → -ando', 'cocinando'], ['-er, -ir → -iendo', 'comiendo'], ['irregular', 'leyendo, durmiendo']], [['Ahora estoy [cocinando].', 'I am cooking now.', 'cocinado,cocinar,cocino'], ['El niño está [durmiendo].', 'The boy is sleeping.', 'dormiendo,dormido,duerme'], ['¿Qué estás [leyendo]?', 'What are you reading?', 'leiendo,leído,leer']]], 'Mi piso está en el tercero… ¡y sin ascensor!'],
['Atocha', 'Trips in the past', `el tren|train|🚆|El tren sale a las nueve.
el andén|platform|🚉|Está en el andén dos.
el billete|ticket|🎫|Un billete de ida y vuelta.
la maleta|suitcase|🧳|Mi maleta pesa mucho.
el avión|plane|✈️|Fuimos en avión.
el retraso|delay|⏰|Hay veinte minutos de retraso.
llegar|to arrive|🛬|Llegamos ayer.
perder|to lose, miss|😫|Perdí el tren.
la semana pasada|last week|🗓️|Viajé la semana pasada.
el hotel|hotel|🏨|El hotel era cómodo.`,
['Pretérito indefinido', 'Finished actions at a finished time: yesterday, last week, in 2020.', [['hablar', 'hablé, hablaste, habló'], ['comer', 'comí, comiste, comió'], ['ir / ser', 'fui, fuiste, fue'], ['hacer', 'hice, hiciste, hizo']], [['Ayer [comí] paella.', 'Yesterday I ate paella.', 'como,comeré,comes'], ['El año pasado [fuimos] a Cádiz.', 'Last year we went to Cádiz.', 'vamos,vamos a ir,iremos'], ['¿Qué [hiciste] el sábado?', 'What did you do on Saturday?', 'haces,harás,hacías']]], 'El tren llegó con retraso. ¿Y tu viaje, qué tal fue?'],
['Antón Martín', 'Health and advice', `la cabeza|head|🤕|Me duele la cabeza.
el estómago|stomach|🤢|Me duele el estómago.
la garganta|throat|🧣|Tengo mal la garganta.
la fiebre|fever|🌡️|Tiene fiebre.
el resfriado|a cold|🤧|Estoy resfriado.
la receta|prescription, recipe|📄|Necesita receta.
descansar|to rest|🛌|Tienes que descansar.
el médico|doctor|🩺|Voy al médico.
beber|to drink|🚰|Bebe mucha agua.
mejorarse|to get better|💪|¡Que te mejores!`,
['The friendly imperative', 'For advice to tú: use the él form of the present.', [['-ar', 'descansa'], ['-er', 'bebe'], ['-ir', 'abre'], ['irregular', 'ven, haz, pon, sal, ve, di']], [['[Bebe] mucha agua.', 'Drink plenty of water.', 'Bebes,Beber,Bebo'], ['[Ven] a la consulta mañana.', 'Come to the surgery tomorrow.', 'Vienes,Venir,Vene'], ['Me [duelen] los pies.', 'My feet hurt.', 'duele,duelo,doler']]], 'No tienes buena cara. Descansa y bebe agua.'],
['Plaza de Santa Ana', 'Plans', `el plan|plan|🗺️|¿Tienes algún plan?
la terraza|café terrace|⛱️|Nos sentamos en la terraza.
el teatro|theatre|🎭|Vamos al teatro.
la entrada|ticket, entrance|🎟️|Tengo dos entradas.
invitar|to invite, treat|🥂|Hoy invito yo.
la fiesta|party|🎊|La fiesta es el sábado.
el cumpleaños|birthday|🎂|Es mi cumpleaños.|Cumple años: you complete years.
apetecer|to fancy|🤤|¿Te apetece un café?
lo siento|I am sorry|😔|Lo siento, no puedo.
claro|of course|👍|¡Claro que sí!`,
['Three ways to talk about the future', 'Plans with ir a, intentions with pensar, predictions with the future.', [['ir a + infinitive', 'Voy a salir.'], ['pensar + infinitive', 'Pienso viajar.'], ['future', 'saldré, saldrás, saldrá']], [['Este verano voy [a] estudiar.', 'This summer I am going to study.', 'de,en,para'], ['Mañana [lloverá] en el norte.', 'Tomorrow it will rain in the north.', 'llovió,llovía,llueva'], ['¿Te apetece [ir] al teatro?', 'Do you fancy going to the theatre?', 'vas,vayas,yendo']]], 'Esta noche voy a ir al teatro. ¿Te apuntas?'],
['Barrio de las Huertas', 'When I was little', `el niño|child|🧒|De niño era tímido.
la escuela|school|🏫|La escuela estaba lejos.
jugar|to play|⚽|Jugábamos en la calle.
el pueblo|village|🏘️|Íbamos al pueblo en verano.
siempre|always|🔁|Siempre comíamos juntos.
a veces|sometimes|🔀|A veces llovía.
nunca|never|⛔|Nunca veía la tele.
antes|before, in the past|⌛|Antes vivía en Lugo.
el juguete|toy|🧸|Mi juguete favorito.
la costumbre|habit|🔄|Teníamos esa costumbre.`,
['Pretérito imperfecto', 'Habits and descriptions in the past: what used to happen.', [['-ar', 'jugaba, jugabas, jugaba'], ['-er, -ir', 'comía, comías, comía'], ['only three irregulars', 'era, iba, veía']], [['De niño [jugaba] al fútbol.', 'As a child I used to play football.', 'juego,jugaré,juegue'], ['Antes mi ciudad [era] más tranquila.', 'My town used to be quieter.', 'es,sea,será'], ['Los domingos [íbamos] a ver a la abuela.', 'On Sundays we used to visit grandma.', 'iremos,vayamos,ido']]], 'Cuando yo era niño, jugábamos en esta calle.']] },
{ id: 'b1', name: 'B1', title: 'Telling stories', landmark: 'Plaza de Cibeles', stops: [
['Plaza de Cibeles', 'Telling a story', `de repente|suddenly|⚡|De repente se apagó la luz.
mientras|while|🔄|Mientras cenaba, sonó el móvil.
entonces|then|➡️|Entonces salí corriendo.
al final|in the end|🏁|Al final todo salió bien.
ocurrir|to happen|💥|¿Qué ocurrió?
darse cuenta|to realise|💡|Me di cuenta tarde.
la fuente|fountain, source|⛲|Quedamos junto a la fuente.
celebrar|to celebrate|🏆|Celebran los títulos aquí.
la multitud|crowd|👥|Había una multitud.
emocionante|exciting|🤩|Fue un día emocionante.`,
['Indefinido or imperfecto', 'Imperfecto paints the scene. Indefinido moves the story.', [['scene', 'Llovía y hacía frío.'], ['event', 'Entró un hombre.'], ['both', 'Leía cuando llamaste.']], [['Mientras [dormía], alguien llamó.', 'While I was sleeping, someone called.', 'dormí,duermo,he dormido'], ['Estaba en casa cuando [empezó] la tormenta.', 'I was at home when the storm started.', 'empezaba,empieza,empiece'], ['Aquel día [hacía] mucho sol.', 'That day it was very sunny.', 'hace,haga,hará']]], 'Te voy a contar lo que pasó un día en esta fuente…'],
['Paseo del Prado', 'Art and opinions', `el cuadro|painting|🖼️|Este cuadro es de Goya.
el pintor|painter|🧑‍🎨|Velázquez fue un gran pintor.
la obra|work|🎨|Una obra maestra.
la exposición|exhibition|🏛️|Hay una exposición nueva.
opinar|to think, give an opinion|💬|¿Qué opinas?
estar de acuerdo|to agree|🤝|Estoy de acuerdo contigo.
el fondo|background|🌄|Al fondo se ve un perro.
la mirada|gaze|👀|Tiene una mirada intensa.
impresionar|to impress|😮|Me impresionó mucho.
sin embargo|however|↔️|Sin embargo, prefiero este.`,
['Opinions: indicative or subjunctive', 'After creo que use the indicative. After no creo que use the subjunctive.', [['creo que + indicative', 'Creo que es bonito.'], ['no creo que + subjunctive', 'No creo que sea bonito.'], ['me parece bien que + subjunctive', 'Me parece bien que vengas.']], [['Creo que este cuadro [es] el mejor.', 'I think this painting is the best.', 'sea,fuera,siendo'], ['No creo que [sea] una copia.', 'I do not think it is a copy.', 'es,será,era'], ['Me parece que [tienes] razón.', 'I think you are right.', 'tengas,tener,tuvieras']]], '¿Qué opinas de Las Meninas? A mí me fascina.'],
['Barrio de las Letras', 'Wishes', `ojalá|I wish, hopefully|🌠|Ojalá llueva.|From Arabic: if God wills.
desear|to wish|🎇|Te deseo suerte.
esperar|to hope, wait|⏳|Espero que estés bien.
el sueño|dream|💭|Es mi sueño.
el escritor|writer|✍️|Aquí vivió un gran escritor.
la novela|novel|📕|Leo una novela.
el verso|line of poetry|📜|Hay versos en el suelo.
la suerte|luck|🍀|¡Mucha suerte!
conseguir|to achieve, get|🎯|Quiero conseguirlo.
apoyar|to support|🫂|Mi familia me apoya.`,
['Present subjunctive', 'Start from the yo form and swap the vowel. Use it after wishes aimed at someone else.', [['-ar → -e', 'hable, hables, hable'], ['-er, -ir → -a', 'coma, vivas, tenga'], ['irregular', 'sea, vaya, haya, sepa, esté, dé']], [['Quiero que [vengas] a la fiesta.', 'I want you to come to the party.', 'vienes,venir,vendrás'], ['Ojalá [haga] buen tiempo.', 'I hope the weather is good.', 'hace,hará,hacer'], ['Espero que todo [vaya] bien.', 'I hope everything goes well.', 'va,irá,ir']]], 'Ojalá tengas un buen día. ¡Que lo disfrutes!'],
['Gran Vía', 'News and media', `la noticia|news item|📰|Tengo una buena noticia.
el periódico|newspaper|🗞️|Leo el periódico.
la pantalla|screen|🖥️|Pasa mucho tiempo ante la pantalla.
las redes sociales|social media|📱|Lo vi en las redes sociales.
publicar|to publish|📤|Publicó una foto.
el anuncio|advert|📢|Hay anuncios por todas partes.
el periodista|journalist|🎤|La periodista hizo preguntas.
según|according to|🔎|Según el informe, ha subido.
aumentar|to increase|📈|Ha aumentado el turismo.
disminuir|to decrease|📉|Disminuye el paro.`,
['Cuando + subjunctive', 'For a future moment after cuando, en cuanto, hasta que.', [['habit: indicative', 'Cuando llego, ceno.'], ['future: subjunctive', 'Cuando llegue, cenaré.'], ['en cuanto', 'En cuanto sepa algo, te llamo.']], [['Cuando [termine], te aviso.', 'When I finish, I will let you know.', 'termino,terminaré,terminaría'], ['En cuanto [sepas] la noticia, llámame.', 'As soon as you know the news, call me.', 'sabes,sabrás,saber'], ['Siempre que [voy] al centro, paseo por aquí.', 'Whenever I go to the centre, I walk here.', 'iré,fuera,yendo']]], 'Cuando vuelvas, habrán cambiado todos los carteles.'],
['Callao', 'What would you do', `la película|film|🎬|Una película española.
el estreno|premiere|🌟|Hoy hay un estreno.
el actor|actor|🎭|El actor ganó un premio.
la taquilla|box office|🎫|Compré en la taquilla.
el argumento|plot|🧩|El argumento es original.
recomendar|to recommend|👌|Te la recomiendo.
aburrido|boring|🥱|Me pareció aburrida.
el personaje|character|🦸|Mi personaje favorito.
los subtítulos|subtitles|💬|La veo con subtítulos.
el guion|script|📝|El guion es brillante.`,
['The conditional', 'Infinitive plus -ía endings: advice, politeness, imagination.', [['hablar', 'hablaría'], ['poder', 'podría'], ['hacer', 'haría'], ['tener', 'tendría']], [['Yo que tú, [vería] esa película.', 'If I were you, I would see that film.', 'veré,veo,vea'], ['¿[Podría] ayudarme, por favor?', 'Could you help me, please?', 'Puede que,Pueda,Podré que'], ['Me [gustaría] ir al estreno.', 'I would like to go to the premiere.', 'gustará que,gusté,gustase que']]], '¿Verías una película sin subtítulos? ¡Yo te ayudaría!'],
['Chueca', 'People and relationships', `la pareja|partner, couple|💑|Vino con su pareja.
enamorarse|to fall in love|😍|Se enamoraron en Madrid.
llevarse bien|to get along|🤗|Me llevo bien con ella.
discutir|to argue|😤|A veces discutimos.
la confianza|trust|🔒|Tengo plena confianza.
echar de menos|to miss|🥺|Te echo de menos.
el carácter|character, temper|🎭|Tiene mucho carácter.
generoso|generous|🎁|Es muy generosa.
tacaño|stingy|🪙|No seas tacaño.
la boda|wedding|💒|La boda fue en junio.`,
['Relative pronouns', 'Que for almost everything, quien after a preposition for people, donde for places.', [['que', 'el chico que canta'], ['con quien', 'la amiga con quien vivo'], ['donde', 'el bar donde quedamos'], ['lo que', 'lo que me gusta']], [['La chica [que] te presenté es mi prima.', 'The girl I introduced to you is my cousin.', 'quien a,donde,cual'], ['El amigo con [quien] viajé se ha casado.', 'The friend I travelled with has married.', 'que él,donde,cuyo'], ['No entiendo [lo que] dices.', 'I do not understand what you are saying.', 'el que,que,cual']]], 'La persona con quien mejor me llevo vive en este barrio.'],
['Malasaña', 'Work', `la entrevista|interview|👔|Tengo una entrevista.
el sueldo|salary|💰|El sueldo no está mal.
el jefe|boss|🧑‍💼|Mi jefa es justa.
el horario|timetable|🕘|Horario flexible.
contratar|to hire|✍️|Me han contratado.
despedir|to dismiss, say goodbye|📦|La empresa despidió a dos.
el compañero|colleague|🧑‍🤝‍🧑|Mis compañeros ayudan.
la empresa|company|🏭|Trabajo en una empresa pequeña.
el currículum|CV|📄|Envié mi currículum.
jubilarse|to retire|🏖️|Mi padre se jubila pronto.`,
['Por and para', 'Para looks forward to a goal. Por looks back to a cause or goes through.', [['purpose', 'para aprender'], ['deadline', 'para el lunes'], ['cause', 'por la lluvia'], ['through, by', 'por el parque, por teléfono']], [['Estudio [para] conseguir trabajo.', 'I study to get a job.', 'por,de,en'], ['Gracias [por] la entrevista.', 'Thank you for the interview.', 'para,de,a'], ['Necesito el informe [para] el viernes.', 'I need the report by Friday.', 'por,en,a']]], '¿Por qué quieres este trabajo? ¿Para qué vale tu experiencia?'],
['Conde Duque', 'The environment', `el medio ambiente|environment|🌳|Cuidemos el medio ambiente.
reciclar|to recycle|♻️|Reciclamos el vidrio.
la basura|rubbish|🗑️|Saca la basura.
la contaminación|pollution|🏭|Hay mucha contaminación.
la sequía|drought|🏜️|La sequía es grave.|Seca means dry.
ahorrar|to save|💧|Hay que ahorrar agua.
el cambio climático|climate change|🌡️|Hablan del cambio climático.
la energía solar|solar energy|☀️|Usan energía solar.
el bosque|forest|🌲|Un bosque de pinos.
proteger|to protect|🛡️|Hay que proteger la sierra.`,
['Real conditions with si', 'Si plus present, then present, future or imperative. Never si plus present subjunctive.', [['si + present → future', 'Si llueve, iré en metro.'], ['si + present → imperative', 'Si sales, recicla.'], ['si + present → present', 'Si hace sol, ahorramos.']], [['Si [reciclamos], contaminaremos menos.', 'If we recycle, we will pollute less.', 'reciclemos,reciclaremos,reciclaríamos'], ['Si no llueve, [habrá] sequía.', 'If it does not rain, there will be drought.', 'habría sido,haya,hubiera'], ['Si tienes tiempo, [ven] a ayudar.', 'If you have time, come and help.', 'vengas,vendrías,venir que']]], 'Si cuidamos la ciudad, la ciudad nos cuidará.']] },
{ id: 'b2', name: 'B2', title: 'Arguing your case', landmark: 'Puerta de Alcalá', stops: [
['Puerta de Alcalá', 'Past subjunctive', `la puerta|gate, door|🚪|La puerta tiene cinco arcos.
el monumento|monument|🏛️|Un monumento del siglo XVIII.
el siglo|century|📜|En el siglo pasado.
el rey|king|👑|El rey mandó construirla.
la muralla|city wall|🧱|Antes había una muralla.
derribar|to demolish|🏗️|Derribaron la muralla.
conservar|to preserve|🫙|Se conserva muy bien.
la huella|trace, footprint|👣|Dejó huella.
inaugurar|to open officially|🎀|Se inauguró en 1778.
el patrimonio|heritage|🏺|Es parte del patrimonio.`,
['Imperfect subjunctive', 'Take the ellos form of the indefinido, drop -ron, add -ra.', [['hablaron', 'hablara'], ['tuvieron', 'tuviera'], ['fueron', 'fuera'], ['pidieron', 'pidiera']], [['Me pidió que [viniera] temprano.', 'She asked me to come early.', 'vendrá,vendría,viene'], ['Quería que me [dijeras] la verdad.', 'I wanted you to tell me the truth.', 'digas,dirías,decías'], ['No había nadie que lo [supiera].', 'There was nobody who knew it.', 'sabe,sabrá,sabría si']]], 'El rey quería que esta puerta impresionara a todos.'],
['El Retiro', 'If only', `el estanque|pond|🚣|Remamos en el estanque.
la barca|rowing boat|🛶|Alquilamos una barca.
el paseo|walk, promenade|🚶|Un paseo largo.
la sombra|shade, shadow|🌳|Busco la sombra.
relajarse|to relax|🧘|Aquí me relajo.
el jardín|garden|🌷|Los jardines son preciosos.
el pájaro|bird|🐦|Cantan los pájaros.
huir|to flee|🏃|Huyo del ruido.
el ocio|leisure|🎈|Tiempo de ocio.
apetecible|tempting|🍨|Un plan apetecible.`,
['Imagined conditions', 'Si plus imperfect subjunctive, then conditional.', [['present, unlikely', 'Si tuviera tiempo, remaría.'], ['past, impossible', 'Si hubiera venido, lo habría visto.'], ['como si', 'Habla como si supiera.']], [['Si [tuviera] dinero, viviría junto al Retiro.', 'If I had money, I would live by the Retiro.', 'tendría,tengo,tenga'], ['Si fuera tú, [pasearía] más.', 'If I were you, I would walk more.', 'paseara yo,paseo,pasee'], ['Gasta como si [fuera] rico.', 'He spends as if he were rich.', 'es,sea,sería']]], 'Si no tuviera que trabajar, pasaría el día en una barca.'],
['Barrio de Salamanca', 'Economy and the passive', `la inversión|investment|📈|Una inversión segura.
el ahorro|savings|🐖|Perdió sus ahorros.
la hipoteca|mortgage|🏠|Pagan una hipoteca.
el impuesto|tax|🧾|Suben los impuestos.
la subida|rise|⬆️|La subida de precios.
la bolsa|stock market, bag|💹|La bolsa cayó.
endeudarse|to get into debt|💸|No quiero endeudarme.
el presupuesto|budget, quote|🧮|Haz un presupuesto.
la demanda|demand|🛒|Crece la demanda.
el beneficio|profit, benefit|💰|Obtuvo beneficios.`,
['Passive and impersonal se', 'Spanish often avoids ser + participle and uses se.', [['passive se', 'Se venden pisos.'], ['impersonal se', 'Se vive bien aquí.'], ['ser passive (formal)', 'La ley fue aprobada.']], [['En este barrio se [alquilan] muchos pisos.', 'Many flats are rented in this area.', 'alquila,alquilamos,alquilando'], ['La obra fue [inaugurada] ayer.', 'The work was opened yesterday.', 'inaugurado,inaugurando,inaugurar'], ['En España se [cena] tarde.', 'People have dinner late in Spain.', 'cenan,cenamos,cenado']]], 'Se dice que aquí se vive bien… si se puede pagar.'],
['Calle Serrano', 'Reported speech', `asegurar|to assure, claim|🤞|Aseguró que vendría.
advertir|to warn|⚠️|Me advirtió del riesgo.
negar|to deny|🙅|Lo negó todo.
reconocer|to admit|🙋|Reconoció su error.
prometer|to promise|🤝|Prometió llamar.
sugerir|to suggest|💡|Sugirió otra idea.
quejarse|to complain|😠|Se quejó del servicio.
la queja|complaint|📋|Puso una queja.
el escaparate|shop window|🪟|Miramos los escaparates.
la marca|brand|🔖|Una marca conocida.`,
['Reporting what was said', 'After dijo que, the tenses step back.', [['“Voy” →', 'Dijo que iba.'], ['“Iré” →', 'Dijo que iría.'], ['“He ido” →', 'Dijo que había ido.'], ['“Ven” →', 'Me dijo que fuera.']], [['“Llegaré tarde.” Dijo que [llegaría] tarde.', 'He said he would arrive late.', 'llegará,llega,llegue'], ['“He comido.” Dijo que [había] comido.', 'She said she had eaten.', 'ha,hubo,haya'], ['“Cállate.” Me pidió que me [callara].', 'He asked me to be quiet.', 'calle,callaría,callé']]], 'La dependienta me dijo que volviera el lunes.'],
['Plaza de Colón', 'Conceding and contrasting', `aunque|although|↔️|Aunque llueve, salgo.
a pesar de|despite|💪|A pesar del frío.
por mucho que|however much|🔁|Por mucho que insistas.
en cambio|on the other hand|⚖️|Yo, en cambio, prefiero el té.
no obstante|nevertheless|🧱|No obstante, hay dudas.
la bandera|flag|🚩|La bandera es enorme.
el descubrimiento|discovery|🔭|Un gran descubrimiento.
la travesía|crossing, voyage|⛵|Una larga travesía.
el riesgo|risk|🎲|Asumió el riesgo.
el desafío|challenge|🧗|Es un desafío.`,
['Aunque: fact or not', 'Indicative for a known fact you state. Subjunctive if it is unknown or does not matter.', [['fact', 'Aunque hace frío, salgo.'], ['maybe / never mind', 'Aunque haga frío, saldré.'], ['imagined', 'Aunque hiciera frío, saldría.']], [['Aunque [llueva] mañana, iremos.', 'Even if it rains tomorrow, we will go.', 'llovió,lloverá,lloviendo'], ['A pesar de [estar] cansado, siguió.', 'Despite being tired, he carried on.', 'está,estaba,esté'], ['Por mucho que [insistas], no iré.', 'However much you insist, I will not go.', 'insistirás,insistes mañana,insistirías']]], 'Aunque te parezca difícil, ya has llegado hasta aquí.'],
['Chamberí', 'Regrets', `arrepentirse|to regret|😞|Me arrepiento de aquello.
equivocarse|to be wrong|❌|Me equivoqué.
la oportunidad|chance|🚪|Perdí una oportunidad.
la decisión|decision|🔀|Fue una mala decisión.
aprovechar|to make the most of|🌞|Aprovecha el día.
la disculpa|apology|🙏|Te pido disculpas.
el consejo|advice|🧓|No seguí tu consejo.
desaprovechar|to waste|🕳️|Desaprovechó el tiempo.
el fantasma|ghost|👻|Hay una estación fantasma.
el refugio|shelter|🛖|Sirvió de refugio.`,
['Looking back', 'Hubiera + participle for a past that did not happen.', [['regret', 'Ojalá hubiera ido.'], ['condition', 'Si lo hubiera sabido, …'], ['result', '… habría ido.'], ['reproach', 'Deberías haber llamado.']], [['Si me [hubieras] avisado, habría venido.', 'If you had told me, I would have come.', 'habrías,habías,hayas'], ['Ojalá no [hubiera] dicho eso.', 'I wish I had not said that.', 'ha,había,habría'], ['Deberías [haber] estudiado más.', 'You should have studied more.', 'a ver,has,habiendo']]], 'Si hubieras venido antes, habrías visto la estación antigua.'],
['Glorieta de Bilbao', 'Becoming', `ponerse|to become (mood)|😡|Se puso nervioso.
volverse|to turn into (lasting)|🔄|Se ha vuelto desconfiado.
hacerse|to become (by effort)|🧑‍⚖️|Se hizo abogada.
quedarse|to end up (result)|😶|Me quedé sin palabras.
llegar a ser|to end up being|🏔️|Llegó a ser ministro.
convertirse en|to turn into|🦋|Se convirtió en un éxito.
la tertulia|talk circle|☕|Una tertulia de café.
el ambiente|atmosphere|🎶|Hay buen ambiente.
tardar|to take time|🐢|Tardé una hora.
soler|to usually do|🔂|Suelo venir aquí.`,
['Verbs of change', 'Spanish has no single verb for “become”.', [['ponerse + adjective', 'brief: se puso rojo'], ['volverse + adjective', 'lasting: se volvió loco'], ['hacerse + noun', 'chosen: se hizo vegano'], ['quedarse + adjective', 'left so: se quedó sordo']], [['Al verla, se [puso] muy contento.', 'On seeing her, he became very happy.', 'hizo,volvió a,convirtió'], ['Después de años de estudio, se [hizo] médico.', 'After years of study he became a doctor.', 'puso,quedó,volvió a'], ['La noticia me [dejó] helado.', 'The news left me stunned.', 'puso a,hizo de,volvió a']]], 'En los cafés de esta glorieta la gente se ponía a discutir.'],
['Argüelles', 'Two pronouns at once', `prestar|to lend|🤲|¿Me lo prestas?
devolver|to give back|↩️|Se lo devolví.
regalar|to give as a present|🎁|Me la regaló.
entregar|to hand in|📨|Entrégaselo hoy.
enseñar|to show, teach|👩‍🏫|Te lo enseño.
los apuntes|notes|🗒️|¿Me dejas los apuntes?
la matrícula|enrolment|📝|Pagué la matrícula.
la beca|grant|🎓|Pidió una beca.
el piso compartido|shared flat|🛋️|Vivo en un piso compartido.
la residencia|hall of residence|🏫|Está en una residencia.`,
['Se lo, me la', 'Indirect before direct. Le and les turn into se before lo, la, los, las.', [['me + lo', 'Me lo das.'], ['le + lo → se lo', 'Se lo doy.'], ['imperative', 'Dámelo.'], ['negative', 'No me lo des.']], [['¿El libro? [Se lo] di a Marta.', 'The book? I gave it to Marta.', 'Le lo,Lo se,Se le'], ['Las llaves, [dámelas].', 'The keys, give them to me.', 'me las da,dalasme,damelos'], ['No [se lo] digas a nadie.', 'Do not tell anyone.', 'lo se,le lo,díselo']]], '¿Los apuntes? Te los dejo, pero devuélvemelos.']] },
{ id: 'c1', name: 'C1', title: 'Nuance and register', landmark: 'Puerta de Europa', stops: [
['Moncloa', 'Nominal style', `el planteamiento|approach|🧭|Un planteamiento novedoso.
el auge|boom, rise|🚀|El auge del turismo.
el declive|decline|🥀|El declive de la industria.
la puesta en marcha|launch|🔛|La puesta en marcha del plan.
el ámbito|field, sphere|🗂️|En el ámbito académico.
la índole|kind, nature|🧬|Problemas de diversa índole.
acarrear|to entail|🛒|Acarrea consecuencias.
suscitar|to provoke, arouse|🔥|Suscitó polémica.
paliar|to alleviate|🩹|Medidas para paliar el daño.
vigente|in force|📜|La norma vigente.`,
['Nominalisation', 'Formal Spanish turns verbs and adjectives into nouns.', [['subieron los precios', 'la subida de los precios'], ['se aprobó la ley', 'la aprobación de la ley'], ['es escaso', 'la escasez'], ['cerrar', 'el cierre']], [['La [aprobación] de la ley suscitó debate.', 'The passing of the law provoked debate.', 'aprobada,aprobando,aprobado de'], ['El [cierre] de la fábrica acarreó despidos.', 'The closure of the factory led to layoffs.', 'cerrando,cerrado de,cerrar de'], ['Preocupa la [escasez] de agua.', 'The shortage of water is worrying.', 'escasa,escaseando,escaso']]], 'La puesta en marcha del intercambiador supuso un gran avance.'],
['Ciudad Universitaria', 'Academic connectors', `cabe destacar|it is worth noting|📌|Cabe destacar este dato.
en lo que respecta a|as regards|🔎|En lo que respecta al coste.
por consiguiente|consequently|➡️|Por consiguiente, se rechaza.
de ahí que|hence|🪜|De ahí que dudemos.
si bien|while, although|⚖️|Si bien es cierto.
en aras de|for the sake of|🕊️|En aras de la claridad.
a raíz de|as a result of|🌱|A raíz de la crisis.
la tesis|thesis|📚|Defendió su tesis.
el hallazgo|finding|💎|Un hallazgo relevante.
poner en duda|to question|❔|Ponen en duda el método.`,
['Connectors that govern mood', 'Some linkers fix the mood of what follows.', [['de ahí que + subjunctive', 'De ahí que sea útil.'], ['si bien + indicative', 'Si bien es cierto, …'], ['puesto que + indicative', 'Puesto que existe, …'], ['sin que + subjunctive', 'Sin que nadie lo note.']], [['No había datos; de ahí que [dudáramos].', 'There was no data; hence our doubts.', 'dudamos,dudaríamos,dudábamos'], ['Si bien el plan [es] ambicioso, resulta viable.', 'While the plan is ambitious, it is viable.', 'sea,fuera,siendo'], ['Salió sin que nadie lo [viera].', 'He left without anyone seeing him.', 'vio,veía,vería']]], 'Cabe destacar que has mejorado muchísimo.'],
['Cuatro Caminos', 'Idioms', `estar en las nubes|to daydream|☁️|Hoy estás en las nubes.
tomar el pelo|to pull someone’s leg|💇|¿Me tomas el pelo?
meter la pata|to put your foot in it|🐾|Metí la pata.
costar un ojo de la cara|to cost a fortune|👁️|Me costó un ojo de la cara.
ser pan comido|to be a piece of cake|🍞|El examen fue pan comido.
dar en el clavo|to hit the nail on the head|🔨|Diste en el clavo.
no tener pelos en la lengua|to speak bluntly|👅|No tiene pelos en la lengua.
estar hecho polvo|to be shattered|🫠|Estoy hecho polvo.
ponerse las pilas|to get your act together|🔋|Tengo que ponerme las pilas.
irse por las ramas|to beat about the bush|🌿|No te vayas por las ramas.`,
['Idioms in their sentence', 'Idioms conjugate like normal verbs, but their words stay fixed.', [['meter la pata', 'metí la pata'], ['tomar el pelo', 'me están tomando el pelo'], ['dar en el clavo', 'has dado en el clavo']], [['Perdona, he metido la [pata].', 'Sorry, I have put my foot in it.', 'mano,pierna,cabeza'], ['No me tomes el [pelo].', 'Do not pull my leg.', 'dedo,brazo,pie'], ['Ve al grano y no te vayas por las [ramas].', 'Get to the point and do not ramble.', 'hojas,raíces,flores']]], '¡Ponte las pilas, que ya queda poco camino!'],
['Nuevos Ministerios', 'Hedging and nuance', `al parecer|apparently|👂|Al parecer, dimitirá.
presuntamente|allegedly|🕵️|Presuntamente falsificó datos.
en cierto modo|in a way|🌓|En cierto modo, sí.
hasta cierto punto|up to a point|📏|Es verdad hasta cierto punto.
matizar|to qualify, nuance|🎨|Quisiera matizar eso.
plantear|to raise, propose|🙋|Plantea una duda.
el trámite|formality, procedure|🗃️|Un trámite largo.
el funcionario|civil servant|🧑‍💼|El funcionario me atendió.
la normativa|regulations|📕|Según la normativa.
el plazo|deadline, period|⏳|El plazo vence hoy.|Plazo is the span you are given.`,
['Conjecture with tenses', 'The future and conditional can express a guess.', [['now', 'Serán las tres.'], ['past', 'Serían las tres.'], ['perfect', 'Habrá salido.'], ['press', 'El ministro estaría implicado.']], [['No contesta: [estará] reunido.', 'He is not answering: he is probably in a meeting.', 'estuviera,esté,estando'], ['Cuando llegó [serían] las dos.', 'It must have been two when she arrived.', 'serán,sean,son'], ['No está su abrigo: ya se [habrá] ido.', 'Her coat is gone: she must have left.', 'ha de,haya,hubo']]], 'Serán unos diez minutos hasta el estadio, diría yo.'],
['Santiago Bernabéu', 'Colloquial speech', `mola|it is cool|😎|Este sitio mola.
flipar|to be amazed|🤯|Vas a flipar.
el follón|mess, racket|🌀|Se montó un follón.
currar|to work (slang)|🛠️|Mañana me toca currar.
la pasta|money (slang), pasta|💵|No tengo pasta.
quedarse de piedra|to be stunned|🗿|Me quedé de piedra.
el hincha|football fan|📣|Los hinchas cantan.
el partido|match|⚽|Fue un partidazo.
remontar|to come back from behind|📈|Lograron remontar.
empatar|to draw|🤝|Empataron a dos.`,
['Register: the same idea twice', 'Choose the words to fit who is listening.', [['mola mucho', 'me resulta muy atractivo'], ['currar', 'trabajar'], ['un follón', 'un problema considerable'], ['o sea', 'es decir']], [['Formal: “Le agradecería que me [enviara] el informe.”', 'I would be grateful if you sent me the report.', 'envíes,envías,mandas'], ['Colloquial: “¡Qué bien, este sitio [mola]!”', 'Great, this place is cool!', 'molesta,muele,moja'], ['Formal: “Quisiera [solicitar] información.”', 'I would like to request information.', 'pillar,soltar,solicitando']]], '¡Menudo partidazo! Me quedé de piedra con la remontada.'],
['Chamartín', 'Spoken discourse markers', `o sea|I mean|🔁|O sea, que no vienes.
es decir|that is to say|📝|Es decir, se cancela.
por cierto|by the way|☝️|Por cierto, ¿y Juan?
en fin|anyway|🤷|En fin, qué le vamos a hacer.
a ver|let us see|👀|A ver, explícame.
vamos|well, in short|🚶|Es caro, vamos.
encima|on top of that|➕|Y encima llegó tarde.
de todos modos|in any case|🔄|De todos modos, iré.
total, que|so, long story short|🧶|Total, que lo perdí.
¡venga ya!|come off it!|🙄|¡Venga ya! No me lo creo.`,
['Markers organise talk', 'They reformulate, change topic or close a story.', [['reformulate', 'o sea, es decir'], ['new topic', 'por cierto, a propósito'], ['close', 'total, en fin'], ['add weight', 'encima, es más']], [['[Por cierto], ¿has llamado a tu madre?', 'By the way, have you called your mother?', 'Es decir,Total,O sea'], ['Perdí el tren, la cartera… [total], un desastre.', 'I missed the train, lost my wallet… a disaster, in short.', 'por cierto,a ver,en cambio de'], ['Llegó tarde y, [encima], sin avisar.', 'He arrived late and, on top of that, without warning.', 'o sea,a ver,es decir']]], 'A ver, por cierto, ¿sabes que casi has llegado?'],
['Plaza de Castilla', 'Emphasis', `resaltar|to highlight|🖍️|Resalta su altura.
el rascacielos|skyscraper|🏙️|Dos rascacielos inclinados.
inclinado|leaning|📐|Las torres están inclinadas.
la envergadura|scale, wingspan|🦅|Un proyecto de gran envergadura.
imponente|imposing|🗼|Una vista imponente.
vanguardista|avant-garde|🛸|Un diseño vanguardista.
el hito|milestone, landmark|🪨|Marcó un hito.
emblemático|emblematic|🏵️|Un edificio emblemático.
erigir|to erect|🏗️|Se erigieron en los noventa.
desafiar|to defy|🧗|Parecen desafiar la gravedad.`,
['Lo and cleft sentences', 'Move the important part to the front.', [['lo + adjective', 'lo bueno es que…'], ['lo … que', 'No sabes lo altas que son.'], ['fue … quien', 'Fue ella quien lo dijo.'], ['lo que … es', 'Lo que me gusta es la vista.']], [['No te imaginas lo [altas] que son las torres.', 'You cannot imagine how tall the towers are.', 'alto,alta,altos'], ['Fue en Madrid [donde] nos conocimos.', 'It was in Madrid that we met.', 'que en,quien,cuando que'], ['Lo que más me impresiona [es] la inclinación.', 'What impresses me most is the lean.', 'está,hay,son de']]], 'Lo increíble es lo lejos que has llegado.'],
['Cuatro Torres', 'Formal writing', `estimado|dear (formal)|✉️|Estimada señora Ruiz:
adjuntar|to attach|📎|Adjunto mi currículum.
a la mayor brevedad|as soon as possible|⚡|Respondan a la mayor brevedad.
quedar a la espera|to await|⏳|Quedo a la espera.
atentamente|yours faithfully|🖋️|Atentamente, L. Gil.
el remitente|sender|📤|No figura el remitente.
subsanar|to remedy|🩹|Rogamos subsanen el error.
el destinatario|addressee|📥|El destinatario no está.
en calidad de|in one’s capacity as|🎖️|En calidad de director.
sin más|with nothing further|🏁|Sin más, reciban un saludo.`,
['The formal letter', 'Usted, subjunctive requests and set phrases.', [['opening', 'Estimados señores:'], ['purpose', 'Me dirijo a ustedes para…'], ['request', 'Les ruego que me envíen…'], ['close', 'Quedo a la espera. Atentamente,']], [['Me dirijo a usted [con el fin de] solicitar una beca.', 'I am writing to you to request a grant.', 'por culpa de,a raíz que,en vez de'], ['Le ruego que me [confirme] la fecha.', 'I ask you to confirm the date.', 'confirma,confirmará,confirmar'], ['Quedo a la [espera] de su respuesta.', 'I await your reply.', 'esperanza,esperando,espero']]], 'Enhorabuena: has llegado a lo más alto del camino.']] }
];
