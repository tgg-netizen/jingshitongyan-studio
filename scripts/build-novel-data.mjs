import fs from 'node:fs';
import path from 'node:path';
import * as OpenCC from 'opencc-js';

const ROOT = path.resolve(import.meta.dirname, '..');
const RAW_DIR = path.join(ROOT, 'data/raw');
const OUT_CATALOG = path.join(ROOT, 'public/data/catalog.json');
const OUT_CHAPTERS = path.join(ROOT, 'public/data/chapters');

const t2s = OpenCC.Converter({ from: 't', to: 'cn' });

// Curated theme tags across all 40 volumes (Feng Menglong 1624)
const CATEGORY_MAP = {
  1: 'friendship', 2: 'daoist', 3: 'literati', 4: 'history', 5: 'ethics',
  6: 'literati', 7: 'supernatural', 8: 'romance', 9: 'literati', 10: 'romance',
  11: 'court', 12: 'romance', 13: 'court', 14: 'supernatural', 15: 'court',
  16: 'romance', 17: 'literati', 18: 'ethics', 19: 'supernatural', 20: 'court',
  21: 'history', 22: 'ethics', 23: 'romance', 24: 'romance', 25: 'ethics',
  26: 'romance', 27: 'supernatural', 28: 'supernatural', 29: 'romance', 30: 'romance',
  31: 'ethics', 32: 'romance', 33: 'ethics', 34: 'romance', 35: 'court',
  36: 'supernatural', 37: 'court', 38: 'romance', 39: 'daoist', 40: 'supernatural',
};

const CATEGORY_LABELS = {
  friendship: { simp: '知音交谊', trad: '知音交誼' },
  romance: { simp: '世态奇情', trad: '世態奇情' },
  supernatural: { simp: '奇幻志怪', trad: '奇幻志怪' },
  literati: { simp: '文人风流', trad: '文人風流' },
  court: { simp: '吏治公案', trad: '吏治公案' },
  ethics: { simp: '劝世人情', trad: '勸世人情' },
  history: { simp: '史事风云', trad: '史事風雲' },
  daoist: { simp: '释道度世', trad: '釋道度世' },
};

const READY_VOLUMES = new Set([1, 28, 32]);

const CURATED_EXTRAS = {
  1: {
    summary: {
      simp: '春秋晋国上大夫俞伯牙出使楚国，中秋夜于汉阳江口抚琴，偶遇樵夫锺子期。二人论琴心相印，结为兄弟并约来年重会。翌年伯牙践约而至，却闻子期积劳成疾而亡，遂于坟前鼓《悼子期》短歌，摔琴绝弦以谢知音。',
      trad: '春秋晉國上大夫俞伯牙出使楚國，中秋夜於漢陽江口撫琴，偶遇樵夫鍾子期。二人論琴心相印，結為兄弟並約來年重會。翌年伯牙踐約而至，卻聞子期積勞成疾而亡，遂於墳前鼓《悼子期》短歌，摔琴絕弦以謝知音。',
    },
    recommendedAmbience: 'guqin',
    estimatedMinutes: 28,
    audioReady: true,
    characters: [
      {
        id: 'boya',
        name: { simp: '俞伯牙', trad: '俞伯牙' },
        role: { simp: '晋国上大夫 · 琴家', trad: '晉國上大夫 · 琴家' },
        desc: {
          simp: '姓俞名瑞，字伯牙，楚国郢都人而仕晋。重礼惜才，闻知音绝唱不计贫富结为兄弟，终摔琴绝弦以酬至交。',
          trad: '姓俞名瑞，字伯牙，楚國郢都人而仕晉。重禮惜才，聞知音絕唱不計貧富結為兄弟，終摔琴絕弦以酬至交。',
        },
        quote: {
          simp: '摔碎瑶琴凤尾寒，子期不在对谁弹！',
          trad: '摔碎瑤琴鳳尾寒，子期不在對誰彈！',
        },
      },
      {
        id: 'ziqi',
        name: { simp: '锺子期', trad: '鍾子期' },
        role: { simp: '马安山樵夫 · 知音', trad: '馬安山樵夫 · 知音' },
        desc: {
          simp: '姓锺名徽，字子期，隐居集贤村以采樵奉养双亲。通晓琴理且至孝守信，听琴即洞悉「高山」「流水」之志。',
          trad: '姓鍾名徽，字子期，隱居集賢村以採樵奉養雙親。通曉琴理且至孝守信，聽琴即洞悉「高山」「流水」之志。',
        },
        quote: {
          simp: '美哉洋洋乎，大人之意，在高山也！',
          trad: '美哉洋洋乎，大人之意，在高山也！',
        },
      },
      {
        id: 'zhonggong',
        name: { simp: '锺太公', trad: '鍾太公' },
        role: { simp: '子期之父', trad: '子期之父' },
        desc: {
          simp: '马安山上集贤村隐居老者，谨守亡儿遗命，葬子期于江边待践伯牙之约，令后人感念至深。',
          trad: '馬安山上集賢村隱居老者，謹守亡兒遺命，葬子期於江邊待踐伯牙之約，令後人感念至深。',
        },
        quote: {
          simp: '老夫不负亡儿临终之言，一丘新土，即吾儿锺徽之冢。',
          trad: '老夫不負亡兒臨終之言，一丘新土，即吾兒鍾徽之冢。',
        },
      },
    ],
    plotBeats: [
      { stage: { simp: '入话', trad: '入話' }, title: { simp: '管鲍之交辨相知', trad: '管鮑之交辨相知' }, detail: { simp: '区分知己、知心、知音三重境界。', trad: '區分知己、知心、知音三重境界。' } },
      { stage: { simp: '起', trad: '起' }, title: { simp: '中秋江口断弦遇樵', trad: '中秋江口斷弦遇樵' }, detail: { simp: '伯牙抚琴断弦，岸上樵夫道出曲意。', trad: '伯牙撫琴斷弦，岸上樵夫道出曲意。' } },
      { stage: { simp: '承', trad: '承' }, title: { simp: '论琴契合拜兄弟', trad: '論琴契合拜兄弟' }, detail: { simp: '琴理对答如流，高山流水相知结义。', trad: '琴理對答如流，高山流水相知結義。' } },
      { stage: { simp: '转', trad: '轉' }, title: { simp: '翌年践约惊闻噩耗', trad: '翌年踐約驚聞噩耗' }, detail: { simp: '商弦哀声示警，问路竟遇子期老父。', trad: '商弦哀聲示警，問路竟遇子期老父。' } },
      { stage: { simp: '合', trad: '合' }, title: { simp: '坟前悲歌摔琴绝弦', trad: '墳前悲歌摔琴絕弦' }, detail: { simp: '短歌哭祭，摔碎瑶琴并重金托养二老。', trad: '短歌哭祭，摔碎瑤琴並重金托養二老。' } },
    ],
    glosses: [
      { term: '桑梓', pinyin: 'sāng zǐ', meaning: { simp: '借指故乡。古人常在住宅旁栽桑树和梓树。', trad: '借指故鄉。古人常在住宅旁栽桑樹和梓樹。' } },
      { term: '兰桡画桨', pinyin: 'lán ráo huà jiǎng', meaning: { simp: '木兰木制的船桡与绘彩船桨，指装饰华美的船只。', trad: '木蘭木製的船橈與繪彩船槳，指裝飾華美的船隻。' } },
      { term: '啰唣', pinyin: 'luó zào', meaning: { simp: '方言，指吵闹、啰唆。', trad: '方言，指吵鬧、囉唆。' } },
      { term: '窵远', pinyin: 'diào yuǎn', meaning: { simp: '遥远、深远。', trad: '遙遠、深遠。' } },
      { term: '玉轸金徽', pinyin: 'yù zhěn jīn huī', meaning: { simp: '玉制琴轸（调弦旋钮）与金质琴徽（音位标志），借指华贵瑶琴。', trad: '玉製琴軫（調弦旋鈕）與金質琴徽（音位標誌），借指華貴瑤琴。' } },
      { term: '斵成', pinyin: 'zhuó chéng', meaning: { simp: '砍削、精雕制作而成。「斵」通「斫」。', trad: '砍削、精雕製作而成。「斵」通「斫」。' } },
      { term: '二镒', pinyin: 'èr yì', meaning: { simp: '古代重量单位，一镒为二十两（一说二十四两）黄金。', trad: '古代重量單位，一鎰為二十兩（一說二十四兩）黃金。' } },
      { term: '賫志', pinyin: 'jī zhì', meaning: { simp: '怀抱志向而未能施展。「賫」今多作「赍」。', trad: '懷抱志向而未能施展。「賫」今多作「齎」。' } },
      { term: '解手刀', pinyin: 'xiè shǒu dāo', meaning: { simp: '古代佩带在身上的小刀，用于解结、切割等日常用途。', trad: '古代佩帶在身上的小刀，用於解結、切割等日常用途。' } },
      { term: '甘旨', pinyin: 'gān zhǐ', meaning: { simp: '美味的食物，旧时特指奉养父母的膳食。', trad: '美味的食物，舊時特指奉養父母的膳食。' } },
    ],
  },
  28: {
    summary: {
      simp: '南宋杭州生药铺主管许宣清明祭祖游西湖，雨中借伞结识白娘子与青青，几经波折成亲于苏州、镇江。白娘子深情相待，却因妖身屡遭道士与金山寺法海干预，终被钵盂收伏永镇雷峰塔下。',
      trad: '南宋杭州生藥鋪主管許宣清明祭祖遊西湖，雨中借傘結識白娘子與青青，幾經波折成親於蘇州、鎮江。白娘子深情相待，卻因妖身屢遭道士與金山寺法海干預，終被缽盂收伏永鎮雷峰塔下。',
    },
    recommendedAmbience: 'rain',
    estimatedMinutes: 68,
    audioReady: false,
    characters: [
      { id: 'bainiangzi', name: { simp: '白娘子', trad: '白娘子' }, role: { simp: '千年白蛇 · 执情女子', trad: '千年白蛇 · 執情女子' }, desc: { simp: '貌美聪慧，重情敢爱，虽为异类却处处周全许宣，与法海斗法不屈。', trad: '貌美聰慧，重情敢愛，雖為異類卻處處周全許宣，與法海鬥法不屈。' }, quote: { simp: '奴家亡了丈夫，想必和官人有宿世姻缘。', trad: '奴家亡了丈夫，想必和官人有宿世姻緣。' } },
      { id: 'xuxuan', name: { simp: '许宣', trad: '許宣' }, role: { simp: '杭州生药铺主管', trad: '杭州生藥鋪主管' }, desc: { simp: '本性老实谨小慎微，在冯梦龙原话本中仍带世俗怯懦，与白娘子深情形成鲜明张力。', trad: '本性老實謹小慎微，在馮夢龍原話本中仍帶世俗怯懦，與白娘子深情形成鮮明張力。' }, quote: { simp: '小娘子，不若把伞将去，明日小人自来取。', trad: '小娘子，不若把傘將去，明日小人自來取。' } },
      { id: 'qingqing', name: { simp: '青青', trad: '青青' }, role: { simp: '随身丫鬟 · 青鱼精', trad: '隨身丫鬟 · 青魚精' }, desc: { simp: '机灵忠心，原话本中设定为青鱼化形（后世戏曲多改编为青蛇小青）。', trad: '機靈忠心，原話本中設定為青魚化形（後世戲曲多改編為青蛇小青）。' }, quote: { simp: '官人随我来。', trad: '官人隨我來。' } },
      { id: 'fahai', name: { simp: '法海禅师', trad: '法海禪師' }, role: { simp: '金山寺住持', trad: '金山寺住持' }, desc: { simp: '严守人妖之辨的僧侣，以钵盂收镇白娘子于雷峰塔下，代表封建礼法与释教戒律。', trad: '嚴守人妖之辨的僧侶，以缽盂收鎮白娘子於雷峰塔下，代表封建禮法與釋教戒律。' }, quote: { simp: '看你这孽畜，还不现形！', trad: '看你這孽畜，還不現形！' } },
    ],
    plotBeats: [
      { stage: { simp: '入话', trad: '入話' }, title: { simp: '西湖古迹与借伞', trad: '西湖古蹟與借傘' }, detail: { simp: '铺陈西湖山水，清明雨中初遇白娘子。', trad: '鋪陳西湖山水，清明雨中初遇白娘子。' } },
      { stage: { simp: '起', trad: '起' }, title: { simp: '官银案发流配苏州', trad: '官銀案發流配蘇州' }, detail: { simp: '白银系库银字号，许宣被发配苏州。', trad: '白銀係庫銀字號，許宣被發配蘇州。' } },
      { stage: { simp: '承', trad: '承' }, title: { simp: '千里追寻再成姻眷', trad: '千里追尋再成姻眷' }, detail: { simp: '苏州重逢并结亲，屡破道士符箓。', trad: '蘇州重逢並結親，屢破道士符籙。' } },
      { stage: { simp: '转', trad: '轉' }, title: { simp: '端阳现形与金山求助', trad: '端陽現形與金山求助' }, detail: { simp: '惊变连连，法海介入揭破真相。', trad: '驚變連連，法海介入揭破真相。' } },
      { stage: { simp: '合', trad: '合' }, title: { simp: '钵盂收妖永镇雷峰', trad: '缽盂收妖永鎮雷峰' }, detail: { simp: '白娘子与青青被镇压塔下，留千古传说。', trad: '白娘子與青青被鎮壓塔下，留千古傳說。' } },
    ],
    glosses: [
      { term: '搭我则个', pinyin: 'dā wǒ zé gè', meaning: { simp: '宋元明口语，「请让我搭个便船吧」。「则个」为祈使助词。', trad: '宋元明口語，「請讓我搭個便船吧」。「則個」為祈使助詞。' } },
      { term: '生药铺', pinyin: 'shēng yào pù', meaning: { simp: '售卖未炮制草药材的药店。', trad: '售賣未炮製草藥材的藥店。' } },
      { term: '坏钞', pinyin: 'huài chāo', meaning: { simp: '破费钱财。', trad: '破費錢財。' } },
      { term: '积趲', pinyin: 'jī zǎn', meaning: { simp: '积攒、储蓄。', trad: '積攢、儲蓄。' } },
      { term: '浑家', pinyin: 'hún jiā', meaning: { simp: '旧时称妻子。', trad: '舊時稱妻子。' } },
    ],
  },
  32: {
    summary: {
      simp: '京师名妓杜十娘久厌风尘，择托终身于太学生李甲，携多年积蓄相随南归。不料李甲于瓜洲渡口为千两银子动摇，将十娘转卖盐商孙富。十娘绝望之下当众开启百宝箱，尽掷稀世珍宝于江心，随后抱匣投江而亡，堪称晚明拟话本艺术巅峰。',
      trad: '京師名妓杜十娘久厭風塵，擇託終身於太學生李甲，攜多年積蓄相隨南歸。不料李甲於瓜洲渡口為千兩銀子動搖，將十娘轉賣鹽商孫富。十娘絕望之下當眾開啟百寶箱，盡擲稀世珍寶於江心，隨後抱匣投江而亡，堪稱晚明擬話本藝術巔峰。',
    },
    recommendedAmbience: 'ocean',
    estimatedMinutes: 38,
    audioReady: false,
    characters: [
      { id: 'dushiniang', name: { simp: '杜十娘', trad: '杜十娘' }, role: { simp: '教坊名姝 · 刚烈奇女子', trad: '教坊名姝 · 剛烈奇女子' }, desc: { simp: '名媺，行十。外柔内刚、深谋远虑，身处风尘却坚守人格尊严，宁玉碎不瓦全。', trad: '名媺，行十。外柔內剛、深謀遠慮，身處風塵卻堅守人格尊嚴，寧玉碎不瓦全。' }, quote: { simp: '妾殰中所有，岂止千金！', trad: '妾櫝中所有，豈止千金！' } },
      { id: 'lijia', name: { simp: '李甲', trad: '李甲' }, role: { simp: '太学生 · 负心公子', trad: '太學生 · 負心公子' }, desc: { simp: '字干先，浙江绍兴府人。软弱自私、畏惧父怒且易受利诱，终酿成千古悲剧。', trad: '字幹先，浙江紹興府人。軟弱自私、畏懼父怒且易受利誘，終釀成千古悲劇。' }, quote: { simp: '若得千金之资，以偿路费，归家也有个借口。', trad: '若得千金之資，以償路費，歸家也有個藉口。' } },
      { id: 'sunfu', name: { simp: '孙富', trad: '孫富' }, role: { simp: '徽州盐商', trad: '徽州鹽商' }, desc: { simp: '家资巨万，工于心计，以重金离间李甲与十娘，反衬金钱交易下的人情凉薄。', trad: '家資巨萬，工於心計，以重金離間李甲與十娘，反襯金錢交易下的人情涼薄。' }, quote: { simp: '兄若肯割爱，小弟愿奉白金千两。', trad: '兄若肯割愛，小弟願奉白金千兩。' } },
      { id: 'liuyuchun', name: { simp: '柳遇春', trad: '柳遇春' }, role: { simp: '李甲同乡 · 义士', trad: '李甲同鄉 · 義士' }, desc: { simp: '仗义疏财，感佩十娘真情，毅然代筹百五十两助其脱籍赎身。', trad: '仗義疏財，感佩十娘真情，毅然代籌百五十兩助其脫籍贖身。' }, quote: { simp: '十娘真有心人也！', trad: '十娘真有心人也！' } },
    ],
    plotBeats: [
      { stage: { simp: '入话', trad: '入話' }, title: { simp: '帝畿盛世引出京师旧事', trad: '帝畿盛世引出京師舊事' }, detail: { simp: '交代万历年间北雍太学生背景。', trad: '交代萬曆年間北雍太學生背景。' } },
      { stage: { simp: '起', trad: '起' }, title: { simp: '十娘择偶共谋赎身', trad: '十娘擇偶共謀贖身' }, detail: { simp: '十娘识中李甲忠厚，借柳遇春之力凑齐三百两。', trad: '十娘識中李甲忠厚，借柳遇春之力湊齊三百兩。' } },
      { stage: { simp: '承', trad: '承' }, title: { simp: '南归停泊瓜洲夜饮', trad: '南歸停泊瓜洲夜飲' }, detail: { simp: '李甲愁惧父怒，江口遇徽商孙富窥伺。', trad: '李甲愁懼父怒，江口遇徽商孫富窺伺。' } },
      { stage: { simp: '转', trad: '轉' }, title: { simp: '千金易人背信弃义', trad: '千金易人背信棄義' }, detail: { simp: '孙富巧言离间，李甲动摇竟应允千两转卖。', trad: '孫富巧言離間，李甲動搖竟應允千兩轉賣。' } },
      { stage: { simp: '合', trad: '合' }, title: { simp: '开匣掷宝怒沉百宝箱', trad: '開匣擲寶怒沉百寶箱' }, detail: { simp: '层层揭开明珠夜明珠宝，痛斥二人后投江自尽。', trad: '層層揭開明珠夜明珠寶，痛斥二人後投江自盡。' } },
    ],
    glosses: [
      { term: '破瓜', pinyin: 'pò guā', meaning: { simp: '「瓜」字可拆为两个「八」字，旧指女子十六岁；文中借言年少初入风尘。', trad: '「瓜」字可拆為兩個「八」字，舊指女子十六歲；文中借言年少初入風塵。' } },
      { term: '北雍', pinyin: 'běi yōng', meaning: { simp: '明代北京国子监。', trad: '明代北京國子監。' } },
      { term: '纳粟', pinyin: 'nà sù', meaning: { simp: '明代捐纳银米以取得国子监生资格的制度。', trad: '明代捐納銀米以取得國子監生資格的制度。' } },
      { term: '櫝', pinyin: 'dú', meaning: { simp: '木匣、首饰盒。', trad: '木匣、首飾盒。' } },
      { term: '夜明之珠', pinyin: 'yè míng zhī zhū', meaning: { simp: '传说夜间能发光的宝珠，象征十娘珍藏的无价尊严。', trad: '傳說夜間能發光的寶珠，象徵十娘珍藏的無價尊嚴。' } },
    ],
  },
};

function cleanWikiInline(line) {
  return line
    .replace(/-\{A\|zh-hans:([^;]+);zh-hant:([^}]+)\}-/g, '$2')
    .replace(/-\{([^}]+)\}-/g, '$1')
    .replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\{\{[^}]+\}\}/g, '')
    .replace(/'''?/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/^[\u3000\s]+|[\u3000\s]+$/g, '')
    .replace(/\u3000+/g, ' ');
}

function normalizeQuotes(str) {
  return str
    .replace('「遊必有方』', '『遊必有方』')
    .replace('欲踐前言耳。」', '欲踐前言耳。』')
    .replace(/「([^「」]*)」/g, '「$1」');
}

function balanceCheck(str) {
  let depth = 0;
  for (const ch of str) {
    if (ch === '「') depth++;
    if (ch === '」') depth--;
  }
  return depth;
}

function parseCatalog() {
  const raw = fs.readFileSync(path.join(RAW_DIR, 'index.wiki.txt'), 'utf-8');
  const entries = [];
  for (const line of raw.split('\n')) {
    const m = line.match(/^\*\s*\[\[\/第(\d+)卷\|[^\]]+\]\]\s*(.+)$/);
    if (!m) continue;
    const vol = Number(m[1]);
    const titleTrad = cleanWikiInline(m[2]).replace(/\s+/g, '');
    const titleSimp = t2s(titleTrad);
    const catKey = CATEGORY_MAP[vol] || 'ethics';
    const extra = CURATED_EXTRAS[vol];
    entries.push({
      id: vol,
      code: `vol-${String(vol).padStart(2, '0')}`,
      orderLabel: {
        simp: `第${vol}卷`,
        trad: `第${vol}卷`,
      },
      title: { simp: titleSimp, trad: titleTrad },
      category: catKey,
      categoryLabel: CATEGORY_LABELS[catKey],
      status: READY_VOLUMES.has(vol) ? 'ready' : 'planned',
      audioReady: Boolean(extra?.audioReady),
      recommendedAmbience: extra?.recommendedAmbience || 'off',
      estimatedMinutes: extra?.estimatedMinutes || null,
      charCount: null,
      segmentCount: null,
      summary: extra?.summary || null,
      leadCharacters: extra?.characters?.slice(0, 3).map((c) => c.name) || [],
    });
  }
  return entries.sort((a, b) => a.id - b.id);
}

function parseChapter(volNum, catalogEntry) {
  const file = path.join(RAW_DIR, `vol-${String(volNum).padStart(2, '0')}.wiki.txt`);
  let raw = fs.readFileSync(file, 'utf-8');

  // Strip {{header ...}} and trailing templates/categories
  raw = raw.replace(/\{\{header[\s\S]*?\}\}/, '');
  raw = raw.replace(/\{\{Novel-f[\s\S]*$/m, '');
  raw = raw.replace(/\[\[Category:[^\]]+\]\]/g, '');
  raw = raw.replace(/\{\{PD-[^}]+\}\}/g, '');

  // Tokenize <poem>...</poem> blocks and plain prose paragraphs
  const tokens = [];
  const poemRegex = /<poem>([\s\S]*?)<\/poem>/g;
  let lastIndex = 0;
  let match;
  while ((match = poemRegex.exec(raw)) !== null) {
    const before = raw.slice(lastIndex, match.index);
    for (const p of before.split(/\n\s*\n/)) {
      const cleaned = cleanWikiInline(p.replace(/\n/g, ''));
      if (cleaned) tokens.push({ kind: 'prose', text: cleaned });
    }
    const poemLines = match[1]
      .split('\n')
      .map((l) => cleanWikiInline(l.replace(/^:\s*/, '')))
      .filter(Boolean);
    if (poemLines.length > 0) {
      tokens.push({ kind: 'poem', lines: poemLines });
    }
    lastIndex = poemRegex.lastIndex;
  }
  const tail = raw.slice(lastIndex);
  for (const p of tail.split(/\n\s*\n/)) {
    const cleaned = cleanWikiInline(p.replace(/\n/g, ''));
    if (cleaned) tokens.push({ kind: 'prose', text: cleaned });
  }

  const extra = CURATED_EXTRAS[volNum];
  const segments = [];
  let charTotal = 0;
  let seenProseCount = 0;

  tokens.forEach((tok, idx) => {
    const isFirstPoem = idx === 0 && tok.kind === 'poem';
    const isLastPoem = idx === tokens.length - 1 && tok.kind === 'poem';
    if (tok.kind === 'poem') {
      const trad = tok.lines.join('\n');
      const simp = t2s(trad);
      charTotal += trad.replace(/\s+/g, '').length;
      segments.push({
        id: segments.length + 1,
        type: isFirstPoem ? 'opening-poem' : isLastPoem ? 'closing-poem' : 'poem',
        trad,
        simp,
        speaker: null,
        characterRefs: [],
      });
    } else {
      seenProseCount++;
      let trad = normalizeQuotes(tok.text);
      // Light check for rare missing closing quotes in Wikisource OCR (e.g. mixed ” vs 」)
      trad = trad.replace(/[”]/g, '」').replace(/[“]/g, '「');
      const simp = t2s(trad);
      charTotal += trad.replace(/\s+/g, '').length;

      // Determine segment type
      let type = 'narrative';
      if (seenProseCount === 1 && idx <= 2 && /^(古來|話說西湖|這|夫)/.test(trad)) {
        type = 'prologue';
      } else if (/「[^」]{6,}」/.test(trad) && /^(「|.+道：「)/.test(trad)) {
        type = 'dialogue';
      }

      // Detect matching characters for linking
      const characterRefs = [];
      let primarySpeaker = null;
      if (extra?.characters) {
        for (const ch of extra.characters) {
          if (trad.includes(ch.name.trad) || simp.includes(ch.name.simp)) {
            characterRefs.push(ch.id);
          }
          const shortName = ch.name.trad.length === 3 ? ch.name.trad.slice(1) : ch.name.trad;
          if (!primarySpeaker && (trad.includes(`${ch.name.trad}道`) || trad.includes(`${shortName}道`))) {
            primarySpeaker = ch.name;
          }
        }
      }

      segments.push({
        id: segments.length + 1,
        type,
        trad,
        simp,
        speaker: primarySpeaker,
        characterRefs,
      });
    }
  });

  // Update catalog entry metrics
  catalogEntry.charCount = charTotal;
  catalogEntry.segmentCount = segments.length;

  return {
    id: volNum,
    code: catalogEntry.code,
    title: catalogEntry.title,
    orderLabel: catalogEntry.orderLabel,
    category: catalogEntry.category,
    categoryLabel: catalogEntry.categoryLabel,
    author: { simp: '冯梦龙', trad: '馮夢龍' },
    sourceNote: {
      simp: '公有领域底本：据明代天启四年（1624）金陵兼善堂足本体系（维基文库繁体未删节校本）整理，简体由 OpenCC 自动转换。',
      trad: '公有領域底本：據明代天啟四年（1624）金陵兼善堂足本體系（維基文庫繁體未刪節校本）整理。',
    },
    recommendedAmbience: extra.recommendedAmbience,
    audioReady: extra.audioReady,
    charCount: charTotal,
    estimatedMinutes: Math.max(8, Math.round(charTotal / 250)),
    summary: extra.summary,
    characters: extra.characters,
    plotBeats: extra.plotBeats,
    glosses: extra.glosses,
    segments,
  };
}

function main() {
  fs.mkdirSync(OUT_CHAPTERS, { recursive: true });
  const catalog = parseCatalog();
  let quoteIssues = 0;

  for (const volNum of [1, 28, 32]) {
    const entry = catalog.find((c) => c.id === volNum);
    if (!entry) throw new Error(`Missing volume ${volNum} in catalog`);
    const chapter = parseChapter(volNum, entry);

    // Log any unbalanced quote inside a single segment (Wikisource OCR edge cases)
    const unbalanced = chapter.segments
      .map((s) => ({ id: s.id, depth: balanceCheck(s.trad), preview: s.trad.slice(0, 40) }))
      .filter((x) => x.depth !== 0);
    if (unbalanced.length > 0) {
      console.warn(`⚠️ vol-${String(volNum).padStart(2, '0')} unbalanced segments:`, unbalanced.length);
      unbalanced.forEach((u) => console.warn(`   seg #${u.id} (depth=${u.depth}): ${u.preview}...`));
      quoteIssues += unbalanced.length;
    }

    const outPath = path.join(OUT_CHAPTERS, `${entry.code}.json`);
    fs.writeFileSync(outPath, JSON.stringify(chapter, null, 2), 'utf-8');
    console.log(`✅ Built ${entry.code}.json — ${chapter.title.simp} (${chapter.segments.length} segs, ${chapter.charCount} chars)`);
  }

  fs.writeFileSync(OUT_CATALOG, JSON.stringify({ version: '1', totalVolumes: catalog.length, volumes: catalog }, null, 2), 'utf-8');
  console.log(`✅ Built catalog.json (${catalog.length} volumes, quote warnings=${quoteIssues})`);
}

main();
