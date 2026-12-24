import json,re,unicodedata,math
S={1:'Pinar de Chamartín, Bambú, Chamartín, Plaza de Castilla, Valdeacederas, Tetuán, Estrecho, Alvarado, Cuatro Caminos, Ríos Rosas, Iglesia, Bilbao, Tribunal, Gran Vía, Sol, Tirso de Molina, Antón Martín, Estación del Arte, Atocha, Menéndez Pelayo, Pacífico, Puente de Vallecas, Nueva Numancia, Portazgo, Buenos Aires, Alto del Arenal, Miguel Hernández, Sierra de Guadalupe, Villa de Vallecas, Congosto, La Gavia, Las Suertes, Valdecarros',
2:'Cuatro Caminos, Canal, Quevedo, San Bernardo, Noviciado, Santo Domingo, Ópera, Sol, Sevilla, Banco de España, Retiro, Príncipe de Vergara, Goya, Manuel Becerra, Ventas, La Elipa, La Almudena, Alsacia, Avenida de Guadalajara, Las Rosas',
3:"Moncloa, Argüelles, Ventura Rodríguez, Plaza de España, Callao, Sol, Lavapiés, Embajadores, Palos de la Frontera, Delicias, Legazpi, Almendrales, Hospital 12 de Octubre, San Fermín-Orcasur, Ciudad de los Ángeles, Villaverde Bajo-Cruce, San Cristóbal, Villaverde Alto",
4:'Argüelles, San Bernardo, Bilbao, Alonso Martínez, Colón, Serrano, Velázquez, Goya, Lista, Diego de León, Avenida de América, Prosperidad, Alfonso XIII, Avenida de la Paz, Arturo Soria, Esperanza, Canillas, Mar de Cristal, San Lorenzo, Parque de Santa María, Hortaleza, Manoteras, Pinar de Chamartín',
5:'Alameda de Osuna, El Capricho, Canillejas, Torre Arias, Suanzes, Ciudad Lineal, Pueblo Nuevo, Quintana, El Carmen, Ventas, Diego de León, Núñez de Balboa, Rubén Darío, Alonso Martínez, Chueca, Gran Vía, Callao, Ópera, La Latina, Puerta de Toledo, Acacias, Pirámides, Marqués de Vadillo, Urgel, Oporto, Vista Alegre, Carabanchel, Eugenia de Montijo, Aluche, Empalme, Campamento, Casa de Campo',
6:"Laguna, Carpetana, Oporto, Opañel, Plaza Elíptica, Usera, Legazpi, Arganzuela-Planetario, Méndez Álvaro, Pacífico, Conde de Casal, Sainz de Baranda, O'Donnell, Manuel Becerra, Diego de León, Avenida de América, República Argentina, Nuevos Ministerios, Cuatro Caminos, Guzmán el Bueno, Vicente Aleixandre, Ciudad Universitaria, Moncloa, Argüelles, Príncipe Pío, Puerta del Ángel, Alto de Extremadura, Lucero",
7:'Pitis, Arroyofresno, Lacoma, Avenida de la Ilustración, Peñagrande, Antonio Machado, Valdezarza, Francos Rodríguez, Guzmán el Bueno, Islas Filipinas, Canal, Alonso Cano, Gregorio Marañón, Avenida de América, Cartagena, Parque de las Avenidas, Barrio de la Concepción, Pueblo Nuevo, Ascao, García Noblejas, Simancas, San Blas, Las Musas, Estadio Metropolitano',
8:'Nuevos Ministerios, Colombia, Pinar del Rey, Mar de Cristal, Feria de Madrid, Aeropuerto T1-T2-T3, Barajas, Aeropuerto T-4',
9:'Paco de Lucía, Mirasierra, Herrera Oria, Barrio del Pilar, Ventilla, Plaza de Castilla, Duque de Pastrana, Pío XII, Colombia, Concha Espina, Cruz del Rayo, Avenida de América, Núñez de Balboa, Príncipe de Vergara, Ibiza, Sainz de Baranda, Estrella, Vinateros, Artilleros, Pavones, Valdebernardo, Vicálvaro, San Cipriano, Puerta de Arganda',
10:'Ronda de la Comunicación, Las Tablas, Montecarmelo, Tres Olivos, Fuencarral, Begoña, Chamartín, Plaza de Castilla, Cuzco, Santiago Bernabéu, Nuevos Ministerios, Gregorio Marañón, Alonso Martínez, Tribunal, Plaza de España, Príncipe Pío, Lago, Batán, Casa de Campo, Colonia Jardín, Aviación Española, Cuatro Vientos',
11:'Plaza Elíptica, Abrantes, Pan Bendito, San Francisco, Carabanchel Alto, La Peseta','R':'Ópera, Príncipe Pío'}
nz=lambda s:re.sub('[^a-z0-9]','',''.join(c for c in unicodedata.normalize('NFD',s.lower()) if unicodedata.category(c)!='Mn'))
D={}
for n,l,c in json.load(open('stops.json'))['metro_stops']:D.setdefault(nz(n),[]).append((str(l),c[0]))
old=re.findall(r"'([^']+)': \[([\d.]+), (-[\d.]+)\]",open('/home/claude/pablomartinezpancorbo.github.io/madrid-libre/js/lines.js').read());O={a:(float(b),float(c)) for a,b,c in old}
P={};miss=[]
for l,s in S.items():
  for n in s.split(', '):
    if n in P:continue
    if n in O:P[n]=O[n];continue
    k=nz(n);h=D.get(k)
    if not h:miss.append((l,n));continue
    P[n]=tuple(round(sum(c[i] for _,c in h)/len(h),5) for i in(0,1))
print(len(P),'missing',miss);have={nz(n) for n in P}|{nz(m[1]) for m in miss};print('unused',[k for k in D if k not in have])
json.dump([P,{k:v.split(', ') for k,v in S.items()}],open('metro.json','w'),ensure_ascii=False)
