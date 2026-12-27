// Who everyone is. Each of the 155 portraits in assets/pilots.webp has a gender, the countries that face could call home,
// and three letters for hair, skin and suit so the little figures aboard the Tender match. No DOM in here.
const NAT = {
  Nigerian: ['Adaeze Ngozi Temi Zainab Ifeoma', 'Chidi Emeka Tunde Obinna Femi', 'Okafor Adeyemi Balogun Eze Bello Nwosu'],
  Ghanaian: ['Abena Efua Akosua Esi', 'Kwame Kofi Yaw Kojo', 'Mensah Boateng Owusu Asante Ofori'],
  Kenyan: ['Wanjiru Achieng Njeri Amani', 'Kamau Otieno Kiprono Baraka', 'Mwangi Odhiambo Kariuki Wafula Cheruiyot'],
  Ethiopian: ['Selam Hiwot Makeda Tigist', 'Dawit Yonas Abel Bereket', 'Tesfaye Bekele Haile Alemu Girma'],
  Senegalese: ['Awa Fatou Aminata', 'Moussa Ibrahima Cheikh', 'Diop Ndiaye Sarr Faye'],
  'South African': ['Thandi Lerato Naledi', 'Sipho Thabo Mandla Bongani', 'Dlamini Khumalo Botha Naidoo Mokoena'],
  Jamaican: ['Shanice Tamika Alcia', 'Desmond Winston Delroy Marlon', 'Campbell Bennett Morgan Clarke'],
  Haitian: ['Mirlande Nadege Roseline', 'Jean Wilner Emmanuel', 'Baptiste Toussaint Desrosiers Laguerre'],
  American: ['Harper June Maya Dakota', 'Wyatt Marcus Cole Isaiah', 'Hayes Whitfield Calloway Brooks Mercer'],
  Canadian: ['Claire Maren Tessa', 'Grant Luc Owen', 'Tremblay MacLeod Fraser Roy Leclair'],
  Mexican: ['Ximena Lucia Paloma', 'Diego Mateo Emilio', 'Reyes Castillo Navarro Ibarra'],
  Brazilian: ['Beatriz Luana Iara', 'Thiago Caio Rafael', 'Oliveira Barbosa Teixeira Moura'],
  British: ['Imogen Poppy Edith', 'Alfie Rupert Callum', 'Hartley Ashdown Pryce Whitlock'],
  Scottish: ['Isla Ailsa Morag', 'Hamish Angus Lachlan', 'Calder Drummond Kerr Sinclair'],
  Irish: ['Aoife Niamh Saoirse', 'Cillian Eoin Declan', 'Teague Brennan Kavanagh Doyle'],
  Norwegian: ['Ingrid Solveig Astrid', 'Leif Sindre Halvor', 'Haugen Bakke Solberg Lund'],
  Swedish: ['Freja Linnea Elsa', 'Nils Axel Viggo', 'Lindqvist Bergstrom Ekman Sandberg'],
  Finnish: ['Aino Helmi Venla', 'Eero Onni Veikko', 'Korhonen Virtanen Laine Salmi'],
  Dutch: ['Femke Sanne Lotte', 'Bram Joost Sander', 'Visser de_Wit Bakker Mulder'],
  German: ['Greta Annika Lena', 'Jonas Emil Konrad', 'Brandt Vogel Richter Keller'],
  French: ['Camille Odile Margaux', 'Etienne Bastien Remy', 'Moreau Lefevre Garnier Blanchet'],
  Italian: ['Chiara Bianca Livia', 'Matteo Enzo Luca', 'Moretti Conti Ferrara Greco'],
  Polish: ['Kasia Zofia Hania', 'Tomasz Jakub Marek', 'Kowalczyk Nowak Zielinski Wrona'],
  Ukrainian: ['Oksana Daryna Solomiya', 'Taras Bohdan Ostap', 'Shevchuk Kovalenko Bondar Melnyk'],
  Moroccan: ['Salma Hanae Imane', 'Youssef Karim Anas', 'Benali Tazi Alaoui Berrada'],
  Indian: ['Priya Anjali Meera Kavya', 'Arjun Rohan Vikram', 'Sharma Iyer Nair Kapoor Rao'],
  Japanese: ['Hana Yuki Aoi Rin', 'Haruto Ren Daichi Kenji', 'Takahashi Mori Ishikawa Fujita Sato'],
  Korean: ['Jiwoo Minseo Hayun', 'Joon Taeyang Minho', 'Kang Park Yoon Seo'],
  Chinese: ['Mei Xiulan Yating', 'Jun Haoran Wei', 'Zhao Lin Huang Chen'],
  Vietnamese: ['Linh Thuy Mai', 'Minh Quang Bao', 'Nguyen Tran Pham Vu'],
  Filipino: ['Tala Marisol Ligaya', 'Andres Rizal Jomar', 'Santos Bautista Dizon Mercado'],
  Navajo: ['Shandiin Nizhoni Dezba', 'Ashkii Sani Hosteen', 'Begay Yazzie Tsosie Benally'],
  Lakota: ['Wachiwi Winona Ehawee', 'Mahpiya Wanbli Mato', 'Ironcloud Whitebull Redshirt Standingelk'],
  Greenlandic: ['Nauja Pipaluk Arnaq Aviaja', 'Malik Minik Anori Inuk', 'Kleist Petersen Lynge Motzfeldt'],
  Samoan: ['Sina Lagi Moana Tala', 'Sione Tavita Malaki', 'Faleolo Leavasa Tuilagi Tamasese'],
  'Indian/Sikh': ['Gurpreet Simran Jasleen', 'Harjit Gurdeep Jaspal Manvir', 'Singh Gill Sandhu Dhillon Grewal'],
  Thai: ['Malee Ploy Kanya', 'Anan Somchai Niran', 'Srisai Chaiyasit Wongsa Rattana'],
  Iranian: ['Shirin Laleh Parisa', 'Dariush Kaveh Arash Siavash', 'Tehrani Farahani Rostami Karimi'],
  Turkish: ['Elif Defne Zeynep', 'Emre Kerem Tolga', 'Yilmaz Demir Aydin Kaya'],
  Jordanian: ['Rania Dalal Haneen', 'Tariq Zaid Faris', 'Haddad Masri Obeidat Rawashdeh'],
  Lebanese: ['Nour Yasmine Maya', 'Karim Ziad Elias', 'Khoury Saab Nassar Haddad'],
  Somali: ['Hodan Ifrah Sagal', 'Abdi Liban Guled', 'Warsame Farah Jama Abdullahi'],
  Cuban: ['Yanelis Odalys Marisela', 'Osvaldo Yoel Lazaro', 'Valdes Fuentes Quintana Pedroso'],
  Colombian: ['Valentina Catalina Luz', 'Andres Santiago Camilo', 'Restrepo Mosquera Cardona Palacios'],
  Mongolian: ['Sarnai Oyuna Bolormaa', 'Batu Temur Ganzorig Altan', 'Ganbold Dorjiin Batbayar Sukhbat'],
  Danish: ['Signe Karen Maja', 'Rasmus Anders Jeppe', 'Holm Kjaer Vestergaard Bech'],
  Icelandic: ['Sigrun Hildur Freyja', 'Bjarki Gunnar Einar', 'Thorsson Hallgrimsson Blondal Briem'],
  Peruvian: ['Killa Rosaura Milagros', 'Inti Wilmer Edgar', 'Quispe Mamani Huaman Condori'],
  Bolivian: ['Nayra Wara Elvira', 'Amaru Evaristo Ramiro', 'Choque Flores Ticona Mamani'],
  Guatemalan: ['Ixchel Marta Blanca', 'Balam Rodrigo Otto', 'Tzul Morales Ajanel Batz'],
  Tanzanian: ['Neema Zawadi Rehema', 'Juma Baraka Hamisi', 'Mushi Massawe Kimaro Lyimo'],
  'New Zealander': ['Aroha Kiri Tess', 'Tane Wiremu Finn', 'Ngata Walker Parata Hughes'],
};
const LIST = `m k4o Nigerian Ghanaian|m k3r Jamaican Haitian|f y1n Swedish Dutch Norwegian|m k4g Ghanaian Kenyan Senegalese|m b1n American Canadian|f i3w Indian Brazilian|f t1w Japanese Korean|m b1g French Polish
m k2w Korean Chinese|f i1r Japanese Korean|m r1n Scottish Irish|f g1d Finnish Norwegian|m b1d Ukrainian American|f k4w Ethiopian Brazilian|f b2w Vietnamese Filipino|m o1y Norwegian Irish
m g1o Canadian Scottish|f b3r Moroccan Mexican|m n1w Korean Polish|m y1n Dutch German|m b1g Irish American|f k4n Kenyan Ghanaian|f o1y Irish French|m k4d Nigerian South_African
f k4s Nigerian Ethiopian|m k2g Japanese Chinese|m y1n Swedish German|f g1w Finnish Ukrainian|m k3r Jamaican Brazilian|f k1g Japanese Chinese|m b2y Italian Mexican|f u1t Korean Japanese
m b1g British New_Zealander|f k1r Chinese Korean|m n1n British Canadian|f y1w Italian Dutch|m k4d South_African Haitian|f p1w Japanese French|n l1y Dutch New_Zealander|m k2t Vietnamese Filipino
f k3o Navajo|m k3o Lakota|f k2s Greenlandic Mongolian|f k2w Greenlandic|m g2w Greenlandic|f k2o Brazilian Colombian|f k3o Samoan|m k3n Indian
m k3w Indian/Sikh|m k3o Indian/Sikh|m k2n Vietnamese Thai|f k1r Chinese Japanese|m k2d Japanese Korean|n k2n Thai Filipino|m k2g Iranian Turkish|m k3o Moroccan Jordanian
m k3w Jordanian Lebanese|f k4t Ethiopian Somali|f k3y Cuban Brazilian|f k4r Ghanaian Nigerian|m k2r Mongolian Japanese|m k2g Mongolian Chinese|f k1n Chinese Korean|m k2d Korean Mongolian
f y1n Norwegian Danish|f y1n Swedish Icelandic|m y1g German Polish|f k1w Ukrainian French|m y1n Dutch Swedish|m y1d Norwegian Icelandic|f r1s Irish Scottish|m r1r Scottish Irish
m k2g Peruvian Bolivian|m k3n Mexican Peruvian|m k3g Mexican Guatemalan|m k3y Brazilian Colombian|m k4d Jamaican British|f k4o Kenyan Tanzanian|f k4n Kenyan South_African|m k4d Ghanaian Senegalese
m k3b Peruvian Bolivian|f k3b Navajo Lakota|n k3b Brazilian Jamaican|n k3b Jamaican Cuban|f k4b Senegalese Ghanaian|f k4b South_African Kenyan|f k4b Kenyan Ethiopian|f k4b British Nigerian
m k2b Italian Colombian|f k3b Mexican Colombian|m k2b Turkish Mexican|m k2b Mexican Peruvian|m k3b Lebanese Moroccan|m k2b Iranian Turkish|m k2b Italian Lebanese|m b2b American Italian
m b1b American British|f b1b Polish French|m b1b Canadian Irish|m b1b British Polish|f y1b German Danish|f y1b Swedish Dutch|m y1b Danish German|f y1b Finnish Norwegian
m k2b Korean Japanese|f k2b Japanese Chinese|m k2b Chinese Korean|m k2b Mongolian Lakota|m k3b Bolivian Peruvian|f k3b Bolivian Guatemalan|m k3b Guatemalan Navajo|f b3b Filipino Thai
m k3b Filipino Samoan|f k3b Navajo Lakota|m k3b Filipino Vietnamese|m k3b Thai Filipino|n y4b American Brazilian|f k3b Filipino Vietnamese|n k4b American Cuban|n b4b Brazilian Cuban
m k3v Jamaican Haitian|f k4v Senegalese American|m k4v Nigerian Ghanaian|m k4v American Haitian|f y4v American Cuban|f k4v Jamaican British|m k4v British Nigerian|m k3v Brazilian Cuban
f k4v Kenyan Somali|f k4v American Brazilian|f k4v Haitian Ghanaian|f k4v South_African Tanzanian|m k4v Senegalese American|m k4v American Cuban|f k3v Ethiopian Brazilian|f k4v Tanzanian Kenyan
f k4v Ghanaian Nigerian|m k4v Haitian Jamaican|f r3v American British|m g4v American Senegalese|f k4v Jamaican American|n k3v Brazilian South_African|m k4v Kenyan American|f k4v Nigerian Senegalese
m k4v Haitian Ghanaian|m k4v Tanzanian South_African|f k4v British Jamaican|m g4v Nigerian Jamaican|m k4v Ghanaian Kenyan|m k4v Somali Ethiopian|m g4v American Haitian|f k3v Cuban Brazilian
f k4v American Jamaican|f k4v Ethiopian Haitian|m k4v Jamaican Senegalese`;
export const FACES = LIST.split(/[|\n]/).map(t => { const [g, look, ...nat] = t.split(' '); return { g, hair: look[0], skin: +look[1], suit: look[2], nat: nat.map(n => n.replace('_', ' ')) }; });

// Everyone the story names, by unit id: portrait, nationality.
const NAMED = { ives: [10, 'Scottish'], sable: [24, 'Nigerian'], bram: [20, 'Irish'], noor: [17, 'Moroccan'], dov: [16, 'Canadian'], sina: [46, 'Samoan'], harjit: [48, 'Indian'], batu: [61, 'Mongolian'], ama: [59, 'Ghanaian'], arnaq: [43, 'Greenlandic'],
  vey: [102, 'Danish'], dask: [99, 'Hungarian'], lin: [100, 'German'], tam: [97, 'British'], orsk: [103, 'Finnish'],
  oda: [13, 'Jamaican'], teck: [28, 'Jamaican'], sunny: [1, 'Jamaican'], pim: [5, 'Jamaican'], wick: [36, 'Jamaican'],
  augusta: [35, 'Welsh'], rook: [30, 'Welsh'], bell: [38, 'Welsh'], tully: [15, 'Welsh'], nell: [22, 'Welsh'],
  odile: [130, 'Haitian'], tariq: [133, 'American'], imani: [128, 'Kenyan'], wren: [126, 'British'], perrin: [127, 'Brazilian'] };
// Some houses keep to their own: [first, last) in FACES. Everyone else is drawn from the open sheets. The Lodestars are all one family.
const KIN = { '': [0, 80], tidewall: [80, 120], lodestar: [120, 155] }, SURNAME = { lodestar: 'Lodestar' };
export const kept = foe => { const [a, z] = KIN[foe] || KIN['']; return FACES.map((_, i) => i).slice(a, z); };
export const known = id => NAMED[id] && { face: NAMED[id][0], g: FACES[NAMED[id][0]].g, nat: NAMED[id][1] };
// The part of a record that says who someone is. Copy it whenever a person changes hands.
export const who = p => ({ face: p.face, g: p.g, nat: p.nat, mask: p.mask });

// Rank and file: a helmet from assets/helmets.webp and a callsign, no face and no name, until one is captured or comes hunting.
const RANKS = {
  tidewall: [[6, 7, 18, 19, 21, 24, 29, 34], 'Buoy Gauge Sluice Ballast Caisson Rivet Bulkhead Weir Plumb Fender Groyne Spillway'],
  marrow: [[0, 1, 5, 8, 9, 12, 13, 14, 16, 17, 23, 26, 31, 32, 33], 'Gristle Knuckle Tallow Shank Suet Rind Cleaver Brisket Offal Sinew Jowl Hock'],
  cordite: [[2, 4, 10, 15, 20, 25, 27, 30, 35, 36, 38, 39], 'Fuse Cinder Primer Soot Flint Ember Powder Tinder Slag Clinker Charcoal Sulphur'],
  lodestar: [[40, 41, 42, 43, 44], 'Bearing Parallax Almanac Transit Declination Plumbline Gimbal Fathomer Zodiac Eclipse Syzygy Perigee'],
  choir: [[3, 11, 22, 28, 37], ''] };      // empty helmets, still in their seats
export const helmet = (foe, used, rng = Math.random) => { const all = RANKS[foe][0], free = all.filter(m => !used.has(m)); return pick(free.length ? free : all, rng); };
export function trooper(foe, used, names, rng = Math.random) { const all = RANKS[foe][1].split(' '), free = all.filter(n => !names.has(n)); return { name: free.length ? pick(free, rng) : `${pick(all, rng)} ${10 + Math.floor(rng() * 90)}`, mask: helmet(foe, used, rng) }; }

const pick = (a, rng) => a[Math.floor(rng() * a.length)];
// Someone new: a face nobody living has, a country that suits it, and a name from there.
export function stranger(faces, names, rng = Math.random, foe = '') {
  const all = kept(foe), free = all.filter(i => !faces.has(i)), face = pick(free.length ? free : all, rng), f = FACES[face], nat = pick(f.nat, rng), [w, m, last] = NAT[nat].map(t => t.split(' '));
  const first = f.g === 'f' ? w : f.g === 'm' ? m : [...w, ...m]; let name, n = 0; do name = `${pick(first, rng)} ${SURNAME[foe] || pick(last, rng)}`.replace('_', ' '); while (names.has(name) && ++n < 60);
  return { face, g: f.g, nat: nat.split('/')[0], name };
}
const PRO = { f: ['she', 'her', 'her'], m: ['he', 'him', 'his'], n: ['they', 'them', 'their'] };
// she/her words for a sentence about p: `${w.They} ${w.v('want')} it`
export const words = p => { const [they, them, their] = PRO[p?.g] || PRO.n, one = they !== 'they'; return { they, them, their, They: they[0].toUpperCase() + they.slice(1), both: `${they}/${them}`, v: t => one ? t + 's' : t }; };
