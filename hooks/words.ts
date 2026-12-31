import { type Clock, type Readings, at, costText, mainLimit, resetText } from './readings.js'

/** In the order the shaders number them. */
export const LANGS = ['en', 'de', 'fr', 'es', 'it', 'pt', 'nl'] as const
export type Lang = (typeof LANGS)[number]
export type SceneId = 'nordpol' | 'newyork' | 'tokyo' | 'malibu' | 'fuji' | 'teton' | 'shanghai' | 'rio' | 'paris'

type Words = {
  context: string
  hours: string
  unknown: string
  used: string
  free: string
  reset: string
  week: string
  spend: string
  cost: string
  help: string
  isOff: string
  isStill: string
  noSuch: string
  isDemo: string
  isSpent: string
  isFilled: string
}

const WORDS: Record<Lang, Words> = {
  en: { context: 'Context', hours: '5 hours', unknown: 'nothing measured yet', used: 'used', free: 'tokens left', reset: 'resets at', week: 'week', spend: 'Spending limit', cost: 'This session', help: 'Changes the sky: a scene, or on, off, still', isOff: 'Skybox is off. /skybox on brings it back.', isStill: 'The scene stands still, the readings go on.', noSuch: 'No such scene. There are', isDemo: 'A preview with made-up readings.', isSpent: 'Limit used up', isFilled: 'The limit is filled again' },
  de: { context: 'Kontext', hours: '5 Stunden', unknown: 'noch keine Messung', used: 'belegt', free: 'Tokens frei', reset: 'Reset', week: 'Woche', spend: 'Ausgabenlimit', cost: 'Diese Sitzung', help: 'Wechselt den Himmel: eine Szene oder an, aus, standbild', isOff: 'Skybox ist aus. Mit /skybox an kommt es zurück.', isStill: 'Die Szene steht still, die Anzeigen laufen weiter.', noSuch: 'Diese Szene gibt es nicht. Es gibt', isDemo: 'Vorschau mit erfundenen Werten.', isSpent: 'Limit erreicht', isFilled: 'Das Limit ist wieder frei' },
  fr: { context: 'Contexte', hours: '5 heures', unknown: 'pas encore de mesure', used: 'utilisés', free: 'tokens libres', reset: 'reset à', week: 'semaine', spend: 'Limite de dépenses', cost: 'Cette session', help: 'Change le ciel : une scène, ou on, off, still', isOff: 'Skybox est désactivé. /skybox on le ramène.', isStill: 'La scène est figée, les mesures continuent.', noSuch: 'Cette scène n’existe pas. Il y a', isDemo: 'Aperçu avec des valeurs inventées.', isSpent: 'Limite atteinte', isFilled: 'La limite est de nouveau libre' },
  es: { context: 'Contexto', hours: '5 horas', unknown: 'sin medición todavía', used: 'usado', free: 'tokens libres', reset: 'reset', week: 'semana', spend: 'Límite de gasto', cost: 'Esta sesión', help: 'Cambia el cielo: una escena, o on, off, still', isOff: 'Skybox está apagado. /skybox on lo trae de vuelta.', isStill: 'La escena está quieta, las lecturas siguen.', noSuch: 'Esa escena no existe. Hay', isDemo: 'Vista previa con valores inventados.', isSpent: 'Límite agotado', isFilled: 'El límite vuelve a estar libre' },
  it: { context: 'Contesto', hours: '5 ore', unknown: 'ancora nessuna misura', used: 'usato', free: 'token liberi', reset: 'reset', week: 'settimana', spend: 'Limite di spesa', cost: 'Questa sessione', help: 'Cambia il cielo: una scena, oppure on, off, still', isOff: 'Skybox è spento. /skybox on lo riporta.', isStill: 'La scena è ferma, le misure continuano.', noSuch: 'Questa scena non esiste. Ci sono', isDemo: 'Anteprima con valori inventati.', isSpent: 'Limite esaurito', isFilled: 'Il limite è di nuovo libero' },
  pt: { context: 'Contexto', hours: '5 horas', unknown: 'ainda sem medição', used: 'usado', free: 'tokens livres', reset: 'reset', week: 'semana', spend: 'Limite de gastos', cost: 'Esta sessão', help: 'Muda o céu: uma cena, ou on, off, still', isOff: 'O Skybox está desligado. /skybox on traz de volta.', isStill: 'A cena está parada, as leituras continuam.', noSuch: 'Essa cena não existe. Há', isDemo: 'Prévia com valores inventados.', isSpent: 'Limite esgotado', isFilled: 'O limite está livre de novo' },
  nl: { context: 'Context', hours: '5 uur', unknown: 'nog niets gemeten', used: 'gebruikt', free: 'tokens over', reset: 'reset', week: 'week', spend: 'Bestedingslimiet', cost: 'Deze sessie', help: 'Wisselt de lucht: een scène, of on, off, still', isOff: 'Skybox is uit. /skybox on brengt het terug.', isStill: 'De scène staat stil, de standen lopen door.', noSuch: 'Die scène bestaat niet. Er zijn', isDemo: 'Voorbeeld met verzonnen standen.', isSpent: 'Limiet bereikt', isFilled: 'De limiet is weer vrij' },
}
export const wordsOf = (lang: Lang): Words => WORDS[lang]

/** What a screen reader says of each scene. */
export const ALTS: Record<SceneId, Record<Lang, string>> = {
  nordpol: {
    en: 'Christmas night at the North Pole in fine pixel art: northern lights over a frozen fjord, a sleigh, and a lit cabin in the snow',
    de: 'Weihnachtsnacht am Nordpol in feinem Pixel-Art: Polarlicht über einem gefrorenen Fjord, ein Schlitten und eine beleuchtete Hütte im Schnee',
    fr: 'Nuit de Noël au pôle Nord en pixel art fin : aurore boréale sur un fjord gelé, un traîneau et une cabane éclairée dans la neige',
    es: 'Noche de Navidad en el Polo Norte en pixel art fino: aurora boreal sobre un fiordo helado, un trineo y una cabaña iluminada en la nieve',
    it: 'Notte di Natale al Polo Nord in pixel art fine: aurora boreale su un fiordo ghiacciato, una slitta e una baita illuminata nella neve',
    pt: 'Noite de Natal no Polo Norte em pixel art fino: aurora boreal sobre um fiorde gelado, um trenó e uma cabana iluminada na neve',
    nl: 'Kerstnacht op de Noordpool in fijne pixelart: noorderlicht boven een bevroren fjord, een slee en een verlichte hut in de sneeuw',
  },
  newyork: {
    en: 'New York at dusk in fine pixel art: a subway train on the lit Brooklyn Bridge, and One World Trade Center with its beacon',
    de: 'New York in der Dämmerung in feinem Pixel-Art: eine U-Bahn auf der leuchtenden Brooklyn Bridge und das One World Trade Center mit seinem Signallicht',
    fr: 'New York au crépuscule en pixel art fin : un métro sur le pont de Brooklyn illuminé et le One World Trade Center avec son feu',
    es: 'Nueva York al anochecer en pixel art fino: un metro en el puente de Brooklyn iluminado y el One World Trade Center con su baliza',
    it: 'New York al crepuscolo in pixel art fine: una metro sul ponte di Brooklyn illuminato e il One World Trade Center con il suo faro',
    pt: 'Nova York ao anoitecer em pixel art fino: um metrô na ponte do Brooklyn iluminada e o One World Trade Center com seu farol',
    nl: 'New York in de schemering in fijne pixelart: een metro op de verlichte Brooklyn Bridge en One World Trade Center met zijn baken',
  },
  tokyo: {
    en: 'Tokyo at night in fine pixel art: trails of light from the cars on a curving road, neon signs, a train and Tokyo Tower',
    de: 'Tokio bei Nacht in feinem Pixel-Art: Lichtspuren der Autos auf einer Kurve, Neonschilder, eine Bahn und der Tokyo Tower',
    fr: 'Tokyo la nuit en pixel art fin : traînées de lumière des voitures dans une courbe, enseignes au néon, un train et la tour de Tokyo',
    es: 'Tokio de noche en pixel art fino: estelas de luz de los coches en una curva, letreros de neón, un tren y la Torre de Tokio',
    it: 'Tokyo di notte in pixel art fine: scie di luce delle auto in curva, insegne al neon, un treno e la Tokyo Tower',
    pt: 'Tóquio à noite em pixel art fino: rastros de luz dos carros numa curva, letreiros de neon, um trem e a Torre de Tóquio',
    nl: 'Tokio bij nacht in fijne pixelart: lichtsporen van auto’s in een bocht, neonreclames, een trein en de Tokyo Tower',
  },
  malibu: {
    en: 'Malibu at sunset in fine pixel art: waves, a surfer, leaping dolphins, houses along the coast and a lifeguard tower with a flag',
    de: 'Malibu bei Sonnenuntergang in feinem Pixel-Art: Wellen, ein Surfer, springende Delfine, Häuser an der Küste und ein Wachturm mit Flagge',
    fr: 'Malibu au coucher du soleil en pixel art fin : vagues, un surfeur, dauphins, maisons sur la côte et une tour de sauveteurs avec drapeau',
    es: 'Malibú al atardecer en pixel art fino: olas, un surfista, delfines, casas en la costa y una torre de socorristas con bandera',
    it: 'Malibu al tramonto in pixel art fine: onde, un surfista, delfini, case sulla costa e una torretta con bandiera',
    pt: 'Malibu ao pôr do sol em pixel art fino: ondas, um surfista, golfinhos, casas na costa e uma torre de salva-vidas com bandeira',
    nl: 'Malibu bij zonsondergang in fijne pixelart: golven, een surfer, dolfijnen, huizen aan de kust en een reddingstoren met vlag',
  },
  fuji: {
    en: 'Mount Fuji at dawn in fine pixel art: the mountain and its reflection in a lake, a pagoda, cherry trees and petals on the wind',
    de: 'Der Fuji im Morgenrot in feinem Pixel-Art: der Berg und sein Spiegelbild im See, eine Pagode, Kirschbäume und Blütenblätter im Wind',
    fr: 'Le mont Fuji à l’aube en pixel art fin : la montagne et son reflet dans un lac, une pagode, des cerisiers et des pétales au vent',
    es: 'El monte Fuji al alba en pixel art fino: la montaña y su reflejo en un lago, una pagoda, cerezos y pétalos al viento',
    it: 'Il monte Fuji all’alba in pixel art fine: la montagna e il suo riflesso in un lago, una pagoda, ciliegi e petali nel vento',
    pt: 'O monte Fuji ao amanhecer em pixel art fino: a montanha e seu reflexo num lago, um pagode, cerejeiras e pétalas ao vento',
    nl: 'De Fuji bij dageraad in fijne pixelart: de berg en zijn spiegelbeeld in een meer, een pagode, kersenbomen en bloesem in de wind',
  },
  teton: {
    en: 'The Teton range in the last light in fine pixel art: grazing bison in golden grass, an old barn, a river and flocks of birds',
    de: 'Die Teton-Kette im letzten Licht in feinem Pixel-Art: grasende Bisons im goldenen Gras, eine alte Scheune, ein Fluss und Vogelschwärme',
    fr: 'La chaîne Teton à la dernière lumière en pixel art fin : bisons dans l’herbe dorée, une vieille grange, une rivière et des vols d’oiseaux',
    es: 'La cordillera Teton con la última luz en pixel art fino: bisontes en la hierba dorada, un viejo granero, un río y bandadas de aves',
    it: 'La catena del Teton nell’ultima luce in pixel art fine: bisonti nell’erba dorata, un vecchio fienile, un fiume e stormi di uccelli',
    pt: 'A cordilheira Teton na última luz em pixel art fino: bisões no capim dourado, um velho celeiro, um rio e bandos de aves',
    nl: 'De Tetons in het laatste licht in fijne pixelart: grazende bizons in goudkleurig gras, een oude schuur, een rivier en zwermen vogels',
  },
  shanghai: {
    en: 'Shanghai at night in fine pixel art: the towers of Pudong over the river, the Oriental Pearl Tower, boats, and two dragons of light in the sky',
    de: 'Shanghai bei Nacht in feinem Pixel-Art: die Türme von Pudong am Fluss, der Oriental Pearl Tower, Boote und zwei Drachen aus Licht am Himmel',
    fr: 'Shanghai la nuit en pixel art fin : les tours de Pudong sur le fleuve, la Perle de l’Orient, des bateaux et deux dragons de lumière dans le ciel',
    es: 'Shanghái de noche en pixel art fino: las torres de Pudong sobre el río, la Perla Oriental, barcos y dos dragones de luz en el cielo',
    it: 'Shanghai di notte in pixel art fine: le torri di Pudong sul fiume, la Perla d’Oriente, barche e due draghi di luce nel cielo',
    pt: 'Xangai à noite em pixel art fino: as torres de Pudong sobre o rio, a Pérola Oriental, barcos e dois dragões de luz no céu',
    nl: 'Shanghai bij nacht in fijne pixelart: de torens van Pudong aan de rivier, de Oriental Pearl Tower, boten en twee draken van licht in de lucht',
  },
  rio: {
    en: 'Rio de Janeiro at sunset in fine pixel art: Sugarloaf and its cable car, Christ on Corcovado, people playing ball on a beach, and paper kites',
    de: 'Rio de Janeiro bei Sonnenuntergang in feinem Pixel-Art: der Zuckerhut mit seiner Seilbahn, Christus auf dem Corcovado, Ballspieler am Strand und Papierdrachen',
    fr: 'Rio de Janeiro au coucher du soleil en pixel art fin : le Pain de Sucre et son téléphérique, le Christ sur le Corcovado, des joueurs de ballon sur une plage et des cerfs-volants',
    es: 'Río de Janeiro al atardecer en pixel art fino: el Pan de Azúcar y su teleférico, el Cristo en el Corcovado, gente jugando a la pelota en la playa y cometas de papel',
    it: 'Rio de Janeiro al tramonto in pixel art fine: il Pan di Zucchero e la sua funivia, il Cristo sul Corcovado, gente che gioca a palla in spiaggia e aquiloni di carta',
    pt: 'Rio de Janeiro ao pôr do sol em pixel art fino: o Pão de Açúcar e seu bondinho, o Cristo no Corcovado, gente jogando bola na praia e pipas de papel',
    nl: 'Rio de Janeiro bij zonsondergang in fijne pixelart: de Suikerbroodberg met zijn kabelbaan, Christus op de Corcovado, mensen met een bal op het strand en papieren vliegers',
  },
  paris: {
    en: 'Paris at dusk in fine pixel art: the Eiffel Tower, a bridge with lamps over the Seine, the glass roof of the Grand Palais, a cat on the wall and hot-air balloons',
    de: 'Paris in der Dämmerung in feinem Pixel-Art: der Eiffelturm, eine Brücke mit Laternen über der Seine, das Glasdach des Grand Palais, eine Katze auf der Mauer und Heißluftballons',
    fr: 'Paris au crépuscule en pixel art fin : la tour Eiffel, un pont et ses lampadaires sur la Seine, la verrière du Grand Palais, un chat sur le parapet et des montgolfières',
    es: 'París al anochecer en pixel art fino: la Torre Eiffel, un puente con farolas sobre el Sena, la cubierta de vidrio del Grand Palais, un gato en el pretil y globos aerostáticos',
    it: 'Parigi al crepuscolo in pixel art fine: la Torre Eiffel, un ponte con lampioni sulla Senna, il tetto di vetro del Grand Palais, un gatto sul parapetto e mongolfiere',
    pt: 'Paris ao anoitecer em pixel art fino: a Torre Eiffel, uma ponte com lampiões sobre o Sena, o teto de vidro do Grand Palais, um gato no parapeito e balões de ar quente',
    nl: 'Parijs in de schemering in fijne pixelart: de Eiffeltoren, een brug met lantaarns over de Seine, het glazen dak van het Grand Palais, een kat op de muur en luchtballonnen',
  },
}

// Where people read the time on a clock of twelve hours, after the Unicode locale data.
const TWELVE = /[-_](us|ca|au|nz|in|pk|bd|ph|eg|sa|ae|jo|co|kr|my|sg|hk|tw)\b/i
/** Whether a locale such as `en_US` or `de-DE@rg=dezzzz` goes by twelve hours. One without a region, such as plain `en`, says nothing. */
export const isTwelveIn = (locale: string | undefined): boolean | undefined =>
  locale === undefined || !/[-_][a-z]{2}\b/i.test(locale) ? undefined : TWELVE.test(locale)

const SPOKEN: readonly (readonly [RegExp, Lang])[] = [
  [/^(de\b|german|deutsch)/, 'de'],
  [/^(fr\b|french|fran)/, 'fr'],
  [/^(es\b|spanish|espa)/, 'es'],
  [/^(it\b|italian)/, 'it'],
  [/^(pt\b|portug)/, 'pt'],
  [/^(nl\b|dutch|nederl)/, 'nl'],
  [/^[a-z]{2}\b|^english/, 'en'],
]
/** The language behind a name such as `de-DE`, `fr_FR.UTF-8` or `German`. A language without words of its own gets English. */
export function langOf(name: string | undefined): Lang | undefined {
  const plain = (name ?? '').trim().toLowerCase().replaceAll('_', '-')
  return /^(c|posix)?($|\.)/.test(plain) ? undefined : SPOKEN.find(([test]) => test.test(plain))?.[1]
}

export function contextLine(readings: Readings, lang: Lang): string {
  const w = WORDS[lang]
  if (readings.context === undefined) {
    return `${w.context}: ${w.unknown}`
  }
  const free = readings.free === undefined ? '' : `, ${Math.round(readings.free / 1000)}k ${w.free}`
  return `${w.context}: ${Math.round(readings.context)} % ${w.used}${free}`
}

export function limitLine(readings: Readings, now: number, lang: Lang, clock: Clock): string {
  const w = WORDS[lang]
  const current = at(readings, now)
  const { limit, kind } = mainLimit(current)
  if (kind === 'cost' && current.cost !== undefined) {
    return `${w.cost}: ${costText(current.cost)}`
  }
  const name = kind === 'week' ? w.week.charAt(0).toUpperCase() + w.week.slice(1) : kind === 'spend' ? w.spend : w.hours
  if (limit === undefined) {
    return `${name}: ${w.unknown}`
  }
  const reset = limit.resetsAt === undefined ? '' : `, ${w.reset} ${resetText(limit.resetsAt, now, clock)}`
  const week = current.week === undefined || kind === 'week' ? '' : `, ${w.week} ${Math.round(current.week.used)} %`
  return `${name}: ${limit.used >= 100 ? w.isSpent : `${Math.min(99, Math.round(limit.used))} %`}${reset}${week}`
}

/** What a press on the bare backdrop asks for: the instrument on its side, if it fell on the upper third. */
export function pressLine(readings: Readings, press: { x: number; y: number }, now: number, lang: Lang, clock: Clock): string | undefined {
  if (press.y >= 0.34) {
    return undefined
  }
  return press.x < 0.5 ? contextLine(readings, lang) : limitLine(readings, now, lang, clock)
}
