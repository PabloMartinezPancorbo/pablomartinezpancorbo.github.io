# Madrid Libre

An open-world game in a true-scale 3D Madrid, in the spirit of GTA: walk, drive, ride, fly, take the metro, get a job, make friends, go shopping. It runs in the browser on a phone or a computer, in 15 languages.

Play it: https://pablomartinezpancorbo.github.io/madrid-libre/

How it was built: https://pablomartinezpancorbo.github.io/madrid-libre/making/ (`making/`; its city model is a light copy of the data in `city.json` and `city/`)

The whole city is open, about 23 x 25 km: Barajas, Vallecas, Ciudad Universitaria, Casa de Campo, Villaverde, El Pardo and everything between them. The centre (3.6 x 2.6 km) is finished by hand; the rest is built from the same open data and loads around you as you move.

## What you can do

- **Arrive from space.** Every visit and every new life opens with the whole planet, then Europe, Spain, Madrid, and down through the clouds to where your character stands. Any tap or key skips it.
- **Live several lives.** Start a new character whenever you like; each life keeps its own money, clothes, friends and career.
- **Be someone.** The character screen has six tabs: body, face, eyes, nose and ears, hair, skin. 24 faces take almost any of 28 hairstyles, 25 eyebrows, 25 eye shapes, 7 eye colours, 25 noses, 10 ears and 12 beards, with sliders for cheekbones, jaw, chin, lips, forehead, wrinkles and salt-and-pepper hair, plus freckles, vitiligo, acne and scars. Jobs and shops change the clothes, never the person.
- **Get around.** Cars, vans, buses, bicycles, public bikes, scooters, motorbikes, a drone, a helicopter and a flying car. 27 real EMT bus lines in the centre, 16 more blue ones around Plaza de Castilla, 5 green ones towards the towns, and 193 metro stations on 12 lines, plus the Ópera shuttle, can be ridden as a passenger. Line 6 goes round for ever.
- **Take the bus like in real life.** Low-floor city buses modelled after photographs: curved black front, tinted windows, a lit inside with seats, poles, a driver and passengers. The bus pulls in to the kerb and its doors fold open; you walk in at the front, hold your card on the reader or pay, sit down or stand, watch the real street go by, press the stop button and step out on the pavement. Riding without a ticket can cost you €100.
- **Be a Unitree G1.** Map, G1 robot: walk Madrid as the real humanoid robot, let it find its own way along pavements and crossings, or buy one that follows you, delivers parcels and does the shopping. 51 recorded movements, from walking and crawling to a double spin kick and climbing an 80 cm box. They were recorded while trained policies balanced the robot in the MuJoCo physics engine. **Live brain** uses no recordings: MuJoCo and the trained networks run in the browser, a panel shows the network's real values, and you can push the robot over and watch it get up. In that mode it walks, lies down and falls like somebody who means to get up: it reaches for the ground on the way down and pushes itself up in one movement, about two seconds in all; crawling and acrobatics are recordings. It cannot drive. The robot's files (about 1.4 MB) load only when you ask for it, and the physics engine only with the live brain. Sources and licences: `g1/NOTICE.md`.
- **Be a cleaning robot, or fly a small drone.** From the same menu, or from the robotics laboratory: an industrial scrubber with a steering wheel, an upright one for shops, or a vacuum ten centimetres tall. It counts the square metres you clean. The laboratory also has a net with three drones, the flying cars made five times smaller: fly one inside the net or take it out to the street.
- **Go up at Plaza de Castilla.** The two leaning towers of the Puerta de Europa, the four skyscrapers and the fifth can be entered: lobby, lift, an office floor and a sky bar with the real city outside the glass (drawn live, with its traffic and the hour of the day), and the roofs of the leaning pair. The bus interchange follows its own plan: island 4 in the street with bays 41 to 53 under the long canopy, island 3 on level −1 (bays 30 to 39), the hall with shops, lockers and the metro gates on level −2, and islands 2 and 1 on level −3 (bays 20 to 29 and 01 to 10). Every bay lists its real lines and you can board there; lifts, escalators and four ways out join it all.
- **Live once.** You only die once. If the character dies, that life is over: money, homes, vehicles and friends are gone, and the same person can start again from zero. Passing out is not dying: you wake up in a shared room of the Hospital La Paz, with a doctor, nurses and other patients. If the police were after you, one to five officers wait by the door and arrest you when you are well.
- **Drive under the plaza.** The Castellana dips into its underpass at Plaza de Castilla, with walls, lights and traffic, along its real course.
- **Climb real hills.** Heights across the city are real: survey levels under the buildings and the Copernicus elevation model for parks, valleys and open land. Slopes slow you down on foot, by bike and by car. The map has an elevation view with contours every 20 m, your altitude and that of your destination.
- **Look at the ground.** Watered lawns, straw-coloured grass and sandy lots, worn and patched asphalt, stained paving, and blades of grass and stones around your feet.
- **Walk on the pitch of the Bernabéu,** or climb to its top tier.
- **Catch a flight from Barajas T1.** Scan your boarding pass, queue, put your laptop, liquids and pockets in the trays, and pass the arch or the body scanner; whatever you forget in the bag is found. If your flight leaves Schengen, passport control follows. EU, EEA and Swiss passports use the machines: press the whole page flat, sometimes more than once, then look at the camera. Every other passport takes the long queue, leaves fingerprints and answers an officer's questions. `?go=t1&at=passport` starts in front of it. The files are `js/t1-control.js` and `js/t1-border.js`.
- **Take the metro to the airport.** Aeropuerto T1-T2-T3 has its own station: there is no stair in the street: from T1, T2 or T3 you walk through the long corridor with moving walkways to the blue entrance, then working escalators, the yellow ticket hall and the platform with the lights of the city over the tunnel. Single and 10-trip tickets need the €3 airport supplement to go in and to go out; the 30-day pass and the tourist ticket include it. The machines sell it, and the staff explain it. `?go=t1&at=metro` starts at the entrance. The files are `js/t1-metro.js` and `js/t1-metro-art.js`; the rules are in `js/fares.js` and the barriers in `js/hall.js`.
- **Arrive at Barajas T1.** The departures kerb stands on its surveyed curve: green folded canopy, sliding doors under the check-in signs, granite, bollards, the bus lane, the island with its fence, black cars waiting, double lamps and cypresses. Inside, the check-in hall, two moving ramps, the arrivals hall with its counters, and the corridor to T2, T3 and the metro. `?go=t1` starts on the pavement; add `&at=desk`, `lower`, `t1`, `metro`, `ticket` or `boarda` to start further in. The files are `js/t1-out.js`, `js/t1-out-art.js` and `js/t1-hall.js`.
- **Walk through Barajas T1.** The airside hall after passport control, rebuilt from photos: departures boards that follow the clock, the walk-through duty free, escalators and stone stairs, gates B21 to B29, cafés, the VAT refund desk and a few hundred travellers with their cases, all reflected in the polished floor. Pick *Aeropuerto T1-T2-T3* on the title screen, open `?go=t1`, or use the door outside; `?go=t1&at=hall` skips the controls. The files are `js/t1*.js`.
- **See the landmarks further out.** The Metropolitano, Torrespaña, the Moncloa lighthouse, and Barajas with its waving roofs, parked jets, take-offs and landings.
- **Notice where you are.** Who you meet changes with the neighbourhood: Lavapiés, Usera, the south and the barrio de Salamanca each have their own mix. Around Diego de León, Sainz de Baranda and the Retiro many dress in classic Madrid "pijo": quilted gilets, chinos, blazers, a jumper over the shoulders, silk scarves. Parks have runners and road cyclists.
- **Look up.** Streets change with the neighbourhood: lime render and balconies in Lavapiés and La Latina, brick and limestone with glazed bays and slate mansards in Chamberí and Salamanca, a few neo-Mudéjar fronts, ochre blocks with green awnings and closed-in terraces in the south, towers of the seventies, white blocks in Sanchinarro and Valdebebas. Which building gets which front is a guess from its type and place, not a survey.
- **Cross to gates A.** At the far end of gates B the hall goes on past a plant-burger place and into a slanting corridor; walk along it and you come out at the round mouth of the tunnel, with its coloured glass, clocks and moving walkways. Beyond it is the long hall of gates A1 to A8 and A16: brown roof on white trusses, V-shaped columns, tall windows on the apron, a duty free you walk around, restaurants on a marble terrace with steps and ramps, a playground with a wooden car, and a space capsule with a slide you can go down. Clocks, boards and gate screens follow the hour of the game. Start there with `?go=t1&at=tunnel`, `a`, `duty`, `play` or `terrace`. The files are `js/t1-west.js`, `js/t1-a.js` and `js/t1-a-art.js`. A cleaning robot goes round the hall by itself, waits for you to pass and leaves the floor wet behind it; you can take its wheel. Next to the queues of the two cheap airlines stands the metal box that decides whether your bag may fly.
- **Walk from one place into the next.** Shops, metro stations and all of Barajas T1 are joined by real openings: you see the next place live through the doorway, with its people, and walk in without a cut. Stairs and escalators go through a real hole to the floor above or below: down from the street to the ticket hall and the platform, up to the Cibeles lounge over gates B, down to gates A9 to A14, where the buses wait.
- **Luggage in the hand.** Travellers pull or push large, cabin and soft cases by the handle, cabin crew have small cases with a long bar, and others carry a backpack, a shoulder bag or a tote.
- **An airport full of different people.** Travellers combine 17 outfits and 23 heads with 16 skin tones, builds from very thin to very large, heights from short to tall, and all ages of adult: skirts, dresses, long coats, tunics, saris and robes that move with every step, prints, headscarves, turbans, hats, beards, afros and glasses. The city's squares use the same wardrobe.
- **Busy like a real airport.** Travellers from fifteen places dress and wear their hair as people do there, one in sixty works on a laptop, one in thirty buys water, a sandwich, crisps, a fizzy drink or chocolate at a vending machine (all vegan, and you can too), shops have customers and most restaurant chairs are taken, one in ninety is a teenager who loves anime, and one in 450 is blind and finds the way with a white cane.
- **Board on foot.** The queues at the gates move: each passenger shows the pass, goes through the door and walks down the corridor to the plane, families first. With your pass accepted you walk the same way, past people putting their bags up, to your seat. In the air you can listen to music, read, drink a camomile tea or sleep while the trolley goes by.
- **Families and late runners.** About one group in twenty is a family with one to three children up to ten years old, with one parent or two (a mum and a dad, two mums or two dads): children up to three in a pram, small ones by the hand, older ones with their own backpack. One person in fifty runs for a plane and is let through to the front of the security queue.
- **Sit through a real flight.** The jet is at its real size: 31 rows, 186 seats, four out of five or more taken. The purser and the captain speak over the loudspeaker (as text, and aloud if your device has a voice for your language), three of the crew show the belt, the oxygen mask, the life vest and the exits, the seat belt sign goes on and off, and there is a little turbulence.
- **An airport that knows the date.** From 1 December to 6 January: lit fir trees with presents, garlands, stars and poinsettias. The rest of the year: palms, travel posters and a globe with the routes. `?xmas=1` or `?xmas=0` shows either.
- **Try a perfume.** Duty free counters with glass bottles of eight invented perfumes. Try them for nothing; wear one and people may notice.
- **Fly to London, cheaply.** Two invented airlines, Bryan Air (gate A8, to Stansted) and Wiss Air (gate A7, to Luton), sell tickets at their check-in desks upstairs and at the gate. You board, walk to seat 13A and look out of a real window while the plane taxis, takes off, climbs through the clouds, crosses the sea and lands; *Let the time pass* makes it four times faster. London is a small piece for now: the river with the clock tower and the palace, a street that drives on the left, a pub, telephone boxes, and the coach stop where you buy the flight back to Madrid. `?go=t1&at=fly`, `duty`, `plane` or `london` start along the way. The files are `js/air.js`, `js/air-cabin.js` and `js/london.js`. Everyone you meet in London wants to talk about the same thing: Spain, where they went once in 1994 and will retire in 2061. Listen to three of them and you may understand something.
- **Buy a ticket.** Every metro station has a ticket hall: machines with a working touch screen, staff who teach you how to use them and which way to go, and barriers that take a travel card or a bank card. Single, 10 trips, 30-day pass and tourist ticket, at zone A prices of December 2026 (`js/fares.js`). The 10 trips and the passes work on the buses too.
- **Walk the whole train.** Every car is there, four or six depending on the line, joined by open gangways. The train bends at the joints when the tunnel curves.
- **Skate.** Skateboards, longboards and roller blades, bought in the skate shop or seen under other people. Push, lean, roll downhill, and do tricks: ten of them, with points for chaining. Asphalt is quiet and fast, paving clacks, grass almost stops you.
- **Carry things.** Small things go in the backpack, anything longer than a pair of shoes stays in the hands, and anything can be put down and picked up again.
- **Drive from the driver’s seat.** Press V or the steering-wheel button to switch to a first-person 3D cockpit in enclosed road vehicles. Look around independently while driving. The wheel and hands turn with the actual steering, and the dashboard shows live speed, gear, battery and seat-belt state. The original chase camera and live rear-view HUD mirror are still available. The interior is an original generic design scaled to the car, not a reconstruction of any manufacturer’s cabin.
- **Drive properly.** Real speed limits, a speed limiter, mirror, three headlight modes and a seat belt. Damage depends on speed, on what you hit and on the belt; bumps below 20 km/h do nothing. Police cars and ambulances have lights and a siren, and traffic pulls over for them.
- **Get arrested.** Hands up, down on the knees, wrists behind the back, handcuffs. It works the same way when you are the officer.
- **Mind the police.** Officers patrol on foot and by car. If they see you after you have knocked several people out or run them over, they treat you as dangerous: a warning first, and shots only if you keep moving, at the legs or at the tyres. Their cars follow without ramming, brake for people and never run anybody over.
- **See a rescue.** Paramedics do chest compressions and wheel the patient to the ambulance on a stretcher. In the paramedic job you do it with a colleague.
- **Crime does not pay.** Steal, rob a shop or take a car and two officers catch you within seconds, always. Then you serve the time in a cell: 10 to 36 hours of bunk and lentils, even if you close the page. The other thieves of the city end up in handcuffs too. At the airport, slipping past the ticket gates, the scanners or the passport control has the same end.
- **Work.** Food courier, police officer, bus driver, lawyer, student, paramedic or thief, each with a workplace, uniform and quests.
- **Meet people.** Talk, flirt, help, fight or rob. Strangers phone with favours and invitations; friendships grow and one can become a partner. Shake hands with anyone, or greet friends with two kisses (visitors from abroad may dodge them). Some passers-by are violent or thieves. 112 sends the police or an ambulance. Friends can be hugged, and partners kissed. Visitors from Asia, Africa, the United States, Australia, Germany and the United Kingdom walk between the sights in small groups and ask the way. The population is mixed on purpose: 51% women, and shares of origins set in `js/folk.js`, with features, skin, hair, build and clothes that vary from one person to the next.
- **Visit the Temple of Debod.** Two gateways and the temple stand in line from east to west over a pool that mirrors them, lit in amber at night. Inside: the vestibule of Augustus, the chapel of Adikhalamani with its twenty-two scenes in the museum's order, the inner hall and the granite shrine of Amun. One button brings back the paint. The figures follow the published list of scenes; the hieroglyphs are decorative and the sizes are estimates from photographs.
- **Do parkour.** Press Jump. Running at a bench, a rail or a low wall takes you over it, each time another way: one hand and the legs to the side, both hands and the knees through (the cat), sitting past it, or as a hurdle. Walking, you jump with both feet together. Press Jump again in the air for a somersault. Land running, or press Jump while falling, and you roll instead of getting hurt. On top of a wall or a roof, choose Cat balance to go on all fours. Standing and running jumps have three versions each.
- **Walk under the pines.** Stone pines with their umbrella crowns in the Casa de Campo and the Dehesa de la Villa, open, leaning Aleppo pines, and old cedars with hanging boughs in the Parque del Oeste and at Moncloa. Which kind each tree is follows the park it is in; it is not a tree-by-tree survey.
- **Explore Moncloa.** The Victory Arch with Minerva's chariot, its reliefs, its coffered vault and the Latin texts and dates of both sides, on a stepped platform you can climb; the round building of the Fallen; the Air Force headquarters on its raised terrace, with two wide flights of steps you can climb, clipped trees, parked cars, the red display jet, four giant columns and the curved gable; the brick tower of the Museum of the Americas; and Calle de la Princesa as in the photographs: the sunken bus ramp with its railings and striped kerbs (you can drive or walk down), the vent tower, the Arcos de Moncloa, which cars and people pass under, the pillar with the eagle, shelters with people waiting. **Go down to the interchange** by the stone pavilion with the screens, or across the street by the glass doors under the terrace, beside the steps with the flags: island 1 (bays 01 to 14), island 2 (20 to 29) and island 3 (30 to 39) with the lines and bays of the transport authority's plan, and below them the hall with shops and metro lines 3 and 6. Take a green bus towards the A-6, or the blue G or 46. The lift of the Faro de Moncloa (€4) takes you up to a glass crescent 88 m high with the live city below. Heights come from published figures; other sizes are read from survey data and photographs.
- **Walk through the Prado.** The rotunda with its eight Ionic columns, the long gallery under its coffered vault and roof lights, and six rooms: Las meninas facing the door of its room, the 3rd of May, both Saturns side by side, the Garden of Earthly Delights as an open triptych, three tapestry designs by Goya, El Greco and the Prado's Gioconda. Thirteen works at their real size, each with a label, a short text and a full-screen view. The floor plan is simplified and the room sizes are estimates. The pictures in `art/` are photographs of paintings that are in the public domain.
- **Thirty-five more trades.** From florist, bartender, taxi or Gruber driver and postal worker to nurse, doctor, venture capitalist, tax inspector, archaeologist, comedian or software engineer. Each one has a workplace in the city, work clothes, small tasks, customers, fares or a stage where timing counts, and a decision of the trade. They live in one table, `js/trades.js`.
- **Fifty-six new professions, each with six ranks.** Army and airline pilots, cabin crew, teachers from nursery to university, engineers (mining, chemical, aerospace, space), geologist, data and AI jobs, cyber security, accountant, executive, lawyers' reception, psychologist, builder, architect, handyman, cleaner, factory worker, lorry driver, reporter, gym and sports coaches. Every shift is marked out of 100 for mistakes and time, and only good shifts move you up.
- **Try to live from sport or a stage.** Nine sports from football to Formula racing: you need an agent, and most people never get the call and end up coaching. Influencers live off brands and trust, musicians and comedians tour to win fans one night at a time, and a masked vigilante ends in a cell and starts again.
- **Dinero Tonto.** Slot machines, football bets, lottery and roulette in invented betting shops, where you always lose. The counter shows how much you have left there, and the real free helpline is on the wall. You can also work there, as a dealer or an owner, and see how it is done.
- **Keep your distance.** During the pandemic there is hand gel by the doors, marks on the ground two metres apart, and people step back when you come close. Clean hands lower the chance of falling ill.
- **Go to the bar.** Bars on most streets, with pool against real ball physics, darts from 301, vegan tapas and a counter. Gyms in three sizes where training changes your body and your jump. Restrooms with cubicles, mirrors, taps and dryers in bars, cafés and the airport.
- **Shops of every width.** Fronts go from narrow to several windows wide, and the inside is as wide as the outside.
- **Drive a real lorry.** A 16.5-metre articulated lorry that bends at the coupling, in the traffic of the wide roads and for the lorry drivers.
- **Go shopping in the big ones.** La Vaguada and Plenilunio as real-size malls: a 150-metre glazed hall, three storeys, working escalators, about eighty shops you can enter, each as wide inside as outside. By Nuevos Ministerios, a department store with seven storeys, from perfumes to restaurants.
- **Go out at night.** Real-size halls with seats you can sit in: a cinema with three short films and subtitles, a play at the Teatro Español, the Ode to Joy at the Auditorio Nacional with every player moving with the music, flamenco, jazz, and a rock concert among a standing crowd. All the music is played live by the browser.
- **Play at the Bernabéu.** If your footballer becomes a professional, matches are played in white at the Santiago Bernabéu: five chances, defenders, a keeper who dives and a full stadium. The goals are the mark of the shift.
- **Climb a career ladder.** Eight long careers: courier, police officer, bus driver, lawyer, student, paramedic, robotics engineer and thief. Each has three first ranks and then a fork with two specialities of three ranks each, so 16 ways to the top, with their own shifts and better pay at every rank. You can change speciality or profession at any time: progress is kept, and experience from a related job gives you a head start.
- **Run a robotics laboratory.** Find the faulty joint of a G1, push it about with live physics until it proves its balance, sort parts with a robot arm, pack a parcel with it (it closes, tapes and labels the box and lowers it into a delivery robot; you drive it or let it work alone), program a routine, and take a six-wheeled delivery robot to a customer's door. Delivery robots also work by themselves on the pavements of the centre and cross only at crossings.
- **Build a life.** After two shifts in a career they offer you a contract: a daily salary, four pay rises, and the sack if you stop turning up or are arrested twice (the police do not wait for the second time). The bank wants a contract, a business or savings before it gives you a mortgage. Five chapters ask for work, money, home and people at once, from finding your feet to helping others, and the ending depends on how you lived. The phone keeps the goals and a diary that writes itself.
- **Be remembered.** The neighbours have a name, a door, a job, a timetable and something going on in their life. You can meet somebody leaving home at eight, find them in their café and hear days later how their driving test went. They remember help, presents, insults, robberies and accidents, tell the people who live nearby, greet you, avoid you or call the police. Saying sorry and giving back what you took helps. Shopkeepers who like you charge less, and those you robbed do not serve you. Not everybody is at home when you ring. The People app on the phone keeps track of who knows you.
- **Run a shop with real customers.** Each neighbourhood has a purse that rises and falls over the months. The wages you pay raise it, a closed shutter lowers it, and it decides how many people come in and what they buy: bread sells in any month, jewels do not. Rain, rivals and too few hands cost sales. The neighbours you know spend their own wages, and what they spend in your shop is counted. *Who comes in, and why* shows it all. People you do not know are a calculation, not followed one by one.
- **Walk among people who notice.** They step aside, queue for the bus and get on it, go into shops and come out with a bag. A shot makes them run along the pavement, not into the traffic; an accident draws a few onlookers and one who goes to help.
- **Their lives go on.** Every neighbour you know earns a wage, pays rent and bills, and saves. Over the months some lose their job or find one, buy a home, fall behind with the rent, move out or fall in love with somebody of the same street, and it shows: with an empty purse nobody sits in the café. You can lend them money (they pay it back when they can), give them work in a shop of yours or let them live in a flat of yours for what they can afford. If they cannot pay, you are not paid either; if you sell the shop, they lose their job.
- **Help, or not.** When a neighbour tells you what is going on in their life, you can offer to help: look for a lost cat, practise for an interview, give a driving lesson, make peace over a guitar, read a rental contract, run a race, carry a message between sisters or drive somebody to La Paz. What you choose decides how it ends, and it stays that way: they get the job or not, move out or stay, and the street hears about it. Help three people well and the whole street has dinner outside. One story at a time.
- **Meet the cats.** Eight coats, from tabby to siamese. They sit, look around, blink, walk along the wall and run off if you rush at them. Walk up slowly and they let you stroke them.
- **Let the car drive.** Four electric cars of invented makes drive themselves: Gorrión (city car), Cierzo (saloon), Terral (SUV) and Vendaval (hypercar). Buy, lease or find one in the street, put the seat belt on and tap *Self-driving*. It takes you to your goal or simply follows the street, keeps its lane, changes lane to overtake, stops for red lights, people and queues, and pulls over at the end. A screen shows the street as the car sees it, everybody around, the way it is planning to take and why it is slowing down; the same way is painted in blue on the road. Steer to take over. Your own can come and fetch you. Open the full map while it drives, or while you ride in a taxi or an Ubort, and it keeps going: the map follows the car, with the way ahead in blue, the distance left and what it is doing. Tap somewhere else to change your self-driving car's destination.
- **Drive with the map open.** Tap the round map when you are at the wheel and it grows into a panel that turns with the car, with the way, the next corner and the distance left, while you keep driving. ⤢ opens the full map, and that one does pause the game.
- **Pigeons in the squares.** They peck, bob along and hurry out of your way. Run at them and the whole flock goes up, circles and lands a little further on.
- **Meet people of every age.** Children under ten have a child's face, with round cheeks and big eyes. From thirty on one man in three is bald and from forty one in two, beards are trimmed, and everybody walks at the pace of their age. Two kisses on the cheek or a handshake belong to hello and goodbye, and visitors from abroad may prefer the handshake.
- **Surf in Lanzarote.** Fly with Bryan Air to Famara, hire a long or a short board and paddle out. The wave steepens, throws its lip and leaves a tube you can ride in, with your barrel time and your speed on the screen. Gravity, the water running up the face and the drag of the board decide whether you stay on it. Push up to stand, keep the balance bar centred (◀ ▶, or Z and C), and expect to fall: over the nose, board shooting out, off the side, over the falls, or swallowed by the tube, with the board on its leash. Between waves you sit astride the board; without it you swim.
- **Sentosa, Singapore.** Rock islets closing the lagoon, the suspension bridge, palms and rain forest, a cable car overhead, ships at anchor and the city beyond. A surf hut takes you out to a reef break (a liberty: the real shore is calm).
- **Start abroad.** Begin the game on Sentosa, at Famara, in London or in the Caucasus, with the ticket home in your pocket, and fly back to Madrid.
- **Get wet.** Rain and sea soak your clothes, which go dark, shine and drip until they dry. At the beach you change first: leave your clothes on the sand, where they can be stolen, or in a locker.
- **Help somebody who sleeps rough.** About one in every 450 people, in the city and at the airport before security. They remember you: with some savings and some faith in themselves they can go to a job interview, and sometimes they get the job.
- **Live through a pandemic.** After playing twenty days in a row one breaks out and stays for the next seven days you play; the next one waits eighty days. Everybody wears a mask fitted to their face (not the smallest children, nor people while they eat), shops, police and the airport ask for one, you can catch it and pass it on, pharmacies sell antigen tests and give the vaccine, and at eight people clap from the balconies. Add `?pandemic=1` to the address to see it now.
- **Fly to the snow.** Wiss Air takes you from gate A7 to Kutaisi and a bus to Gudauri. Hire skis or a snowboard, choose among twenty suits and twenty boards on your own character, go up in the cable car and come down 850 metres of piste with ramps, rails, a half-pipe, trees and other riders. The slope, the snow and the air do the work: a tuck cuts the drag, nothing steers in the air, and spins, flips and grabs only count if you land them. Physics in `js/riding.js`, the mountain in `js/snow.js`.
- **Fly to the beach.** Bryan Air goes from gate A8 to Singapore: the sand of Sentosa, warm water you can swim in, a rope bridge to an islet with two towers, sunbeds, a sandcastle to build and coconut ice cream (`js/beach.js`).
- **Go inside.** 39 kinds of shop, each with its own interior, stock and prices (all food is vegan), plus homes, offices, a police station with cells and two shopping centres.
- **Ring at a stranger's door.** Flats have a hall, living room, separate kitchen, bathroom, bedroom and study. Whoever lives there is worried at first and calls the police if you ignore or threaten them. Kind words help; somebody single has a 30% chance of falling for you, decided once per home, and may ask you to stay the night. That shakes off one or two stars. With three or more, officers break the door in.
- **Be driven.** Hail a taxi in the street as a passenger, or order a black Ubort (an invented app) that comes in under half a minute and costs less. Choose the destination on the map, then watch the city go by or skip the ride.
- **Feel the city change.** Dawn and sunset have warmer light, cloud edges and atmospheric haze; rain and night change exposure and ambience. Parks have foliage and occasional bird calls, the plazas have a soft crowd bed, major roads have traffic rumble, transit rooms have mechanical ambience, and the airport has a distant aircraft bed. The synthesised ambience crossfades with distance, weather, the hour and being indoors or in a car.
- **Mind the weather.** Now and then mist, drizzle or rain moves in. Wet ground has less grip for tyres and shoes, and sprinting on it can, rarely, put you on the floor.
- **Start where you like.** On the title screen, carry on where you left off or pick a place: Puerta del Sol, Plaza Mayor, Cibeles, Plaza de Castilla, the airport and some thirty more.
- **Walk among the locals.** In addition to existing queues and pedestrian avoidance, some anonymous, unscheduled pedestrians pause for brief face-to-face conversations without replacing schedules, followers, shop errands, emergency behaviour or crossing rules.
- **Cross like a local.** People stay on the pavement and cross at zebras: at the lights they wait for the green man, elsewhere they raise a hand and wait until the cars stop. Drivers give way. Every crossing runs from kerb to kerb and is wider on wide streets; on main streets with lights they are painted the Madrid way, two rows of white squares behind a stop line, and side streets have plain white bars, with ribbed paving at both ends. None starts or ends in the road, lies on another one, or crosses a motorway.
- **Find a home of your own.** Boards by the street doors say SE VENDE or SE ALQUILA. Visit the studio, flat or penthouse with a terrace, talk to the agent, and rent it, buy it or take out a mortgage. Prices follow the real price per square metre of each part of Madrid, divided by ten. You can let it to tenants or sell it later.
- **Look after your money.** The bank keeps it safe, pays a little interest and lends according to what you earn. Every 24 hours you live, rent, mortgage, wages and income are settled. Miss too many bills and you lose the home.
- **Answer for your vehicles.** You start with a tired old hatchback. Hire by the day, lease through the bank, or buy. Everything wears out and sooner or later breaks down: battery, brakes, tyres, engine. Crashes fold the bodywork where it was hit, craze the glass and bend or break parts, which you feel in the pedals and the wheel. With full insurance an accident costs you nothing but a dearer premium; without it you pay, for a hired one too. Wear is always yours. The workshop takes a few hours.
- **Run a business.** Ask about the business in any shop (except pharmacies, which only a pharmacist can own in Spain), then choose staff, prices and improvements.
- **Drive electric.** There are no fossil fuels in this Madrid. Every vehicle, flying ones included, has a battery and shows what is left in percent and kilometres (250 to 600 km when full). Two or three of every seven parking spaces have a charging post (up to €4) or a free wireless plate; vertiports charge for free too. 45 energy stations charge from empty to full in 20 seconds for €5 to €10 and repair vehicles on the spot. Keep the battery between 20% and 80% and it stays above 90% of its range; abuse it and it fades, but never below 100 km. The battery runs down ten times faster than in real life, so that charging matters.
- **Take care of yourself.** A night's sleep gives back 15% of your health at most. After falling below 30% you recover to 75% on your own; the rest needs a hospital. Before getting on a motorbike you can put on a helmet and padded clothes.
- **Make a home of it.** In a flat you rent or own you can push the sofa, carry a chair or hang a painting: heavy things are slow, nothing passes through anything else, what stands on a table travels with it, and a vase that falls breaks. Twenty-odd pieces of furniture can be bought. Roll paint onto the walls yourself or pay a painter, or hire a decorator for the whole place.
- **Keep it standing.** Homes wear and things break (pipes, fuse box, boiler, hob, damp, burglars), and you can see it: water on the floor, no light, stained walls. Insurance, a professional or your own hands put it right; if you rent, the owner pays, as Spanish law says. Buying costs 6% transfer tax in Madrid plus notary, and owners pay the community and property tax.
- **Invest.** Thirteen Spanish shares, five American ones, two index funds, gold, Bitcoin and Treasury bills. They start at the real prices of 23 and 24 December 2026 and then move by a random model (dividend yields are approximate; nothing here is advice). One day of the game is one month for the markets. Spanish rules apply: market hours, the 0.2% tax on buying large Spanish shares, savings tax from 19% to 30%, 19% withheld on dividends and interest, first in first out, the two-month rule, four years to offset losses, tax-free moves between funds, and no tax on your main home if you buy another within two years. Every twelve days you file your tax return. Tax on rent is simplified.
- **Look at your phone.** Taking it out fills the view with your own hands and a working phone: a home screen with 21 apps. Every menu of the game opens inside it (bank, investments, homes, vehicles, businesses, cars to order), next to calls, messages to your friends, a live map, a camera with front and back lenses that takes real photos of the city, weather, clock, notes, calculator, health and settings. Photos stay in your browser. You cannot use it at the wheel of a moving car.
- **Take photos.** After each shot you choose: keep it in the character's phone, download it to the device you play on, or both. The phone holds 20 photos; when it is full you can still download a new one, or delete an old one to make room. Photos kept in the phone stay in this browser, in a database of their own.
- **Have children.** With a partner, at a fertility clinic with a donor, by adoption, or by surrogacy abroad (its contracts are void in Spain, and the game says so and shows the legal work that follows). Adoption goes through the Community of Madrid: an interview, a wait nobody can measure, and a child of any age with a history that is told before you decide. A pregnancy lasts nine days (one day is a month) and birth leave is paid for 19 weeks, or 32 for a parent alone. Children live in your main home, sleep, play and grow. Once a day something happens, and how you answer decides whether they come to trust you. Nothing in the game can hurt a child or take one away.
- **Read the paper.** 160 press kiosks on busy pavements sell newspapers, magazines, maps, water and vegan sweets.

New lives start at Puerta del Sol unless you choose another location. Use **First day in Madrid** (J) to take Paca’s untimed €120 delivery to Sol from Plaza Mayor, pick a career, or wander. The first errand checkpoints at pickup and resumes on reload. Its yellow line follows a walking route between the squares, switching to street stops in a vehicle. The distance shown is straight-line distance. Tap the objective or press J to review or cancel it. Afterwards Paca suggests the robotics lab or another errand. Later timed jobs keep their deadlines.

Movement help runs for new players. The driving lesson remembers completion or skipping for each life. Replay the relevant lesson from the map on foot or at the wheel.

## Controls

On a phone, choose upright or sideways play on the title screen. The left thumb moves and steers, the right thumb looks around, and buttons appear when there is something to do.

| Key | Action |
| --- | --- |
| W A S D or arrows | Walk, drive |
| Mouse | Look |
| Shift | Run, sprint on a bike |
| Space | Handbrake, jump |
| R | Get on the board or skates in your hands, or off them |
| I, B | Open the backpack, put away what you hold |
| F or E | Get in or out, enter, use |
| T | Talk; next to someone, C starts a proper chat |
| X | Punch; on a board or skates, a trick (hold A, D or S for others) |
| Z | In a police car or ambulance: lights, siren, off |
| Q, O | Eat or heal, change outfit |
| G, K, H | Seat belt, headlights, horn |
| V | Switch between the driver’s seat and the exterior camera |
| L, + and - | Speed limiter on or off, faster, slower |
| J or C, N, M | Choose a life, drone, map |
| P, U, Y | Call 112, open the phone, answer it |
| B | Radio, with nothing to put away |

Buttons on screen show their own letter, and that letter wins over the table when both apply.

## Run it locally

No build step: plain ES modules, with Three.js 0.170.0 loaded from a CDN. Serve the repository root and open `/madrid-libre/`:

```
python3 -m http.server 8000
```

Progress is kept in this browser’s local storage. A persistent warning appears if it cannot save. Keep the tab open if this happens and check site storage permissions and free space. A failed graphics-setting save cancels the reload. Choose picture quality in the map menu.

## Code

Everything is in `js/`. Each file starts with a comment that says what it does.

| Area | Files |
| --- | --- |
| Main loop, player, camera, HUD, map | `game.js` |
| City | `world.js` terrain, buildings, streets; `tex.js` generated materials; `landmarks.js` monuments; `sol.js` Puerta del Sol; `plazas.js` Plaza de Cibeles and Plaza Mayor (statues in `sol.json`, sculpted by `tools/sol.py`) |
| Rest of the city | `city.js` 887 tiles of 800 m loaded and dropped around the camera, far skyline, ground and map; `barrios.js` landmarks outside the centre, planes; `castilla.js` Plaza de Castilla and the Cuatro Torres; `coach.js` the bodywork and the inside of the buses, `onboard.js` getting on, paying, riding and getting off; `inter.js` the bus interchange, in the street and on its three levels below; `highrise.js` the insides of the towers; `bernabeu.js` the stadium |
| Ground | `ground.js` soils, grass blades, stones; `deep.js` the Castellana underpass |
| Opening film | `film.js` the planet and the descent; `earth/` its maps, made by `tools/earth.py` |
| Lives | `lives.js`: several saved lives in one browser |
| Where to start | `from.js`: on the title screen, begin where you left off or at one of the well-known places; it loads the streets there at once |
| Metro | `lines.js` map; `metro.js` street entrances and `stairs.js` where each one stands (checked against the road map); `hall.js` ticket hall, barriers and staff; `kiosk.js` the ticket machine's screen; `fares.js` cards, prices and routes; `station.js` platforms, each station with its own finish; `convoy.js` the train; `carriage.js` (all cars, gangways, curves) its inside |
| Skates and backpack | `roll.js` models and riding poses; `skate.js` speed, surfaces, tricks and who skates where; `pack.js` the backpack and its animation; `bag.js` what you carry |
| Night shadows | `lamps.js`: true shadows from the nearest lamps and the headlights, long soft ones for everyone further away |
| Crowds | `crowd.js`: hundreds of light people (`crowd.json`, made by `tools/crowd.py`; any head goes on any body) who turn into full characters near you; `looks.js` decides who they are and what they wear, `drape.js` makes skirts, coats and prints, `headgear.js` hats, hair and glasses, `parents.js` families and prams, `nations.js` styles of fifteen places, `doings.js` laptops, meals, shoppers and canes, `vending.js` the machines, `jetway.js` the corridor to the plane |
| Openings between places | `link.js` (which places are alive, the live picture in each doorway, crossing it), `glass.js` (the pane), `t1-down.js` (stairs you walk on, gates A9 to A14, the lounge) |
| Luggage | `luggage.js` (shapes and how they are held), `carry.js` (where the hand and the bar meet) |
| Free space | `place.js`: every person and vehicle is placed through here |
| Traffic and vehicles | `traffic.js` street graph, driving physics, traffic, police, pedestrians; `cars.js`; `bikes.js`; `fly.js` |
| Driving and damage | `drive.js` dashboard, limits, limiter, mirror, belt; `harm.js` crash damage, pedalling, stamina |
| Emergency vehicles | `siren.js` light patterns, sirens, and how traffic gives way |
| Greetings | `greet.js` handshakes, hugs, kisses, and the dodge |
| Arrests | `arrest.js`: officer and suspect move together, on the street, out of a car or indoors |
| Patrols and force | `patrol.js`: beats, who saw what, warnings, shots, and the days after |
| Paramedics | `rescue.js`: compressions, stretcher, lift and loading, for two people of whom one can be the player |
| Population | `folk.js`: origins, shares, faces and clothes of everybody you meet; `style.js`: the mix and dress of each neighbourhood, runners and cyclists; face shapes and painted clothes are applied in `me.js` |
| Tourists | `tourists.js`: nationalities, looks, small groups, asking the way |
| Faces | `face.js`: shapes, brows, irises, beards, hairstyles and wrinkles, worked out in the shader of the head, and the drawings of each option |
| Foot of the leaning towers | `foot.js`: slopes up to the doors, banded paving, bollards, motorbikes and bins by the kerb, lamps, bus stop surroundings, shops under the office blocks |
| Hospital and death | `hospital.js` the ward of La Paz, how you get there and how you leave; `once.js` the end of a life and the reminders |
| Temple of Debod | `debod.js` the gateways and the temple block by block, the night lighting baked per point, the mirror pool and the rooms inside; `egypt.js` draws the carvings once and gives both the relief and the lost colours; `pad.js` the height of the stone island |
| G1 robot | `g1.js` the body, its 29 joints and the player of recordings; `g1live.js` MuJoCo and the trained networks, without drawing; `robot.js` the menu, being the robot, its own walks, the one you own and the brain panel; `g1/` the data |
| Moncloa | `moncloa.js` the arch, the rotunda, the lighthouse, the tower, the squares and the interchange entrances; `airforce.js` the headquarters and the blocks opposite; `terrace.js` the heights of the raised terrace and its steps; `explanada.js` what stands on them, the front door of the headquarters and the second way into the interchange; `princesa.js` the street with the Arcos, the pillar, the ramp and the shelters, `ramp.js` the shape of the ramp; `monplan.js` islands, bays and lines of the interchange, drawn by `inter.js`; `mirador.js` the viewpoint; `masonry.js` granite, brick fronts, slate, reliefs and carved letters; `pad.js` the steps under the arch |
| Museo del Prado | `prado.js` the rooms, the frames, the list of works (`ART`) and where each one hangs (`hang`); `art/` the pictures. To add a work, put its file there, add one line to `ART` and one `hang` |
| Your life | `course.js` contracts, promotions, the five chapters, the diary and the ending, without graphics; `path.js` watches the game, writes the diary and draws the My life app |
| Neighbours | `soul.js` jobs, timetables, stories, memory and gossip, without graphics; `fate.js` wages, rent, work, homes and love, day by day; `locals.js` who is on the street, what they say and the People app; `stroll.js` a way on foot along pavements and crossings |
| Neighbours' stories | `plot.js` what happens in each one, without graphics; `tales.js` what you do in the street for it, and what is left afterwards |
| Cats | `cat.js` and `cat.json`: body, layered fur, coats and movement (sculpted by `tools/cat.py`); `strays.js` where they are and what they do |
| Map at the wheel | `drivemap.js` the panel, and `guide()`, which finds the next corner on any line of points |
| Electric cars and self-driving | `ev.js` the four bodies and their wheels, worked out from a few curves; `pilot.js` where the car goes and what it is about to do; `pathview.js` the screen and the blue way on the road; when vehicles block each other in a circle, `traffic.js` makes one back up; `walkers` there works out who will be under the car, corners included, and a car left in a narrow street is pushed to the kerb |
| Speed | `split.js` cuts the monuments, baked as one mesh per material for the whole city, into blocks of the map, so that only those in sight are drawn; on phones the shadows are redrawn every other picture |
| Fronts | `facades.js`: ten more sheets of wall, the zones they belong to, glazed bays, mansards, set-back top floors and roof boxes; `tex.js` paints all the sheets and `world.js` puts them on the volumes |
| Views from the towers | `highrise.js` lobbies and floors; `vista.js` the living city behind their windows |
| Family | `kin.js` the ways, the times, the stories and trust, without graphics; `family.js` what you see and say; `child.js` and `child.json` the children (sculpted by `tools/child.py`) |
| Phone | `handset.js` its system and apps, `hold.js` the hands and the body of the phone, `hands.json` their shape (sculpted by `tools/hands.py`), `phone.js` calls and friendships; `album.js` the photos and their limit |
| Markets | `invest.js` prices, orders and the Spanish savings tax, without graphics; `broker.js` the screens |
| Homes from inside | `decor.js` furniture that moves, paint and decorators; `upkeep.js` wear, faults, insurance and purchase costs, without graphics |
| Energy | `energy.js` batteries, posts, wireless plates and the energy stations with their workshop (sites in `stations.json`); `gear.js` motorbike clothes |
| Damage | `damage.js` dents, scrapes, cracked glass, smoke and how a broken vehicle drives; `faults.js` which part fails and when |
| Money | `economy.js` the state, the daily settlement and the phone menu; `bank.js` account and loans; `property.js` homes on the market, prices by area, renting, buying and letting; `homes.js` the studio and the penthouse; `boards.js` the boards by the doors; `ownership.js` vehicles you hire, lease or own, their insurance, repairs and garages; `business.js` shops you own |
| Materials | `matter.js`: fine grain of stone, granite, stucco, brick, concrete, clay and metals (measured in metres); true metals; glass with Fresnel that mirrors the buildings across the street; a live picture of the surroundings for the bodywork of vehicles (not on phones) |
| Plaza del Callao | `callao.js`: the cinema with its two screens, the flats beside it, the Capitol, the Palacio de la Prensa, the white corner, La Adriática and the old blocks to the south, modelled on their surveyed footprints with real reveals, cornices and balconies; adverts are invented and the clocks show the game's hour |
| Plaza de Castilla, the middle | `plaza.js`: marble mound and hedge, golden column, monument on its round terrace with fountain and reliefs (our own figures), glass entrances of the interchange (slate base, blue glass, a recess with the orange sign over two double doors; you can go down), green vents, night floodlights and, from late November to 7 January, the flag of lamps |
| Jumping and climbing | `moves.js`: every movement of the body in the air and over obstacles, written as joint angles so that limbs swing in arcs and never bend the wrong way. `leap.js`: when each one happens, standing and running jumps, vaults, rolls, cat balance, a kick off the wall to grab higher, climbing, pulling yourself over an edge, slipping and falling. Muscle, height and little fat give more height; low walls and about one building in six can be climbed. Space on a keyboard, the Jump button on a phone |
| Electric aircraft | `aero.js`: air taxi (up to 160 m), tilting-rotor plane (300 m) and a road car whose cabin takes off and leaves the wheels behind (120 m), all our own designs. Twelve vertiports and two tower roofs, take-off, landing and autopilot buttons, and a few aircraft that cross the sky by themselves |
| Crossings | `cross.js`: finds the crossings from their painted stripes, fits each one to the real kerb lines, sets its width from the lanes, repaints it (squares and stop lines, or a zebra), gives it lights or a sign, decides when people may walk and when drivers must stop; keeps traffic lights off the road |
| Taxis and Ubort | `rides.js`: hailing, ordering, fares, routes and drop-off |
| Weather | `sky.js`: when it turns, how wet the ground is and how much it grips |
| Press kiosks | `press.js`: where the 160 stand, how they look and what they sell; `print.js` the paper in your hand |
| Public transport | `metro.js`, `bus.js`, `bici.js` public bikes and fares |
| People | `people.js` models, animation clips, outfits, props, limb posing; `me.js` who the player is and how each outfit maps to a men's or women's cut; `creator.js` character screen; `wear.js` hats, glasses and headphones fitted to each measured head, and the space the hair is pressed into; `hands.js` finger-by-finger grips, the phone, bags with swinging weight |
| Careers | `ladder.js` ranks, forks, pay and experience, without graphics; `careers.js` the jobs and their shifts |
| Robotics lab | `machines.js` the arm (it works out its own joint angles), the arms that pick toys or fold a cloth, and the delivery robot; `labshop.js` the workshop round them; `roblab.js` the tests; `packing.js` the packing station. `cleaners.js` the cleaning robots (industrial: ride-on and upright scrubbers; domestic: a round vacuum with its dock), the three small drones and their net, and the scrubber that works in gates A. Original designs |
| Life | `careers.js` jobs and quests, built from small reusable steps; `street.js` talking, fighting, buying, dressing; `social.js` conversations, crime, 112; `phone.js` calls, friends, partner |
| Interiors | `rooms.js` the room itself, offices, police station; `house.js` flats with several rooms; `visit.js` the people who live in them, and police raids; `malls.js` shopping centres |
| Shops | `shops.js` names, windows and prices (`SOLD`); `fitout.js` opens the right interior; `fit-food.js`, `fit-wear.js`, `fit-things.js` the 39 interiors; `kit.js` shared fittings; `stock.js` products and printed labels |
| Screen, lessons, sound | `screen.js` upright or sideways, turning the page where phones refuse the lock; `teach.js`; `sound.js` synthesised audio, softer noise beds and voices for each kind of place; `music.js` original tunes written live for the place, vehicle and task (with cinematic themes, fanfares and failure stings), with its own Music button; `memory.js` gives graphics memory back after a place is left, `mirrors.js` live mirrors |
| Looking after yourself | `vitals.js` food, water and a live heart rate, each with a safe mark; drinks and free tap water; faint if you ignore them |
| A dog of your own | `dogs.js` adopt a rescue by the Retiro gate: water, food, walks on a lead, fetch, poo bags and the vet; neglect it and the shelter takes it back. `dog.js` the dog, sculpted by `tools/dog.py` with layered fur |
| Litter and recycling | `recycle.js` Madrid's five containers on the pavements: pick up litter, keep what is left of your food and drink, and sort each thing into the right one, following the city's sorting guide. |
| Petanca | `petanca.js` a gravel court under plane trees by the Retiro: tap for direction, tap for strength, against a neighbour, first to 7. |
| Data centre | `datacentre.js` a walk-in data centre on Calle de Albasanz (invented operator): reception and mantrap, closed cold aisles, cooling, UPS and batteries, generators and an operations centre. Five staff careers with rounds inside (`trades.js`). |
| Second game | `tools/planet_page.py` writes [One Life, One Planet](../one-life-one-planet/), the same game plus a plan for the city. `window.PLANET`, `G.planet.tick` and `G.planet.options` are its only hooks. |
| Moncloa, outside | `lens.js` the low bowed building of the interchange, its roof terrace, sunken court and hedge; `terrace.js` the heights; `garden.js` where the old cedars stand on the lawn, the concrete barrier and the taxi rank |
| Trees | `pines.js` stone pines, Aleppo pines and cedars, grown limb by limb, with a light copy for far away, and where in Madrid each one stands; the broad-leaved trees of the streets are in `world.js` |
| Solid walls | `seal.js` closes the gaps where a house sticks out past its neighbour; `tools/solid.js` walks around a place and compares what one can walk on with what is drawn |
| Customers and crowds | `market.js` the purse of each neighbourhood, prices and what brings customers, without graphics; `flock.js` stepping aside, queues, shopping, running away, onlookers |
| Speed | `thin.js` draws only the repeated things in view, with coarser copies far away; `gauge.js` the performance test in the map menu, to run on a real phone; whole monuments kilometres away are left out until they are more than a few pixels tall |
| Presentation | `polish.js` camera damping, gait transitions, distance-driven footsteps, frame-time statistics and adaptive tile-building budgets |
| Driving and city feel | `cockpit.js` player-only 3D cabin, `road-feel.js` axle contact, road grip and spring response, `city-feel.js` lighting profile, spatial audio mix and pedestrian interactions |
| Languages | `i18n.js` |

### Adding or changing text

The code is written in English and translated when it reaches the screen. Add or change the sentence in `lang/en.json` and at the same place in the other 14 files, then run `python3 tools/lang_check.py`. Shop signs and menus inside the shops stay in Spanish on purpose. The translations have not been checked by native speakers.

### Checking the opening and saved lives

Run `node tools/checkpoint_test.mjs` and, with Three.js 0.170.0 installed, `node tools/lives_test.mjs`. These simulate quota failures, check that later writes recover, and switch between independent saves.

`python3 tools/play_test.py opening` checks the street geometry at intervals of at most 34 cm along the introductory route, then places the character at the stops to test the checkpoint, reward and career handoff. Set `CHROMIUM_PATH` to use an existing Chromium executable. For a manual check, start a new life, walk to Plaza Mayor, reload after collecting the order and return to Sol. Check the mission button, phone and backpack in both orientations.

### Checking gameplay presentation

`node --experimental-default-type=module tools/polish_test.mjs` checks camera clearance and resets, frame-rate-independent easing, footstep cadence and audio dispatch, frame-time reporting and streaming budgets. The map performance test also copies p95/p99 frame times and counts frames longer than 50/100 ms; repeat on the same device and quality setting for comparable measurements.

`node --experimental-default-type=module tools/city_feel_test.mjs` checks handling, suspension, camera layout, weather lighting, location-aware audio and pedestrian interactions. With Three.js 0.170.0 available to Node, `node --experimental-default-type=module tools/cockpit_test.mjs` also builds actual cockpit geometry and checks first-person camera transforms, steering, visibility restoration and mode exclusion.

### Checking the economy

`node --experimental-default-type=module tools/g1_test.mjs PATH/mujoco.js` (from the npm package `@mujoco/mujoco` 4.2.0) makes the live robot stand, climb a slope, turn, take a push and get up from six falls. A new get-up network from the Robotics Lab goes in with `python tools/g1_mind.py PATH/policies/g1-rise`, and `tools/g1_record.mjs` then films the falls the recorded robot plays.

`node --experimental-default-type=module tools/eco_test.mjs` plays years of rent, mortgages, loans and shops without the game, and fails if money can be made from nothing or a debt never ends.

`python3 tools/play_test.py` plays the whole game by itself: it checks that walls are solid and the ground is where it looks in 12 places, walks and jumps in 36, goes in and out of 54 interiors, walks through 13 openings (shops, metro stairs, Barajas T1), starts all 40 shifts, tries every vehicle and both robots, watches people queue, board a bus and run from danger, checks the saved game and fails if a place asks a phone for too many triangles. Name one part to run it alone (`walk rooms careers rides robots save load`).

`python3 tools/drive_test.py` lets a self-driving car do ten real trips in a browser, two of them with a car abandoned in its lane, and fails if it does not arrive, runs a red light, touches a person or stands still for a minute and a half (needs Playwright).

### Data files and tools

| File | Holds | Made by |
| --- | --- | --- |
| `city.json` | terrain, buildings, streets, trees, lamps, lights | `tools/ext.py`, `tools/bake.py` |
| `trees/` | needles, leaves and bark: composed from the photographed twigs of [ez-tree](https://github.com/dgreenheck/ez-tree) (MIT, © 2024 Daniel Greenheck) and its bark textures | `tools/trees.py` |
| `city/` | the rest of Madrid: one file per 800 m tile; `net.bin` with streets, terrain and skyline; `map.webp` | `tools/city/`: `ext.py`, `g0.py`, `tile.py`, `cross.py`, `net.py`, `over.py`, in that order; `stops.py` for the metro |
| `limits.json` | speed limit of every street in the centre | `tools/limits.py` |
| `bus.json` | 27 lines and their stops | `tools/emt.py`, `tools/bus.py` |
| `bus2.json` | 21 more lines: blue around Plaza de Castilla, green towards the towns | `tools/city/bus2.py`, `tools/city/green.py` |
| `people.json`, `people2.json`, `people3.json` | 25 character models (some only a head or a body) and the animation clips | `tools/ppl.py`, `tools/ppl2.py`, then `tools/pack.py` with `tools/mask.py` and `tools/heads.py` |
| `car.json` | the sports car | `tools/car.mjs` |

The tools need the source data below, and most of them have paths from the original workspace.

The alpha channel of the head and body textures is a mask, not transparency: 1 skin, 0.75 cloth or eyes, 0.5 hair. That is how skin and hair can take any colour.

### Elevation

Heights join two sources: the ground level of every building in the city's survey, and the Copernicus DEM (30 m), used where there are no buildings. The second is a surface model, so trees and roofs were filtered out. `tools/city/dem_get.py`, `dem_mosaic.py`, `relief.py` and `netH.py` make it, in that order, from the [Major TOM Core-DEM](https://huggingface.co/datasets/Major-TOM/Core-DEM) copy. Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved. Major TOM: CC BY-SA 4.0.

## Known limits

- The ground is one height every 16 m in the centre and every 32 m elsewhere, so stairs, kerbside walls and short banks are smoothed. Open land is good to a few metres.
- Outside the centre, motorways, bridges and flyovers lie at ground level and tunnels are left out, except the Castellana underpass at Plaza de Castilla. Where the ground is lawn, dry grass or bare soil is decided by noise, not by a land survey. The Manzanares and the lakes are drawn by hand from their approximate course. Trees, lamps, parked cars and shop fronts are generated.
- Metro lines stop at the city limits, and careers and most enterable buildings with a story are still in the centre.
- Moncloa's interchange: islands, bays and lines follow the published plan, but which side of an island a bay is on, the colours of the islands and the size and layout of the hall are ours. The lines along the A-6 share one road and end at the edge of the map.
- Bus lines cover the centre, Plaza de Castilla and two lines at Moncloa, not the whole city. Green lines have one or two stops in Madrid and end at the edge of the map. Their fares are approximate. At the interchange, most green lines follow the road of a neighbouring line, and lines 27, 49 and 174 are signed but cannot be boarded.
- The towers and the stadium follow survey heights and photographs. Lobbies, offices and sky bars are invented, and tenants' names are left out.
- The mix of people in each neighbourhood is a design choice, not census data.
- Barajas T1 outside: arrivals and departures open onto the same level, because the terrain data is flat there, and T2 only has its door.
- London: only the riverside exists. The terminals of Luton and Stansted, and the coach ride, are skipped; the buildings across the river are seen from afar and their sizes are estimates.
- Barajas T1: distances are estimated from photos, shop names, adverts and the police badge are invented, the lounge upstairs and the bus gates downstairs are our own layout, and gates C, D and E cannot be visited. The control rooms are laid out from photos, not from a plan.
- Homes, shopping centres, towers, trains and aircraft are still entered with a short fade. Only the nearest neighbours of a place are kept in memory (one or two, depending on the quality), so an opening seen from far away may be shut until you come closer.
- Only the few travellers nearest to you have full faces; the others are light copies, which look simple if you stand very close in a dense queue. The children at the airport are part of the scenery: nobody can talk to them, push them or rob them.
- Street names are missing where the source has none, as on some airport roads.
- In the opening film, coasts, relief and colour are data. The fields, town outlines and ring roads close to Madrid are drawn, not photographed.
- Tested in a simulated browser, at phone and desktop sizes, more than on real phones.
- Interiors are impressions, not surveys. Shops, characters and jobs are invented, and so are the brands, records, films, newspapers and magazines. Press kiosks stand where the pavement has room, not at their real addresses.

## Licence

All rights reserved, except for the open data and third-party material listed in [`LICENSE.md`](LICENSE.md), which keeps its own terms.

## Data and credits

- Streets, crossings and traffic lights: (c) OpenStreetMap contributors, ODbL 1.0.
- Building footprints, heights and years: Ayuntamiento de Madrid open data and Dirección General del Catastro, via the Madrid Interactive Atlas by Daniel Almazán. Simplified and restyled here.
- Metro stations, EMT stops and lines: CRTM and EMT Madrid open data, via the same atlas. Line 3 stops were added by hand. Stop order on each bus line is reconstructed on the street graph and can differ from the real service. Not affiliated with Metro de Madrid or EMT. The Metro de Madrid logo is shown on station entrances for identification; EMT's logo is not used.
- Speed limits: `maxspeed` tags from OpenStreetMap where they exist, otherwise the Spanish urban rule: 30 km/h with one lane each way, 50 with more.
- Public bikes follow the BiciMAD fares, but station positions are approximate. Not affiliated with BiciMAD.
- Sports car: adapted from "Car Concept", Khronos glTF Sample Assets, CC BY 4.0 (simplified, badges removed).
- People, animations and horse: Microsoft Rocketbox, MIT, licence below.
- Planet: NASA Blue Marble and Black Marble (NASA Earth Observatory); Natural Earth shaded relief (public domain); GSHHG coastlines and WDBII rivers (LGPL, through the `basemap-data` packages); cloud map from `three-globe` / `webgl-earth`.

## Microsoft Rocketbox licence

MIT License

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
