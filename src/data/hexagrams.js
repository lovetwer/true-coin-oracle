/**
 * 六十四卦。
 * 每一卦的键为六位二进制，自下而上：初爻 → 上爻。
 * 1 为阳，0 为阴。
 */

export const TRIGRAMS = {
  qian: { name: '乾', symbol: '☰', nature: '天', bits: '111' },
  dui:  { name: '兑', symbol: '☱', nature: '泽', bits: '110' },
  li:   { name: '离', symbol: '☲', nature: '火', bits: '101' },
  zhen: { name: '震', symbol: '☳', nature: '雷', bits: '100' },
  xun:  { name: '巽', symbol: '☴', nature: '风', bits: '011' },
  kan:  { name: '坎', symbol: '☵', nature: '水', bits: '010' },
  gen:  { name: '艮', symbol: '☶', nature: '山', bits: '001' },
  kun:  { name: '坤', symbol: '☷', nature: '地', bits: '000' },
};

export const HEXAGRAM_LIST = [
  { no: 1, name: '乾为天', upper: 'qian', lower: 'qian', quote: '元亨利贞。', reading: '天行刚健，宜主动开创、坚守正道；势盛之时，更要谦抑自持。', keys: ['刚健', '开创', '自强'] },
  { no: 2, name: '坤为地', upper: 'kun', lower: 'kun', quote: '元亨，利牝马之贞。', reading: '地势厚德，宜顺势承载、耐心积累；以柔克刚，不争一时之先。', keys: ['厚德', '顺势', '承载'] },
  { no: 3, name: '水雷屯', upper: 'kan', lower: 'zhen', quote: '元亨利贞。勿用有攸往，利建侯。', reading: '万事初萌，困难与生机同在；先立根基、求助贤能，不宜冒进。', keys: ['初生', '屯难', '立基'] },
  { no: 4, name: '山水蒙', upper: 'gen', lower: 'kan', quote: '亨。匪我求童蒙，童蒙求我。初筮告，再三渎，渎则不告。利贞。', reading: '蒙昧待启，宜虚心求教、一次问清；诚意与专注，是破蒙的钥匙。', keys: ['启蒙', '求教', '诚意'] },
  { no: 5, name: '水天需', upper: 'kan', lower: 'qian', quote: '有孚，光亨，贞吉。利涉大川。', reading: '云上于天，等待时机；以诚守信、养精蓄锐，时机成熟再渡险。', keys: ['等待', '蓄势', '守信'] },
  { no: 6, name: '天水讼', upper: 'qian', lower: 'kan', quote: '有孚窒惕，中吉，终凶。利见大人，不利涉大川。', reading: '争讼起于分歧，宜适可而止、请中正之人调停；逞强到底则凶。', keys: ['争讼', '止争', '调停'] },
  { no: 7, name: '地水师', upper: 'kun', lower: 'kan', quote: '贞，丈人吉，无咎。', reading: '众行如军，须有纪律与正当之名；任用老成，师出有名则可无咎。', keys: ['统众', '纪律', '正道'] },
  { no: 8, name: '水地比', upper: 'kan', lower: 'kun', quote: '吉。原筮元永贞，无咎。不宁方来，后夫凶。', reading: '水地相亲，宜择善而从、真诚结盟；迟疑观望者，容易失掉时机。', keys: ['亲比', '结盟', '择善'] },
  { no: 9, name: '风天小畜', upper: 'xun', lower: 'qian', quote: '亨。密云不雨，自我西郊。', reading: '小有积蓄，力量尚薄；宜柔顺蓄势、以小养大，静候云开雨落。', keys: ['小畜', '蓄势', '耐心'] },
  { no: 10, name: '天泽履', upper: 'qian', lower: 'dui', quote: '履虎尾，不咥人，亨。', reading: '如履虎尾，谨慎守礼则安；言语与分寸，是此卦的护身符。', keys: ['履险', '分寸', '守礼'] },
  { no: 11, name: '地天泰', upper: 'kun', lower: 'qian', quote: '小往大来，吉亨。', reading: '天地交泰，上下相通；顺境中更须勤勉，防止盛极而衰。', keys: ['通泰', '和合', '勤勉'] },
  { no: 12, name: '天地否', upper: 'qian', lower: 'kun', quote: '否之匪人，不利君子贞，大往小来。', reading: '天地不交，时运闭塞；宜守正退藏、保存实力，静待转机。', keys: ['闭塞', '退守', '待时'] },
  { no: 13, name: '天火同人', upper: 'qian', lower: 'li', quote: '同人于野，亨。利涉大川，利君子贞。', reading: '与人和同，贵在公开无私、志同道合；同心可越险，偏私则生隙。', keys: ['同人', '大同', '协力'] },
  { no: 14, name: '火天大有', upper: 'li', lower: 'qian', quote: '元亨。', reading: '火在天上，盛大丰有；以谦守成、以德配位，方能长保所有。', keys: ['丰有', '光明', '守成'] },
  { no: 15, name: '地山谦', upper: 'kun', lower: 'gen', quote: '亨，君子有终。', reading: '地中有山，谦而不盈；卑以自牧、功成不居，终获善果。', keys: ['谦逊', '有终', '自牧'] },
  { no: 16, name: '雷地豫', upper: 'zhen', lower: 'kun', quote: '利建侯行师。', reading: '雷出地奋，顺势而动；安乐中须有预备，不可沉溺逸豫。', keys: ['喜悦', '预备', '顺动'] },
  { no: 17, name: '泽雷随', upper: 'dui', lower: 'zhen', quote: '元亨利贞，无咎。', reading: '随时而动，择善而随；守正不盲从，方能得到人心。', keys: ['随时', '择善', '守正'] },
  { no: 18, name: '山风蛊', upper: 'gen', lower: 'xun', quote: '元亨，利涉大川。先甲三日，后甲三日。', reading: '积弊待治，宜溯源整饬；先谋后动，革故方能鼎新。', keys: ['整饬', '治弊', '革新'] },
  { no: 19, name: '地泽临', upper: 'kun', lower: 'dui', quote: '元亨利贞。至于八月有凶。', reading: '阳气渐长，宜亲民临事、宽厚待人；盛时亦须防衰。', keys: ['亲临', '宽厚', '防衰'] },
  { no: 20, name: '风地观', upper: 'xun', lower: 'kun', quote: '盥而不荐，有孚颙若。', reading: '风行地上，遍观万象；以诚敬之心观察，先看清再行动。', keys: ['观察', '诚敬', '审势'] },
  { no: 21, name: '火雷噬嗑', upper: 'li', lower: 'zhen', quote: '亨。利用狱。', reading: '咬合去梗，法度当明；面对阻碍，须果断厘清、赏罚有度。', keys: ['决断', '法度', '去梗'] },
  { no: 22, name: '山火贲', upper: 'gen', lower: 'li', quote: '亨。小利有攸往。', reading: '山下有火，文饰生辉；修饰以适度为宜，莫让浮华掩了本质。', keys: ['文饰', '适度', '守质'] },
  { no: 23, name: '山地剥', upper: 'gen', lower: 'kun', quote: '不利有攸往。', reading: '山附于地，剥落将尽；不宜强进，宜顺时避险、保存根基。', keys: ['剥落', '避险', '守根'] },
  { no: 24, name: '地雷复', upper: 'kun', lower: 'zhen', quote: '亨。出入无疾，朋来无咎。反复其道，七日来复。利有攸往。', reading: '一阳来复，转机初现；回归正道、循序渐进，自会柳暗花明。', keys: ['复始', '转机', '归正'] },
  { no: 25, name: '天雷无妄', upper: 'qian', lower: 'zhen', quote: '元亨利贞。其匪正有眚，不利有攸往。', reading: '天雷无妄，宜真实无欺；不妄求、不妄动，守正自然亨通。', keys: ['无妄', '真实', '守正'] },
  { no: 26, name: '山天大畜', upper: 'gen', lower: 'qian', quote: '利贞，不家食吉，利涉大川。', reading: '山中有天，大有蓄积；蓄德养贤、厚积薄发，可行大事。', keys: ['大畜', '蓄德', '厚积'] },
  { no: 27, name: '山雷颐', upper: 'gen', lower: 'zhen', quote: '贞吉。观颐，自求口实。', reading: '颐养之道，在慎言与节食；观察所养，自力更生方为吉。', keys: ['颐养', '慎言', '自求'] },
  { no: 28, name: '泽风大过', upper: 'dui', lower: 'xun', quote: '栋桡，利有攸往，亨。', reading: '泽灭木，负重过甚；非常之时当行非常之事，但须速决与支撑。', keys: ['大过', '负重', '非常'] },
  { no: 29, name: '坎为水', upper: 'kan', lower: 'kan', quote: '习坎，有孚，维心亨，行有尚。', reading: '重险相叠，唯诚信与定心可渡；步步为营，不可轻涉。', keys: ['重险', '诚信', '定心'] },
  { no: 30, name: '离为火', upper: 'li', lower: 'li', quote: '利贞，亨。畜牝牛，吉。', reading: '火附丽于物，光明外显；附于正道、保持柔顺，光而不灼。', keys: ['光明', '依附', '柔顺'] },
  { no: 31, name: '泽山咸', upper: 'dui', lower: 'gen', quote: '亨，利贞，取女吉。', reading: '山泽通气，感而遂通；以真诚感应彼此，感情与合作皆宜。', keys: ['感应', '真诚', '相通'] },
  { no: 32, name: '雷风恒', upper: 'zhen', lower: 'xun', quote: '亨，无咎，利贞，利有攸往。', reading: '雷风相与，恒久之道；守住常道、持续用力，日久见功。', keys: ['恒久', '守常', '持续'] },
  { no: 33, name: '天山遁', upper: 'qian', lower: 'gen', quote: '亨，小利贞。', reading: '山在天上，适时退避；退不是败，保全自己以待时。', keys: ['退避', '保全', '待时'] },
  { no: 34, name: '雷天大壮', upper: 'zhen', lower: 'qian', quote: '利贞。', reading: '雷在天上，阳刚壮盛；力强更须守正，不可恃强妄为。', keys: ['壮盛', '守正', '克制'] },
  { no: 35, name: '火地晋', upper: 'li', lower: 'kun', quote: '康侯用锡马蕃庶，昼日三接。', reading: '明出地上，晋升有望；以明德受赏，乘势而上。', keys: ['晋升', '明德', '乘势'] },
  { no: 36, name: '地火明夷', upper: 'kun', lower: 'li', quote: '利艰贞。', reading: '光明入地，才华受掩；晦其明、守其志，艰难中不失本心。', keys: ['晦明', '守志', '艰贞'] },
  { no: 37, name: '风火家人', upper: 'xun', lower: 'li', quote: '利女贞。', reading: '风自火出，家道以正；各安其位、以诚相待，家宁则事顺。', keys: ['家道', '正位', '和睦'] },
  { no: 38, name: '火泽睽', upper: 'li', lower: 'dui', quote: '小事吉。', reading: '火泽相背，意见相左；求同存异、先从小事合起，不宜强求一致。', keys: ['相背', '求同', '小事'] },
  { no: 39, name: '水山蹇', upper: 'kan', lower: 'gen', quote: '利西南，不利东北。利见大人，贞吉。', reading: '山高水险，行路艰难；宜止步审视、寻求助力，绕行亦是前行。', keys: ['艰难', '止步', '求助'] },
  { no: 40, name: '雷水解', upper: 'zhen', lower: 'kan', quote: '利西南。无所往，其来复吉。有攸往，夙吉。', reading: '雷雨作而百果草木皆甲坼；险难将解，宜早作安排、宽宥旧怨。', keys: ['解困', '宽宥', '趁早'] },
  { no: 41, name: '山泽损', upper: 'gen', lower: 'dui', quote: '有孚，元吉，无咎，可贞，利有攸往。', reading: '山下有泽，损己益人；有所舍才有所得，减去冗余方能轻装。', keys: ['减损', '舍得', '轻装'] },
  { no: 42, name: '风雷益', upper: 'xun', lower: 'zhen', quote: '利有攸往，利涉大川。', reading: '风雷相益，上损下益；此时利于行动与开拓，利他亦是利己。', keys: ['增益', '开拓', '利他'] },
  { no: 43, name: '泽天夬', upper: 'dui', lower: 'qian', quote: '扬于王庭，孚号有厉。告自邑，不利即戎，利有攸往。', reading: '泽上于天，决断之时；去恶务尽亦须光明正大，不宜诉诸强硬。', keys: ['决断', '公开', '去恶'] },
  { no: 44, name: '天风姤', upper: 'qian', lower: 'xun', quote: '女壮，勿用取女。', reading: '天下有风，不期而遇；辨察初萌之机，警惕看似微小的隐患。', keys: ['相遇', '辨机', '警惕'] },
  { no: 45, name: '泽地萃', upper: 'dui', lower: 'kun', quote: '亨。王假有庙，利见大人，亨，利贞。用大牲吉，利有攸往。', reading: '泽上于地，众物荟萃；以诚聚人、以正立会，聚合方能成事。', keys: ['荟萃', '聚合', '以诚'] },
  { no: 46, name: '地风升', upper: 'kun', lower: 'xun', quote: '元亨，用见大人，勿恤，南征吉。', reading: '地中生木，积小成高；脚踏实地、循序上升，不必忧惧。', keys: ['上升', '积累', '循序'] },
  { no: 47, name: '泽水困', upper: 'dui', lower: 'kan', quote: '亨，贞，大人吉，无咎，有言不信。', reading: '泽无水，困顿之时；少辩多守，安贫乐道，困极自有转机。', keys: ['困顿', '少辩', '守志'] },
  { no: 48, name: '水风井', upper: 'kan', lower: 'xun', quote: '改邑不改井，无丧无得，往来井井。汔至亦未繘井，羸其瓶，凶。', reading: '木上有水，井养不穷；修己利人、善始善终，勿在将成时失手。', keys: ['井养', '修己', '善终'] },
  { no: 49, name: '泽火革', upper: 'dui', lower: 'li', quote: '己日乃孚，元亨利贞，悔亡。', reading: '泽中有火，变革之象；顺天应人、时机成熟再改，革故方能一新。', keys: ['变革', '应时', '一新'] },
  { no: 50, name: '火风鼎', upper: 'li', lower: 'xun', quote: '元吉，亨。', reading: '木上有火，鼎新之象；稳重承载、调和众味，成就大器。', keys: ['鼎新', '承载', '调和'] },
  { no: 51, name: '震为雷', upper: 'zhen', lower: 'zhen', quote: '亨。震来虩虩，笑言哑哑。震惊百里，不丧匕鬯。', reading: '雷声震动，惊而后定；临变不乱、敬畏自省，惊雷反成警醒。', keys: ['震动', '惊定', '自省'] },
  { no: 52, name: '艮为山', upper: 'gen', lower: 'gen', quote: '艮其背，不获其身，行其庭，不见其人，无咎。', reading: '两山相重，止于所当止；收心止念，静中才能看清进退。', keys: ['止静', '收心', '知止'] },
  { no: 53, name: '风山渐', upper: 'xun', lower: 'gen', quote: '女归吉，利贞。', reading: '山上有木，渐进之象；循序渐进、水到渠成，欲速则不达。', keys: ['渐进', '循序', '积累'] },
  { no: 54, name: '雷泽归妹', upper: 'zhen', lower: 'dui', quote: '征凶，无攸利。', reading: '雷泽归妹，情动而位不当；谨守分寸，勿因一时之悦而失序。', keys: ['失序', '分寸', '谨慎'] },
  { no: 55, name: '雷火丰', upper: 'zhen', lower: 'li', quote: '亨，王假之，勿忧，宜日中。', reading: '雷电皆至，丰盛光明；盛时宜普照广施，也须防日中则昃。', keys: ['丰盛', '广施', '防昃'] },
  { no: 56, name: '火山旅', upper: 'li', lower: 'gen', quote: '小亨，旅贞吉。', reading: '山上有火，行旅在外；柔顺守正、随遇而安，客居亦能顺遂。', keys: ['行旅', '柔顺', '随遇'] },
  { no: 57, name: '巽为风', upper: 'xun', lower: 'xun', quote: '小亨，利有攸往，利见大人。', reading: '随风相从，柔顺入微；以谦逊沟通、顺势渗透，宜见贤而进。', keys: ['谦逊', '渗透', '顺势'] },
  { no: 58, name: '兑为泽', upper: 'dui', lower: 'dui', quote: '亨，利贞。', reading: '丽泽相滋，和悦之道；以真诚取悦于人，悦而不谄，和而不同。', keys: ['和悦', '真诚', '交流'] },
  { no: 59, name: '风水涣', upper: 'xun', lower: 'kan', quote: '亨。王假有庙，利涉大川，利贞。', reading: '风行水上，涣散之象；散小我、聚人心，化解隔阂则利于远行。', keys: ['涣散', '化解', '聚心'] },
  { no: 60, name: '水泽节', upper: 'kan', lower: 'dui', quote: '亨。苦节不可贞。', reading: '泽上有水，节制有度；过俭则苦，恰到好处的约束方能长久。', keys: ['节制', '有度', '长久'] },
  { no: 61, name: '风泽中孚', upper: 'xun', lower: 'dui', quote: '豚鱼吉，利涉大川，利贞。', reading: '泽上有风，诚信感物；以诚待下、以信立身，可渡大险。', keys: ['诚信', '感物', '立身'] },
  { no: 62, name: '雷山小过', upper: 'zhen', lower: 'gen', quote: '亨，利贞，可小事，不可大事。飞鸟遗之音，不宜上，宜下，大吉。', reading: '山上有雷，小有过越；宜下不宜上，做小事、守本分，谨慎无咎。', keys: ['小过', '谨慎', '守分'] },
  { no: 63, name: '水火既济', upper: 'kan', lower: 'li', quote: '亨小，利贞，初吉终乱。', reading: '水火相交，事已成；守成难于创业，成功后更须防微杜渐。', keys: ['已成', '守成', '防微'] },
  { no: 64, name: '火水未济', upper: 'li', lower: 'kan', quote: '亨。小狐汔济，濡其尾，无攸利。', reading: '火水未济，事未竟；希望在前，行百里者半九十，慎终如始。', keys: ['未竟', '希望', '慎终'] },
];

export const HEXAGRAMS = Object.create(null);

for (const entry of HEXAGRAM_LIST) {
  const key = TRIGRAMS[entry.lower].bits + TRIGRAMS[entry.upper].bits;
  HEXAGRAMS[key] = {
    ...entry,
    key,
    symbol: String.fromCodePoint(0x4dc0 + entry.no - 1),
    upperName: TRIGRAMS[entry.upper].name,
    lowerName: TRIGRAMS[entry.lower].name,
    upperNature: TRIGRAMS[entry.upper].nature,
    lowerNature: TRIGRAMS[entry.lower].nature,
  };
}

export const TOTAL_HEXAGRAMS = HEXAGRAM_LIST.length;

export function getHexagram(linesBottomToTop) {
  const key = linesBottomToTop.map((line) => (line ? '1' : '0')).join('');
  return HEXAGRAMS[key] ?? null;
}

export function lineName(lineNumber, isYang) {
  const positions = ['初', '二', '三', '四', '五', '上'];
  const position = positions[lineNumber - 1];
  if (lineNumber === 1) return `${position}${isYang ? '九' : '六'}`;
  if (lineNumber === 6) return `${position}${isYang ? '九' : '六'}`;
  return `${isYang ? '九' : '六'}${position}`;
}
