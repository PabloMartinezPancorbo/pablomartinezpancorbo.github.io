// One full mock exam per level, written for this course and laid out in four papers like the DELE.
// Question lines are "question|right answer|wrong|wrong|why"; the options are shuffled when shown.
// In a recording, "A:" and "B:" are the two voices.
const RAW = {
a1: { min: [45, 20, 25, 10],
read: [
['Correo de Marta', `Hola, Elena:
¿Qué tal? Yo estoy muy bien en Madrid. Vivo en un piso con dos chicas: Julia, que es italiana, y Sofía, que es de Sevilla. El piso es pequeño, pero tiene mucha luz. Por la mañana estudio español en una academia y por la tarde trabajo en una cafetería. Los domingos no trabajo: paseo por el Retiro y como con mis amigas.
¿Vienes a verme en mayo? Hace buen tiempo y no hace mucho calor.
Un beso,
Marta`, `¿Con quién vive Marta?|Con dos compañeras|Con su familia|Con Elena|Vive en un piso con dos chicas.
¿De dónde es Sofía?|De España|De Italia|De Francia|Es de Sevilla, una ciudad española.
¿Cómo es el piso?|Pequeño y con luz|Grande y con luz|Pequeño y oscuro|«Es pequeño, pero tiene mucha luz».
¿Qué hace Marta por la tarde?|Trabaja|Estudia|Pasea|Por la tarde trabaja en una cafetería.
¿Qué quiere Marta?|Una visita de Elena|Un trabajo nuevo|Ir a Sevilla en mayo|Pregunta: «¿Vienes a verme en mayo?».`],
['Carteles', `1. PISCINA MUNICIPAL. Abierta de 10:00 a 20:00. Lunes cerrado. Niños menores de 4 años, gratis.
2. RESTAURANTE EL PATIO. Menú del día: 12 €. Primer plato, segundo plato, postre y pan. Bebida no incluida.
3. SE BUSCA GATO. Es negro, con las patas blancas. Se llama Tomás. Teléfono: 600 123 456.
4. ZAPATERÍA LUNA. Esta semana, dos pares por el precio de uno.`, `¿Qué día no abre la piscina?|El lunes|El domingo|El sábado|«Lunes cerrado».
¿Quién no paga en la piscina?|Un niño de tres años|Un niño de cinco años|Un estudiante|Es gratis para menores de cuatro años.
¿Qué se paga aparte en El Patio?|El agua|El pan|El postre|«Bebida no incluida».
¿Cómo es Tomás?|Negro y blanco|Todo negro|Todo blanco|Es negro con las patas blancas.
¿Qué oferta hay en la zapatería?|Compras un par y te dan otro|Todo cuesta la mitad|Los zapatos de niño son gratis|Dos pares por el precio de uno.`],
['El día de Pablo', `Pablo es enfermero y trabaja en un hospital. Se levanta a las seis, se ducha y desayuna un café con tostadas. Va al trabajo en metro porque no tiene coche. Empieza a las ocho y termina a las tres. Come en casa con su mujer, Ana. Después lleva a su hija a clase de natación. Por la noche, Ana prepara la cena y Pablo lava los platos. Se acuesta temprano, a las diez y media.`, `¿Dónde trabaja Pablo?|En un hospital|En una escuela|En una piscina|Es enfermero en un hospital.
¿Qué desayuna?|Café y pan|Café y fruta|Té con tostadas|Un café con tostadas, que son de pan.
¿Cómo va al trabajo?|En metro|En coche|A pie|Va en metro porque no tiene coche.
¿Quién va a natación?|Su hija|Su mujer|Pablo|Lleva a su hija a clase de natación.
¿Qué hace Pablo después de cenar?|Lava los platos|Prepara la cena|Va al hospital|Ana cocina y él lava los platos.`],
['Gramática y vocabulario', '', `Mis padres ___ en Valencia.|viven|vive|vivimos|Ellos + viven.
Ella ___ médica.|es|está|hay|Profesión con ser.
El banco ___ al lado del parque.|está|es|hay|Lugar de algo conocido: estar.
¿___ una farmacia por aquí?|Hay|Está|Es|Para preguntar si existe: hay.
A mí me ___ los gatos.|gustan|gusta|gusto|Los gatos es plural.
Mi hermano ___ quince años.|tiene|es|está|La edad va con tener.
Yo ___ a las siete.|me levanto|levanto|se levanta|Levantarse con yo: me levanto.
Quiero ___ camisa blanca.|esta|este|estos|Camisa es femenino singular.
Son las tres y ___.|media|medio|mitad|La hora: y media.
El hermano de mi madre es mi ___.|tío|primo|abuelo|El hermano de la madre es el tío.`]],
listen: [
[`A: Buenos días. ¿Qué desea?
B: Un café con leche y un zumo de naranja, por favor.`, `¿Qué pide el cliente?|Dos bebidas|Un bocadillo|Dos cafés|Un café con leche y un zumo.`],
[`A: Atención, por favor. El tren para Toledo sale a las once y cuarto de la vía cuatro.`, `¿A qué hora sale el tren?|A las 11:15|A las 11:45|A las 4:11|Once y cuarto.`],
[`A: Perdona, ¿cuánto cuesta esta falda?
B: Veinticinco euros. La azul cuesta treinta.`, `¿Cuánto cuesta la falda azul?|30 €|25 €|35 €|La azul cuesta treinta.`],
[`A: Hola, soy Luis. No puedo ir al cine hoy porque estoy enfermo. ¿Vamos el sábado?`, `¿Por qué no va Luis al cine?|Está enfermo|Tiene trabajo|No le gusta|Dice «estoy enfermo».`],
[`A: ¿Dónde está el museo?
B: Sigue todo recto y gira en la segunda calle a la izquierda.`, `¿Cómo se va al museo?|Recto y a la izquierda|Recto y a la derecha|La primera a la izquierda|Todo recto y la segunda a la izquierda.`],
[`A: ¿Tienes hermanos?
B: Sí, un hermano y dos hermanas. Yo soy la pequeña.`, `¿Cuántos hermanos tiene en total?|Tres|Dos|Cuatro|Un hermano y dos hermanas.`],
[`A: Academia Sol, buenos días.
B: Hola, quiero estudiar español. ¿Qué horarios hay?
A: Hay clases por la mañana, de nueve a once, y por la tarde, de seis a ocho.
B: Trabajo por la mañana. Prefiero la tarde.
A: Muy bien. Las clases son los martes y los jueves. Cuesta ochenta euros al mes.
B: Perfecto. ¿Cuándo empieza el curso?
A: El tres de octubre. ¿Cómo se llama?
B: Peter Brown.`, `¿Qué clase elige Peter?|La de la tarde|La de la mañana|La del sábado|Trabaja por la mañana.
¿Qué días hay clase?|Martes y jueves|Lunes y miércoles|Martes y viernes|«Los martes y los jueves».
¿Cuánto cuesta un mes?|80 €|18 €|60 €|Ochenta euros al mes.
¿Cuándo empieza el curso?|El 3 de octubre|El 13 de octubre|El 3 de noviembre|El tres de octubre.`],
[`A: ¿Qué hacemos el domingo, Carmen?
B: Si hace sol, podemos ir a la playa.
A: No me gusta la playa. ¿Y a la montaña?
B: Vale. ¿Vamos en coche?
A: No, mi coche está en el taller. Vamos en autobús.
B: De acuerdo. Yo llevo los bocadillos.
A: Y yo llevo el agua y la fruta. ¿Quedamos a las nueve?
B: Mejor a las diez. El domingo quiero dormir.`, `¿Adónde van el domingo?|A la montaña|A la playa|Al taller|A él no le gusta la playa.
¿Cómo van?|En autobús|En coche|En tren|El coche está en el taller.
¿Qué lleva Carmen?|Los bocadillos|El agua|La fruta|«Yo llevo los bocadillos».
¿A qué hora quedan?|A las diez|A las nueve|A las dos|Carmen prefiere las diez.`],
[`A: Hola, me llamo Andrea y soy argentina, de Buenos Aires. Tengo treinta años y vivo en Barcelona con mi novio. Soy fotógrafa. Trabajo mucho los fines de semana porque hago fotos en bodas. Mi día libre es el lunes. Los lunes voy al mercado y cocino. Mi plato favorito es la paella, pero no como carne. También me gusta nadar. En verano voy a Argentina a ver a mis padres.`, `¿Cuántos años tiene Andrea?|30|13|33|«Tengo treinta años».
¿Con quién vive?|Con su novio|Con sus padres|Sola|Vive en Barcelona con su novio.
¿Cuál es su trabajo?|Hace fotos|Es cocinera|Vende en un mercado|Es fotógrafa.
¿Qué día no trabaja?|El lunes|El sábado|El domingo|Su día libre es el lunes.
¿Qué no come?|Carne|Arroz|Pescado|«No como carne».
¿Adónde va en verano?|A ver a su familia|A nadar a Barcelona|A una boda|Va a Argentina a ver a sus padres.`]],
write: [
['Completa una ficha para un gimnasio: nombre, apellido, edad, nacionalidad, dirección, teléfono y deporte favorito.', '15–25 palabras', 'Nombre: Anna. Apellido: Schmidt. Edad: 28 años. Nacionalidad: alemana. Dirección: calle Mayor, 12, Madrid. Teléfono: 600 111 222. Deporte favorito: la natación.', ['Están los siete datos', 'La nacionalidad concuerda (alemán, alemana)', 'Los números y los nombres están claros', 'Se entiende todo']],
['Escribe un mensaje a un amigo. Invítalo a cenar en tu casa: di el día, la hora, la dirección y qué vais a comer.', '30–40 palabras', 'Hola, Marcos: El viernes hago una cena en mi casa. ¿Quieres venir? Es a las nueve, en la calle Luna, 5. Vamos a comer tortilla y ensalada. También viene Laura. ¡Hasta el viernes! Ana', ['Hay saludo y despedida', 'Están el día, la hora y la dirección', 'Digo qué vamos a comer', 'Los verbos van con la persona correcta']]],
speak: [
['Preséntate durante un minuto: nombre, edad, país, ciudad, familia, trabajo o estudios y qué te gusta.', 'Me llamo Tom, tengo treinta años y soy inglés. Vivo en Madrid con mi mujer. Trabajo en una oficina. Me gusta mucho el fútbol y también me gusta cocinar.', ['Hablo casi un minuto', 'Doy al menos cinco datos', 'Uso ser, tener y gustar bien', 'Se me entiende']],
['Describe tu casa o tu ciudad: cómo es, qué hay y qué te gusta más.', 'Vivo en un piso pequeño en el centro. Hay dos habitaciones, una cocina y un baño. Está cerca del metro. Me gusta el salón porque tiene mucha luz.', ['Uso hay, es y está bien', 'Digo tres cosas o más', 'Explico qué me gusta', 'Hablo sin leer']],
['Estás en un restaurante. Saluda, pide la comida y la bebida, y pide la cuenta.', 'Buenas tardes. Una mesa para dos, por favor. De primero, una ensalada; de segundo, pescado. Para beber, agua. ¿Me trae la cuenta, por favor?', ['Saludo y soy educado', 'Pido comida y bebida', 'Pido la cuenta', 'Se me entiende']]] },

a2: { min: [50, 25, 45, 12],
read: [
['Un viaje a Granada', `El fin de semana pasado fui a Granada con mi hermana. Salimos de Madrid el viernes por la tarde en autobús y llegamos casi a medianoche. El sábado visitamos la Alhambra. Yo compré las entradas por internet hace dos meses, porque siempre se acaban. Fue impresionante, aunque hacía mucho frío.
Por la tarde queríamos ver una exposición, pero estaba cerrada, así que paseamos por el Albaicín y cenamos tapas. ¡En Granada muchos bares te ponen una tapa gratis con la bebida! El domingo mi hermana se despertó con dolor de garganta y no salimos hasta la hora de comer. Volvimos en tren, que es más caro, pero mucho más rápido.`, `¿Cómo fueron a Granada?|En autobús|En tren|En coche|Fueron en autobús y volvieron en tren.
¿Por qué compró las entradas antes?|Porque se terminan|Porque son más baratas|Porque estaba cerrado|«Siempre se acaban».
¿Qué hicieron el sábado por la tarde?|Pasear y cenar|Ver una exposición|Visitar la Alhambra|La exposición estaba cerrada.
¿Qué pasó el domingo?|Su hermana estaba mal|Perdieron el tren|Hizo mucho calor|Tenía dolor de garganta.
¿Qué dice del tren?|Tarda menos que el autobús|Cuesta menos que el autobús|Es más incómodo|Más caro, pero más rápido.`],
['Normas de la biblioteca', `BIBLIOTECA DEL BARRIO
Para hacerse el carné hay que traer un documento de identidad y rellenar un formulario. Es gratuito.
Puedes llevarte hasta seis libros y dos películas. Los libros se devuelven en veintiún días; las películas, en siete. Si necesitas más tiempo, puedes renovar los libros una vez por internet, pero no si otra persona los ha pedido.
Está prohibido comer en las salas. Se puede beber agua en botella cerrada. Los móviles deben estar en silencio.
En agosto abrimos solo por las mañanas.`, `¿Qué se necesita para el carné?|Un documento|Una foto|Pagar una cuota|Un documento de identidad y un formulario.
¿Cuánto tiempo puedes tener una película?|Una semana|Tres semanas|Un mes|Siete días.
¿Cuándo no se puede renovar un libro?|Si otro lector lo quiere|Si es agosto|Si tienes seis libros|Si otra persona lo ha pedido.
¿Qué está permitido en las salas?|Beber agua|Comer fruta|Hablar por el móvil|Agua en botella cerrada.
¿Qué cambia en agosto?|El horario|El número de libros|El precio|Solo abren por las mañanas.`],
['La infancia de Rosa', `Cuando era pequeña, vivía en un pueblo de Asturias con mis padres y mis abuelos. No teníamos televisión, pero nunca me aburría. Por las tardes jugaba en la calle con mis primos, y en verano nos bañábamos en el río. Mi abuelo tenía vacas y yo lo ayudaba antes de ir al colegio. No me gustaba nada levantarme a las seis.
A los doce años nos mudamos a Oviedo porque mi padre encontró trabajo allí. Al principio lloraba todos los días: echaba de menos a mis primos. Después conocí a Lucía, que hoy sigue siendo mi mejor amiga. Ahora vivo en la ciudad, pero cada verano vuelvo al pueblo.`, `¿Cómo era la vida de Rosa en el pueblo?|Divertida|Aburrida|Solitaria|«Nunca me aburría».
¿Qué hacía antes del colegio?|Ayudaba a su abuelo|Jugaba con sus primos|Se bañaba en el río|Lo ayudaba con las vacas.
¿Por qué se fueron a Oviedo?|Por el trabajo del padre|Por el colegio de Rosa|Por la salud del abuelo|Su padre encontró trabajo.
¿Cómo se sintió al llegar?|Triste|Contenta|Enfadada con Lucía|Lloraba todos los días.
¿Qué hace ahora en verano?|Regresa al pueblo|Trabaja en Oviedo|Visita a Lucía|«Cada verano vuelvo al pueblo».`],
['Gramática y vocabulario', '', `Ayer ___ con mi jefe.|hablé|he hablado|hablaba|Ayer es un tiempo terminado: indefinido.
Este año ___ mucho.|hemos viajado|viajábamos|viajaremos ayer|Este año no ha terminado: perfecto.
De niño, siempre ___ al parque.|iba|fui|he ido|Costumbre en el pasado: imperfecto.
¿La cuenta? Ya ___ he pagado.|la|lo|le|La cuenta: la.
Madrid es ___ grande que Toledo.|más|tan|mejor|Más … que.
Ahora mismo estoy ___.|cocinando|cocinar|cocinado|Estar + gerundio.
Si estás cansado, ___ un poco.|descansa|descansas|descansar|Consejo a tú: imperativo.
Mañana ___ a ver a mis tíos.|voy|fui|iba|Plan: ir a + infinitivo.
Me ___ la cabeza.|duele|duelen|duelo|La cabeza es singular.
Este sofá es tan cómodo ___ el otro.|como|que|de|Tan … como.`]],
listen: [
[`A: ¿Has terminado el informe?
B: Todavía no. Lo termino esta tarde.`, `¿Qué pasa con el informe?|No está acabado|Lo ha perdido|Ya lo ha enviado|«Todavía no».`],
[`A: Hola, llamo de la clínica dental. Su cita del martes a las cinco pasa al miércoles a la misma hora.`, `¿Cuándo es la nueva cita?|El miércoles a las 5|El martes a las 5|El miércoles a las 6|Cambia el día, no la hora.`],
[`A: ¿Qué tal la película?
B: Los actores eran buenos, pero me dormí a la mitad.`, `¿Qué piensa de la película?|Fue aburrida|Fue divertida|Los actores eran malos|Se durmió a la mitad.`],
[`A: Oferta de hoy en frutería: tres kilos de naranjas por dos euros. Solo hasta las dos.`, `¿Hasta qué hora hay oferta?|Hasta las 2|Hasta las 3|Todo el día|«Solo hasta las dos».`],
[`A: ¿Vas a venir a la fiesta?
B: Me gustaría, pero tengo que cuidar a mi sobrino.`, `¿Qué va a hacer la mujer?|Cuidar a un niño|Ir a la fiesta|Llevar a su sobrino a la fiesta|Tiene que cuidar a su sobrino.`],
[`A: Está lloviendo. ¿Llevas paraguas?
B: No, lo he dejado en la oficina.`, `¿Dónde está el paraguas?|En el trabajo|En casa|En el autobús|En la oficina.`],
[`A: Buenas, llamo por el piso de la calle Olmo. ¿Sigue libre?
B: Sí. Tiene dos habitaciones y está en un tercero sin ascensor.
A: Vaya. ¿Y tiene calefacción?
B: Sí, y está incluida en el precio. La luz se paga aparte.
A: ¿Cuánto es al mes?
B: Ochocientos cincuenta. Es más barato que otros de la zona porque el baño es antiguo.
A: ¿Puedo verlo mañana?
B: Mañana no puedo. ¿El jueves a las siete?
A: Perfecto.`, `¿Qué problema tiene el edificio?|No tiene ascensor|No tiene calefacción|Es ruidoso|Es un tercero sin ascensor.
¿Qué se paga aparte?|La luz|La calefacción|El agua|La calefacción está incluida.
¿Por qué es más barato?|Por el baño|Por la zona|Por el tamaño|El baño es antiguo.
¿Cuándo van a verlo?|El jueves|Mañana|El martes|Quedan el jueves a las siete.`],
[`A: ¿Qué te pasa, Diego? Tienes mala cara.
B: Me caí de la bici el lunes y me duele el brazo.
A: ¿Has ido al médico?
B: Fui ayer. No está roto, pero tengo que descansar dos semanas.
A: Entonces no puedes jugar el partido del sábado.
B: No. Pero voy a ir a veros.
A: ¿Necesitas algo?
B: ¿Me puedes llevar a casa? No puedo conducir.
A: Claro. Termino a las seis.`, `¿Qué le pasó a Diego?|Tuvo una caída|Se rompió un brazo|Tuvo un accidente de coche|Se cayó de la bici.
¿Qué le dijo el médico?|Que descanse|Que haga deporte|Que se opere|Dos semanas de descanso.
¿Qué hará el sábado?|Ver el partido|Jugar el partido|Quedarse en casa|«Voy a ir a veros».
¿Qué le pide a su amiga?|Que lo lleve a casa|Que le compre algo|Que lo acompañe al médico|No puede conducir.`],
[`A: Bienvenidos al Museo del Chocolate. La visita dura una hora. Primero vamos a ver cómo se hacía el chocolate hace trescientos años. Después entraremos en la cocina, donde nuestro cocinero preparará bombones. Allí no se pueden hacer fotos, pero en las otras salas sí. Al final podrán probar cuatro chocolates diferentes. Si alguien es alérgico a los frutos secos, por favor, dígamelo ahora. La tienda está en la entrada y hoy tiene un diez por ciento de descuento para los visitantes. Los baños están en el primer piso.`, `¿Cuánto dura la visita?|Una hora|Media hora|Dos horas|«La visita dura una hora».
¿Qué ven primero?|La historia del chocolate|La cocina|La tienda|Cómo se hacía hace trescientos años.
¿Dónde están prohibidas las fotos?|En la cocina|En todas las salas|En la tienda|«Allí no se pueden hacer fotos».
¿Qué pueden hacer al final?|Probar chocolates|Preparar bombones|Hablar con el cocinero|Prueban cuatro chocolates.
¿Quién debe avisar al guía?|Quien tenga alergia|Quien quiera hacer fotos|Quien quiera comprar|Alergia a los frutos secos.
¿Qué hay hoy en la tienda?|Un descuento|Bombones gratis|Un cocinero|Un diez por ciento.`]],
write: [
['Has recibido un correo de una amiga que quiere visitar tu ciudad. Contéstale: dile cuál es la mejor época, qué puede ver y dónde puede dormir.', '60–70 palabras', 'Hola, Clara: ¡Qué alegría! La mejor época para venir es la primavera, porque hace sol y no hay tantos turistas. Tienes que ver la catedral y el mercado, que es muy bonito. También podemos ir a la playa en tren. Puedes dormir en mi casa: tengo una habitación libre. ¿Cuántos días vas a quedarte? Escríbeme pronto. Un abrazo, Nuria', ['Respondo a las tres preguntas', 'Hay saludo y despedida', 'Uso porque, también o pero', 'Los verbos están en el tiempo correcto']],
['Escribe sobre tus últimas vacaciones: adónde fuiste, con quién, qué hiciste, cómo era el lugar y qué te gustó más.', '70–80 palabras', 'El verano pasado fui a Cádiz con mi familia. Alquilamos un piso cerca de la playa. Por las mañanas nos bañábamos y por las tardes paseábamos por el centro. La ciudad era muy bonita y la gente era simpática. Un día fuimos a un pueblo blanco y comimos pescado. Lo que más me gustó fue ver la puesta de sol. Quiero volver el año que viene con mis amigos.', ['Uso el indefinido para lo que pasó', 'Uso el imperfecto para describir', 'Respondo a los cinco puntos', 'Las ideas están ordenadas']]],
speak: [
['Habla dos minutos sobre tu rutina y sobre algo diferente que hiciste la semana pasada.', 'Normalmente me levanto a las siete y voy al trabajo en metro. Pero la semana pasada tuve dos días libres y fui a la sierra. Hacía frío, pero lo pasé muy bien.', ['Hablo casi dos minutos', 'Uso presente y pasado', 'Uno las ideas', 'Se me entiende bien']],
['Imagina una foto: una familia come en un parque. Describe a las personas, el lugar, el tiempo y qué están haciendo.', 'Hay cuatro personas: los padres y dos niños. Están sentados en la hierba. Hace sol. El padre está cortando el pan y los niños están jugando con un perro.', ['Describo personas y lugar', 'Uso estar + gerundio', 'Digo cinco frases o más', 'Busco otra palabra si no sé una']],
['Compraste un jersey y tiene un agujero. Ve a la tienda, explica el problema y pide un cambio o el dinero.', 'Buenos días. Compré este jersey ayer, pero tiene un agujero. Aquí tengo el tique. ¿Me lo puede cambiar por otro? Si no hay de mi talla, prefiero el dinero.', ['Explico el problema', 'Pido una solución', 'Soy educado', 'Uso lo, la o me lo']]] },

b1: { min: [60, 30, 60, 15],
read: [
['Trabajar desde un pueblo', `Hace tres años, Irene Campos dejó su piso de Madrid y se mudó a un pueblo de Soria de noventa habitantes. Es diseñadora y solo necesita un ordenador y una buena conexión. «Mis amigos pensaban que volvería a los dos meses», cuenta riendo.
El primer invierno fue lo más duro. No por el frío, que ya esperaba, sino por el silencio: algunos días no hablaba con nadie. Por eso se apuntó al coro y empezó a ayudar en el bar los sábados. «Cuando me vieron servir cafés, dejé de ser la de Madrid».
Ahora paga un tercio de lo que pagaba de alquiler y tiene un huerto. No todo es ideal: el médico viene solo dos días por semana y para ir al cine hay que conducir una hora. Aun así, no piensa marcharse. Lo que le preocupa es que cierre la escuela, donde quedan cinco niños. «Sin escuela no vendrán familias, y sin familias no habrá pueblo».`, `¿Qué creían los amigos de Irene?|Que regresaría pronto|Que sería feliz allí|Que perdería el trabajo|Pensaban que volvería a los dos meses.
¿Qué fue lo más difícil al principio?|La soledad|El clima|La conexión|«No por el frío, sino por el silencio».
¿Cómo la aceptaron los vecinos?|Al verla trabajar en el bar|Al comprar una casa|Al llevar a sus hijos a la escuela|Dejó de ser «la de Madrid».
¿Qué inconveniente menciona?|La falta de servicios|El precio del alquiler|El trabajo en el huerto|Médico dos días y cine a una hora.
¿Qué teme Irene?|Que el pueblo se quede sin escuela|Que lleguen demasiadas familias|Tener que volver a Madrid|Le preocupa que cierre.`],
['Opiniones sobre un curso de cocina', `MARIO: Me apunté porque quería aprender a hacer pan y salí sabiendo hacer también postres. El profesor explica con paciencia. Eso sí, éramos veinte y a veces había que esperar para usar el horno.
LUCÍA: Esperaba más. Las recetas eran demasiado fáciles para mí, que llevo años cocinando. Si eres principiante, seguro que te encantará.
ANDRÉS: Lo mejor, el ambiente. Sigo quedando con dos compañeros. Ojalá organicen pronto el segundo nivel.
SARA: El curso está bien, pero cuidado con el precio: los ingredientes no están incluidos y nadie nos avisó.`, `¿Quién se queja del número de alumnos?|Mario|Lucía|Sara|Eran veinte y había que esperar.
¿Quién ya sabía cocinar bien?|Lucía|Andrés|Mario|«Llevo años cocinando».
¿Quién hizo amigos?|Andrés|Sara|Lucía|Sigue quedando con dos compañeros.
¿Quién tuvo un gasto inesperado?|Sara|Andrés|Mario|Los ingredientes no estaban incluidos.
¿Qué quiere Andrés?|Otro curso|Que le devuelvan el dinero|Cambiar de profesor|«Ojalá organicen pronto el segundo nivel».`],
['El origen de las tapas', `Nadie sabe con seguridad cómo nacieron las tapas. La explicación más repetida dice que los camareros cubrían los vasos con una loncha de jamón o un trozo de pan para que no entraran moscas ni polvo. De ahí vendría el nombre: la comida «tapaba» el vino. Otra historia, menos probable, cuenta que un rey enfermo tenía que comer poco y a menudo, y que al curarse ordenó que no se sirviera vino sin comida.
Sea cual sea la verdad, hoy la tapa es más una costumbre que un plato. Lo importante no es qué se come, sino cómo: de pie, compartiendo y cambiando de bar. En algunas ciudades, como Granada, todavía se sirve gratis con la bebida; en otras se paga, y puede llegar a ser alta cocina.`, `¿Qué dice el texto del origen de las tapas?|No está claro|Lo decidió un rey|Está bien documentado|«Nadie sabe con seguridad».
Según la primera historia, ¿para qué servía la comida?|Para proteger la bebida|Para vender más vino|Para curar enfermos|Tapaba el vaso.
¿Qué opina el autor de la historia del rey?|Que es poco creíble|Que es la más conocida|Que es la verdadera|«Menos probable».
¿Qué es lo esencial de la tapa hoy?|La forma de comer|El tipo de comida|El precio bajo|«No es qué se come, sino cómo».
¿Qué ocurre en Granada?|No se cobra la tapa|Las tapas son más caras|Ya no se sirven tapas|Se sirve gratis con la bebida.`],
['Gramática y vocabulario', '', `Cuando ___ a casa, te llamaré.|llegue|llego|llegaré|Cuando con futuro lleva subjuntivo.
No creo que ___ razón.|tenga|tiene|tendrá|No creo que + subjuntivo.
Mientras yo cocinaba, él ___ la mesa y se sentó.|puso|ponía|ha puesto|Acción terminada en el relato: indefinido.
Yo en tu lugar ___ con ella.|hablaría|hablaré|hablé|Consejo: condicional.
Este regalo es ___ ti.|para|por|de|Destinatario: para.
Gracias ___ venir.|por|para|de|Causa: gracias por.
Si ___ tiempo, iremos al museo.|tenemos|tengamos|tendremos|Si + presente, nunca presente de subjuntivo.
La chica con ___ trabajo es de Lima.|quien|que quien|cual|Persona con preposición: quien.
Espero que ___ un buen viaje.|tengáis|tenéis|tendréis|Deseo hacia otros: subjuntivo.
He dejado ___ fumar.|de|a|que|Dejar de + infinitivo.`]],
listen: [
[`A: ¿Al final aceptaste el trabajo?
B: Lo pensé mucho, pero me pilla lejísimos de casa.`, `¿Qué hizo el hombre?|Rechazó el trabajo|Aceptó el trabajo|Se mudó cerca|Le pilla muy lejos.`],
[`A: Les recordamos que el concierto de esta noche se aplaza al próximo viernes por la lluvia. Las entradas siguen siendo válidas.`, `¿Qué pasa con el concierto?|Cambia de fecha|Se cancela|Cambia de lugar|Se aplaza al viernes.`],
[`A: Te dije que sacaras la basura.
B: Es que se me olvidó. Ahora mismo bajo.`, `¿Por qué no sacó la basura?|No se acordó|No quiso|No había bolsas|«Se me olvidó».`],
[`A: ¿Sabes si Marta viene en coche?
B: Me dijo que vendría andando, que así hacía ejercicio.`, `¿Cómo piensa venir Marta?|A pie|En coche|En bici|«Vendría andando».`],
[`A: Prefiero que me lo envíen a casa, porque trabajo hasta tarde y no puedo pasar a recogerlo.`, `¿Qué quiere la clienta?|El envío a domicilio|Recogerlo en la tienda|Devolver el paquete|Que se lo envíen a casa.`],
[`A: No me extraña que estés cansado. Llevas un mes sin un día libre.`, `¿Qué piensa la mujer?|Que él trabaja demasiado|Que él duerme mucho|Que él exagera|Lleva un mes sin descansar.`],
[`A: Me han ofrecido una beca para estudiar seis meses en México.
B: ¡Qué bien! ¿Y qué vas a hacer?
A: No lo tengo claro. Mi madre acaba de operarse y no quiero dejarla sola.
B: ¿No puede ayudarla tu hermano?
A: Vive en Bilbao, pero dice que vendría los fines de semana.
B: Pues yo no lo dudaría. ¿Cuándo tienes que contestar?
A: Antes del quince.
B: Habla con ella. Seguro que te dice que vayas.`, `¿Qué le han ofrecido a la mujer?|Una estancia de estudios|Un empleo en México|Un viaje de vacaciones|Una beca de seis meses.
¿Por qué duda?|Por la salud de su madre|Por el dinero|Por el idioma|Su madre acaba de operarse.
¿Qué haría su hermano?|Venir los fines de semana|Mudarse con la madre|Llevarla a Bilbao|Vendría los fines de semana.
¿Qué le aconseja el amigo?|Que acepte|Que espere un año|Que diga que no|«Yo no lo dudaría».`],
[`A: Buenas tardes. Quería poner una reclamación. Mi maleta no ha llegado.
B: Lo siento. ¿De qué vuelo venía?
A: Del de Roma, con escala en Barcelona.
B: Probablemente se haya quedado en Barcelona. ¿Cómo es?
A: Gris, mediana, con una cinta roja.
B: Rellene este impreso. En cuanto aparezca, se la llevaremos al hotel.
A: ¿Y mientras tanto? Mañana tengo una reunión y no tengo ropa.
B: Puede comprar lo necesario. Guarde los recibos y la compañía se lo pagará.`, `¿Cuál es el problema?|Ha perdido su equipaje|Ha perdido el vuelo|Le han roto la maleta|La maleta no ha llegado.
¿Dónde estará la maleta, según el empleado?|En Barcelona|En Roma|En el hotel|Se habrá quedado en la escala.
¿Cómo recuperará la maleta?|Se la llevarán|Tendrá que volver|Tendrá que ir a Barcelona|La llevarán al hotel.
¿Qué debe conservar?|Los recibos|El billete|La cinta roja|Para que la compañía le pague.`],
[`A: Hoy hablamos con Teresa Vidal, que a los sesenta y cinco años ha terminado la carrera de Historia. Teresa cuenta que de joven no pudo estudiar porque tuvo que trabajar en la tienda de su familia. Cuando se jubiló, sus hijos le regalaron la matrícula. Los primeros meses pasó vergüenza: era mayor que los profesores. Pero sus compañeros la ayudaron con el ordenador, y ella les prestaba sus apuntes, que eran los mejores de la clase. Lo más difícil no fueron los exámenes, sino hablar en público. Ahora quiere escribir un libro sobre las mujeres de su barrio. Su consejo es sencillo: no esperes a tener tiempo, porque el tiempo no llega solo.`, `¿Por qué no estudió Teresa de joven?|Tuvo que trabajar|No le interesaba|Suspendió|Trabajó en la tienda familiar.
¿Quién pagó la matrícula?|Sus hijos|Ella misma|La universidad|Se la regalaron sus hijos.
¿Cómo se sintió al empezar?|Incómoda|Segura|Enfadada|Pasó vergüenza.
¿Qué hacía por sus compañeros?|Les dejaba sus apuntes|Les enseñaba informática|Les corregía los exámenes|Les prestaba los apuntes.
¿Qué le costó más?|Hablar en público|Los exámenes|Usar el ordenador|No fueron los exámenes.
¿Qué quiere hacer ahora?|Escribir|Dar clase|Abrir una tienda|Un libro sobre las mujeres del barrio.`]],
write: [
['Un amigo te escribe: ha discutido con su compañero de piso por el ruido y no sabe qué hacer. Contéstale: reacciona, cuenta una experiencia parecida, dale dos consejos y ofrécele ayuda.', '100–120 palabras', 'Hola, Dani: Siento mucho lo que te ha pasado. Vivir con otras personas no es fácil. A mí me ocurrió algo parecido el año pasado: mi compañera ponía música hasta las dos de la mañana y yo no podía dormir. Al final hablé con ella y resultó que no sabía que me molestaba. Yo en tu lugar hablaría con él en un momento tranquilo, sin gritar. También os recomiendo que escribáis unas normas entre los dos, por ejemplo, silencio a partir de las once. Si no funciona, puedes quedarte en mi casa unos días, hasta que encuentres otro piso. Llámame cuando quieras y me cuentas cómo va todo. Un abrazo, Eva', ['Respondo a los cuatro puntos', 'Doy consejos con condicional o subjuntivo', 'Cuento la experiencia con dos pasados', 'El tono es de amigo']],
['Escribe una entrada de blog: «Una persona que ha cambiado mi vida». Di quién es, cómo la conociste, qué hizo por ti y qué te gustaría decirle.', '130–150 palabras', 'La persona que más ha cambiado mi vida es Carmen, mi primera profesora de español. La conocí hace cinco años, cuando llegué a Valencia sin hablar una palabra. Yo era muy tímida y no abría la boca en clase. Un día me pidió que me quedara un momento. Pensé que estaba enfadada, pero me invitó a un café y me dijo que no tuviera miedo de equivocarme. Desde entonces quedábamos todos los jueves. Me presentó a sus amigos, me enseñó la ciudad y me ayudó a preparar mi primera entrevista. Gracias a ella encontré trabajo y, sobre todo, perdí la vergüenza. Ahora vive en otra ciudad y hablamos menos. Me gustaría decirle que cada vez que ayudo a alguien pienso en ella. Ojalá todo el mundo encuentre una Carmen cuando empieza de nuevo.', ['Respondo a los cuatro puntos', 'Uso bien indefinido e imperfecto', 'Hay párrafos y conectores', 'Uso algún deseo: ojalá, me gustaría']]],
speak: [
['Habla dos o tres minutos sobre las ventajas y los inconvenientes de vivir en una ciudad grande. Da tu opinión.', 'En mi opinión, una ciudad grande ofrece más trabajo y más cultura. Sin embargo, todo es más caro y se pierde mucho tiempo en el transporte. No creo que sea el mejor lugar para criar a un niño, aunque depende de la persona.', ['Doy ventajas e inconvenientes', 'Doy mi opinión y la explico', 'Uso conectores: sin embargo, aunque', 'Hablo dos minutos o más']],
['Imagina una foto: dos personas discuten en una estación con maletas. Describe la escena, imagina qué ha pasado y qué pasará después.', 'Parece que están enfadados. Quizá hayan perdido el tren porque uno de ellos llegó tarde. Ella mira el reloj. Supongo que comprarán otro billete.', ['Describo la escena', 'Hago hipótesis con quizá o supongo que', 'Hablo del pasado y del futuro', 'Se me entiende sin esfuerzo']],
['Reservaste una habitación con vistas al mar y te han dado una interior. Habla con recepción, protesta con educación y negocia.', 'Perdone, creo que hay un error. Reservé una habitación con vistas al mar y me han dado una interior. Me gustaría que me la cambiaran. Si no es posible, quisiera un descuento.', ['Explico el problema con claridad', 'Pido con cortesía', 'Propongo una solución', 'Reacciono a la respuesta']]] },

b2: { min: [65, 35, 80, 20],
read: [
['La trampa de la productividad', `Durante años hemos dado por hecho que la tecnología nos regalaría tiempo. Las lavadoras, el correo electrónico y las aplicaciones para organizarse prometían lo mismo: hacer en minutos lo que antes llevaba horas. Y, sin embargo, pocas generaciones se han quejado tanto de no llegar a todo.
La explicación no es técnica, sino social. Cuando una tarea se vuelve más rápida, no la hacemos una vez y descansamos: la hacemos más veces. El correo se escribe en un minuto, de modo que recibimos cien. Lo que ganamos en velocidad lo perdemos en expectativas, porque quien contesta en el acto acostumbra a los demás a que se les conteste en el acto.
No se trata de volver a la carta y al sello. Pero quizá convendría sospechar de cualquier herramienta que prometa ahorrarnos tiempo sin preguntarnos en qué pensamos gastarlo. Si no lo decidimos nosotros, alguien lo hará en nuestro lugar.`, `¿Qué contradicción señala el autor?|Hay más herramientas y menos tiempo|La tecnología es cada vez más lenta|Trabajamos menos que antes|Prometían tiempo y nos quejamos de no tenerlo.
¿Por qué no ganamos tiempo, según el texto?|Porque repetimos más las tareas|Porque no sabemos usar las herramientas|Porque las máquinas fallan|«La hacemos más veces».
¿Qué efecto tiene contestar enseguida?|Crea una obligación para el futuro|Reduce el número de mensajes|Molesta a quien escribe|Acostumbra a los demás.
¿Qué propone el autor?|Decidir para qué queremos el tiempo|Renunciar a la tecnología|Escribir más cartas|Hay que preguntarse en qué gastarlo.
¿Qué tono tiene el texto?|Crítico, pero no radical|Entusiasta|Nostálgico y pesimista|«No se trata de volver a la carta».`],
['Turismo y barrios', `El Ayuntamiento anunció ayer que no concederá nuevas licencias de pisos turísticos en el centro durante los próximos cuatro años. La medida, aprobada con los votos en contra de la oposición, pretende frenar la subida de los alquileres, que se han encarecido un 38 % desde 2019.
Las asociaciones de vecinos la han recibido con satisfacción, si bien consideran que llega tarde. «De nada sirve cerrar la puerta cuando la mitad del barrio ya se ha ido», afirmó su portavoz, que reclama más inspecciones: según sus cálculos, uno de cada tres pisos turísticos carece de licencia.
Los propietarios, por su parte, han anunciado que acudirán a los tribunales. Sostienen que se les culpa de un problema causado por la falta de vivienda pública. Los comerciantes se muestran divididos: a los restaurantes les inquieta perder clientes, mientras que las tiendas tradicionales confían en que vuelvan los de siempre.`, `¿Qué ha decidido el Ayuntamiento?|No dar permisos nuevos|Cerrar los pisos turísticos|Bajar los alquileres por ley|No concederá nuevas licencias.
¿Qué opinan los vecinos de la medida?|Es buena, pero insuficiente|Es injusta|Es innecesaria|Satisfacción, pero llega tarde.
¿Qué piden los vecinos?|Más control|Más licencias|Menos turistas en verano|Reclama más inspecciones.
¿Qué argumentan los propietarios?|Que la causa es otra|Que no les afecta|Que los precios han bajado|Falta de vivienda pública.
¿Qué esperan las tiendas tradicionales?|Recuperar a su clientela|Vender más a turistas|Cerrar durante cuatro años|Confían en que vuelvan los de siempre.`],
['La carta que no envié', `Encontré la carta al vaciar el escritorio de mi padre. Estaba dirigida a su hermano Julián, con el que no se hablaba desde antes de que yo naciera. En casa nadie mencionaba a Julián; si alguien lo hacía por descuido, mi madre cambiaba de tema como quien cierra una ventana porque hay corriente.
La carta tenía fecha de hacía doce años. Mi padre le pedía perdón por algo relacionado con la casa del pueblo, aunque sin entrar en detalles, como si diera por supuesto que el otro sabía de qué hablaba. Lo que más me sorprendió fue la letra: firme, sin una sola tachadura. No era un borrador. La había pasado a limpio, le había puesto el sello y la había guardado.
Estuve a punto de romperla. En lugar de eso, busqué el teléfono de Julián. Cuando descolgó y dije mi nombre, hubo un silencio tan largo que creí que había colgado. «Tienes su misma voz», dijo por fin.`, `¿Qué relación tenían el padre y Julián?|Llevaban años sin hablarse|Se escribían a menudo|Vivían juntos en el pueblo|No se hablaban desde antes de nacer el narrador.
¿Qué hacía la madre si se nombraba a Julián?|Evitaba la conversación|Se enfadaba con su hijo|Contaba lo que pasó|Cambiaba de tema.
¿Cómo sabemos que la carta estaba acabada?|Por la letra limpia y el sello|Por la fecha|Porque lo dice el padre|No era un borrador.
¿Qué hizo el narrador con la carta?|No la destruyó|La rompió|La envió por correo|Estuvo a punto de romperla, pero no lo hizo.
¿Cómo reaccionó Julián?|Emocionado|Indiferente|Furioso|Un largo silencio y «Tienes su misma voz».`],
['Gramática y vocabulario', '', `Si lo ___ antes, te habría avisado.|hubiera sabido|habría sabido|sabía|Condición imposible en el pasado.
Me pidió que le ___ la verdad.|dijera|diga|decía|Pidió (pasado) + imperfecto de subjuntivo.
Aunque ___ rico, no me compraría un yate.|fuera|soy|sería|Hipótesis: subjuntivo.
En esta tienda se ___ libros usados.|venden|vende|vendan|Pasiva refleja: concuerda con libros.
Dijo que ___ al día siguiente.|vendría|vendrá|venga|Futuro contado en pasado: condicional.
Busco a alguien que ___ alemán.|sepa|sabe|sabrá|Persona no conocida: subjuntivo.
Habla como si lo ___ todo.|supiera|sabe|sepa|Como si + imperfecto de subjuntivo.
No es que no quiera, ___ que no puedo.|sino|pero|si no|No es que…, sino que…
Se ha puesto ___ con la noticia.|contentísimo|a contento|en contento|Ponerse + adjetivo.
La reunión se suspendió ___ falta de tiempo.|por|para|a|Causa: por.`]],
listen: [
[`A: ¿Qué te pareció la conferencia?
B: Para lo que costaba, esperaba algo más.`, `¿Qué opina el hombre?|Le decepcionó|Le encantó|Le pareció barata|Esperaba algo más por ese precio.`],
[`A: Si me lo hubieras dicho ayer, te habría guardado un sitio.`, `¿Qué ha pasado?|Ya no hay sitio|Le ha guardado un sitio|Avisó ayer|No avisó a tiempo.`],
[`A: ¿Sigues sin hablarte con Raúl?
B: Qué va, hicimos las paces la semana pasada.`, `¿Cómo están ahora?|Reconciliados|Enfadados|Sin verse|Hacer las paces es reconciliarse.`],
[`A: Dicen que van a subir el billete otra vez.
B: No me sorprendería nada.`, `¿Qué piensa la mujer de la subida?|Que es probable|Que es imposible|Que es justa|No le sorprendería.`],
[`A: No hace falta que vengas tan pronto; con que estés a las diez, basta.`, `¿A qué hora debe estar?|A las 10|Antes de las 9|Cuando quiera|Con estar a las diez es suficiente.`],
[`A: El director aseguró que no habría despidos, pero nadie lo ve muy convencido.`, `¿Qué se dice del director?|Que no inspira confianza|Que despedirá a todos|Que está seguro|Nadie lo ve convencido.`],
[`A: Leí tu artículo sobre los deberes. No estoy de acuerdo.
B: Cuéntame.
A: Dices que habría que eliminarlos. Para mí, el problema es la cantidad, no los deberes en sí.
B: Es que no todos los niños tienen quien los ayude en casa. Eso aumenta las diferencias.
A: Eso es verdad. Pero sin practicar no se aprende.
B: Que practiquen en clase, con el profesor delante.
A: ¿Y de dónde sacas el tiempo? Los programas son eternos.
B: Ahí te doy la razón: habría que recortarlos.`, `¿Qué defiende ella en su artículo?|Suprimir los deberes|Reducir los deberes|Aumentar los deberes|Habría que eliminarlos.
¿Cuál es el principal argumento de ella?|La desigualdad|El cansancio|La opinión de los padres|No todos tienen ayuda.
¿Qué le preocupa a él?|La falta de práctica|La falta de profesores|Las notas|Sin practicar no se aprende.
¿En qué coinciden?|En que los programas son largos|En que hay que eliminar los deberes|En que sobra tiempo|«Ahí te doy la razón».`],
[`A: Bueno, ¿te has decidido por el coche eléctrico?
B: Casi. Me echa para atrás el precio, no la autonomía.
A: Con las ayudas se queda en bastante menos.
B: Ya, pero las pagan un año después, y yo tendría que adelantar el dinero.
A: ¿Y uno de segunda mano?
B: Lo he pensado, pero me da miedo la batería.
A: Mi primo tiene un taller. Si quieres, le pido que le eche un vistazo antes de que firmes.
B: Pues eso me tranquilizaría mucho.`, `¿Qué frena al hombre?|El coste|La autonomía|Los puntos de carga|Le echa para atrás el precio.
¿Qué problema tienen las ayudas?|Llegan tarde|Son muy pequeñas|Ya se han acabado|Se pagan un año después.
¿Qué teme de uno usado?|La batería|El motor|El papeleo|Le da miedo la batería.
¿Qué ofrece la mujer?|Que lo revise un mecánico|Prestarle dinero|Venderle su coche|Su primo le echará un vistazo.`],
[`A: Buenas tardes. En nuestro espacio de ciencia hablamos del sueño. La bióloga Marina Sanz sostiene que dormir poco no es un signo de fortaleza, sino un problema de salud pública. Según sus estudios, tras diecisiete horas despiertos reaccionamos como si hubiéramos bebido alcohol. Sanz critica que se admire a quienes presumen de dormir cuatro horas y recuerda que recuperar el sueño el fin de semana solo compensa una parte. ¿Qué recomienda? Más que comprar colchones caros, mantener siempre el mismo horario y evitar la luz intensa por la noche. No está en contra de la siesta, siempre que no pase de veinte minutos. Y lanza una propuesta polémica: que los institutos empiecen una hora más tarde, porque el reloj interno de los adolescentes va retrasado. Donde se ha probado, dice, han mejorado tanto las notas como el humor.`, `¿Qué critica la bióloga?|Que se admire dormir poco|Que se duerma demasiado|Que se vendan colchones|No es un signo de fortaleza.
¿Con qué compara la falta de sueño?|Con beber alcohol|Con una enfermedad|Con el hambre|Reaccionamos como si hubiéramos bebido.
¿Qué dice de dormir más el fin de semana?|Ayuda solo en parte|Lo soluciona todo|Es perjudicial|Solo compensa una parte.
¿Qué es lo más importante para ella?|La regularidad|Un buen colchón|Acostarse muy pronto|El mismo horario.
¿Qué opina de la siesta?|La acepta si es corta|La prohíbe|La prefiere larga|No más de veinte minutos.
¿Qué propone para los institutos?|Retrasar la entrada|Acortar las clases|Incluir una siesta|Empezar una hora más tarde.`]],
write: [
['Has hecho un curso en línea que no se corresponde con lo anunciado. Escribe una carta formal a la empresa: explica los hechos, expón las consecuencias, pide una solución y fija un plazo.', '150–180 palabras', 'Estimados señores: Me dirijo a ustedes para expresar mi disconformidad con el curso de fotografía en el que me matriculé el pasado 3 de marzo. En su página web se aseguraba que habría tutorías semanales y que se entregaría un certificado oficial. Sin embargo, en tres meses solo se ha celebrado una tutoría, y se me ha comunicado que el certificado no tiene validez oficial. Como consecuencia, no he podido presentarlo en la oferta de empleo para la que lo necesitaba, a pesar de haber pagado 450 euros. He escrito dos veces a su servicio de atención al cliente sin que nadie me haya contestado. Por todo ello, solicito que me devuelvan el importe íntegro del curso. Les ruego que me respondan en un plazo máximo de quince días; de lo contrario, me vería obligado a presentar una reclamación en la oficina del consumidor. Quedo a la espera de su respuesta. Atentamente, Daniel Ortiz', ['El registro es formal de principio a fin', 'Respondo a los cuatro puntos', 'Uso conectores: sin embargo, por todo ello', 'Uso subjuntivo tras pedir o rogar']],
['Escribe un artículo de opinión: «¿Deberían prohibirse los móviles en las escuelas?». Presenta el tema, defiende tu postura con dos argumentos, responde a uno contrario y concluye.', '150–180 palabras', 'Cada septiembre vuelve el mismo debate: ¿deben los móviles quedarse fuera del aula? En mi opinión, sí, al menos hasta los dieciséis años. En primer lugar, está la atención. Es difícil que un alumno siga una explicación si en su bolsillo vibra una conversación más divertida. En segundo lugar, el recreo ha cambiado: donde antes había juegos, hoy hay grupos en silencio mirando una pantalla. Quitar el móvil devuelve a los niños un espacio para aprender a tratar a los demás. Es cierto que hay quien sostiene que prohibir no educa y que los jóvenes deben aprender a usar la tecnología. Estoy de acuerdo en lo segundo, pero para eso existen los ordenadores del centro, con un profesor que guíe. Nadie aprende a conducir solo en una autopista. En definitiva, no se trata de tener miedo a la tecnología, sino de elegir cuándo y para qué. Que el móvil espere seis horas en una taquilla no hará daño a nadie.', ['Mi postura está clara', 'Hay dos argumentos y una respuesta al contrario', 'Hay introducción y conclusión', 'El vocabulario es variado y preciso']]],
speak: [
['El centro de tu ciudad tiene demasiado tráfico. Hay tres propuestas: prohibir los coches, cobrar por entrar o hacer gratis el transporte. Valóralas durante tres o cuatro minutos y elige una.', 'La primera me parece la más eficaz, pero perjudicaría a quienes viven allí. Cobrar podría funcionar, siempre que no castigara a los que menos tienen. Yo apostaría por el transporte gratuito, aunque habría que ver cómo se financia.', ['Valoro las tres propuestas', 'Doy ventajas e inconvenientes', 'Elijo y justifico', 'Uso hipótesis: podría, siempre que']],
['Imagina una foto: una persona mayor mira una pantalla y sonríe mientras un joven señala algo. Describe, imagina la relación y relaciona la foto con un tema social.', 'Diría que son abuela y nieto. Puede que le esté enseñando a hacer una videollamada. Me hace pensar en la brecha digital: muchos mayores se sienten excluidos cuando los trámites solo se hacen por internet.', ['Describo con detalle', 'Hago hipótesis sobre la situación', 'Paso a un tema general', 'Hablo con fluidez']],
['Una encuesta dice que el 60 % prefiere ganar menos y tener más tiempo libre. ¿Te sorprende? ¿Qué preferirías tú? ¿Pasaría lo mismo en tu país?', 'No me sorprende, aunque supongo que depende del sueldo de partida. Si yo ganara lo suficiente para vivir, no lo dudaría. En mi país creo que el resultado sería distinto, porque el trabajo da prestigio.', ['Comento el dato', 'Doy mi opinión con argumentos', 'Comparo con mi país', 'Respondo de forma espontánea']]] },

c1: { min: [80, 40, 80, 20],
read: [
['Elogio de la duda', `Vivimos rodeados de gente segura. Basta encender la televisión para comprobar que cualquiera, sin pestañear, pontifica sobre virus, volcanes o política exterior. El que titubea pierde el turno de palabra; el que matiza, la audiencia. Se diría que hemos confundido la firmeza con la razón, cuando lo cierto es que rara vez viajan en el mismo coche.
No pretendo hacer aquí apología de la indecisión. Hay dudas estériles, que no son sino pereza bien vestida, y hay quien se refugia en el «depende» para no tener que mojarse. La duda que defiendo es otra: la de quien, habiendo llegado a una conclusión, deja la puerta entornada por si llegase una prueba mejor. Es una duda activa, que obliga a leer al adversario y no solo a los propios.
Se me objetará que con semejante actitud no se levanta un puente ni se dirige un hospital. Al contrario: es el ingeniero que duda quien revisa el cálculo, y el médico que duda quien pide otra opinión. De los que nunca vacilaron están llenas las crónicas de sucesos.`, `¿Qué lamenta el autor en el primer párrafo?|Que se premie la seguridad|Que falten expertos en televisión|Que la gente no opine|El que titubea pierde el turno.
¿Qué quiere decir que firmeza y razón «rara vez viajan en el mismo coche»?|Que no suelen coincidir|Que se necesitan mutuamente|Que son lo mismo|Estar seguro no es tener razón.
¿Qué reprocha a quien siempre dice «depende»?|Que evita comprometerse|Que es demasiado sincero|Que cambia de idea|«Para no tener que mojarse».
¿En qué consiste la duda que defiende?|En estar abierto a rectificar|En no llegar a conclusiones|En desconfiar de los expertos|Deja la puerta entornada.
¿Con qué fin menciona al ingeniero y al médico?|Para rebatir una objeción|Para ilustrar un fracaso|Para criticar su soberbia|Responde a «se me objetará».`],
['Lenguas que se apagan', `Cada dos semanas, según la estimación más citada, muere una lengua. La cifra impresiona, aunque los propios lingüistas la manejan con cautela, dado que no hay consenso ni siquiera sobre cuántas se hablan. Lo que nadie discute es la tendencia: buena parte de las lenguas actuales no se transmite ya a los niños.
Conviene desterrar un equívoco. Una lengua no se extingue por ser pobre o poco apta para la vida moderna; todas pueden crear las palabras que necesiten. Se extingue cuando sus hablantes concluyen que a sus hijos les irá mejor sin ella. Tras esa decisión, en apariencia libre, suele haber décadas de escuela en otro idioma, de burlas y de puestos de trabajo negados.
De ahí que grabar a los últimos ancianos, por valioso que resulte para la ciencia, no salve nada por sí solo. Los casos esperanzadores tienen en común algo menos vistoso: guarderías, radios locales, un trámite que por fin puede hacerse en la lengua propia. Una lengua no necesita un museo, sino una cocina en la que se siga discutiendo en ella.`, `¿Qué dice el texto de la cifra inicial?|Que debe tomarse con prudencia|Que es falsa|Que está demostrada|La manejan con cautela.
¿Por qué desaparece una lengua, según el autor?|Porque deja de transmitirse|Porque le falta vocabulario|Porque tiene pocos hablantes|Los padres deciden no transmitirla.
¿Qué insinúa «en apariencia libre»?|Que hay presiones detrás|Que nadie decide nada|Que los padres mienten|Décadas de escuela, burlas y rechazo.
¿Qué opina de las grabaciones?|Son útiles, pero no bastan|Son inútiles|Son la mejor solución|«No salve nada por sí solo».
¿Qué simboliza la cocina?|El uso cotidiano|La tradición culinaria|El pasado rural|Una lengua vive si se usa en casa.`],
['La herencia', `A la muerte de la tía Úrsula, los sobrinos acudieron al notario con un duelo tan correcto que resultaba ofensivo. Amparo llevaba guantes. Tomás consultaba el reloj con la discreción de quien quiere que se note. Solo Benito, que no había visto a la difunta en veinte años, tuvo la mala educación de llorar.
El notario leyó despacio, no se sabe si por oficio o por malicia. La casa, para las monjas. Las tierras, para el pueblo. A Amparo, el espejo del recibidor, «para que se mire». A Tomás, el reloj de pared, parado desde la guerra, «puesto que tanto le interesa la hora». A medida que avanzaba la lectura, los guantes de Amparo iban retorciéndose como si tuvieran vida propia.
«A Benito —leyó por último—, las cartas». Hubo una risita. El notario sacó una caja de galletas repleta de sobres. Eran las que Benito había mandado todos los meses durante aquellos veinte años, y a las que nunca, que él recordara, había recibido respuesta. Debajo de cada una, prendida con un alfiler, estaba la contestación.`, `¿Cómo era el duelo de los sobrinos?|Fingido|Sincero|Escandaloso|Tan correcto que resultaba ofensivo.
¿Por qué es irónica la «mala educación» de Benito?|Porque es el único que siente pena|Porque llega tarde|Porque insulta al notario|Solo él lloró de verdad.
¿Qué intención tienen los regalos a Amparo y Tomás?|Burlarse de sus defectos|Hacerlos ricos|Pedirles perdón|«Para que se mire», «tanto le interesa la hora».
¿Qué revelan los guantes de Amparo?|Su rabia contenida|Su elegancia|Su frío|Se retorcían durante la lectura.
¿Qué descubre Benito al final?|Que su tía sí le contestaba|Que sus cartas se perdieron|Que hereda la casa|Las respuestas estaban sin enviar.`],
['Uso de la lengua', '', `Por mucho que ___, no me convencerás.|insistas|insistes|insistirás|Por mucho que, con valor de futuro: subjuntivo.
De ___ sabido, no habría venido.|haberlo|habiéndolo|lo haber|De + infinitivo compuesto = si lo hubiera sabido.
Te lo cuento a condición de que no ___ nada.|digas|dices|dirás|A condición de que + subjuntivo.
El acuerdo fue firmado, ___ no ha entrado en vigor.|si bien|dado que|de ahí que|Valor concesivo: si bien.
No tolera que se le ___ la contraria.|lleve|haga|dé|Expresión fija: llevar la contraria.
Se quedó en ___ y no supo qué decir.|blanco|negro|vacío|Quedarse en blanco.
Ha llovido mucho; de ahí que el campo ___ tan verde.|esté|está|estará|De ahí que + subjuntivo.
Fue entonces ___ comprendí su error.|cuando|que|donde|Relativo de tiempo: fue entonces cuando.
Los gastos ___ a tres mil euros.|ascienden|suben hasta|alcanzan|Ascender a una cantidad.
No bien ___ la noticia, llamó a su abogado.|supo|sabía|supiera|No bien = en cuanto, con indefinido.`]],
listen: [
[`A: ¿Y qué tal el nuevo jefe?
B: Hombre, para lo que teníamos, no me quejo.`, `¿Qué da a entender el hombre?|Que el anterior era peor|Que echa de menos al anterior|Que está encantado|«Para lo que teníamos».`],
[`A: Como sigas así, te quedas sin vacaciones, tú verás.`, `¿Qué hace la persona?|Una advertencia|Una invitación|Una disculpa|Como + subjuntivo: amenaza.`],
[`A: Que conste que yo ya avisé de que esto acabaría mal.`, `¿Qué quiere dejar claro?|Que no es responsable|Que está sorprendido|Que se arrepiente|Ya había avisado.`],
[`A: ¿Te ha tocado hacer el informe?
B: Sí, y encima deprisa y corriendo.`, `¿Cómo tiene que hacer el informe?|Con prisas|Con ayuda|Con detalle|Deprisa y corriendo.`],
[`A: No es que cante mal, es que no canta: grita.`, `¿Qué piensa del cantante?|Que es pésimo|Que está mejorando|Que canta muy alto, pero bien|Dice que grita, no que canta.`],
[`A: Quién me iba a decir a mí que acabaría viviendo aquí.`, `¿Qué expresa?|Sorpresa|Arrepentimiento|Un deseo|No se lo habría imaginado.`],
[`A: Usted sostiene que las ciudades deberían dejar de crecer. Suena utópico.
B: Lo utópico es creer que pueden crecer sin límite. El suelo se acaba, y el agua también.
A: Pero la gente seguirá llegando, porque es donde hay trabajo.
B: Porque hemos concentrado allí el trabajo. Eso no es una ley de la naturaleza, es una decisión política.
A: ¿Obligaría a las empresas a marcharse?
B: En absoluto. Bastaría con que las instituciones públicas dieran ejemplo y se repartieran por el territorio. El resto vendría detrás.
A: Se ha intentado otras veces, con poco éxito.
B: Se ha intentado a medias: se mandaba un ministerio y se dejaban aquí los trenes.`, `¿Qué responde ella a la palabra «utópico»?|Que lo irreal es lo contrario|Que tiene razón|Que es una provocación|Lo utópico es crecer sin límite.
¿A qué atribuye la concentración del empleo?|A decisiones políticas|A la geografía|A la preferencia de la gente|No es una ley de la naturaleza.
¿Qué propone?|Repartir las instituciones|Obligar a las empresas|Cerrar la entrada a la ciudad|Que dieran ejemplo.
¿Por qué fracasaron otros intentos?|Porque fueron incompletos|Porque eran caros|Porque nadie los apoyó|«Se ha intentado a medias».`],
[`A: Me han pedido que traduzca la novela, pero no sé si aceptar.
B: ¿Por el plazo?
A: El plazo es holgado. Es que el autor juega todo el tiempo con el dialecto de su pueblo, y si lo paso a un español neutro, me cargo el libro.
B: Podrías usar algún habla de aquí.
A: Entonces un pescador de Sicilia me hablaría como uno de Cádiz. Chirría.
B: ¿Y una nota al principio?
A: Una nota es una confesión de derrota.
B: Pues invéntate algo: rompe la sintaxis, quita palabras. Que se note raro sin que sea de ningún sitio.
A: Mira, eso no lo había pensado. Déjame probar con el primer capítulo.`, `¿Qué le hace dudar?|El lenguaje del libro|La falta de tiempo|El sueldo|El dialecto del autor.
¿Por qué rechaza usar un habla española?|Sonaría falso|Nadie la entendería|El autor lo prohíbe|«Chirría».
¿Qué piensa de poner una nota?|Que es reconocer un fracaso|Que es imprescindible|Que gustará al editor|«Una confesión de derrota».
¿Qué decide al final?|Hacer una prueba|Rechazar el encargo|Consultar al autor|Probará con el primer capítulo.`],
[`A: Cuando en 1977 se lanzaron las sondas Voyager, llevaban a bordo un disco con sonidos de la Tierra: saludos en más de cincuenta lenguas, el canto de una ballena, música de Bach y también de Chuck Berry. Suele presentarse como un mensaje para extraterrestres, pero sus propios creadores sabían que la probabilidad de que alguien lo encontrara era ínfima. A mi entender, el destinatario era otro. En plena Guerra Fría, unos cuantos científicos tuvieron que ponerse de acuerdo, en apenas unos meses, sobre qué merecía la pena contar de nosotros. Se discutió, por ejemplo, si había que mencionar las guerras. Se decidió que no. Hay quien ve en ese silencio una mentira piadosa; yo prefiero leerlo como una declaración de intenciones. El disco no dice cómo éramos, sino cómo nos habría gustado ser. Y quizá por eso sigue emocionándonos: no porque vaya a llegar a ninguna parte, sino porque nos devuelve un retrato en el que salimos favorecidos.`, `¿Qué sabían los creadores del disco?|Que difícilmente sería hallado|Que duraría poco|Que era un error|La probabilidad era ínfima.
¿Quién era el verdadero destinatario, según la hablante?|La propia humanidad|Los extraterrestres|Los gobiernos|Nos devuelve un retrato.
¿Qué se decidió no incluir?|Los conflictos|La música moderna|Las lenguas minoritarias|No se mencionaron las guerras.
¿Cómo interpreta ella esa omisión?|Como una aspiración|Como una mentira|Como un descuido|Una declaración de intenciones.
¿Qué condiciones tuvo la selección?|Poco tiempo y desacuerdos|Un concurso público|Muchos años de estudio|Apenas unos meses, y se discutió.
¿Por qué nos conmueve todavía?|Porque muestra nuestra mejor cara|Porque llegará muy lejos|Porque recuerda la Guerra Fría|Salimos favorecidos.`]],
write: [
['Representas a los usuarios de un centro cultural que el Ayuntamiento quiere cerrar por falta de presupuesto. Escribe una carta formal al concejal: resume la situación, rebate el argumento económico, propón alternativas y solicita una reunión.', '220–250 palabras', 'Estimado señor concejal: Me dirijo a usted en nombre de los más de seiscientos usuarios del centro cultural La Fábrica, cuyo cierre se anunció el pasado lunes. Según la nota de prensa, la decisión obedece a motivos presupuestarios. Permítame exponerle por qué consideramos que dicho cierre, lejos de suponer un ahorro, saldría caro. En primer lugar, el centro acoge clases de apoyo a las que asisten ciento veinte menores. De desaparecer, buena parte de esas familias tendría que recurrir a los servicios sociales, cuyo coste es muy superior. En segundo lugar, el edificio es de propiedad municipal: aun cerrado, habría que mantenerlo y vigilarlo. Somos conscientes, no obstante, de las dificultades que atraviesa el Ayuntamiento, y no pretendemos limitarnos a protestar. Proponemos, por un lado, que se cedan las salas por las mañanas a empresas que paguen un alquiler y, por otro, que las asociaciones asumamos la apertura los fines de semana. Calculamos que ambas medidas cubrirían en torno a un tercio de los gastos. Por todo lo expuesto, le solicitamos que se suspenda el cierre hasta que se estudien estas alternativas y que nos reciba en una reunión, a ser posible antes de fin de mes. Quedamos a su entera disposición para facilitarle cuantos datos precise. Reciba un cordial saludo, Inés Robledo', ['Mantengo un registro formal y cortés', 'Rebato el argumento económico con datos', 'Propongo alternativas concretas', 'Uso estructuras complejas sin perder claridad']],
['Escribe un ensayo breve: «¿Nos hace más libres tener más opciones?». Plantea la cuestión, desarrolla una tesis, incorpora un matiz y cierra con una idea propia.', '180–220 palabras', 'Ante la estantería del supermercado, con treinta yogures distintos, uno no se siente precisamente libre, sino cansado. La escena es trivial, pero encierra una pregunta que no lo es: ¿aumenta nuestra libertad cada vez que aumenta el número de opciones? Tendemos a creer que sí, porque imaginamos la libertad como un catálogo. Sin embargo, elegir exige tiempo, información y, sobre todo, un criterio. Sin este último, la abundancia no libera: paraliza, o bien nos empuja a elegir lo que eligen los demás. Cabe matizar, con todo, que esta queja solo puede permitírsela quien ya tiene mucho. A quien no puede escoger ni oficio ni domicilio, hablarle del exceso de opciones le sonará a burla. Por debajo de cierto umbral, cada puerta que se abre es, en efecto, una conquista. De ahí que la cuestión no sea tanto cuántas opciones hay como cuáles, y quién las ha puesto ahí. Treinta yogures de una misma empresa no son treinta decisiones. Quizá la libertad se parezca menos a un supermercado que a un huerto: hay menos donde elegir, pero uno ha decidido qué plantar.', ['La tesis se entiende y se sostiene', 'Hay un matiz o contraargumento', 'Los párrafos avanzan con conectores variados', 'El cierre aporta algo y no repite']]],
speak: [
['Resume con tus palabras el texto «Lenguas que se apagan» y expón si comparte tu país esa situación. Habla de cuatro a cinco minutos.', 'El autor sostiene que las lenguas no mueren por pobreza, sino porque sus hablantes dejan de transmitirlas, a menudo presionados. Comparto la idea, si bien añadiría que internet puede jugar a favor. En mi país ocurre algo parecido con…', ['Resumo sin copiar frases', 'Distingo la idea del autor y la mía', 'Aporto un ejemplo propio', 'Mi discurso está organizado']],
['Defiende esta afirmación durante dos minutos y después rebátela otros dos: «El arte del pasado debe juzgarse con los valores de hoy».', 'A favor: mirar una obra sin juicio alguno equivale a aceptar lo que normaliza. En contra: si solo admitimos lo que confirma nuestros valores, dejamos de aprender de quienes no los tenían.', ['Defiendo las dos posturas con igual fuerza', 'Uso concesiones: si bien, por más que', 'Matizo y reformulo', 'Mi registro es adecuado']],
['Formas parte de un jurado que concede una beca a uno de tres candidatos: una científica con un proyecto arriesgado, un músico sin recursos y un maestro rural. Argumenta, cede en algo y llega a una decisión.', 'Entiendo que el proyecto científico entusiasme, pero me pregunto si no encontraría financiación por otra vía. Podría aceptar que se dividiera la beca, siempre y cuando el maestro recibiera la parte mayor.', ['Comparo a los tres candidatos', 'Cedo en algo con elegancia', 'Llego a una decisión', 'Hablo con naturalidad y precisión']]] },
};

const lines = t => t.split('\n').map(l => { const [q, right, a, b, why] = l.split('|'); return { q, right, options: [right, a, b], why } });
export const PAPERS = [['read', 'Reading and language', 'Lectura y uso de la lengua', '📖'], ['listen', 'Listening', 'Comprensión auditiva', '🎧'], ['write', 'Writing', 'Expresión escrita', '✍️'], ['speak', 'Speaking', 'Expresión oral', '🗣️']];
export const EXAMS = Object.fromEntries(Object.entries(RAW).map(([id, x]) => [id, {
  id, min: Object.fromEntries(PAPERS.map(([k], i) => [k, x.min[i]])),
  read: x.read.flatMap(([title, text, qs], g) => lines(qs).map(q => ({ ...q, title, text, group: g }))),
  listen: x.listen.flatMap(([text, qs], g) => lines(qs).map(q => ({ ...q, text, group: g }))),
  write: x.write.map(([task, size, model, checks]) => ({ task, size, model, checks })),
  speak: x.speak.map(([task, model, checks]) => ({ task, model, checks })),
}]));

// Each paper is worth 25. As in the DELE, papers count in two pairs, and each pair needs 30 of its 50 points.
export const PAIRS = [['read', 'write'], ['listen', 'speak']], NEED = 30;
export const points = (exam, paper, right) => Math.round(right / (exam[paper][0].checks ? exam[paper].reduce((n, t) => n + t.checks.length, 0) : exam[paper].length) * 25);
export function result(marks = {}) {
  const pairs = PAIRS.map(ks => ks.reduce((n, k) => n + (marks[k] ?? 0), 0)), complete = PAPERS.every(([k]) => marks[k] != null);
  return { pairs, total: pairs[0] + pairs[1], complete, pass: complete && pairs.every(n => n >= NEED) };
}
