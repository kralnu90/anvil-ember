/* ==========================================================================
   Anvil & Ember: icons.
   Small pictures drawn from text, one letter per pixel (see KEY). At start-up
   each becomes a CSS class, so <i class="ico i-anvil"></i> just works.
   ========================================================================== */
'use strict';

AE.icons = (function () {
  const { Pix, hash } = AE.pix;
  const KEY = {
    k: '#1a110c',
    w: '#fbeed3',
    W: '#ffffff',
    c: '#c9ae84',
    o: '#ff8a2b',
    O: '#c4541a',
    y: '#f5c04a',
    Y: '#b07a1c',
    r: '#e0452f',
    R: '#98251c',
    t: '#3dbfae',
    T: '#1f7a73',
    g: '#9aa6ae',
    G: '#5a6771',
    l: '#dbe4ea',
    b: '#9a6a3c',
    B: '#5e3b20',
    n: '#63b84e',
    N: '#2f6b2b',
    p: '#ff9cb5',
    u: '#7cc4f5',
    U: '#2f69a8',
    v: '#b07ae6'
  };

  const ART = {
    anvil: [
      '................',
      '................',
      '..kkkkkkkkkkkkk.',
      '.klllllllllllgk.',
      'kllggggggggggGk.',
      '.kkgggggggggGk..',
      '...kkgggggGkk...',
      '.....kgggGk.....',
      '.....kgggGk.....',
      '.....kgggGk.....',
      '....kggggGGk....',
      '...kgggggGGGk...',
      '..kllgggggGGGk..',
      '..kkkkkkkkkkkk..',
      '................',
      '................'
    ],
    gear: [
      '......kkkk......',
      '..kk.kllgk.kk...',
      '.kllkkllgkkggk..',
      '.klllllggggggk..',
      '..klllgggggGk...',
      '.kkllkkkkkgGkk..',
      'klllkk..kkgGGGk.',
      'kllgk....kgGGGk.',
      'klggk....kgGGGk.',
      'klggkk..kkgGGGk.',
      '.kkggkkkkkGGkk..',
      '..kggggGGGGGk...',
      '.kgggGGGGGGGGk..',
      '.kggkkGGGkkGGk..',
      '..kk.kGGGk.kk...',
      '......kkkk......'
    ],
    more: [
      '................',
      '................',
      '................',
      '................',
      '................',
      '.kkk..kkk..kkk..',
      'kwwwkkwwwkkwwwk.',
      'kwwckkwwckkwwck.',
      'kwcckkwcckkwcck.',
      '.kkk..kkk..kkk..',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................'
    ],
    back: [
      '................',
      '................',
      '......kk........',
      '.....kwk........',
      '....kwwk........',
      '...kwwwkkkkkkk..',
      '..kwwwwwwwwwwwk.',
      '.kwwwwwwwwwwwwk.',
      '..kccccccccccck.',
      '...kccckkkkkkk..',
      '....kcck........',
      '.....kck........',
      '......kk........',
      '................',
      '................',
      '................'
    ],
    pause: [
      '................',
      '................',
      '..kkkkk.kkkkk...',
      '..kwwck.kwwck...',
      '..kwwck.kwwck...',
      '..kwwck.kwwck...',
      '..kwwck.kwwck...',
      '..kwwck.kwwck...',
      '..kwwck.kwwck...',
      '..kwwck.kwwck...',
      '..kwwck.kwwck...',
      '..kwwck.kwwck...',
      '..kkkkk.kkkkk...',
      '................',
      '................',
      '................'
    ],
    play: [
      '................',
      '...kk...........',
      '...kwkk.........',
      '...kwwwkk.......',
      '...kwwwwwkk.....',
      '...kwwwwwwwkk...',
      '...kwwwwwwwwwk..',
      '...kwwwwwwwwwwk.',
      '...kwwwwwwwwwk..',
      '...kwwwwwwwck...',
      '...kwwwwwck.....',
      '...kwwwck.......',
      '...kwck.........',
      '...kk...........',
      '................',
      '................'
    ],
    book: [
      '................',
      '................',
      '.kkkkkk.kkkkkk..',
      'kwwwwwwkwwwwwwk.',
      'kwccccwkwccccwk.',
      'kwwwwwwkwwwwwwk.',
      'kwccccwkwccccwk.',
      'kwwwwwwkwwwwwwk.',
      'kwcccwwkwcccwwk.',
      'kwwwwwwkwwwwwwk.',
      'kwwwwwwkwwwwwwk.',
      'koooooowooooook.',
      '.kkkkkkokkkkkk..',
      '.......k........',
      '................',
      '................'
    ],
    star: [
      '.......kk.......',
      '......kyyk......',
      '......kyyk......',
      '.....kywwyk.....',
      '.kkkkkywwykkkkk.',
      'kyyyyywwwwyyyyyk',
      '.kyywwwwwwwwyyk.',
      '..kyywwwwwwyyk..',
      '...kyywwwwyyk...',
      '...kywwwwwwyk...',
      '..kyywwyywwyyk..',
      '..kywyykkyywyk..',
      '.kyyykk..kkyyyk.',
      '.kkkk......kkkk.',
      '................',
      '................'
    ],
    scroll: [
      '................',
      '..kkkkkkkkkkk...',
      '.kwwwwwwwwwwck..',
      '.kwkkkwwwwwwck..',
      '..k..kwBBBBwck..',
      '.....kwwwwwwck..',
      '.....kwBBBBwck..',
      '.....kwwwwwwck..',
      '.....kwBBBwwck..',
      '.....kwwwwwwck..',
      '.....kwBBBBwck..',
      '...kkkkkkkkwckk.',
      '..kwwwwwwwwkcwk.',
      '..kccccccccckck.',
      '...kkkkkkkkkkk..',
      '................'
    ],
    letter: [
      '................',
      '................',
      '.kkkkkkkkkkkkkk.',
      'kwwwwwwwwwwwwwwk',
      'kwkwwwwwwwwwwkwk',
      'kwwkwwwwwwwwkwwk',
      'kwwwkwwwwwwkwwwk',
      'kwwwwkwwwwkwwwwk',
      'kwwwkwkkkkwkwwwk',
      'kwwkwwwrrwwwkwwk',
      'kwkwwwwrrwwwwkwk',
      'kcccccccccccccck',
      '.kkkkkkkkkkkkkk.',
      '................',
      '................',
      '................'
    ],
    mug: [
      '................',
      '....c...c.......',
      '.....c...c......',
      '....c...c.......',
      '.kkkkkkkkkkk....',
      '.kwwwwwwwwckkk..',
      '.kwrrwrrwwckwwk.',
      '.kwrrrrrwwck.kwk',
      '.kwrrrrrwwck.kwk',
      '.kwwrrrwwwckwwk.',
      '.kwwwrwwwwckkk..',
      '.kwwwwwwwwck....',
      '.kcccccccccck...',
      '..kkkkkkkkkk....',
      '................',
      '................'
    ],
    refresh: [
      '................',
      '.....kkkkk..kk..',
      '...kkttttTkktk..',
      '..kttkkkkktttk..',
      '.kttk....kkttk..',
      '.ktk....kkkkkk..',
      '.kkk............',
      '................',
      '............kkk.',
      '..kkkkkk....ktk.',
      '..kttkk....kttk.',
      '..ktttkkkkkttk..',
      '..ktkkTttttkk...',
      '..kk..kkkkk.....',
      '................',
      '................'
    ],
    install: [
      '......kkkk......',
      '......kwwk......',
      '......kwwk......',
      '......kwwk......',
      '......kwwk......',
      '...kkkkwwkkkk...',
      '....kwwwwwwk....',
      '.....kwwwwk.....',
      '......kwwk......',
      '.kk....kk....kk.',
      '.kok........kok.',
      '.kok........kok.',
      '.kookkkkkkkkook.',
      '.koooooooooooOk.',
      '..kkkkkkkkkkkk..',
      '................'
    ],
    music: [
      '................',
      '.....kkkkkkkkk..',
      '.....kwwwwwwwk..',
      '.....kwwwwwwwk..',
      '.....kwkkkkkwk..',
      '.....kwk...kwk..',
      '.....kwk...kwk..',
      '.....kwk...kwk..',
      '.....kwk...kwk..',
      '...kkkwk.kkkwk..',
      '..kwwwwkkwwwwk..',
      '..kwwwckkwwwck..',
      '..kwwck.kwwck...',
      '...kkk...kkk....',
      '................',
      '................'
    ],
    sound: [
      '................',
      '.......kk.......',
      '......kwk...w...',
      '.....kwwk....w..',
      '.kkkkwwwk..w..w.',
      '.kwwwwwwk...w.w.',
      '.kwwwwwwk...w.w.',
      '.kwwwwwwk...w.w.',
      '.kcccccck...w.w.',
      '.kkkkccck..w..w.',
      '.....kcck....w..',
      '......kck...w...',
      '.......kk.......',
      '................',
      '................',
      '................'
    ],
    hand: [
      '......kk........',
      '.....kwwkkk.....',
      '.....kwwkwwk....',
      '..kk.kwwkwwkkk..',
      '.kwwkkwwkwwkwwk.',
      '.kwwkkwwkwwkwwk.',
      '.kwwwkwwwwwkwwk.',
      '..kwwkwwwwwwwwk.',
      '..kwwwwwwwwwwwk.',
      '...kwwwwwwwwwck.',
      '...kwwwwwwwwck..',
      '....kwwwwwwwck..',
      '....kcwwwwwck...',
      '.....kcccccck...',
      '.....kkkkkkk....',
      '................'
    ],
    motion: [
      '................',
      '................',
      '........kkkkk...',
      '.......kooooOk..',
      '.www..koowoooOk.',
      '......koowoooOk.',
      'wwwww.koooooooOk',
      '......koooooOOk.',
      '..www.koooooOOk.',
      '.......kooooOk..',
      '........kkkkk...',
      '................',
      '................',
      '................',
      '................',
      '................'
    ],
    text: [
      '................',
      '................',
      '....kk..........',
      '...kwwk.........',
      '...kwwk.........',
      '..kwkkwk........',
      '..kwk.kwk.kkkk..',
      '..kwkkkwkkwwwwk.',
      '.kwwwwwwwkkkkwk.',
      '.kwkkkkkwkwwwwk.',
      '.kwk...kwkwkkwk.',
      '.kwk...kwkwkkwk.',
      '.kwk...kwkwwwwk.',
      '..k.....k.kkkk..',
      '................',
      '................'
    ],
    bin: [
      '................',
      '.....kkkkkk.....',
      '..kkkkggggkkkk..',
      '.kllggggggggGGk.',
      '..kkkkkkkkkkkk..',
      '..klgggggggGGk..',
      '..klgkggkggkGk..',
      '..klgkggkggkGk..',
      '..klgkggkggkGk..',
      '..klgkggkggkGk..',
      '..klgkggkggkGk..',
      '..klgkggkggkGk..',
      '..klgggggggGGk..',
      '...kkkkkkkkkk...',
      '................',
      '................'
    ],
    gallery: [
      '.kkkkkkkkkkkkkk.',
      'kyyyyyyyyyyyyyYk',
      'kyBBBBBBBBBBBBYk',
      'kyBBBBBBBBlBBBYk',
      'kyBBBBBBBlwBBBYk',
      'kyBBBBBBlwBBBBYk',
      'kyBBBBBlwBBBBBYk',
      'kyBBoBlwBBBBBBYk',
      'kyBBooBBBBBBBBYk',
      'kyBBBooBBBBBBBYk',
      'kyBBbBooBBBBBBYk',
      'kyBbBBBBBBBBBBYk',
      'kyBBBBBBBBBBBBYk',
      'kYYYYYYYYYYYYYYk',
      '.kkkkkkkkkkkkkk.',
      '................'
    ],
    tools: [
      '.kkkk......kkk..',
      'klllgk....kllgk.',
      'kllggGk..kllgkk.',
      '.kggGGkkkllgk...',
      '..kkGkbkllgk....',
      '....kbkllgk.....',
      '.....kllgk......',
      '....kllgkbk.....',
      '...kllgk.kbk....',
      '..kllgk...kbk...',
      '.klgkk.....kbk..',
      '.kgk........kbk.',
      '.kk..........kBk',
      '..............kk',
      '................',
      '................'
    ],
    door: [
      '...kkkkkkkkkk...',
      '..kbbbbbbbbbBk..',
      '..kbBBBkBBBBBk..',
      '..kbbbBkbbbBBk..',
      '..kbbbBkbbbBBk..',
      '..kbbbBkbbbBBk..',
      '..kbbbBkbbbBBk..',
      '..kBBBBkBBBBBk..',
      '..kbbbBkbyyBBk..',
      '..kbbbBkbyyBBk..',
      '..kbbbBkbbbBBk..',
      '..kbbbBkbbbBBk..',
      '..kbbbBkbbbBBk..',
      '..kBBBBkBBBBBk..',
      '.kkkkkkkkkkkkkk.',
      '................'
    ],
    lock: [
      '................',
      '.....kkkkkk.....',
      '....kggggGGk....',
      '...kggkkkkGGk...',
      '...kgk....kGk...',
      '...kgk....kGk...',
      '..kkkkkkkkkkkk..',
      '.kyyyyyyyyyyYYk.',
      '.kyyyyykkyyyYYk.',
      '.kyyyykkkkyyYYk.',
      '.kyyyyykkyyyYYk.',
      '.kyyyyykkyyyYYk.',
      '.kyyyyyyyyyyYYk.',
      '..kkkkkkkkkkkk..',
      '................',
      '................'
    ],
    tick: [
      '................',
      '................',
      '............kk..',
      '...........knnk.',
      '..........knnnk.',
      '.kk......knnnk..',
      'knnk....knnnk...',
      'knnnk..knnnk....',
      '.knnnkknnnk.....',
      '..knnnnnnk......',
      '...knnnnk.......',
      '....knnk........',
      '.....kk.........',
      '................',
      '................',
      '................'
    ],
    dice: [
      '................',
      '..kkkkkkkkkkkk..',
      '.kwwwwwwwwwwwck.',
      '.kwkkwwwwwkkwck.',
      '.kwkkwwwwwkkwck.',
      '.kwwwwwwwwwwwck.',
      '.kwwwwwkkwwwwck.',
      '.kwwwwwkkwwwwck.',
      '.kwwwwwwwwwwwck.',
      '.kwkkwwwwwkkwck.',
      '.kwkkwwwwwkkwck.',
      '.kwwwwwwwwwwwck.',
      '.kcccccccccccck.',
      '..kkkkkkkkkkkk..',
      '................',
      '................'
    ],
    quill: [
      '.............kk.',
      '...........kkwk.',
      '.........kkwwwk.',
      '........kwwwwk..',
      '.......kwwwwck..',
      '......kwwwwck...',
      '.....kwwwwcck...',
      '....kwwwwcck....',
      '....kwwcwck.....',
      '...kwwcwck......',
      '...kwcwkk.......',
      '..kcckk.........',
      '..kckk..........',
      '.kk....kkkkkkk..',
      '.k....kUUUUUUUk.',
      '................'
    ],
    home: [
      '................',
      '.......kk.......',
      '.....kkrrkk.....',
      '....krrrrrrk....',
      '..kkrrrrrrrrkk..',
      '.krrrrrrrrrrrrk.',
      'kkkkwwwwwwwwkkkk',
      '..kwwwwwwwwwck..',
      '..kwkkkwwuuwck..',
      '..kwbBkwwuuwck..',
      '..kwbBkwwwwwck..',
      '..kwbBkwwwwwck..',
      '..kwbBkwwwwwck..',
      '..kkkkkkkkkkkk..',
      '................',
      '................'
    ],
    gift: [
      '................',
      '...kk....kk.....',
      '..kyyk..kyyk....',
      '..kykyyyykyk....',
      '.kkkkkyykkkkkk..',
      'krrrrryyrrrrrRk.',
      'krrrrryyrrrrrRk.',
      '.kkkkkyykkkkkk..',
      '.krrrryyrrrrRk..',
      '.krrrryyrrrrRk..',
      '.krrrryyrrrrRk..',
      '.krrrryyrrrrRk..',
      '.krrrryyrrrrRk..',
      '..kkkkkkkkkkk...',
      '................',
      '................'
    ],
    cat: [
      '................',
      '.kk..........kk.',
      '.kGk........kok.',
      '.kGGkkkkkkkkook.',
      '.kGGGGGGGGGoook.',
      'kGGGGGGGGGGGoook',
      'kGGykGGGGkyGGGGk',
      'kGGykGGGGkyGGGGk',
      'kGGGGGppGGGGGGGk',
      'kwGGGGkkGGGGGwGk',
      '.kGGGkGGkGGGGGk.',
      '..kkGGGGGGGGkk..',
      '....kkkkkkkk....',
      '................',
      '................',
      '................'
    ],

    // heat zones
    cold: [
      '................',
      '.......uu.......',
      '....u..uu..u....',
      '.....u.uu.u.....',
      '.......uu.......',
      '.u..u..uu..u..u.',
      '..u..u.uu.u..u..',
      '...u..uuuu..u...',
      '.uuuuuuWWuuuuuu.',
      '...u..uuuu..u...',
      '..u..u.uu.u..u..',
      '.u..u..uu..u..u.',
      '.......uu.......',
      '.....u.uu.u.....',
      '....u..uu..u....',
      '.......uu.......'
    ],
    warm: [
      '................',
      '.......k........',
      '......kok.......',
      '......kook......',
      '.....koook......',
      '.....kooyok.....',
      '....kooyyok.....',
      '....kooyyook....',
      '...kooyywyok....',
      '...kooywwyok....',
      '...kooywwyok....',
      '....kooyyok.....',
      '.....kkkkk......',
      '................',
      '................',
      '................'
    ],
    hot: [
      '.......k........',
      '......krk.......',
      '..k...krrk......',
      '.krk.krrrk..k...',
      '.krrkrrorrkkrk..',
      '..krrrooorrrrk..',
      '.krrooooorrorrk.',
      '.krooyyooooorrk.',
      'krrooyyyyyooork.',
      'krooyywwwyyoork.',
      'krooywwwwwyoork.',
      'krrooywwwyoorrk.',
      '.krrooyyyoorrk..',
      '..kkrroooorrkk..',
      '....kkkkkkkk....',
      '................'
    ],
    steam: [
      '................',
      '...ww.....ww....',
      '....ww.....ww...',
      '....ww.....ww...',
      '...ww..ww.ww....',
      '..ww..ww..ww....',
      '..ww..ww...ww...',
      '...ww..ww..ww...',
      '...ww..ww.ww....',
      '..ww..ww..ww....',
      '................',
      '.kkkkkkkkkkkkkk.',
      'kuuuuuuuuuuuuuUk',
      '.kUUUUUUUUUUUUk.',
      '..kkkkkkkkkkkk..',
      '................'
    ],

    // stats
    power: [
      '........kkkkk...',
      '.......kooook...',
      '......kooook....',
      '.....kooook.....',
      '....koooook.....',
      '...koooookkkk...',
      '...koooooooyk...',
      '....kkkkoooyk...',
      '......koooyk....',
      '.....koooyk.....',
      '.....kooyk......',
      '....kooyk.......',
      '....koyk........',
      '....kyk.........',
      '....kk..........',
      '................'
    ],
    edge: [
      '............kkk.',
      '...........klwk.',
      '..........klwGk.',
      '.........klwGk..',
      '........klwGk...',
      '.......klwGk....',
      '......klwGk.....',
      '.....klwGk......',
      '....klwGk.......',
      '..kkkwGk........',
      '.kYkkGk.........',
      '..kYkk..........',
      '.kbkYk..........',
      'kbk.kk..........',
      'kk..............',
      '................'
    ],
    heart: [
      '................',
      '..kkkk...kkkk...',
      '.kpprrk.krrrRk..',
      'kpwprrrkrrrrrRk.',
      'kpprrrrrrrrrrRk.',
      'krrrrrrrrrrrrRk.',
      'krrrrrrrrrrrrRk.',
      '.krrrrrrrrrrRk..',
      '..krrrrrrrrRk...',
      '...krrrrrrRk....',
      '....krrrrRk.....',
      '.....krrRk......',
      '......kRk.......',
      '.......k........',
      '................',
      '................'
    ],

    // traits
    light: [
      '............kkk.',
      '..........kkwwk.',
      '.........kwwwwk.',
      '........kwwwwk..',
      '.......kwwwwck..',
      '......kwwwwck...',
      '.....kwwwccck...',
      '....kwwwcwwk....',
      '....kwwcwwck....',
      '...kwwcwwck.....',
      '...kwcwwck......',
      '...kcwcck.......',
      '..kckkkk........',
      '.kck............',
      '.kk.............',
      '................'
    ],
    glow: [
      '.......y........',
      '..y....y....y...',
      '...y.......y....',
      '.....kkkkk......',
      '....kyyyyyk.....',
      '...kyywwyyyk....',
      '...kywwwwyyk....',
      'yy.kywwwwyyk.yy.',
      '...kyywwyyyk....',
      '...kyyyyyyyk....',
      '....kyyyyyk.....',
      '.....kkkkk......',
      '...y.......y....',
      '..y....y....y...',
      '.......y........',
      '................'
    ],
    lasting: [
      '..kkkkkkkkkkk...',
      '..kYyyyyyyyYk...',
      '...kkkkkkkkk....',
      '...klwwwwwlk....',
      '...klyyyyylk....',
      '....klyyylk.....',
      '.....klylk......',
      '......klk.......',
      '.....klylk......',
      '....klwywlk.....',
      '...klwwywwlk....',
      '...klwyyywlk....',
      '...klyyyyylk....',
      '...kkkkkkkkk....',
      '..kYyyyyyyyYk...',
      '..kkkkkkkkkkk...'
    ],
    keen: [
      '................',
      '...k............',
      '..kyk........kk.',
      '.kyWyk......klk.',
      '..kyk......klwk.',
      '...k......klwGk.',
      '.........klwGk..',
      '........klwGk...',
      '.......klwGk....',
      '......klwGk.....',
      '.....klwGk......',
      '....klwGk.......',
      '...klwGk........',
      '..klwGk.........',
      '..kkkk..........',
      '................'
    ],
    comfy: [
      '................',
      '................',
      '.kk..........kk.',
      'kttkkkkkkkkkkttk',
      'ktttttttttttttTk',
      '.ktttttttttttTk.',
      '.kttttttttttTTk.',
      '.ktttttyytttTTk.',
      '.ktttttyytttTTk.',
      '.kttttttttttTTk.',
      '.ktttttttttTTTk.',
      'ktttTTTTTTTTTTTk',
      'kTTkkkkkkkkkkTTk',
      '.kk..........kk.',
      '................',
      '................'
    ],
    fancy: [
      '................',
      '................',
      '.kkkk.....kkkk..',
      'kvvvvkk.kkvvvvk.',
      'kvvvvvvkvvvvvvk.',
      'kvvvvvkvkvvvvvk.',
      'kvvvvvkvkvvvvvk.',
      'kvvvvvvkvvvvvvk.',
      'kvvvvkk.kkvvvvk.',
      '.kkkkvk.kvkkkk..',
      '...kvvk.kvvk....',
      '..kvvk...kvvk...',
      '..kvk.....kvk...',
      '..kk.......kk...',
      '................',
      '................'
    ],
    lucky: [
      '................',
      '....kk....kk....',
      '...knnkkkknnk...',
      '..knnnnknnnnnk..',
      '..knnnnnnnnnnk..',
      '...knnnnnnnnk...',
      '....knnnnnnk....',
      '...knnnnnnnnk...',
      '..knnnnnnnnnnk..',
      '..knnnnknnnnnk..',
      '...knnkkNknnk...',
      '....kk..kNkk....',
      '.........kNk....',
      '..........kNk...',
      '...........kk...',
      '................'
    ],
    quiet: [
      '................',
      '.....kkkk.......',
      '...kkwwk....www.',
      '..kwwwk......w..',
      '..kwwk......w...',
      '.kwwwk.....www..',
      '.kwwk...........',
      '.kwwk...........',
      '.kwwwk..........',
      '.kwwwwk.....k...',
      '..kwwwwkkkkkwk..',
      '..kwwwwwwwwwck..',
      '...kkwwwwwwck...',
      '.....kkkkkkk....',
      '................',
      '................'
    ],
    hefty: [
      '................',
      '......kkkk......',
      '.....kggGGk.....',
      '....kgkkkkGk....',
      '....kgk..kGk....',
      '...kkkkkkkkkk...',
      '..kllgggggGGGk..',
      '..klgggggggGGk..',
      '.kllgggggggGGGk.',
      '.klggggggggGGGk.',
      '.klgggggggggGGk.',
      'kllggggggggGGGGk',
      'klgggggggggGGGGk',
      'kgggggggggGGGGGk',
      '.kkkkkkkkkkkkkk.',
      '................'
    ],
    humble: [
      '................',
      '................',
      '.....kkkkkk.....',
      '...kkbbbbbbkk...',
      '..kbbbwbbwbbbk..',
      '.kbbwbbbbbbwbbk.',
      '.kbbbbbbbbbbbBk.',
      'kbbbbbbbbbbbbBBk',
      'kbbbbbbbbbbbBBBk',
      'kBBBBBBBBBBBBBBk',
      'kwwwwwwwwwwwwwck',
      '.kkkkkkkkkkkkkk.',
      '................',
      '................',
      '................',
      '................'
    ],

    // weapon types
    sword: [
      '.............kkk',
      '............klwk',
      '...........klwlk',
      '..........klwlk.',
      '.........klwlk..',
      '........klwlk...',
      '.......klwlk....',
      '......klwlk.....',
      '.....klwlk......',
      '.kk.klwlk.......',
      '.kYkklgk........',
      '..kYkkk.........',
      '...kYk..........',
      '..kbkYk.........',
      '.kbk.kYk........',
      'kyk...kk........'
    ],
    axe: [
      '.....kkkk.......',
      '...kklllgk.kk...',
      '..klllggggkbk...',
      '..kllggggkbBk...',
      '..klggggkbBk....',
      '..klgggkbBk.....',
      '...kggkbBgk.....',
      '....kkbBgGk.....',
      '.....kbBkk......',
      '....kbBk........',
      '...kbBk.........',
      '..kbBk..........',
      '.kbBk...........',
      '.kBk............',
      '..k.............',
      '................'
    ],
    dagger: [
      '................',
      '..........kkk...',
      '.........klwk...',
      '........klwGk...',
      '.......klwGk....',
      '......klwGk.....',
      '.....klwGk......',
      '..kk.klGk.......',
      '..kYkkkk........',
      '...kYk..........',
      '...kkYk.........',
      '..kbkkYk........',
      '.kbBk.kk........',
      '.kyk............',
      '..k.............',
      '................'
    ],
    spear: [
      '............kkkk',
      '..........kklwwk',
      '.........klwwwlk',
      '.........kwwwlk.',
      '........kkwwlk..',
      '.......kYkklk...',
      '......kbBkYkk...',
      '.....kbBk.kk....',
      '....kbBk........',
      '...kbBk.........',
      '..kbBk..........',
      '.kbBk...........',
      'kbBk............',
      'kBk.............',
      '.k..............',
      '................'
    ],
    hammer: [
      '....kkk...kkk...',
      '...klllkkkllgk..',
      '..klllgYyYlggGk.',
      '..kllggYyYgggGk.',
      '..klgggYyYgggGk.',
      '..kgggGYyYggGGk.',
      '...kGGkYyYkGGk..',
      '....kkkbBkkkk...',
      '......kbBk......',
      '......kbBk......',
      '......kbBk......',
      '......kbBk......',
      '......kbBk......',
      '......kbBk......',
      '......kYYk......',
      '.......kk.......'
    ],
    shield: [
      '................',
      '.kkkkkkkkkkkkkk.',
      '.kttttttyTTTTTk.',
      '.kttttttyTTTTTk.',
      '.kttttttyTTTTTk.',
      '.ktttttyyyTTTTk.',
      '.kyyyyyywyyyyyk.',
      '.kTTTTTyyyttttk.',
      '.kTTTTTTyttttTk.',
      '..kTTTTTyttttk..',
      '..kTTTTTytttTk..',
      '...kTTTTyttTk...',
      '....kTTTytTk....',
      '.....kkTyTk.....',
      '.......kkk......',
      '................'
    ],

    // upgrades and odds and ends
    bellows: [
      '................',
      '..........kkk...',
      '......kkkkbBBk..',
      '....kkbbbbbBBk..',
      '..kkrrrrrrBBBk..',
      '.kgkrrRrRrrBBkk.',
      'kggkRrrRrRrRBbbk',
      '.kgkrrRrRrrBBkk.',
      '..kkRrrRrRBBBk..',
      '....kkbbbbbBBk..',
      '......kkkkbBBk..',
      '..........kkk...',
      '................',
      '................',
      '................',
      '................'
    ],
    barrel: [
      '................',
      '....kkkkkkkk....',
      '..kkuuuuuuuukk..',
      '.kuWuuuuuuuuuuk.',
      '.kbkkuuuuuukkBk.',
      '.kbbbkkkkkkBBBk.',
      '.kgggggggggGGGk.',
      '.kbbBbbBbbBbBBk.',
      '.kbbBbbBbbBbBBk.',
      '.kbbBbbBbbBbBBk.',
      '.kgggggggggGGGk.',
      '.kbbBbbBbbBbBBk.',
      '..kbBbbBbbBbBk..',
      '...kkkkkkkkkk...',
      '................',
      '................'
    ],
    shelf: [
      '................',
      '..k..kk.....kk..',
      '.klk.kyk...krrk.',
      '.klk.kyyk.krrRRk',
      '.klk.kyk..krRRRk',
      '.kYkkkykkkkkRRkk',
      '..kbbbbbbbbbbbbk',
      'kbbbbbbbbbbbbbbk',
      'kBBBBBBBBBBBBBBk',
      '.kkBBkkkkkkkBBkk',
      '..kBk.......kBk.',
      '..kk.........kk.',
      '................',
      '................',
      '................',
      '................'
    ],
    catbed: [
      '................',
      '................',
      '....kk....kk....',
      '...kGGkkkkook...',
      '...kGGGGGGook...',
      '.kkkGkGGGkGokkk.',
      'kttkGGGppGGGkttk',
      'ktttkGGGGGGktttk',
      'kttttkkkkkkttttk',
      'kTtttttttttttTTk',
      'kTTTTTTTTTTTTTTk',
      '.kTTTTTTTTTTTTk.',
      '..kkkkkkkkkkkk..',
      '................',
      '................',
      '................'
    ],
    sign: [
      'kkkkkkkkkkkkkkk.',
      'kBBBBBBBBBBBBBk.',
      'kkkkgkkkkkkgkkk.',
      '....g......g....',
      '..kkgkkkkkkgkkk.',
      '.kbbbbbbbbbbbbBk',
      '.kbllllllllllbBk',
      '.kbbllllllllbbBk',
      '.kbbbbllllbbbbBk',
      '.kbbbbbllbbbbbBk',
      '.kbbbbbllbbbbbBk',
      '.kbbbbllllbbbbBk',
      '.kbbbllllllbbbBk',
      '.kBBBBBBBBBBBBBk',
      '..kkkkkkkkkkkkk.',
      '................'
    ],
    hood: [
      '.......kk.......',
      '.....kkTTkk.....',
      '....kTTTTTTk....',
      '...kTTkkkkTTk...',
      '..kTTkkkkkkTTk..',
      '..kTkkkkkkkkTk..',
      '..kTkkykkykkTk..',
      '..kTkkykkykkTk..',
      '..kTkkkkkkkkTk..',
      '..kTTkkkkkkTTk..',
      '.kTTTTkkkkTTTTk.',
      '.kTTTTTTTTTTTTk.',
      'kTTTTTTooTTTTTTk',
      'kTTTTTTooTTTTTTk',
      '.kkkkkkkkkkkkkk.',
      '................'
    ]
  };

  const made = {};
  function get(name) {
    if (made[name]) return made[name];
    let p;
    if (name === 'next') p = get('back').flipped();
    else if (name === 'anvilgold') {
      p = new Pix(16, 16);
      p.art(0, 0, ART.anvil, Object.assign({}, KEY, { l: '#fff2b8', g: '#f5c04a', G: '#b07a1c' }));
    } else if (name.startsWith('m-')) p = metalIcon(name.slice(2));
    else if (name.startsWith('g-')) p = gemIcon(name.slice(2));
    else if (name.startsWith('h-')) p = gripIcon(name.slice(2));
    else {
      p = new Pix(16, 16);
      p.art(0, 0, ART[name], KEY);
    }
    return (made[name] = p);
  }

  /* ---------- 24-pixel icons made from the real materials ---------- */
  function metalIcon(key) {
    const p = new Pix(24, 24),
      W = AE.weapons,
      pal = W.METAL[key],
      d = { material: key, grade: 2, seed: 6, type: 'shield' };
    const paint = (lift) => (x, y) => {
      const c = W.metalPaint(d, x * 1.5, (y - 12) * 1.5, (y - 12) / 12, false);
      return lift ? AE.pix.mix(c, lift > 0 ? '#ffffff' : '#000000', Math.abs(lift)) : c;
    };
    if (key === 'scrap') {
      // a bent horseshoe, some nails and hope
      p.part(
        (x, y) => {
          const r = Math.hypot(x - 10, (y - 10) * 0.95);
          return r <= 8.4 && r >= 4.4 && !(y > 13 && Math.abs(x - 10) < 3);
        },
        paint(0),
        pal[0]
      );
      p.dots(
        [
          [4, 7],
          [3, 11],
          [15, 7],
          [16, 11]
        ],
        pal[0]
      );
      p.part((x, y) => Math.abs(y - 19 - (x - 14) * 0.12) <= 1 && x >= 9 && x <= 21, paint(0.1), pal[0]);
      p.part((x, y) => x >= 20 && x <= 22 && Math.abs(y - 20) <= 2.4, paint(0.15), pal[0]);
      p.part((x, y) => Math.abs(x - 19 + (y - 12) * 0.25) <= 1 && y >= 5 && y <= 15, paint(0), pal[0]);
    } else if (key === 'obsidian' || key === 'heartwood') {
      // shards
      const shard = (cx, base, h, w, lean, lift) =>
        p.part(
          (x, y) => {
            const t = (base - y) / h;
            if (t < 0 || t > 1) return false;
            return Math.abs(x - cx - t * lean) <= w * (t < 0.65 ? 1 - t * 0.15 : ((1 - t) / 0.35) * 0.9);
          },
          (x, y) => {
            const u = x - cx - ((base - y) / h) * lean;
            return AE.pix.mix(paint(lift)(x, y), u < 0 ? '#ffffff' : '#000000', u < 0 ? 0.22 : 0.16);
          },
          pal[0]
        );
      shard(6, 20, 11, 3.4, -3, 0);
      shard(18, 20, 13, 3.4, 3, 0);
      shard(12, 21, 19, 4.4, 0, 0.05);
    } else if (key === 'starmetal') {
      // a lump that fell from the sky
      p.part(
        (x, y) => {
          const a = Math.atan2(y - 12, x - 12);
          return Math.hypot(x - 12, y - 12) <= 9.4 + Math.sin(a * 5) * 0.9 + Math.sin(a * 3 + 1) * 0.7;
        },
        (x, y) =>
          Math.hypot(x - 8, y - 9) < 1.8 || Math.hypot(x - 15, y - 15) < 2.2
            ? pal[1]
            : AE.pix.mix(paint(0)(x, y), x + y < 20 ? '#ffffff' : '#000000', x + y < 20 ? 0.15 : 0.18),
        pal[0]
      );
      p.dots(
        [
          [16, 6],
          [16, 7],
          [16, 8],
          [15, 7],
          [17, 7]
        ],
        '#ffffff'
      );
    } else {
      // a proper ingot
      p.part(
        (x, y) => y >= 8 && y <= 12 && x >= 5 - (y - 8) * 0.6 && x <= 19 + (y - 8) * 0.6,
        paint(0.22),
        pal[0]
      );
      p.part((x, y) => y >= 13 && y <= 19 && x >= 2 - (y - 13) * 0.0 && x <= 21, paint(-0.08), pal[0]);
      p.rect(3, 13, 18, 1, pal[4]);
      p.rect(6, 9, 6, 1, pal[5]);
      if (key === 'embersteel')
        p.dots(
          [
            [7, 5],
            [8, 4],
            [8, 5],
            [13, 5],
            [13, 6],
            [14, 4],
            [17, 6],
            [10, 6]
          ],
          '#ff9a3c'
        );
    }
    return p;
  }
  function gemIcon(key) {
    const p = new Pix(24, 24),
      pal = AE.weapons.CORE[key];
    if (!pal) {
      // an empty socket
      p.part(
        (x, y) => {
          const r = Math.hypot(x - 11.5, y - 11.5);
          return r <= 9 && r >= 6.4;
        },
        (x, y) => (x + y < 20 ? '#8a7a68' : '#5a4c40'),
        '#1a110c'
      );
      p.part(
        (x, y) => Math.hypot(x - 11.5, y - 11.5) < 5.6,
        () => '#241a14',
        null
      );
      return p;
    }
    const facet = (x, y, a) => {
      const n =
          Math.floor(((Math.atan2(y - 11.5, x - 11.5) + Math.PI * 2 + (a || 0)) / (Math.PI * 2)) * 8) % 8,
        r = Math.hypot(x - 11.5, y - 11.5);
      return r < 4 ? pal[4] : pal[[3, 2, 1, 2, 3, 5, 5, 4][n]];
    };
    const inside = {
      ruby: (x, y) =>
        Math.abs(x - 11.5) + Math.abs(y - 11.5) * 0.9 <= 11 &&
        Math.abs(x - 11.5) <= 8.6 &&
        Math.abs(y - 11.5) <= 9,
      sapphire: (x, y) => (y < 10 ? Math.abs(x - 11.5) <= (y - 1) * 0.72 : Math.hypot(x - 11.5, y - 13) <= 8),
      emerald: (x, y) =>
        Math.abs(x - 11.5) <= 7 &&
        Math.abs(y - 11.5) <= 9.6 &&
        Math.abs(x - 11.5) + Math.abs(y - 11.5) <= 13.4,
      moonstone: (x, y) => Math.hypot(x - 11.5, y - 11.5) <= 9,
      amethyst: (x, y) => Math.abs(y - 11.5) <= 8 && Math.abs(x - 11.5) <= 10 - Math.abs(y - 11.5) * 0.55,
      opal: (x, y) => Math.hypot((x - 11.5) * 0.82, y - 11.5) <= 8
    }[key];
    const paint =
      {
        emerald: (x, y) =>
          Math.abs(x - 11.5) <= 3 && Math.abs(y - 11.5) <= 5.6
            ? x + y < 21
              ? pal[5]
              : pal[4]
            : x < 11.5
              ? y < 11
                ? pal[4]
                : pal[3]
              : y < 11
                ? pal[2]
                : pal[1],
        moonstone: (x, y) => {
          const r = Math.hypot(x - 8, y - 8);
          return r < 2.6 ? pal[5] : r < 6 ? pal[4] : r < 11 ? pal[3] : pal[2];
        },
        opal: (x, y) => {
          const h = hash(x >> 1, y >> 1, 4);
          return Math.hypot(x - 8, y - 8) < 2.4
            ? '#ffffff'
            : h > 0.84
              ? '#ffb3d9'
              : h > 0.7
                ? '#ffe9a0'
                : h > 0.5
                  ? pal[4]
                  : x + y > 27
                    ? pal[2]
                    : pal[3];
        }
      }[key] || ((x, y) => facet(x, y));
    p.part(inside, paint, pal[0]);
    p.dots(
      [
        [18, 3],
        [18, 4],
        [18, 5],
        [17, 4],
        [19, 4]
      ],
      '#ffffff'
    );
    return p;
  }
  function gripIcon(key) {
    const p = new Pix(24, 24),
      W = AE.weapons,
      pal = W.GRIP[key],
      fuzzy = key === 'wool';
    p.part(
      (x, y) => y >= 4 && y <= 19 && Math.abs(x - 11.5) <= 4.4 + (fuzzy && hash(x, y, 2) > 0.5 ? 1 : 0),
      (x, y) => W.gripPaint(key, y, x - 11.5, 4.4),
      pal[0]
    );
    for (const y of [2, 19])
      p.part(
        (x, yy) => yy >= y && yy < y + 3 && Math.abs(x - 11.5) <= 5.4,
        (x, yy) => (yy === y ? '#ffe28c' : x < 11 ? '#e0ab3c' : '#a87420'),
        '#1a110c'
      );
    if (key === 'silk')
      for (let i = 0; i < 7; i++)
        p.rect(17 + (i >> 1), 12 + i + Math.round(Math.sin(i)), 3, 2, i % 3 ? pal[3] : pal[4]);
    return p;
  }

  /* ---------- turn every icon into a CSS class ---------- */
  const NAMES = Object.keys(ART).concat(
    ['next', 'anvilgold'],
    Object.keys(AE.MATERIALS).map((k) => 'm-' + k),
    Object.keys(AE.GEMS).map((k) => 'g-' + k),
    Object.keys(AE.GRIPS).map((k) => 'h-' + k)
  );
  function install() {
    const css = NAMES.map(
      (n) => '.i-' + n + '{background-image:url(' + get(n).canvas().toDataURL() + ')}'
    ).join('\n');
    const tag = document.createElement('style');
    tag.textContent = css;
    document.head.appendChild(tag);
  }
  return { get, install };
})();
