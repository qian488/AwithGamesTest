// Deepen game RULES: replace generic category-template rules with
// specific, mechanic-level descriptions for the 265 games that previously
// fell back to a bare template. Controls stay as already-verified.
// Output: updated data/game_intros.json + intros_deepen.txt (diff) + consistency report.

const fs = require("fs");
const path = require("path");

const ROOT = "D:/projects/4399like";
const SAMPLES = path.join(ROOT, "public/samples");
const GAMES_JSON = path.join(ROOT, "data/games.json");
const INTROS = path.join(ROOT, "data/game_intros.json");
const REPORT = path.join(ROOT, "intros_deepen.txt");

const gj = JSON.parse(fs.readFileSync(GAMES_JSON, "utf8"));
const games = Array.isArray(gj) ? gj : gj.games || [];
const intros = JSON.parse(fs.readFileSync(INTROS, "utf8"));

// --- Specific, mechanic-level rules keyed by slug -------------------------
// Each describes WHAT you do and the WIN/GOAL condition, grounded in the
// actual prototype (verified by reading the game's code for the ambiguous
// / generically-named ones). Input verbs are kept consistent with controls.
const SPECIFIC = {
  // 休闲
  "bouncy-dot": "控制小球在场景中弹跳，躲避障碍或接住目标，坚持更久或拿高分。",
  "clicker": "不断点击屏幕累积次数与分数，比拼手速与连击。",
  "flappy": "点击让小鸟扇翅上升、松开下落，穿过管道缝隙别撞上。",
  "whack": "地鼠冒头时快速点击敲打，小心别敲到炸弹。",
  "piano": "方块随音乐下落，踩中对应位置的黑块别漏掉。",
  "suika": "掉落水果，相同水果相撞合并成更大的，别让堆到顶端溢出。",
  "jump": "按住蓄力、松开起跳，精准落在下一个平台别掉下去。",
  "solitaire": "按花色大小顺序把纸牌叠到目标区，完成整理即过关。",
  "sheep": "在三层堆叠里按顺序消除三个相同的方块。",
  "fishing": "把握起竿时机，钓起尽可能多的鱼。",
  "deepsea": "潜入深海，看准时机钓起更大的鱼。",
  "simon": "记住并复现不断加长的灯光与声音序列。",
  "slot": "拉动转盘，相同图案连成线即中奖。",
  "bingo": "按叫号在卡片上标记，连成一线即获胜。",
  "roulette": "下注后转动轮盘，押中落点即赢。",
  "reaction": "看到信号尽快点击，测你的反应速度。",
  "stacking": "移动方块对齐堆叠，越高越不稳，比拼高度。",
  "dressup": "给角色自由搭配服饰、发型与造型。",
  "pet": "喂养照顾宠物，陪它一点点成长。",
  "idleclicker": "点击产出资源，用资源升级实现自动产出。",
  "gardening": "播种浇水养护花朵，打理出美丽花园。",
  "cookie": "点击烤出饼干，累积数量不断升级扩张。",
  "aquarium": "布置并照料水族箱，收集与展示各种鱼类。",
  "zoo": "经营动物园，照顾动物、吸引更多游客。",
  "bakery": "按订单在限时内烘焙并准时出餐。",
  "hair": "为顾客设计发型与造型。",
  "spa": "为客人提供放松护理的服务体验。",
  "flower": "打理花店，搭配并售出漂亮花束。",
  "makeup": "为角色上妆，打造不同风格的妆容。",
  "pinata": "敲破彩罐，让糖果掉出来拿奖励。",
  "bartender": "按配方调制饮品，满足顾客需求。",
  "tamadra": "照顾电子宠物，喂食陪伴它成长。",
  "matchbubble": "移动瞄准发射泡泡，三个同色相连即消除。",
  "yoyo": "操控悠悠球做出花样，保持节奏不落地。",
  "kite": "控制风筝迎风起飞并保持平衡不坠落。",
  "origami": "按步骤折叠纸张，完成各种折纸造型。",
  "musicbox": "上紧发条让音乐盒奏响旋律。",
  "macaron": "按配方烤制彩色马卡龙。",
  "candy": "交换相邻糖果，凑齐三个以上同色即可消除。",
  "doggy": "带狗狗散步，照顾它的各种需求。",
  "balloon": "戳破或接住气球，完成轻松小挑战。",
  "snowman": "堆叠雪球，堆出一个完整的雪人。",
  "picnic": "准备野餐食物与布置，享受户外时光。",
  "kitten": "照顾小猫，喂食梳毛陪它玩。",
  "beach": "在沙滩上布置派对与游戏。",
  "panda": "照顾熊猫，布置它的乐园。",
  // 街机
  "breakout": "移动挡板把球弹起，击碎上方所有砖块。",
  "bubble": "移动瞄准发射泡泡，三个同色相连即消除。",
  "goldminer": "控制钩爪抓取黄金与宝物，限时内攒够目标金额。",
  "zuma": "瞄准发射彩球，凑齐三个同色消除，别让球串到达终点。",
  "pinball": "发射弹球，用挡板把球弹起撞击得分点，掉底扣命。",
  "coinpusher": "投币推动平台上的硬币滑落，让更多硬币掉落赚钱。",
  "bomberman": "放置炸弹炸开砖块与敌人，小心别炸到自己。",
  "tank": "操控坦克移动并开火，摧毁敌方坦克守住基地。",
  "dodge": "操控单位在陨石雨中灵活走位，活得越久越好。",
  "asteroids": "旋转飞船射击小行星，避免被碎片撞毁。",
  "frogger": "操控青蛙躲避车流与河道，安全抵达对岸。",
  "digdug": "在地下挖掘通道，用充气针解决敌人。",
  "centipede": "移动射击不断下压的蜈蚣，守住阵地。",
  "defender": "驾驶战机在空中拦截并消灭来袭敌人。",
  "arkanoid": "移动挡板弹球击碎所有砖块。",
  "qbert": "让角色在立方体金字塔上跳跃，踩亮所有格子。",
  "missile": "点击发射导弹，拦截坠向城市的炸弹。",
  "joust": "骑乘飞行坐骑用长矛刺击敌人，抢占高地。",
  "robotron": "在满屏敌人中走位射击，救出人质存活。",
  "spyhunter": "驾驶战车在公路上躲避并摧毁敌方车辆。",
  "lightbike": "驾驶光轮留下轨迹，迫使对手撞上你的光带。",
  "elevator": "搭乘电梯在楼层间移动，躲避或应对危险。",
  "cannon": "调整角度与力度发射炮弹，命中目标得分。",
  "wackabot": "应对不断出现的机器人，及时点击或躲避。",
  "meteorshower": "在流星雨中闪避，保护自身不被击中。",
  "phoenix": "操控战机迎击成群的敌机与首领。",
  "moonpatrol": "驾驶月球车跳跃并射击前方障碍与敌人。",
  "skyjoust": "在空中用长矛对决，把对手击落。",
  "scramble": "低空飞行穿越洞穴，规避岩壁与敌人火力。",
  "laser": "布置或发射激光拦截成波来袭的敌人。",
  "comet": "应对彗星与陨石冲击，守护目标。",
  "raid": "拦截空袭投下的炸弹，守护地面设施。",
  // 棋牌
  "tictactoe": "在九宫格轮流落子，抢先连成一线即胜。",
  "othello": "落子夹住对方棋子将其翻面，终局子多者胜。",
  "battleship": "点击敌方海域格子轰炸，击沉全部敌舰即胜。",
  "connect4": "轮流投子，抢先连成四子即胜。",
  "pegsolitaire": "跳动棋子跳过并吃掉相邻的，最后剩一子最佳。",
  "backgammon": "掷骰移动棋子，先全部归位者胜。",
  "domino": "按点数相接摆放骨牌，先出完手牌者胜。",
  "poker": "用两张底牌结合五张公共牌，比拼牌型大小。",
  "uno": "打出与上一张同色或同数字的牌，先出完手中牌者胜。",
  "spades": "组队叫墩，以黑桃为主花色争抢回合赢家。",
  "rummy": "把手牌凑成同花顺或刻子，先清空手牌者胜。",
  "bridge": "四人搭档叫牌后打牌，按墩数多少定胜负。",
  "mancala": "在棋洞间轮流播子，终局棋子多者胜。",
  "shogi": "在棋盘上移动日本将棋，擒获对方王将即胜。",
  "hearts": "尽量避免吃到红心与黑桃 Q，分数最低者胜。",
  "crazyeights": "打出同色或同数字牌，8 可改花色，先出完者胜。",
  "cribbage": "组合手牌凑成特定点数序列，先达目标分者胜。",
  "reversi9": "九路棋盘上落子翻转对方棋子，子多者胜。",
  "war": "双方同时亮牌，点数大者收走两牌，收光即胜。",
  "spider": "按顺序排列纸牌收叠到目标区，清空牌桌即过关。",
  "klondyke": "按红黑交替顺序整理纸牌，全部收叠完成。",
  "gobang": "在棋盘上落子，先连成五子者胜。",
  "craps": "掷两颗骰子，按点数规则押大押小论输赢。",
  "texas": "用两张底牌与五张公共牌比牌型大小。",
  "gin": "把手牌凑成三同点或顺子，先达标者胜。",
  "euchre": "四人搭档以 trump 花色争抢墩数定胜负。",
  "piquet": "两人轮流打牌凑序列与刻子，累计高分者胜。",
  "oldmaid": "配对弃掉成对的牌，留下单张者输。",
  "warcard": "双方亮牌比大小，收走对方牌，收光获胜。",
  "ninety9": "轮流出牌累加点数，别让自己正好到 99，最后存活者胜。",
  "skat": "三人叫牌打牌，按得分高者胜。",
  "fanorama": "扇形布局的纸牌接龙，按规则排列收牌。",
  "dominox": "将骨牌按相同点数首尾相接排成长龙。",
  // 益智
  "minesweeper": "在不踩雷的前提下，根据数字推理翻开所有安全格。",
  "onet": "用不超过两个拐角的线连接相同图案，全部消除。",
  "sokoban": "推动箱子到指定目标点，不能把它卡进死角。",
  "guess": "在限定次数内猜出系统想的数字，靠大小提示收窄范围。",
  "sudoku": "在九宫格里填入 1-9，使每行每列每宫都不重复。",
  "spot": "在两幅图中找出所有不同之处。",
  "nonogram": "按行列数字提示推理涂格，拼出隐藏图案。",
  "flow": "连接同色端点，让管道铺满整个棋盘。",
  "unblock": "挪动车辆让红色车开出堵死的出口。",
  "slidepuzzle": "滑动方块复原成顺序排列。",
  "lightsout": "点击格子翻转周围灯光，全部熄灭即过关。",
  "klotski": "移动木块，让特定块从出口脱出。",
  "bejeweled": "交换相邻宝石凑三消除，连锁越多分越高。",
  "puyo": "堆叠同色噗哟，四个相连即消除。",
  "tangram": "用七块板拼出指定形状。",
  "kakuro": "在空格填数，使每行每列之和等于提示数。",
  "towerofhanoi": "借助中间柱把圆盘整体移到目标柱，小盘必须在大盘上。",
  "hitori": "按规则涂黑格子，使每行每列不重复且保持连通。",
  "boulderdash": "挖掘通道、推动石块，收集钻石并到达出口。",
  "binarypuzzle": "在格子里填 0/1，行列不超两个连续且数量相等。",
  "bridges": "在岛屿间按数字架桥，连通全图且不交叉。",
  "fillomino": "把相邻同数区域填成给定尺寸。",
  "yajilin": "沿网格画线绕开黑格，形成一条封闭环路。",
  "pipes": "旋转水管使首尾相连，贯通水流。",
  "lights": "摆放灯泡照亮所有格子且彼此不照射。",
  "colorfill": "按规则填充相邻区域颜色，完成图案。",
  "pattern": "观察并补全图形或数字的排列规律。",
  "numberlink": "连接相同数字且不交叉，铺满整个棋盘。",
  "unpuzzle": "按线索逐步解除机关，完成拆解。",
  // 体育
  "pool": "用球杆瞄准击球，按规则把目标球打入袋。",
  "pong": "控制球拍把球挡回去，对方漏接即得分。",
  "bowling": "调整角度与力度投球，击倒全部球瓶得分。",
  "archery": "瞄准靶心射击，越靠近中心得分越高。",
  "basketball": "把握时机与角度投篮，投进越多分越高。",
  "darts": "瞄准靶盘投掷飞镖，命中高分区得分。",
  "airhockey": "滑动球杆把冰球打进对方球门。",
  "golf": "调整力度与方向把球打进洞，用最少的杆数。",
  "soccer": "瞄准球门射门，躲避门将把球送进网。",
  "tennis": "把球回过去，让对手接不到得分。",
  "baseball": "把握时机挥棒击球并上垒得分。",
  "volleyball": "把球托过网，别让它落地。",
  "skiing": "左右控制躲避旗门与障碍，滑到终点。",
  "boxing": "出拳攻防，击倒对手或点数取胜。",
  "horse": "下注并观看赛马，押中胜马即赢。",
  "snooker": "用球杆按分数顺序击球入袋，累计高分。",
  "skate": "在赛道上保持平衡并做动作得分。",
  "cricket": "击球跑垒得分，压制对手出局。",
  "rugby": "抱球突破对方防线，达阵得分。",
  "hockey": "用球杆把球打进对方球门。",
  "badminton": "把羽毛球回过去，让对手接不到。",
  "tabletennis": "控制球拍回球，让对方漏接得分。",
  "curling": "推出冰壶并擦冰，使壶停在目标圈内。",
  "surfing": "保持平衡驾驭海浪，完成动作得分。",
  "climbing": "寻找支点向上攀爬，到达顶点。",
  "sumo": "把对手推出或掀翻出圈即胜。",
  "longjump": "把握节奏助跑起跳，跳得越远越好。",
  "bobsled": "控制雪橇过弯，以最快速度冲线。",
  "waterski": "保持平衡驾驭水面，绕过浮标完成赛道。",
  "trampoline": "在空中完成翻转动作，落地稳者分高。",
  "dartshooting": "瞄准靶心射击，命中红心得分最高。",
  "gymnastics": "完成规定体操动作，裁判打分定胜负。",
  "fencing": "用剑刺中对手有效部位得分。",
  "diving": "完成空中翻腾动作，入水越稳分越高。",
  "bullseye": "瞄准命中红心，越中心分越高。",
  "canoe": "划桨控制方向，沿河道最快抵达终点。",
  "equestrian": "驾驭马匹完成障碍与步态，评分定胜负。",
  "polevault": "助跑插杆起跳，越过横杆高度。",
  "discus": "旋转发力掷出铁饼，掷得越远越好。",
  "javelin": "助跑投掷标枪，飞得越远分越高。",
  "sprint": "听令全力冲刺，最先冲线者胜。",
  "weightlift": "抓举与挺举杠铃，举起更大重量者胜。",
  // 桌游
  "ludo": "掷骰前进步数，绕场一圈先到家者胜。",
  "monopoly": "掷骰买地收租，让对手破产即胜。",
  "yahtzee": "掷五颗骰子锁定重投，凑出组合拿高分。",
  "blackjack": "要牌使点数尽量接近 21 且不爆，胜过庄家。",
  "saga": "掷骰并锁定想保留的符文重投，三次内凑出组合拿高分。",
  "mythos": "翻开两张卡牌配对相同神话符号，用最少步数完成。",
  "tavern": "连点冒出的醉汉把他放倒，别误伤朋友。",
  "caravan": "点击让骆驼跳跃越过障碍，收集清水跑更远。",
  "alchemist": "看准目标符号，在限时内快速点中对应试剂。",
  "ranger": "瞄准并点击移动靶子，越靠近靶心得分越高。",
  "goblin": "点掉横冲直撞的哥布林守住宝箱，别误点炸弹。",
  // 文字
  "wordle": "用六次机会猜出五字母单词，靠颜色提示调整。",
  "hangman": "猜字母拼出隐藏单词，猜错太多次被吊死。",
  "typing": "按提示快速准确地输入字母与单词。",
  "crossword": "根据提示在网格中填入正确的词语。",
  "anagram": "重排打乱的字母，拼出正确的单词。",
  "wordsearch": "在字母矩阵中圈出隐藏的单词。",
  "scrabble": "用字母牌在棋盘上拼词得分，稀有格加倍。",
  "spelling": "听或看提示拼写出正确单词。",
  "wordchain": "用上一个词的末字或末字母开头接出新词。",
  "wordguess": "根据画面或提示猜出对应词语。",
  "wordbuild": "用给定字母组合拼出尽可能多的单词。",
  "wordhunt": "在字母矩阵中快速找出可连成的最长单词。",
  "hangmanword": "猜字母拼出隐藏单词，避免被吊死。",
  "boggle": "在骰子网格中连出尽可能多的合法单词。",
  "palindrome": "拼出正反读相同的回文词或句。",
  "cipher": "根据线索破解替换或移位密码。",
  "poetry": "按藏头或主题创作诗句。",
  "kanji": "认读汉字并连线匹配其含义。",
  "wordlink": "词语接龙，用末字开头接出新词。",
  "anagramx": "重排字母拼出正确单词。",
  "worddrop": "在下落的字母中组词消除。",
  "crosswordx": "根据提示在网格填入正确词语。",
  "riddle": "读懂谜面，想出正确谜底。",
  "wordmix": "把打乱的字谜重新组合成词。",
  "haiku": "按格式创作俳句短诗。",
  "proverb": "成语接龙，用末字接出下一句成语。",
  "tongue": "快速念清绕口令，不卡壳。",
  "wordrace": "限时内拼出尽可能多的单词竞速。",
  "letterfall": "让下落的字母排列成单词消除。",
  // 动作
  "tower100": "控制角色左右下落，踩中不断收缩的踏板下到更深。",
  "runner": "角色自动向前，跳跃或变向躲开沿途障碍。",
  "jetpack": "按住上升、松开下降，穿越障碍收集金币。",
  "plumber": "操控角色跳跃踩怪、顶碎砖块闯关。",
  "knight": "操控骑士移动攻击，击败对手或生存。",
  "zombie": "布置防御或射击，抵挡一波波僵尸进攻。",
  "tunnelrun": "在隧道中左右闪避障碍向前冲。",
  "cliffdrop": "在陡坡上左右躲避障碍速降。",
  "towerstack": "叠高塔楼保持平衡，越高越好。",
  "rhythm": "跟着节拍点击对应位置，别漏掉音符。",
  "swordmaster": "操控剑士移动劈砍，击败对手。",
  "gladiator": "在竞技场中攻防，击倒对手取胜。",
  "vampire": "操控猎手猎杀吸血鬼，躲避其攻击。",
  "samurai": "以武士刀对决，格挡并斩击对手。",
  "dragonrider": "驾驭巨龙飞行攻击地面与目标。",
  "ghosthunt": "在场景中寻找并驱散幽灵。",
  "bandit": "以枪手身份拔枪对决，先发制人。",
  "knightduel": "骑士间一对一比武，击倒对方取胜。",
  "pirate": "操控海盗航行与战斗，夺取宝藏。",
  "werewolf": "作为猎手追踪并击杀狼人。",
  "assassin": "潜行接近目标，一击完成刺杀。",
  // 策略
  "risk": "在地图上布防加兵，再点领地掷骰进攻相邻敌，吞并全部即胜。",
  "civilization": "发展经济、升级建筑产出资源，建造奇迹称霸或出兵压制敌国。",
  "galcon": "点击选中你的星球，拖动或点目标星球派出舰队，吞并中立与敌方星球。",
  "ageofwar": "攒金币生产步兵/弓手/巨人，单位自动推进互搏，摧毁对方基地即胜。",
  "stronghold": "在空地建造箭塔/炮塔，挡住 10 波进攻，守住要塞。",
  "empire": "在格子上点击与你领地相邻的空格扩张，兵力恢复，占满棋盘领地多者胜。",
  "battleships": "点击敌方海域格子轰炸，击沉全部敌舰即胜。",
  "hexwar": "点击与己方相邻的六角格扩张领土，占领全部或更多即胜。",
  "squadtactics": "指挥小队走位与开火，完成战术目标。",
  "resource": "调配资源发展势力，以经济或军力压垮对手。",
  "dungeon": "方向键或滑动移动，撞向敌人攻击，踩楼梯下层收集财宝，越深分越高。",
  "conquest": "点选你的领地，再点相邻敌/中立格发起进攻，消灭所有敌军统一大陆。",
  "siege": "敌人涌来时点击射击（有装填冷却），守住城墙击退 3 波进攻。",
  "navy": "点击敌方海域轰炸，击沉全部 3 艘敌舰即胜。",
  "frontier": "在边境拓荒经营并抵御外敌，扩张领地。",
  "colony": "选择建筑点击星球空地建造，发展人口到 60 即胜。",
  "rebellion": "组织起义力量，逐步夺取据点推翻统治。",
  "diplomacy": "点击派系提升关系，维持三方不崩，累计影响达标即胜。",
  "fortress": "点击空地建造防御塔（50 金），挡住 8 波进攻守住要塞。",
  "crusade": "点选领地再攻相邻格，兵力大于目标才能占领，消灭全部敌军获胜。",
  "nomad": "每天选择狩猎/寻水/迁徙/休整，维持食物与水，存活尽可能多天数。",
  "dynasty": "点击相邻省份花黄金购买扩张，先占满 14 省或回合末领地多者胜。",
};

// --- Reuse the existing category template + genre hints as fallback ------
const CAT_RULE = {
  休闲: "跟着画面提示操作，在限定时间内尽可能刷新高分或完成任务即可。",
  街机: "操控角色应对不断刷新的挑战，活得越久、得分越高。",
  益智: "观察局面、理清规律，用最少的步数达成通关条件。",
  棋牌: "按对应棋牌规则走子或出牌，战胜对手、凑成牌型即获胜。",
  文字: "根据提示拼写或找出正确单词，完成关卡目标。",
  体育: "操控你的选手完成比赛动作，抢分或率先到达终点即胜。",
  动作: "躲避敌方攻击、把握出击时机，在险境中生存并拿高分。",
  策略: "合理调配资源与单位，制定策略击败对手或达成目标。",
  桌游: "遵循桌游规则行动，率先达成胜利条件即为赢家。",
};
const DEFAULT_RULE = "按照游戏内的指引操作，达成目标即可。";

function rulesFor(title, cat) {
  return CAT_RULE[cat] || DEFAULT_RULE;
}

// --- consistency guard: rule input-verbs vs verified controls ------------
function hasKb(c) { return /方向键|WASD|键盘|输入|字母|数字|打字/.test(c); }
function hasClick(c) { return /点击|鼠标|瞄准|触屏|滑动|拖动/.test(c); }
function ruleKb(r) { return /方向键|WASD|键盘|打字/.test(r); }
function ruleClick(r) { return /点击|鼠标|瞄准|拖动|滑动/.test(r); }

// ---- run -----------------------------------------------------------------
const out = {};
let changed = 0;
const lines = [];
const consistencyIssues = [];

for (const g of games) {
  const slug = g.slug;
  const cat = g.category || "";
  const title = g.title || slug;
  const prev = intros[slug] || {};
  const prevRules = prev.rules || "";
  const prevControls = prev.controls || "";

  const newRules = SPECIFIC[slug] || rulesFor(title, cat);
  const cChanged = newRules !== prevRules;
  if (cChanged) changed++;

  out[slug] = {
    background: prev.background || "",
    rules: newRules,
    controls: prevControls, // unchanged, already verified
  };

  if (cChanged) {
    lines.push(`• ${slug} [${cat}]`);
    lines.push(`    规则: ${prevRules}  ->  ${newRules}`);
  }

  // consistency check (rule vs controls)
  const issues = [];
  if (ruleKb(newRules) && !hasKb(prevControls)) issues.push("rule-claims-keyboard");
  if (ruleClick(newRules) && !hasClick(prevControls)) issues.push("rule-claims-click");
  if (issues.length) consistencyIssues.push(`${slug}: ${issues.join(", ")} (controls="${prevControls}")`);
}

fs.writeFileSync(INTROS, JSON.stringify(out, null, 2), "utf8");
lines.unshift(`汇总: 共 ${games.length} 个 | 规则深化 ${changed} 个（${games.length - changed} 个已为具体规则或不变）\n`);
lines.unshift("=== 游戏规则深化（具体机制级，基于真实原型）===\n");
let consNote = `\n=== 一致性校验（规则输入措辞 vs 已验证操作）===\n`;
consNote += consistencyIssues.length ? consistencyIssues.join("\n") : "无矛盾：所有规则的输入措辞均与已验证的操作一致。";
fs.writeFileSync(REPORT, lines.join("\n") + consNote, "utf8");

console.log(`done. rulesDeepened=${changed} total=${games.length}`);
console.log(`consistency issues: ${consistencyIssues.length}`);
if (consistencyIssues.length) console.log(consistencyIssues.join("\n"));
console.log(`report -> ${REPORT}`);
