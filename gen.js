// 伝統工芸品あて の問題（ブラウザと node の両方で使う）。
// 経済産業大臣が指定した「伝統的工芸品」の、種類（織物・陶磁器・漆器など）・読み方・都道府県・特徴を当てる。
// 品目名・都道府県・数は経済産業省の指定品目一覧、種類・読み・特徴は伝統的工芸品産業振興協会（伝統工芸 青山スクエアの品目ページ）から（出どころは SRC）。
// 問題は決まった種から全部ここで作る（BANK）。1問は「種類|番号」の key を持ち、同じ key ならいつも同じ問題になる。
// 作り方・表を変えると、過去の日の問題も変わる。変えた PR に一言書く。QA は表を別に持って答えを確かめる。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ日なら、どの端末でも同じ問題になる。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];

  // 出どころ（短い名前と URL）。品目ごとのページは itemSrc で作る
  const SRC = {
    list: ["経済産業省「伝統的工芸品指定品目一覧［都道府県別］」（2026年10月22日現在）", "https://www.meti.go.jp/files/000006438.pdf"],
    meti: ["経済産業省「伝統的工芸品」", "https://www.meti.go.jp/policy/mono_info_service/mono/nichiyo-densan/index.html"],
    gyo: ["伝統的工芸品産業振興協会「伝統的工芸品指定品目一覧・業種別」", "https://kyokai.kougeihin.jp/wp/wp-content/uploads/2025/10/shitei-Industry_20251027.pdf"],
  };

  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const pickN = (R, arr, n) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };

  // 品目（1つの都道府県だけの品目。2つの県にまたがる5品目は入れない）。n 名前・y 読み・p 都道府県・c 種類（業種）・no 青山スクエアの品目ページの番号
  // 足すときは最後に足す（並べ替え・途中の削除をすると過去の日の問題が変わる）
  const I = (n, y, p, c, no) => ({ n, y, p, c, no });
  const ITEMS = [
    I("西陣織", "にしじんおり", "京都府", "織物", "0120"),
    I("本場黄八丈", "ほんばきはちじょう", "東京都", "織物", "0109"),
    I("村山大島紬", "むらやまおおしまつむぎ", "東京都", "織物", "0108"),
    I("小千谷縮", "おぢやちぢみ", "新潟県", "織物", "0112"),
    I("置賜紬", "おいたまつむぎ", "山形県", "織物", "0102"),
    I("桐生織", "きりゅうおり", "群馬県", "織物", "0106"),
    I("博多織", "はかたおり", "福岡県", "織物", "0123"),
    I("久留米絣", "くるめがすり", "福岡県", "織物", "0124"),
    I("弓浜絣", "ゆみはまがすり", "鳥取県", "織物", "0121"),
    I("久米島紬", "くめじまつむぎ", "沖縄県", "織物", "0126"),
    I("宮古上布", "みやこじょうふ", "沖縄県", "織物", "0127"),
    I("読谷山花織", "ゆんたんざはなうい", "沖縄県", "織物", "0128"),
    I("琉球絣", "りゅうきゅうかすり", "沖縄県", "織物", "0130"),
    I("首里織", "しゅりおり", "沖縄県", "織物", "0131"),
    I("喜如嘉の芭蕉布", "きじょかのばしょうふ", "沖縄県", "織物", "0133"),
    I("東京染小紋", "とうきょうそめこもん", "東京都", "染色品", "0201"),
    I("加賀友禅", "かがゆうぜん", "石川県", "染色品", "0203"),
    I("有松・鳴海絞", "ありまつ・なるみしぼり", "愛知県", "染色品", "0204"),
    I("名古屋友禅", "なごやゆうぜん", "愛知県", "染色品", "0205"),
    I("京鹿の子絞", "きょうかのこしぼり", "京都府", "染色品", "0207"),
    I("京友禅", "きょうゆうぜん", "京都府", "染色品", "0208"),
    I("京小紋", "きょうこもん", "京都府", "染色品", "0209"),
    I("琉球びんがた", "りゅうきゅうびんがた", "沖縄県", "染色品", "0211"),
    I("加賀繍", "かがぬい", "石川県", "その他繊維製品", "0301"),
    I("大堀相馬焼", "おおぼりそうまやき", "福島県", "陶磁器", "0401"),
    I("会津本郷焼", "あいづほんごうやき", "福島県", "陶磁器", "0402"),
    I("笠間焼", "かさまやき", "茨城県", "陶磁器", "0403"),
    I("益子焼", "ましこやき", "栃木県", "陶磁器", "0404"),
    I("九谷焼", "くたにやき", "石川県", "陶磁器", "0405"),
    I("美濃焼", "みのやき", "岐阜県", "陶磁器", "0406"),
    I("常滑焼", "とこなめやき", "愛知県", "陶磁器", "0407"),
    I("瀬戸染付焼", "せとそめつけやき", "愛知県", "陶磁器", "0409"),
    I("四日市萬古焼", "よっかいちばんこやき", "三重県", "陶磁器", "0410"),
    I("伊賀焼", "いがやき", "三重県", "陶磁器", "0411"),
    I("越前焼", "えちぜんやき", "福井県", "陶磁器", "0412"),
    I("信楽焼", "しがらきやき", "滋賀県", "陶磁器", "0413"),
    I("京焼・清水焼", "きょうやき・きよみずやき", "京都府", "陶磁器", "0414"),
    I("丹波立杭焼", "たんばたちくいやき", "兵庫県", "陶磁器", "0415"),
    I("出石焼", "いずしやき", "兵庫県", "陶磁器", "0416"),
    I("石見焼", "いわみやき", "島根県", "陶磁器", "0417"),
    I("備前焼", "びぜんやき", "岡山県", "陶磁器", "0418"),
    I("萩焼", "はぎやき", "山口県", "陶磁器", "0419"),
    I("砥部焼", "とべやき", "愛媛県", "陶磁器", "0421"),
    I("伊万里・有田焼", "いまり・ありたやき", "佐賀県", "陶磁器", "0424"),
    I("唐津焼", "からつやき", "佐賀県", "陶磁器", "0425"),
    I("波佐見焼", "はさみやき", "長崎県", "陶磁器", "0427"),
    I("天草陶磁器", "あまくさとうじき", "熊本県", "陶磁器", "0429"),
    I("薩摩焼", "さつまやき", "鹿児島県", "陶磁器", "0430"),
    I("壺屋焼", "つぼややき", "沖縄県", "陶磁器", "0431"),
    I("津軽塗", "つがるぬり", "青森県", "漆器", "0501"),
    I("秀衡塗", "ひでひらぬり", "岩手県", "漆器", "0502"),
    I("会津塗", "あいづぬり", "福島県", "漆器", "0506"),
    I("鎌倉彫", "かまくらぼり", "神奈川県", "漆器", "0507"),
    I("木曽漆器", "きそしっき", "長野県", "漆器", "0511"),
    I("輪島塗", "わじまぬり", "石川県", "漆器", "0513"),
    I("山中漆器", "やまなかしっき", "石川県", "漆器", "0514"),
    I("越前漆器", "えちぜんしっき", "福井県", "漆器", "0517"),
    I("若狭塗", "わかさぬり", "福井県", "漆器", "0518"),
    I("琉球漆器", "りゅうきゅうしっき", "沖縄県", "漆器", "0523"),
    I("二風谷イタ", "にぶたにいた", "北海道", "木工品・竹工品", "0601"),
    I("岩谷堂箪笥", "いわやどうたんす", "岩手県", "木工品・竹工品", "0602"),
    I("樺細工", "かばざいく", "秋田県", "木工品・竹工品", "0603"),
    I("大館曲げわっぱ", "おおだてまげわっぱ", "秋田県", "木工品・竹工品", "0604"),
    I("江戸指物", "えどさしもの", "東京都", "木工品・竹工品", "0609"),
    I("箱根寄木細工", "はこねよせぎざいく", "神奈川県", "木工品・竹工品", "0610"),
    I("駿河竹千筋細工", "するがたけせんすじざいく", "静岡県", "木工品・竹工品", "0614"),
    I("井波彫刻", "いなみちょうこく", "富山県", "木工品・竹工品", "0615"),
    I("一位一刀彫", "いちいいっとうぼり", "岐阜県", "木工品・竹工品", "0616"),
    I("宮島細工", "みやじまざいく", "広島県", "木工品・竹工品", "0629"),
    I("別府竹細工", "べっぷたけざいく", "大分県", "木工品・竹工品", "0630"),
    I("南部鉄器", "なんぶてっき", "岩手県", "金工品", "0701"),
    I("山形鋳物", "やまがたいもの", "山形県", "金工品", "0702"),
    I("東京銀器", "とうきょうぎんき", "東京都", "金工品", "0703"),
    I("燕鎚起銅器", "つばめついきどうき", "新潟県", "金工品", "0704"),
    I("高岡銅器", "たかおかどうき", "富山県", "金工品", "0708"),
    I("堺打刃物", "さかいうちはもの", "大阪府", "金工品", "0710"),
    I("肥後象がん", "ひごぞうがん", "熊本県", "金工品", "0714"),
    I("越前和紙", "えちぜんわし", "福井県", "和紙", "0904"),
    I("熊野筆", "くまのふで", "広島県", "文具", "1008"),
    I("宮城伝統こけし", "みやぎでんとうこけし", "宮城県", "人形・こけし", "1301"),
    I("名古屋黒紋付染", "なごやくろもんつきぞめ", "愛知県", "染色品", "0206"),
    I("京黒紋付染", "きょうくろもんつきぞめ", "京都府", "染色品", "0210"),
    I("秋田杉桶樽", "あきたすぎおけたる", "秋田県", "木工品・竹工品", "0605"),
    I("加茂桐箪笥", "かもきりたんす", "新潟県", "木工品・竹工品", "0611"),
    I("名古屋桐箪笥", "なごやきりたんす", "愛知県", "木工品・竹工品", "0617"),
    I("紀州箪笥", "きしゅうたんす", "和歌山県", "木工品・竹工品", "0626"),
    I("紀州へら竿", "きしゅうへらざお", "和歌山県", "木工品・竹工品", "0627"),
    I("都城大弓", "みやこのじょうだいきゅう", "宮崎県", "木工品・竹工品", "0631"),
    I("越後三条打刃物", "えちごさんじょううちはもの", "新潟県", "金工品", "0706"),
    I("越前打刃物", "えちぜんうちはもの", "福井県", "金工品", "0709"),
    I("土佐打刃物", "とさうちはもの", "高知県", "金工品", "0713"),
    I("山形仏壇", "やまがたぶつだん", "山形県", "仏壇・仏具", "0801"),
    I("内山紙", "うちやまがみ", "長野県", "和紙", "0901"),
    I("美濃和紙", "みのわし", "岐阜県", "和紙", "0903"),
    I("因州和紙", "いんしゅうわし", "鳥取県", "和紙", "0905"),
    I("土佐和紙", "とさわし", "高知県", "和紙", "0909"),
    I("雄勝硯", "おがつすずり", "宮城県", "文具", "1001"),
    I("川尻筆", "かわじりふで", "広島県", "文具", "1007"),
    I("真壁石燈籠", "まかべいしどうろう", "茨城県", "石工品", "1101"),
    I("甲州水晶貴石細工", "こうしゅうすいしょうきせきざいく", "山梨県", "貴石細工", "1201"),
  ];
  // 特徴 → 品目（青山スクエアの品目ページの説明を短くした文。答えが文に入らないようにした）
  const FEATS = [
    ["西陣織", "多くの品種を少しずつ作る、先染めの紋織物"],
    ["本場黄八丈", "黄・茶・黒の3色の、渋い色合いの絹織物"],
    ["小千谷縮", "苧麻（麻）の繊維で織り、水分をよく吸ってすぐ乾く"],
    ["喜如嘉の芭蕉布", "糸芭蕉からとれる繊維で織る織物"],
    ["宮古上布", "細い麻糸と精緻な絣で、ロウを引いたように滑らか"],
    ["加賀友禅", "落ち着いた写実的な草花模様が中心の、絵画調の柄"],
    ["有松・鳴海絞", "木綿絞の代表産地で、絞の技法は100種にも及ぶ"],
    ["琉球びんがた", "型紙や京友禅の手法も取り入れた染物"],
    ["九谷焼", "多色の絵を描く上絵付けが、本来の持ち味"],
    ["備前焼", "いちばんの特徴は窯変（焼くときに色や模様が変わること）"],
    ["萩焼", "焼き締まりの少ない柔らかな土味と、水を吸いやすいこと"],
    ["出石焼", "磁器の産地の中で「純白」を誇る白磁"],
    ["四日市萬古焼", "急須が親しまれ、使い込むほど独特の艶が出る"],
    ["常滑焼", "原料にふくまれる鉄分を赤く発色させる"],
    ["信楽焼", "陶土の特性を生かした、大物の陶器が多く作られる"],
    ["輪島塗", "壊れやすい所に布を貼り、漆を何回も塗り重ねる"],
    ["鎌倉彫", "大胆な彫りに、マコモ墨を蒔き付けて立体感を出す"],
    ["樺細工", "ヤマザクラの木の皮を使って作る"],
    ["燕鎚起銅器", "鎚（つち）で打ち起こして形を作る銅器"],
    ["山形鋳物", "茶道に欠かせない茶の湯釜の多くが、ここで作られる"],
  ];
  // 2026-11-08 から足した特徴の文（青山スクエアの品目ページ。前の日の問題を変えないよう v:2 にして、V2DAY より前の日には出さない）
  const FEATS2 = [
    ["村山大島紬", "紺絣と太織の2つが合わさって生まれた絹織物"],
    ["置賜紬", "6つの品種をまとめた呼び名で、どれも先染めの平織"],
    ["桐生織", "宮中に仕えた姫が村に来て、養蚕と機織りを伝えたのが始まり"],
    ["博多織", "「献上」に代表される平織と、繊細緻密な柄の紋織"],
    ["久留米絣", "12歳の少女が、古い木綿布のかすれた糸をヒントに始めた"],
    ["弓浜絣", "農民の自家用に始まり、縁起物や厄除けの絵柄を織り出す"],
    ["久米島紬", "地色が渋く、帯を変えれば親子2代3代でも着られる"],
  ];
  // 豆知識（正解のあとに出す。青山スクエアの品目ページから。40字以内）
  const MAME = {
    西陣織: "応仁の乱で西軍が本陣を置いた地に職人が集まったのが名の始まり",
    本場黄八丈: "すべて島に自生する植物の天然染料で糸を染める",
    村山大島紬: "絣板に組んだ糸をボルトで締め、染料をかけて絣染めする",
    小千谷縮: "緯糸に強い撚りをかけ、涼しさを出すシボというしわを作る",
    置賜紬: "江戸時代の初め、領主の上杉景勝が奨励して産地の体制が整った",
    桐生織: "品種が多く少量生産の、付加価値の高い先染めジャカード織物",
    博多織: "鎌倉時代、商人が僧と宋へ渡り、織物の技を持ち帰ったのが始まり",
    久留米絣: "糸を括って染めた絣糸で、柄を手で合わせながら織り上げる",
    弓浜絣: "19世紀初め、浜の目絣という絵絣を農家の女性たちが織り始めた",
    久米島紬: "日本の紬の発祥の地と言われ、天然の染料を使い手織りで作る",
    宮古上布: "糸の原料は苧麻（宮古の言葉でブー）。手で績んだ糸を藍染めして織る",
    喜如嘉の芭蕉布: "江戸時代には夏の裃として人気があり、今も盛夏の着物に使われる",
    加賀友禅: "江戸時代中期、宮崎友禅斉が絵画調の模様染めを指導して確立した",
    "有松・鳴海絞": "江戸時代の初めごろに始まり、縫絞・くも絞・雪花絞などがある",
    琉球びんがた: "色鮮やかな「紅型」と、琉球藍で浸し染めする「藍型」とがある",
    九谷焼: "緑・黄・赤・紫・紺青の五彩の和絵具で、重厚に輝く上絵を描く",
    常滑焼: "原型は平安時代末期までさかのぼり、日本六古窯のひとつに数えられる",
    四日市萬古焼: "作品が永遠に伝わるよう「萬古不易」の印を押したのが名の由来",
    信楽焼: "聖武天皇が紫香楽宮を造るとき、瓦を焼いたのが始まりといわれる",
    備前焼: "釉薬を使わず、絵付けもしないで焼き上げる",
    萩焼: "水を吸いやすく、使ううちに茶や酒がしみて茶碗の色が変わる",
  };
  // 豆知識から品目を当てる問題に使う品目（ほかの品目にも当てはまりそうな豆知識・品目名が入る豆知識は使わない。
  // 例：常滑焼の「六古窯」は信楽焼・備前焼などにも当てはまる。加賀友禅の宮崎友禅斉は京友禅にも当てはまる）
  const MAMEQ = ["西陣織", "置賜紬", "博多織", "弓浜絣", "久米島紬", "九谷焼", "萩焼", "信楽焼"];
  const V2DAY = "2026-11-08";
  // 2026-12-22 に足した むずかしい3種類（v:3。上級が4種類だけで毎日ほぼ同じだった）。V3DAY より前の日には出さない
  const V3DAY = "2026-12-25";
  const sinceOf = (v) => (v >= 3 ? V3DAY : V2DAY);
  const okOn = (o, date) => !o.v || date >= sinceOf(o.v);
  // 都道府県ごとの指定品目の数（経済産業省の一覧。2つの県にまたがる品目は両方の県に数える）。並びは全国地方公共団体コードの順（北から）
  const PREFS = [
    ["北海道", 2],
    ["青森県", 1],
    ["岩手県", 4],
    ["宮城県", 4],
    ["秋田県", 4],
    ["山形県", 5],
    ["福島県", 5],
    ["茨城県", 3],
    ["栃木県", 2],
    ["群馬県", 2],
    ["埼玉県", 5],
    ["千葉県", 2],
    ["東京都", 23],
    ["神奈川県", 4],
    ["新潟県", 17],
    ["山梨県", 3],
    ["長野県", 7],
    ["富山県", 6],
    ["石川県", 10],
    ["福井県", 7],
    ["岐阜県", 6],
    ["静岡県", 3],
    ["愛知県", 15],
    ["三重県", 5],
    ["滋賀県", 3],
    ["京都府", 19],
    ["大阪府", 9],
    ["兵庫県", 6],
    ["奈良県", 3],
    ["和歌山県", 3],
    ["鳥取県", 3],
    ["島根県", 4],
    ["岡山県", 2],
    ["広島県", 5],
    ["山口県", 3],
    ["徳島県", 3],
    ["香川県", 2],
    ["愛媛県", 2],
    ["高知県", 2],
    ["福岡県", 7],
    ["佐賀県", 2],
    ["長崎県", 3],
    ["熊本県", 4],
    ["大分県", 1],
    ["宮崎県", 2],
    ["鹿児島県", 3],
    ["沖縄県", 16],
  ];
  const PN = PREFS.map((x) => x[0]), CNT = Object.fromEntries(PREFS);
  const short = (p) => (p === "北海道" ? p : p.replace(/[都府県]$/, ""));
  // 名前で都道府県がわかってしまう品目（都道府県の名前や、京・江戸・琉球・名古屋・博多が入る）は、都道府県を当てる問題に出さない
  const ALIAS = { 京: "京都府", 江戸: "東京都", 琉球: "沖縄県", 名古屋: "愛知県", 博多: "福岡県" };
  const leaks = (x) => x.n.includes(short(x.p)) || Object.entries(ALIAS).some(([k, p]) => x.p === p && x.n.startsWith(k));
  const itemSrc = (x) => [`伝統工芸 青山スクエア「${x.n}」`, `https://kougeihin.jp/craft/${x.no}/`];

  // 問題をためる。key は「種類|番号」。同じ種類の中で、文と選び肢が同じ問題は入れない
  const B = [], seen = new Set();
  function add(kind, id, q) {
    const sig = kind + "|" + q.scene.text + "|" + q.opts.slice().sort().join("/");
    if (seen.has(sig)) return false; seen.add(sig);
    if (!q.opts.includes(q.ans) || new Set(q.opts).size !== q.opts.length) throw new Error("bad question " + kind + id);
    B.push({ key: kind + "|" + id, kind, ...q }); return true;
  }
  const Q = (text) => ({ t: "q", text });
  const at = (...xs) => xs.map((x) => ITEMS.indexOf(x));
  const CATS = [...new Set(ITEMS.map((x) => x.c))];
  const BIG = CATS.filter((c) => ITEMS.filter((x) => x.c === c).length >= 4); // 4品目以上ある種類
  const nl = ITEMS.filter((x) => !leaks(x));
  const S = (...xs) => xs.map(itemSrc);
  // 決まった種で、条件を満たすまで作り直して n 問作る
  function loop(kind, n, fn) { for (let i = 0, id = 0; i < n * 30 && id < n; i++) if (fn(rng(seedOf(`gen:${kind}:${i}`)), String(id))) id++; }

  // ── やさしい ──
  // 品目 → 種類
  ITEMS.forEach((x, i) => { const R = rng(seedOf("gen:bunrui:" + i)), ds = pickN(R, CATS.filter((c) => c !== x.c), 3);
    add("bunrui", String(i), { scene: Q(`「${x.n}」は、どの種類の伝統的工芸品？`), opts: [x.c, ...ds], ans: x.c, at: at(x), src: [itemSrc(x), "gyo"], why: `${x.n}（${x.y}）は${x.p}の${x.c}です。` }); });
  // 種類 → 品目（ほかの3つは別の種類）
  loop("shurui", 40, (R, id) => { const c = BIG[Math.floor(R() * BIG.length)], x = pickN(R, ITEMS.filter((y) => y.c === c), 1)[0], ds = pickN(R, ITEMS.filter((y) => y.c !== c), 3);
    return add("shurui", id, { scene: Q(`次のうち、「${c}」の伝統的工芸品はどれ？`), opts: [x.n, ...ds.map((d) => d.n)], ans: x.n, at: at(x, ...ds), src: [...S(x), "gyo"],
      why: `${x.n}は${c}です。ほかは、${ds.map((d) => `${d.n}＝${d.c}`).join("・")}です。` }); });
  // 品目 → 読み方（同じ種類の品目の読みから選ぶ）
  ITEMS.forEach((x, i) => { const R = rng(seedOf("gen:yomi:" + i)), pool = ITEMS.filter((y) => y !== x && y.c === x.c), ds = pickN(R, pool.length >= 3 ? pool : ITEMS.filter((y) => y !== x), 3);
    add("yomi", String(i), { scene: Q(`「${x.n}」の読み方は？`), opts: [x.y, ...ds.map((d) => d.y)], ans: x.y, at: at(x), src: S(x), why: `${x.n}は「${x.y}」と読みます。${x.p}の${x.c}です。` }); });
  // 特徴 → 品目（まちがいの選び肢は別の種類から。組をかえて2問）
  FEATS.concat(FEATS2).forEach(([n, t], i) => { const x = ITEMS.find((y) => y.n === n); for (let v = 0; v < 2; v++) { const R = rng(seedOf(`gen:tokucho:${i}:${v}`)), ds = pickN(R, ITEMS.filter((y) => y.c !== x.c), 3);
    add("tokucho", `${i}-${v}`, { scene: Q(`「${t}」。この伝統的工芸品は？`), opts: [x.n, ...ds.map((d) => d.n)], ans: x.n, at: at(x), src: S(x), why: `${x.n}（${x.p}の${x.c}）です。`, ...(i >= FEATS.length ? { v: 2 } : {}) }); } });

  // ── ふつう ──
  // 豆知識 → 品目（まちがいの選び肢は同じ種類から。組をかえて3問。2026-11-08 から）
  MAMEQ.forEach((n, i) => { const x = ITEMS.find((y) => y.n === n); for (let v = 0; v < 3; v++) { const R = rng(seedOf(`gen:mame:${i}:${v}`)), ds = pickN(R, ITEMS.filter((y) => y !== x && y.c === x.c), 3);
    add("mame", `${i}-${v}`, { scene: Q(`「${MAME[n]}」。この伝統的工芸品は？`), opts: [x.n, ...ds.map((d) => d.n)], ans: x.n, at: at(x), src: S(x), why: `${x.n}（${x.y}）は${x.p}の${x.c}です。`, v: 2, nomame: 1 }); } });
  // 品目 → 都道府県（名前でわかる品目は出さない）
  nl.forEach((x) => { const i = ITEMS.indexOf(x), R = rng(seedOf("gen:ken:" + i)), ds = pickN(R, PN.filter((p) => p !== x.p), 3);
    add("ken", String(i), { scene: Q(`「${x.n}」は、どの都道府県の伝統的工芸品？`), opts: [x.p, ...ds], ans: x.p, at: at(x), src: [itemSrc(x), "list"], why: `${x.n}（${x.y}）は${x.p}の${x.c}です。` }); });
  // 都道府県 → 品目
  loop("kenhin", 40, (R, id) => { const x = nl[Math.floor(R() * nl.length)], ds = pickN(R, nl.filter((y) => y.p !== x.p), 3);
    return add("kenhin", id, { scene: Q(`次のうち、${x.p}の伝統的工芸品はどれ？`), opts: [x.n, ...ds.map((d) => d.n)], ans: x.n, at: at(x, ...ds), src: [...S(x), "list"],
      why: `${x.n}が${x.p}です。ほかは、${ds.map((d) => `${d.n}＝${d.p}`).join("・")}です。` }); });
  // 読み → 品目の書き方（同じ種類の品目から選ぶ）
  ITEMS.forEach((x, i) => { const R = rng(seedOf("gen:kanji:" + i)), pool = ITEMS.filter((y) => y !== x && y.c === x.c), ds = pickN(R, pool.length >= 3 ? pool : ITEMS.filter((y) => y !== x), 3);
    add("kanji", String(i), { scene: Q(`「${x.y}」と読む伝統的工芸品は？`), opts: [x.n, ...ds.map((d) => d.n)], ans: x.n, at: at(x), src: S(x), why: `「${x.y}」は${x.n}と書きます。${x.p}の${x.c}です。` }); });
  // 同じ都道府県の仲間
  loop("onaji", 40, (R, id) => { const x = nl[Math.floor(R() * nl.length)], mates = nl.filter((y) => y !== x && y.p === x.p); if (!mates.length) return false;
    const a = pickN(R, mates, 1)[0], ds = pickN(R, nl.filter((y) => y.p !== x.p), 3);
    return add("onaji", id, { scene: Q(`「${x.n}」と同じ都道府県の伝統的工芸品は？`), opts: [a.n, ...ds.map((d) => d.n)], ans: a.n, at: at(x, a), src: [...S(x, a), "list"],
      why: `${x.n}も${a.n}も${x.p}です。ほかは、${ds.map((d) => `${d.n}＝${short(d.p)}`).join("・")}です。` }); });

  // ── むずかしい ──
  // 品目 → 都道府県（まちがいの選び肢は近くの県。全国地方公共団体コードで前後5つ以内）
  nl.forEach((x) => { const i = ITEMS.indexOf(x), k = PN.indexOf(x.p), R = rng(seedOf("gen:kinjo:" + i)), ds = pickN(R, PN.filter((p, j) => p !== x.p && Math.abs(j - k) <= 5), 3);
    add("kinjo", String(i), { scene: Q(`「${x.n}」は、どの都道府県の伝統的工芸品？（近くの県から選ぶ）`), opts: [x.p, ...ds], ans: x.p, at: at(x), src: [itemSrc(x), "list"], why: `${x.n}（${x.y}）は${x.p}の${x.c}です。` }); });
  // 1つだけ種類がちがう品目（3つは同じ種類）
  loop("chigau", 40, (R, id) => { const c = BIG[Math.floor(R() * BIG.length)], three = pickN(R, ITEMS.filter((y) => y.c === c), 3), odd = pickN(R, ITEMS.filter((y) => y.c !== c), 1)[0];
    return add("chigau", id, { scene: Q("次のうち、1つだけ種類がちがう伝統的工芸品は？"), opts: [odd.n, ...three.map((d) => d.n)], ans: odd.n, at: at(odd, ...three), src: [...S(odd), "gyo"],
      why: `${odd.n}は${odd.c}です。ほかの3つ（${three.map((d) => d.n).join("・")}）は${c}です。` }); });
  // 指定品目がいちばん多い都道府県（4つの数がみなちがうときだけ）
  loop("kazu", 40, (R, id) => { const four = pickN(R, PN, 4), ns = four.map((p) => CNT[p]); if (new Set(ns).size !== 4) return false;
    const top = four.reduce((a, b) => (CNT[b] > CNT[a] ? b : a));
    return add("kazu", id, { scene: Q("次のうち、伝統的工芸品の数がいちばん多い都道府県は？"), opts: four, ans: top, at: [], src: ["list"],
      why: four.slice().sort((a, b) => CNT[b] - CNT[a]).map((p) => `${short(p)}${CNT[p]}`).join("・") + `（品目）です。いちばん多いのは${top}の${CNT[top]}です。` }); });
  // 数の多い順に3つ
  const perm3 = (a) => { const [a1, a2, a3] = a; return [[a1, a2, a3], [a3, a2, a1], [a2, a1, a3], [a1, a3, a2]]; };
  loop("narabe", 30, (R, id) => { const three = pickN(R, PN, 3); if (new Set(three.map((p) => CNT[p])).size !== 3) return false;
    const ok = three.slice().sort((a, b) => CNT[b] - CNT[a]), [good, ...bad] = perm3(ok).map((w) => w.map(short).join(" → "));
    return add("narabe", id, { scene: Q("伝統的工芸品の数が多い順に、正しく並んでいるのは？"), opts: [good, ...bad], ans: good, at: [], src: ["list"],
      why: ok.map((p) => `${short(p)}（${CNT[p]}品目）`).join("→") + " の順です。" }); });

  // ── むずかしい（v:3。2026-12-25 から。表は上と同じ経済産業省の一覧・青山スクエアの品目ページ）──
  // 都道府県の仲間はずれ：3つは同じ都道府県、1つだけちがう都道府県
  loop("kennai", 40, (R, id) => { const x = nl[Math.floor(R() * nl.length)], mates = nl.filter((y) => y.p === x.p); if (mates.length < 3) return false;
    const three = pickN(R, mates, 3), odd = pickN(R, nl.filter((y) => y.p !== x.p), 1)[0];
    return add("kennai", id, { scene: Q(`次のうち、${x.p}の伝統的工芸品ではないものは？`), opts: [odd.n, ...three.map((d) => d.n)], ans: odd.n, at: at(odd, ...three), src: [...S(odd, ...three), "list"], v: 3,
      why: `${odd.n}は${odd.p}です。ほかの3つ（${three.map((d) => d.n).join("・")}）は${x.p}です。` }); });
  // 同じ種類で都道府県がちがう：4つとも同じ種類、答えだけが指定の都道府県
  loop("kenshu", 40, (R, id) => { const x = nl[Math.floor(R() * nl.length)], ds0 = nl.filter((y) => y.c === x.c && y.p !== x.p); if (ds0.length < 3) return false;
    const ds = pickN(R, ds0, 3);
    return add("kenshu", id, { scene: Q(`次の${x.c}のうち、${x.p}の伝統的工芸品はどれ？`), opts: [x.n, ...ds.map((d) => d.n)], ans: x.n, at: at(x, ...ds), src: [...S(x, ...ds), "list", "gyo"], v: 3,
      why: `${x.n}が${x.p}です。ほかは、${ds.map((d) => `${d.n}＝${short(d.p)}`).join("・")}です。` }); });
  // 都道府県の指定品目の数（正解より小さい数の個数を0〜3で同じ割合にして、大きさの真ん中が答えになりやすい手がかりを作らない）
  loop("kensu", 40, (R, id) => { const p = PN[Math.floor(R() * PN.length)], n = CNT[p], k = Math.floor(R() * 4);
    if (n - 1 < k) return false;
    const lo = pickN(R, Array.from({ length: n - 1 }, (_, i) => i + 1), k), hi = pickN(R, Array.from({ length: 6 }, (_, i) => n + 1 + i), 3 - k);
    const ns = [...lo, n, ...hi].sort((a, b) => a - b), opts = ns.map((v) => v + "品目");
    return add("kensu", id, { scene: Q(`${p}の伝統的工芸品は、いくつある？`), opts, ans: n + "品目", at: [], src: ["list"], v: 3, fix: 1,
      why: `${p}は${n}品目です（経済産業大臣の指定。2つの県にまたがる品目は両方に数えます）。` }); });

  // 種類：id・難しさ・帳に出す名前・見るところ（ヒント1）
  const KINDS = [
    { id: "bunrui", lv: 0, name: "どの種類", look: "「焼」は陶磁器、「塗」は漆器、「織・紬・絣」は織物が多いです。" },
    { id: "shurui", lv: 0, name: "種類から品目", look: "名前の終わりの字（焼・塗・織・紙など）を見てみましょう。" },
    { id: "yomi", lv: 0, name: "読み方", look: "地名の読み方を思い出し、終わりの字の読みと合わせましょう。" },
    { id: "tokucho", lv: 0, name: "特徴から品目", look: "材料（麻・漆・土・木の皮など）と、作り方の言葉を見ましょう。" },
    { id: "ken", lv: 1, name: "どの都道府県", look: "名前に入っている地名や、昔の国の名前を手がかりにしましょう。" },
    { id: "kenhin", lv: 1, name: "都道府県から品目", look: "その都道府県の町や、昔の国の名前が入った品目を探しましょう。" },
    { id: "mame", lv: 1, v: 2, name: "豆知識から品目", look: "始まりの話（時代・人）や、色・使い道の言葉を手がかりにしましょう。" },
    { id: "kanji", lv: 1, name: "書き方", look: "読みを地名と、焼・塗・織などの字に分けてみましょう。" },
    { id: "onaji", lv: 1, name: "同じ都道府県", look: "まず、はじめの品目がどの都道府県かを考えましょう。" },
    { id: "kinjo", lv: 2, name: "近くの県から", look: "昔の国の名前（加賀・越前・備前など）が今のどの県かを考えましょう。" },
    { id: "chigau", lv: 2, name: "仲間はずれ", look: "4つのうち3つが同じ種類です。終わりの字を見くらべましょう。" },
    { id: "kazu", lv: 2, name: "数がいちばん多い", look: "昔から都や大きな町があった所は、工芸品が多い傾向です。" },
    { id: "narabe", lv: 2, name: "数の多い順", look: "まず、いちばん多い都道府県を決めましょう。" },
    { id: "kennai", lv: 2, v: 3, name: "県のなかま外れ", look: "3つは同じ都道府県です。昔の国や町の名前で分けましょう。" },
    { id: "kenshu", lv: 2, v: 3, name: "種類と都道府県", look: "どれも同じ種類です。産地の町や昔の国の名前を見ましょう。" },
    { id: "kensu", lv: 2, v: 3, name: "県の品目の数", look: "昔から都や大きな町があった県・産地が多い県は、品目も多い傾向です。" },
  ];
  B.forEach((q) => { q.lv = KINDS.find((k) => k.id === q.kind).lv; });
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);
  // その日に出してよい種類・問題（V2DAY より前の日は、足す前と同じ組み方にする）
  const kindsOn = (lv, date) => KINDS.filter((k) => k.lv === lv && okOn(k, date)).map((k) => k.id);
  const BANK = Object.fromEntries(B.map((q) => [q.key, q]));
  const keysOf = (kind) => B.filter((q) => q.kind === kind).map((q) => q.key);
  // key から問題を作る（選び肢の並びは key の種で混ぜる。並びを決めてある種類はそのまま）
  function make(tag) {
    if (!Object.prototype.hasOwnProperty.call(BANK, tag)) return null; const q = BANK[tag];
    const k = BY[q.kind], opts = q.fix ? q.opts.slice() : pickN(rng(seedOf(tag)), q.opts, q.opts.length);
    return { tag, kind: q.kind, lv: k.lv, name: k.name, look: k.look, scene: q.scene, text: q.text || "", opts, ans: q.ans, why: q.why, mame: (!q.nomame && q.at && q.at.length === 1 && MAME[ITEMS[q.at[0]].n]) || "", at: q.at, src: q.src.map((s) => (Array.isArray(s) ? s : SRC[s])) };
  }
  const pickKey = (R, kind, date) => { const ks = B.filter((q) => q.kind === kind && okOn(q, date)).map((q) => q.key); return ks[Math.floor(R() * ks.length)]; };
  // 今日の5問：やさしい2・ふつう2・むずかしい1（種類は重ねない）。日付の種で決まり、だれでも同じ
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOn(0, date), 2), m = pickN(R, kindsOn(1, date), 2), hk = hardKinds(date) || [], h = pickN(R, kindsOn(2, date).filter((x) => !hk.includes(x)), 1);
    return [...e, ...m, ...h].map((k) => pickKey(R, k, date));
  }
  // 上級の種類（3つ）。V3DAY より前の日は昔のまま（今日のむずかしいと別の種類をでたらめに）。
  // V3DAY からは、むずかしい種類（7）を日ごとに3つずつ回して選ぶ（hardPick：前の日と重ならない）。今日のむずかしい1問は、そのあとで上級に出ない種類から選ぶ
  const hardPick = (date, pool, n) => { const p = pool.slice().sort((x, y) => seedOf("hard-order:" + x) - seedOf("hard-order:" + y)), s = (Math.floor(Date.parse(date) / 864e5) * n) % p.length; return Array.from({ length: Math.min(n, p.length) }, (_, i) => p[(s + i) % p.length]); };
  const hardKinds = (date) => (date >= V3DAY ? hardPick(date, kindsOn(2, date), 3) : null);
  // 上級：むずかしい3問（今日のむずかしいと別の種類）
  function hardTags(date) {
    const R = rng(seedOf("hard:" + date)); let h = hardKinds(date);
    if (!h) { const dh = BANK[dailyTags(date)[4]].kind; h = pickN(R, kindsOn(2, date).filter((x) => x !== dh), 3); }
    return h.map((k) => pickKey(R, k, date));
  }
  const G = { KINDS, BY, LV, SRC, ITEMS, FEATS, FEATS2, MAME, MAMEQ, V2DAY, V3DAY, kindsOn, PREFS, CATS, leaks, BANK, keysOf, kindsOf, seedOf, rng, make, dailyTags, hardTags, pickN };
  if (typeof module === "object" && module.exports) module.exports = G; else root.DENTO = G;
})(typeof window !== "undefined" ? window : globalThis);
