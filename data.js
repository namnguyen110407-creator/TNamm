(function () {
  const PERSONAS = {
    linh: {
      id: "linh",
      name: "Cô Linh",
      region: "Hanoi (Northern)",
      style: "warm, encouraging, clear Hanoi pronunciation",
      selfPronoun: "cô",
      greetingWord: "Chào em"
    },
    minh: {
      id: "minh",
      name: "Thầy Minh",
      region: "Saigon (Southern)",
      style: "friendly, relaxed, natural Southern Vietnamese",
      selfPronoun: "thầy",
      greetingWord: "Chào bạn"
    }
  };

  const SCENARIOS = [
    {
      id: "small_talk",
      icon: "👋",
      title: "Daily Small Talk",
      viTitle: "Chào hỏi & Làm quen",
      description: "Practice greetings, introducing yourself, and asking how someone is.",
      opening: {
        vi: "Xin chào! Mình là gia sư tiếng Việt của bạn. Hôm nay bạn khỏe không? Bạn tên là gì?",
        en: "Hello! I am your Vietnamese tutor. How are you today? What is your name?",
        note: "Try answering in Vietnamese! Don't worry about mistakes — I will gently correct your tones, word order, and grammar."
      },
      suggestions: [
        { vi: "Xin chào, tôi tên là Alex. Tôi khỏe, cảm ơn!", en: "Hello, my name is Alex. I'm fine, thank you!" },
        { vi: "Tôi là người Mỹ. Tôi đang học tiếng Việt.", en: "I am American. I am learning Vietnamese." },
        { vi: "Rất vui được gặp bạn!", en: "Nice to meet you!" }
      ]
    },
    {
      id: "pho_cafe",
      icon: "🍜",
      title: "Pho & Coffee Stall",
      viTitle: "Quán phở & Cà phê",
      description: "Order street food, use classifiers (tô, ly), and ask for the bill politely.",
      opening: {
        vi: "Chào bạn! Mời bạn ngồi. Hôm nay bạn muốn ăn phở hay uống cà phê sữa đá ạ?",
        en: "Hello! Please have a seat. Today would you like to eat pho or drink iced milk coffee?",
        note: "Remember classifiers: 'một tô phở' (one bowl of pho) and 'một ly cà phê' (one glass of coffee)."
      },
      suggestions: [
        { vi: "Cho tôi một tô phở bò và một ly cà phê sữa đá ạ.", en: "Give me one bowl of beef pho and one iced milk coffee, please." },
        { vi: "Phở ở đây rất ngon! Bao nhiêu tiền ạ?", en: "The pho here is very delicious! How much is it?" },
        { vi: "Không hành, ít đường nhé.", en: "No green onions, less sugar please." }
      ]
    },
    {
      id: "market",
      icon: "🛍️",
      title: "Market & Shopping",
      viTitle: "Đi chợ & Hỏi giá",
      description: "Ask prices, negotiate politely, and count Vietnamese Dong.",
      opening: {
        vi: "Chào anh chị! Hôm nay bạn muốn mua gì? Ở đây có áo dài, nón lá và trái cây tươi lắm!",
        en: "Hello! What would you like to buy today? Here we have ao dai, conical hats, and very fresh fruit!",
        note: "In Vietnamese, put 'bao nhiêu tiền' at the END of the question: 'Cái này bao nhiêu tiền?'"
      },
      suggestions: [
        { vi: "Cái áo này bao nhiêu tiền vậy ạ?", en: "How much is this shirt?" },
        { vi: "Đắt quá! Giảm giá một chút được không?", en: "Too expensive! Can you lower the price a little?" },
        { vi: "Tôi muốn mua hai ký xoài chín.", en: "I want to buy two kilos of ripe mangoes." }
      ]
    },
    {
      id: "directions",
      icon: "🛵",
      title: "Grab & Directions",
      viTitle: "Đi xe & Hỏi đường",
      description: "Ask where places are, give left/right directions, and take a ride.",
      opening: {
        vi: "Chào bạn, bạn muốn đi đâu bây giờ? Tôi có thể chỉ đường cho bạn nhé.",
        en: "Hi, where do you want to go right now? I can give you directions.",
        note: "Key phrases: 'rẽ trái' (turn left), 'rẽ phải' (turn right), 'đi thẳng' (go straight)."
      },
      suggestions: [
        { vi: "Xin lỗi, nhà vệ sinh ở đâu ạ?", en: "Excuse me, where is the restroom?" },
        { vi: "Tôi muốn đi đến chợ Bến Thành.", en: "I want to go to Ben Thanh Market." },
        { vi: "Từ đây đến đó có xa không?", en: "Is it far from here to there?" }
      ]
    },
    {
      id: "hobbies",
      icon: "🎸",
      title: "Hobbies & Work",
      viTitle: "Sở thích & Công việc",
      description: "Talk about your job, free time, Vietnamese food you love, and daily routine.",
      opening: {
        vi: "Cuối tuần bạn thường làm gì? Bạn thích món ăn Việt Nam nào nhất?",
        en: "What do you usually do on weekends? Which Vietnamese dish do you like the most?",
        note: "Don't put 'là' before adjectives! Say 'Tôi thích' or 'Món này ngon', not 'Món này là ngon'."
      },
      suggestions: [
        { vi: "Cuối tuần tôi thích đi uống cà phê với bạn bè.", en: "On weekends I like going for coffee with friends." },
        { vi: "Tôi thích nhất là bánh mì và bún chả.", en: "I like banh mi and bun cha the most." },
        { vi: "Tôi đang học tiếng Việt được hai tháng rồi.", en: "I have been learning Vietnamese for two months." }
      ]
    },
    {
      id: "fruits_talk",
      icon: "🥭",
      title: "Tropical Fruits",
      viTitle: "Trái cây Việt Nam",
      description: "Practice talking about fruits, tastes, and buying fresh fruit.",
      opening: {
        vi: "Ở Việt Nam có rất nhiều trái cây ngon! Bạn thích ăn xoài, chuối hay dưa hấu nhất?",
        en: "Vietnam has lots of delicious fruit! Do you like eating mango, banana, or watermelon the most?",
        note: "Use 'quả' (North) or 'trái' (South) as the classifier for fruits, e.g., 'một quả xoài'."
      },
      suggestions: [
        { vi: "Tôi thích ăn xoài chín và uống nước dừa.", en: "I like eating ripe mango and drinking coconut water." },
        { vi: "Cho tôi hai quả táo và một nải chuối ạ.", en: "Give me two apples and a bunch of bananas please." }
      ]
    },
    {
      id: "animals_pets",
      icon: "🐶",
      title: "Animals & Pets",
      viTitle: "Động vật & Thú cưng",
      description: "Talk about pets and animals using the classifier 'con'.",
      opening: {
        vi: "Nhà bạn có nuôi thú cưng không? Bạn thích con chó hay con mèo hơn?",
        en: "Do you keep any pets at home? Do you prefer dogs or cats?",
        note: "Every animal uses the classifier 'con': 'con chó' (dog), 'con mèo' (cat), 'con chim' (bird)."
      },
      suggestions: [
        { vi: "Nhà tôi có một con mèo rất dễ thương.", en: "My house has a very cute cat." },
        { vi: "Tôi thích con chó vì nó thông minh.", en: "I like dogs because they are smart." }
      ]
    },
    {
      id: "vehicles_travel",
      icon: "🚆",
      title: "Vehicles & Travel",
      viTitle: "Phương tiện đi lại",
      description: "Talk about motorbikes, buses, trains, and airplanes in Vietnam.",
      opening: {
        vi: "Hằng ngày bạn đi làm hay đi học bằng phương tiện gì? Xe máy, xe buýt hay ô tô?",
        en: "What vehicle do you take every day to work or school? Motorbike, bus, or car?",
        note: "Use 'đi bằng + vehicle' to say how you travel, e.g., 'Tôi đi bằng xe máy'."
      },
      suggestions: [
        { vi: "Tôi thường đi bằng xe máy hoặc xe buýt.", en: "I usually go by motorbike or bus." },
        { vi: "Cuối năm tôi sẽ đi tàu hỏa ra Hà Nội.", en: "At the end of the year I will take the train to Hanoi." }
      ]
    }
  ];

  const SAMPLE_MISTAKES = [
    {
      label: "toi la khoe, cam on ban",
      hint: "Missing diacritics + extra 'là' before adjective"
    },
    {
      label: "Cho toi mot ca phe va hai pho",
      hint: "Missing classifiers (ly / tô) + missing tones"
    },
    {
      label: "Toi an ngon pho o Viet Nam",
      hint: "English word order (adjective before noun)"
    },
    {
      label: "Bao nhieu cai ao nay?",
      hint: "Question word placed at the start like English"
    },
    {
      label: "Pho la rat ngon, toi thich no",
      hint: "Using 'là' before adjective 'rất ngon'"
    }
  ];

  const TONES = [
    {
      id: "ngang",
      name: "1. Thanh Ngang (Level)",
      sample: "ma",
      speak: "ma, con ma",
      meaning: "ghost",
      pitch: "Mid-high, flat & steady (33)",
      tip: "Keep your voice completely level and relaxed, like humming a steady note.",
      svgPath: "M 10 20 L 170 20",
      pairs: ["ba (three)", "ma (ghost)", "la (to shout)"]
    },
    {
      id: "huyen",
      name: "2. Thanh Huyền (Falling)",
      sample: "mà",
      speak: "mà, mà thôi",
      meaning: "but / which",
      pitch: "Low, gentle downward slide (21)",
      tip: "Relax your throat and let your voice drift softly downward like a gentle sigh.",
      svgPath: "M 10 22 Q 90 28 170 37",
      pairs: ["bà (grandmother)", "mà (but)", "là (to be)"]
    },
    {
      id: "sac",
      name: "3. Thanh Sắc (Rising)",
      sample: "má",
      speak: "má, cái má",
      meaning: "cheek / mom (South)",
      pitch: "Mid to high sharp rise (35)",
      tip: "Start at mid pitch and shoot smoothly upward, like asking a surprised 'What?'",
      svgPath: "M 10 26 Q 95 20 170 6",
      pairs: ["bá (uncle/hug)", "má (cheek)", "lá (leaf)"]
    },
    {
      id: "hoi",
      name: "4. Thanh Hỏi (Dipping)",
      sample: "mả",
      speak: "mả, ngôi mả",
      meaning: "tomb / grave",
      pitch: "Falls low then scoops up (313)",
      tip: "Drop down low first, then curve slightly back up — similar to an uncertain 'uh-huh?'.",
      svgPath: "M 10 22 Q 75 40 170 16",
      pairs: ["bả (she/poison)", "mả (tomb)", "lả (exhausted)"]
    },
    {
      id: "nga",
      name: "5. Thanh Ngã (Broken Rising)",
      sample: "mã",
      speak: "mã, con mã",
      meaning: "horse / code",
      pitch: "Mid, glottal catch, then high rise (3ʔ5)",
      tip: "Pause briefly in your throat (like 'uh-oh') mid-vowel, then bounce sharply upward.",
      svgPath: "M 10 22 L 65 26 L 80 18 L 170 5",
      pairs: ["bã (residue)", "mã (horse)", "lã (plain water)"]
    },
    {
      id: "nang",
      name: "6. Thanh Nặng (Heavy Drop)",
      sample: "mạ",
      speak: "mạ, cây mạ",
      meaning: "rice seedling",
      pitch: "Short, low & cut off sharply (31ʔ)",
      tip: "Drop sharply to the bottom of your voice and stop abruptly with a glottal stop.",
      svgPath: "M 10 24 Q 45 36 72 40",
      pairs: ["bạ (indiscriminate)", "mạ (rice seedling)", "lạ (strange)"]
    }
  ];

  const ALPHABET = [
    { letter: "Ă / ă", sound: "Short 'u' in 'cup' (clipped)", example: "ăn (to eat)", speak: "ăn cơm" },
    { letter: "Â / â", sound: "Short 'uh' in 'sofa', central", example: "rất (very)", speak: "rất ngon" },
    { letter: "Đ / đ", sound: "Hard English 'd' in 'day'", example: "đi (to go)", speak: "đi đâu" },
    { letter: "D / d", sound: "'z' in Hanoi / 'y' in Saigon", example: "da (skin)", speak: "dễ lắm" },
    { letter: "Ê / ê", sound: "Long 'ay' without glide", example: "tên (name)", speak: "tên là gì" },
    { letter: "Ô / ô", sound: "Rounded 'o' as in 'go' (pure)", example: "tôi (I / me)", speak: "tôi khỏe" },
    { letter: "Ơ / ơ", sound: "Like 'er' in 'her' (no r)", example: "phở (pho)", speak: "phở bò" },
    { letter: "Ư / ư", sound: "Say 'oo' with unrounded lips", example: "nước (water)", speak: "nước lọc" },
    { letter: "Ng / Ngh", sound: "Like 'ng' in 'singer' (at start!)", example: "ngon (delicious)", speak: "ngon quá" },
    { letter: "Nh", sound: "Like 'ny' in 'canyon'", example: "nhà (house)", speak: "nhà hàng" },
    { letter: "Kh", sound: "Breathy 'k' + 'h' (rasp)", example: "không (no/not)", speak: "không có gì" },
    { letter: "Ph", sound: "Exact English 'f' sound", example: "phở, cà phê", speak: "cà phê sữa" }
  ];

  const VIETNAMESE_KEYS = [
    "ă", "â", "đ", "ê", "ô", "ơ", "ư",
    "á", "à", "ả", "ã", "ạ",
    "ế", "ề", "ể", "ố", "ồ", "ổ",
    "ớ", "ờ", "ở", "ứ", "ừ", "ử"
  ];

  const PICTURE_TOPICS = [
    {
      id: "alphabet",
      icon: "🔤",
      title: "Alphabet Letters",
      viTitle: "Chữ cái qua hình ảnh",
      description: "Look at the picture and guess the Vietnamese letter and word!",
      items: [
        { emoji: "👕", vi: "Áo", speak: "cái áo", en: "Shirt", letter: "A", tip: "Letter A/a — 'áo' means shirt." },
        { emoji: "🍚", vi: "Ăn", speak: "ăn cơm", en: "To eat", letter: "Ă", tip: "Special vowel Ă (short 'u' in cup)." },
        { emoji: "🫖", vi: "Ấm", speak: "cái ấm", en: "Kettle / Teapot", letter: "Â", tip: "Special vowel Â (short 'uh' in sofa)." },
        { emoji: "🍰", vi: "Bánh", speak: "cái bánh", en: "Cake / Pastry", letter: "B", tip: "Letter B sounds like English 'b'." },
        { emoji: "🐟", vi: "Cá", speak: "con cá", en: "Fish", letter: "C", tip: "Letter C sounds like hard 'k'." },
        { emoji: "🥥", vi: "Dừa", speak: "quả dừa", en: "Coconut", letter: "D", tip: "Letter D (without bar) sounds like 'z' (North) or 'y' (South)." },
        { emoji: "🛣️", vi: "Đường", speak: "con đường", en: "Road / Sugar", letter: "Đ", tip: "Special letter Đ (with bar) = hard English 'd'." },
        { emoji: "👶", vi: "Em bé", speak: "em bé", en: "Baby", letter: "E", tip: "Letter E sounds like 'e' in 'bet'." },
        { emoji: "🐸", vi: "Ếch", speak: "con ếch", en: "Frog", letter: "Ê", tip: "Special vowel Ê sounds like long 'ay' without glide." },
        { emoji: "🐓", vi: "Gà", speak: "con gà", en: "Chicken", letter: "G", tip: "Letter G sounds like hard 'g' in 'go'." },
        { emoji: "🌸", vi: "Hoa", speak: "bông hoa", en: "Flower", letter: "H", tip: "Letter H sounds like English 'h'." },
        { emoji: "🍦", vi: "Kem", speak: "que kem", en: "Ice cream", letter: "K", tip: "Letter K is used before e, ê, i." },
        { emoji: "🍃", vi: "Lá", speak: "chiếc lá", en: "Leaf", letter: "L", tip: "Letter L sounds like English 'l'." },
        { emoji: "🐱", vi: "Mèo", speak: "con mèo", en: "Cat", letter: "M", tip: "Letter M sounds like English 'm'." },
        { emoji: "👒", vi: "Nón", speak: "cái nón", en: "Hat / Conical hat", letter: "N", tip: "Letter N sounds like English 'n'." },
        { emoji: "🐝", vi: "Ong", speak: "con ong", en: "Bee", letter: "O", tip: "Letter O is an open 'aw' sound." },
        { emoji: "🚗", vi: "Ô tô", speak: "xe ô tô", en: "Car", letter: "Ô", tip: "Special vowel Ô is a rounded 'o' like 'go'." },
        { emoji: "🇻🇳", vi: "Cờ", speak: "lá cờ", en: "Flag", letter: "Ơ", tip: "Special vowel Ơ sounds like 'er' in 'her' (no r)." },
        { emoji: "🍜", vi: "Phở", speak: "tô phở", en: "Pho noodle soup", letter: "P", tip: "P + H ('Ph') sounds exactly like English 'f'." },
        { emoji: "🎁", vi: "Quà", speak: "hộp quà", en: "Gift / Present", letter: "Q", tip: "Q always pairs with 'u' as 'qu'." },
        { emoji: "🐢", vi: "Rùa", speak: "con rùa", en: "Turtle", letter: "R", tip: "R is 'z' in Hanoi or rolled 'r' in Saigon." },
        { emoji: "📚", vi: "Sách", speak: "quyển sách", en: "Book", letter: "S", tip: "S is soft 's' (North) or 'sh' (South)." },
        { emoji: "🍎", vi: "Táo", speak: "quả táo", en: "Apple", letter: "T", tip: "Unaspirated crisp 't'." },
        { emoji: "🥾", vi: "Ủng", speak: "đôi ủng", en: "Rain boots", letter: "U", tip: "Rounded 'oo' like 'moon'." },
        { emoji: "✉️", vi: "Thư", speak: "bức thư", en: "Letter / Mail", letter: "Ư", tip: "Special vowel Ư — say 'oo' with unrounded flat lips." },
        { emoji: "🐘", vi: "Voi", speak: "con voi", en: "Elephant", letter: "V", tip: "V sounds like English 'v' (North)." },
        { emoji: "🚲", vi: "Xe", speak: "chiếc xe", en: "Vehicle / Bike", letter: "X", tip: "Letter X sounds like English 's' in 'see'." }
      ]
    },
    {
      id: "fruits",
      icon: "🍎",
      title: "Fruits",
      viTitle: "Trái cây",
      description: "Learn popular Vietnamese fruits with pictures and pronunciation.",
      items: [
        { emoji: "🍌", vi: "Chuối", speak: "quả chuối", en: "Banana", letter: "CH", tip: "Classifier: 'quả chuối' or 'trái chuối'." },
        { emoji: "🥭", vi: "Xoài", speak: "quả xoài", en: "Mango", letter: "X", tip: "'X' sounds like 's', and 'oài' has thanh huyền." },
        { emoji: "🍎", vi: "Táo", speak: "quả táo", en: "Apple", letter: "T", tip: "Thanh sắc makes the voice rise sharply on 'táo'." },
        { emoji: "🍉", vi: "Dưa hấu", speak: "quả dưa hấu", en: "Watermelon", letter: "D", tip: "Very popular during Vietnamese Tết!" },
        { emoji: "🍊", vi: "Cam", speak: "quả cam", en: "Orange", letter: "C", tip: "'Cam' also means the color orange ('màu cam')." },
        { emoji: "🍍", vi: "Dứa", speak: "quả dứa", en: "Pineapple", letter: "D", tip: "Called 'dứa' in North Vietnam and 'thơm' in the South." },
        { emoji: "🍇", vi: "Nho", speak: "chùm nho", en: "Grapes", letter: "NH", tip: "'Nh' sounds like 'ny' in 'canyon'." },
        { emoji: "🥥", vi: "Dừa", speak: "quả dừa", en: "Coconut", letter: "D", tip: "'Nước dừa' = fresh coconut water." },
        { emoji: "🍓", vi: "Dâu tây", speak: "quả dâu tây", en: "Strawberry", letter: "D", tip: "Grown famously in Đà Lạt!" },
        { emoji: "🥑", vi: "Bơ", speak: "quả bơ", en: "Avocado", letter: "B", tip: "'Sinh tố bơ' (avocado smoothie) is a street favorite!" }
      ]
    },
    {
      id: "animals",
      icon: "🐾",
      title: "Animals",
      viTitle: "Động vật",
      description: "Animals in Vietnamese — remember they all use the classifier 'con'!",
      items: [
        { emoji: "🐶", vi: "Con chó", speak: "con chó", en: "Dog", letter: "CH", tip: "Use 'con' before animals: 'một con chó'." },
        { emoji: "🐱", vi: "Con mèo", speak: "con mèo", en: "Cat", letter: "M", tip: "Sound-alike! 'Mèo' sounds like a cat's meow." },
        { emoji: "🐓", vi: "Con gà", speak: "con gà", en: "Chicken", letter: "G", tip: "'Phở gà' = chicken pho; 'gà' takes thanh huyền." },
        { emoji: "🦆", vi: "Con vịt", speak: "con vịt", en: "Duck", letter: "V", tip: "'Vịt' takes short heavy thanh nặng." },
        { emoji: "🐮", vi: "Con bò", speak: "con bò", en: "Cow / Beef", letter: "B", tip: "'Phở bò' = beef pho!" },
        { emoji: "🐟", vi: "Con cá", speak: "con cá", en: "Fish", letter: "C", tip: "Thanh sắc rises on 'cá' ('cà' = eggplant/tomato)." },
        { emoji: "🐘", vi: "Con voi", speak: "con voi", en: "Elephant", letter: "V", tip: "Level tone 'ngang' on 'voi'." },
        { emoji: "🐒", vi: "Con khỉ", speak: "con khỉ", en: "Monkey", letter: "KH", tip: "'Kh' is a breathy 'k+h', with thanh hỏi." },
        { emoji: "🐯", vi: "Con hổ", speak: "con hổ", en: "Tiger", letter: "H", tip: "Uses 'ô' + thanh hỏi: 'hổ'." },
        { emoji: "🐦", vi: "Con chim", speak: "con chim", en: "Bird", letter: "CH", tip: "'Ch' is unaspirated, unlike hard English 'ch'." }
      ]
    },
    {
      id: "vehicles",
      icon: "🚗",
      title: "Vehicles",
      viTitle: "Phương tiện",
      description: "Common vehicles on Vietnamese streets — most use the classifier 'chiếc' or 'cái'!",
      items: [
        { emoji: "🛵", vi: "Xe máy", speak: "chiếc xe máy", en: "Motorbike", letter: "X", tip: "'Xe' means vehicle; 'máy' means engine/machine." },
        { emoji: "🚗", vi: "Ô tô", speak: "xe ô tô", en: "Car", letter: "Ô", tip: "Also called 'xe hơi' in Southern Vietnam." },
        { emoji: "🚲", vi: "Xe đạp", speak: "xe đạp", en: "Bicycle", letter: "Đ", tip: "'Đạp' means to pedal!" },
        { emoji: "🚌", vi: "Xe buýt", speak: "xe buýt", en: "Bus", letter: "B", tip: "Loanword from French/English 'bus'." },
        { emoji: "✈️", vi: "Máy bay", speak: "chiếc máy bay", en: "Airplane", letter: "M", tip: "Literally 'flying machine' ('bay' = to fly)!" },
        { emoji: "🚆", vi: "Tàu hỏa", speak: "tàu hỏa", en: "Train", letter: "T", tip: "Also called 'xe lửa' (fire vehicle) in the South." },
        { emoji: "⛵", vi: "Thuyền", speak: "con thuyền", en: "Boat", letter: "TH", tip: "'Th' is an aspirated soft 't+h' (not English 'th')." },
        { emoji: "🚕", vi: "Taxi", speak: "xe taxi", en: "Taxi", letter: "T", tip: "Say 'Cho tôi gọi xe taxi' (Call me a taxi)." }
      ]
    },
    {
      id: "food",
      icon: "🍜",
      title: "Food & Drinks",
      viTitle: "Đồ ăn & Thức uống",
      description: "Essential Vietnamese food & drink words with pictures.",
      items: [
        { emoji: "🍜", vi: "Phở", speak: "tô phở", en: "Pho", letter: "PH", tip: "'Ph' = 'f', 'ơ' + thanh hỏi." },
        { emoji: "🥖", vi: "Bánh mì", speak: "ổ bánh mì", en: "Banh mi", letter: "B", tip: "Crispy Vietnamese baguette sandwich." },
        { emoji: "☕", vi: "Cà phê", speak: "ly cà phê", en: "Coffee", letter: "C", tip: "'Cà phê sữa đá' = iced milk coffee." },
        { emoji: "🍚", vi: "Cơm", speak: "bát cơm", en: "Cooked rice", letter: "C", tip: "'Ăn cơm chưa?' = Have you eaten yet? (common greeting!)." },
        { emoji: "🥚", vi: "Trứng", speak: "quả trứng", en: "Egg", letter: "TR", tip: "'Cà phê trứng' = famous Hanoi egg coffee." },
        { emoji: "🧊", vi: "Trà đá", speak: "ly trà đá", en: "Iced tea", letter: "TR", tip: "'Trà' = tea, 'đá' = ice." },
        { emoji: "💧", vi: "Nước lọc", speak: "chai nước lọc", en: "Bottled water", letter: "N", tip: "'Ươ' vowel glide in 'nước'." },
        { emoji: "🍰", vi: "Bánh ngọt", speak: "miếng bánh ngọt", en: "Sweet cake", letter: "B", tip: "'Ngọt' means sweet!" }
      ]
    },
    {
      id: "flags",
      icon: "🏳️",
      title: "Country Flags",
      viTitle: "Quốc kỳ các nước",
      description: "Learn country names in Vietnamese & English with world flags!",
      items: [
        { emoji: "🇻🇳", vi: "Việt Nam", speak: "Việt Nam", en: "Vietnam", letter: "V", tip: "Quốc gia hình chữ S ở Đông Nam Á." },
        { emoji: "🇺🇸", vi: "Nước Mỹ", speak: "nước Mỹ", en: "United States", letter: "M", tip: "Also called 'Hoa Kỳ'." },
        { emoji: "🇬🇧", vi: "Nước Anh", speak: "nước Anh", en: "United Kingdom", letter: "A", tip: "Capital is London (Luân Đôn)." },
        { emoji: "🇯🇵", vi: "Nhật Bản", speak: "Nhật Bản", en: "Japan", letter: "NH", tip: "Land of the Rising Sun (Đất nước mặt trời mọc)." },
        { emoji: "🇰🇷", vi: "Hàn Quốc", speak: "Hàn Quốc", en: "South Korea", letter: "H", tip: "Famous for K-pop and kimchi." },
        { emoji: "🇫🇷", vi: "Nước Pháp", speak: "nước Pháp", en: "France", letter: "PH", tip: "Capital is Paris." },
        { emoji: "🇩🇪", vi: "Nước Đức", speak: "nước Đức", en: "Germany", letter: "Đ", tip: "Use hard 'Đ' at the start." },
        { emoji: "🇨🇳", vi: "Trung Quốc", speak: "Trung Quốc", en: "China", letter: "TR", tip: "Neighbor to the north of Vietnam." },
        { emoji: "🇹🇭", vi: "Thái Lan", speak: "Thái Lan", en: "Thailand", letter: "TH", tip: "Famous for Bangkok and Pad Thai." },
        { emoji: "🇸🇬", vi: "Singapore", speak: "Singapore", en: "Singapore", letter: "S", tip: "The Lion City (Đảo quốc sư tử)." },
        { emoji: "🇦🇺", vi: "Nước Úc", speak: "nước Úc", en: "Australia", letter: "Ú", tip: "Also called 'Ô-xtrây-li-a'." },
        { emoji: "🇨🇦", vi: "Canada", speak: "Canada", en: "Canada", letter: "C", tip: "Famous for the maple leaf (lá phong)." },
        { emoji: "🇧🇷", vi: "Brazil", speak: "Brazil", en: "Brazil", letter: "B", tip: "Famous for football and Carnival." },
        { emoji: "🇮🇳", vi: "Ấn Độ", speak: "Ấn Độ", en: "India", letter: "Â", tip: "Home of the Taj Mahal." },
        { emoji: "🇪🇸", vi: "Tây Ban Nha", speak: "Tây Ban Nha", en: "Spain", letter: "T", tip: "Capital is Madrid." },
        { emoji: "🇮🇹", vi: "Nước Ý", speak: "nước Ý", en: "Italy", letter: "Ý", tip: "Famous for pizza and pasta." },
        { emoji: "🇷🇺", vi: "Nước Nga", speak: "nước Nga", en: "Russia", letter: "NG", tip: "The largest country in the world." },
        { emoji: "🇮🇩", vi: "Indonesia", speak: "Indonesia", en: "Indonesia", letter: "I", tip: "Home to Bali." }
      ]
    },
    {
      id: "family",
      icon: "👨‍👩‍👧‍👦",
      title: "Family & People",
      viTitle: "Gia đình & Con người",
      description: "Essential family members and people vocabulary.",
      items: [
        { emoji: "👨", vi: "Bố / Ba", speak: "bố", en: "Father / Dad", letter: "B", tip: "'Bố' (North) or 'Ba' (South)." },
        { emoji: "👩", vi: "Mẹ / Má", speak: "mẹ", en: "Mother / Mom", letter: "M", tip: "'Mẹ' (North) or 'Má' (South)." },
        { emoji: "👴", vi: "Ông", speak: "ông", en: "Grandfather", letter: "Ô", tip: "'Ông nội' (paternal), 'Ông ngoại' (maternal)." },
        { emoji: "👵", vi: "Bà", speak: "bà", en: "Grandmother", letter: "B", tip: "'Bà nội' / 'Bà ngoại'." },
        { emoji: "👦", vi: "Em trai", speak: "em trai", en: "Younger brother", letter: "E", tip: "'Em' = younger sibling." },
        { emoji: "👧", vi: "Em gái", speak: "em gái", en: "Younger sister", letter: "E", tip: "'Gái' = female / girl." },
        { emoji: "👶", vi: "Em bé", speak: "em bé", en: "Baby", letter: "E", tip: "Cute way to say baby." },
        { emoji: "👩‍🏫", vi: "Giáo viên", speak: "giáo viên", en: "Teacher", letter: "GI", tip: "'Cô giáo' (female), 'Thầy giáo' (male)." },
        { emoji: "👨‍⚕️", vi: "Bác sĩ", speak: "bác sĩ", en: "Doctor", letter: "B", tip: "'Sĩ' has thanh ngã." },
        { emoji: "🧑‍🎓", vi: "Sinh viên", speak: "sinh viên", en: "University student", letter: "S", tip: "'Học sinh' is for school students." }
      ]
    },
    {
      id: "nature",
      icon: "🌤️",
      title: "Nature & Weather",
      viTitle: "Thiên nhiên & Thời tiết",
      description: "Talk about weather, sky, and nature around you.",
      items: [
        { emoji: "☀️", vi: "Mặt trời", speak: "mặt trời", en: "Sun", letter: "M", tip: "'Trời nắng' = sunny weather." },
        { emoji: "🌧️", vi: "Mưa", speak: "trời mưa", en: "Rain", letter: "M", tip: "'Trời đang mưa' = It is raining." },
        { emoji: "💨", vi: "Gió", speak: "gió", en: "Wind", letter: "GI", tip: "'Gió mát' = cool breeze." },
        { emoji: "☁️", vi: "Đám mây", speak: "đám mây", en: "Cloud", letter: "M", tip: "'Nhiều mây' = cloudy." },
        { emoji: "🌙", vi: "Mặt trăng", speak: "mặt trăng", en: "Moon", letter: "M", tip: "Seen at night (ban đêm)." },
        { emoji: "⭐", vi: "Ngôi sao", speak: "ngôi sao", en: "Star", letter: "NG", tip: "Classifier 'ngôi' for stars." },
        { emoji: "🌊", vi: "Biển", speak: "biển", en: "Sea / Ocean", letter: "B", tip: "'Đi biển' = go to the beach." },
        { emoji: "⛰️", vi: "Ngọn núi", speak: "ngọn núi", en: "Mountain", letter: "N", tip: "Classifier 'ngọn' for mountains." },
        { emoji: "🌳", vi: "Cái cây", speak: "cái cây", en: "Tree", letter: "C", tip: "'Cây xanh' = green tree." },
        { emoji: "🌸", vi: "Bông hoa", speak: "bông hoa", en: "Flower", letter: "H", tip: "Use 'bông' or 'cành' for flowers." }
      ]
    },
    {
      id: "home",
      icon: "🏠",
      title: "Home & Objects",
      viTitle: "Đồ vật trong nhà",
      description: "Everyday items at home using 'cái' or 'chiếc'.",
      items: [
        { emoji: "🛏️", vi: "Cái giường", speak: "cái giường", en: "Bed", letter: "GI", tip: "'Đi ngủ' = go to sleep." },
        { emoji: "🪑", vi: "Cái ghế", speak: "cái ghế", en: "Chair", letter: "GH", tip: "'Gh' is used before e, ê, i." },
        { emoji: "📺", vi: "Ti vi", speak: "ti vi", en: "Television", letter: "T", tip: "'Xem ti vi' = watch TV." },
        { emoji: "📱", vi: "Điện thoại", speak: "điện thoại", en: "Phone", letter: "Đ", tip: "'Gọi điện thoại' = make a phone call." },
        { emoji: "💻", vi: "Máy tính", speak: "máy tính", en: "Computer / Laptop", letter: "M", tip: "'Máy tính xách tay' = laptop." },
        { emoji: "🔑", vi: "Chìa khóa", speak: "chìa khóa", en: "Key", letter: "CH", tip: "'Mở cửa' = open the door." },
        { emoji: "🕰️", vi: "Đồng hồ", speak: "đồng hồ", en: "Clock / Watch", letter: "Đ", tip: "'Đồng hồ đeo tay' = wristwatch." },
        { emoji: "📖", vi: "Quyển sách", speak: "quyển sách", en: "Book", letter: "S", tip: "Classifier 'quyển' or 'cuốn' for books." }
      ]
    },
    {
      id: "places",
      icon: "🏙️",
      title: "Places & City",
      viTitle: "Địa điểm",
      description: "Common places around town when asking for directions.",
      items: [
        { emoji: "🏫", vi: "Trường học", speak: "trường học", en: "School", letter: "TR", tip: "'Đi học' = go to school." },
        { emoji: "🏥", vi: "Bệnh viện", speak: "bệnh viện", en: "Hospital", letter: "B", tip: "Where doctors work." },
        { emoji: "🏪", vi: "Siêu thị", speak: "siêu thị", en: "Supermarket", letter: "S", tip: "'Đi siêu thị' = go to the supermarket." },
        { emoji: "🏦", vi: "Ngân hàng", speak: "ngân hàng", en: "Bank", letter: "NG", tip: "'Đổi tiền' = exchange money." },
        { emoji: "🏨", vi: "Khách sạn", speak: "khách sạn", en: "Hotel", letter: "KH", tip: "'Đặt phòng' = book a room." },
        { emoji: "✈️", vi: "Sân bay", speak: "sân bay", en: "Airport", letter: "S", tip: "'Ra sân bay' = go to the airport." },
        { emoji: "🏖️", vi: "Bãi biển", speak: "bãi biển", en: "Beach", letter: "B", tip: "Da Nang & Nha Trang have famous beaches." },
        { emoji: "🏞️", vi: "Công viên", speak: "công viên", en: "Park", letter: "C", tip: "'Đi dạo công viên' = walk in the park." }
      ]
    },
    {
      id: "clothing",
      icon: "👕",
      title: "Clothing",
      viTitle: "Quần áo",
      description: "Clothes and accessories you wear every day.",
      items: [
        { emoji: "👕", vi: "Áo phông", speak: "áo phông", en: "T-shirt", letter: "Á", tip: "'Áo thun' in Southern Vietnam." },
        { emoji: "👖", vi: "Quần dài", speak: "quần dài", en: "Pants / Trousers", letter: "QU", tip: "'Quần bò' = jeans." },
        { emoji: "👗", vi: "Cái váy", speak: "cái váy", en: "Dress / Skirt", letter: "V", tip: "'Mặc váy' = wear a dress." },
        { emoji: "👟", vi: "Đôi giày", speak: "đôi giày", en: "Shoes", letter: "GI", tip: "'Đôi' = a pair of." },
        { emoji: "🧢", vi: "Cái mũ", speak: "cái mũ", en: "Cap / Hat", letter: "M", tip: "'Nón' in Southern Vietnam." },
        { emoji: "👓", vi: "Cái kính", speak: "cái kính", en: "Glasses", letter: "K", tip: "'Kính râm' = sunglasses." }
      ]
    }
  ];

  window.VietTutorData = {
    PERSONAS,
    SCENARIOS,
    SAMPLE_MISTAKES,
    TONES,
    ALPHABET,
    VIETNAMESE_KEYS,
    PICTURE_TOPICS
  };
})();
