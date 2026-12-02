(function () {
  // Common Vietnamese words & phrases written without diacritics -> proper Vietnamese + meaning
  const DIACRITIC_LEXICON = [
    { plain: "xin chao", correct: "xin chào", note: "'chào' takes thanh huyền (falling tone) — 'chao' without tone means fermented tofu!" },
    { plain: "cam on", correct: "cảm ơn", note: "'cảm' uses thanh hỏi (dipping tone) and 'ơn' uses vowel 'ơ'." },
    { plain: "xin loi", correct: "xin lỗi", note: "'lỗi' has circumflex 'ô' and thanh ngã (broken rising tone)." },
    { plain: "tam biet", correct: "tạm biệt", note: "'tạm' takes thanh nặng (heavy tone) and 'biệt' uses 'ê' + thanh nặng." },
    { plain: "rat vui", correct: "rất vui", note: "'rất' uses 'â' + thanh sắc." },
    { plain: "duoc gap", correct: "được gặp", note: "'được' starts with hard 'đ', 'ươ', and thanh nặng; 'gặp' uses 'ă' + thanh nặng." },
    { plain: "viet nam", correct: "Việt Nam", note: "'Việt' requires 'ê' + thanh nặng and capitalization." },
    { plain: "tieng viet", correct: "tiếng Việt", note: "'tiếng' needs 'ê' + thanh sắc; 'Việt' needs 'ê' + thanh nặng." },
    { plain: "ca phe", correct: "cà phê", note: "'cà' has thanh huyền and 'phê' uses 'ê' (level tone)." },
    { plain: "sua da", correct: "sữa đá", note: "'sữa' uses 'ư' + thanh ngã; 'đá' uses hard 'đ' + thanh sắc." },
    { plain: "banh mi", correct: "bánh mì", note: "'bánh' takes thanh sắc; 'mì' takes thanh huyền." },
    { plain: "bun cha", correct: "bún chả", note: "'bún' takes thanh sắc; 'chả' takes thanh hỏi." },
    { plain: "bao nhieu", correct: "bao nhiêu", note: "'nhiêu' uses 'ê' (level tone)." },
    { plain: "khong co gi", correct: "không có gì", note: "'không' uses 'ô'; 'có' takes thanh sắc; 'gì' takes thanh huyền." },
    { plain: "hom nay", correct: "hôm nay", note: "'hôm' uses 'ô' (not 'o')." },
    { plain: "ngay mai", correct: "ngày mai", note: "'ngày' takes thanh huyền." },
    { plain: "cuoi tuan", correct: "cuối tuần", note: "'cuối' uses 'ô' + sắc; 'tuần' uses 'â' + huyền." },
    { plain: "nha ve sinh", correct: "nhà vệ sinh", note: "'nhà' has thanh huyền; 'vệ' uses 'ê' + nặng." },
    { plain: "nha hang", correct: "nhà hàng", note: "Both words take thanh huyền: 'nhà hàng'." },
    { plain: "ban be", correct: "bạn bè", note: "'bạn' (friend) takes thanh nặng — 'ban' means department/board." },
    { plain: "gia dinh", correct: "gia đình", note: "'đình' uses hard 'đ' + thanh huyền." },
    { plain: "o dau", correct: "ở đâu", note: "'ở' uses 'ơ' + hỏi; 'đâu' uses 'đ' + 'â'." },
    { plain: "cai nay", correct: "cái này", note: "'cái' takes sắc; 'này' takes huyền." },
    { plain: "cai ao", correct: "cái áo", note: "'cái' and 'áo' both take thanh sắc." },
    { plain: "giam gia", correct: "giảm giá", note: "'giảm' takes hỏi; 'giá' takes sắc (price)." },
    { plain: "dat qua", correct: "đắt quá", note: "'đắt' uses 'đ', 'ă', sắc; 'quá' takes sắc." },
    { plain: "ngon qua", correct: "ngon quá", note: "'quá' (very/so) takes thanh sắc — 'qua' means to pass/yesterday." },
    { plain: "di thang", correct: "đi thẳng", note: "'đi' uses 'đ'; 'thẳng' uses 'ă' + hỏi." },
    { plain: "re trai", correct: "rẽ trái", note: "'rẽ' takes thanh ngã; 'trái' takes thanh sắc." },
    { plain: "re phai", correct: "rẽ phải", note: "'rẽ' takes thanh ngã; 'phải' takes thanh hỏi." },
    { plain: "nuoc loc", correct: "nước lọc", note: "'nước' uses 'ươ' + sắc; 'lọc' takes nặng." },
    { plain: "sinh vien", correct: "sinh viên", note: "'viên' uses 'ê'." },
    { plain: "nguoi my", correct: "người Mỹ", note: "'người' uses 'ươ' + huyền; 'Mỹ' takes thanh ngã." },
    { plain: "nguoi anh", correct: "người Anh", note: "'người' uses 'ươ' + huyền." },
    { plain: "the nao", correct: "thế nào", note: "'thế' uses 'ê' + sắc; 'nào' takes huyền." },
    { plain: "mot chut", correct: "một chút", note: "'một' uses 'ô' + nặng; 'chút' takes sắc." }
  ];

  const SINGLE_WORD_DIACRITICS = [
    { plain: "toi", correct: "tôi", note: "'tôi' (I/me) uses 'ô' — 'toi' means spoiled/doomed!" },
    { plain: "ban", correct: "bạn", note: "'bạn' (you/friend) takes thanh nặng — 'ban' means to grant/board." },
    { plain: "khoe", correct: "khỏe", note: "'khỏe' (healthy/well) takes thanh hỏi." },
    { plain: "ten", correct: "tên", note: "'tên' (name) uses 'ê'." },
    { plain: "la", correct: "là", note: "'là' (to be) takes thanh huyền — 'la' means to shout, 'lá' means leaf!" },
    { plain: "khong", correct: "không", note: "'không' (no/not) uses 'ô'." },
    { plain: "chao", correct: "chào", note: "'chào' (greet) takes thanh huyền." },
    { plain: "pho", correct: "phở", note: "'phở' uses 'ơ' + thanh hỏi — 'phố' means street!" },
    { plain: "an", correct: "ăn", note: "'ăn' (to eat) uses 'ă' — 'an' means peace/safe." },
    { plain: "uong", correct: "uống", note: "'uống' (to drink) uses 'ô' + thanh sắc." },
    { plain: "di", correct: "đi", note: "'đi' (to go) starts with hard 'đ'." },
    { plain: "den", correct: "đến", note: "'đến' (to arrive/to) uses 'đ', 'ê', and sắc." },
    { plain: "muon", correct: "muốn", note: "'muốn' (to want) uses 'ô' + sắc — 'muộn' means late." },
    { plain: "thich", correct: "thích", note: "'thích' (to like) takes thanh sắc." },
    { plain: "tot", correct: "tốt", note: "'tốt' (good) uses 'ô' + sắc." },
    { plain: "dep", correct: "đẹp", note: "'đẹp' (beautiful) uses 'đ' + thanh nặng." },
    { plain: "nong", correct: "nóng", note: "'nóng' (hot) takes thanh sắc." },
    { plain: "lanh", correct: "lạnh", note: "'lạnh' (cold) takes thanh nặng." },
    { plain: "mot", correct: "một", note: "'một' (one) uses 'ô' + nặng." },
    { plain: "bon", correct: "bốn", note: "'bốn' (four) uses 'ô' + sắc." },
    { plain: "nam", correct: "năm", note: "'năm' (five / year) uses 'ă'." },
    { plain: "sau", correct: "sáu", note: "'sáu' (six) takes thanh sắc." },
    { plain: "bay", correct: "bảy", note: "'bảy' (seven) takes thanh hỏi." },
    { plain: "tam", correct: "tám", note: "'tám' (eight) takes thanh sắc." },
    { plain: "chin", correct: "chín", note: "'chín' (nine) takes thanh sắc." },
    { plain: "muoi", correct: "mười", note: "'mười' (ten) uses 'ươ' + huyền." },
    { plain: "tien", correct: "tiền", note: "'tiền' (money) uses 'ê' + huyền — 'tiên' means fairy!" },
    { plain: "duong", correct: "đường", note: "'đường' (sugar / road) uses 'đ', 'ươ', and huyền." },
    { plain: "nguoi", correct: "người", note: "'người' (person) uses 'ươ' + huyền." },
    { plain: "dang", correct: "đang", note: "'đang' (currently / -ing) starts with hard 'đ'." },
    { plain: "da", correct: "đã", note: "'đã' (past marker) uses 'đ' + thanh ngã." },
    { plain: "chua", correct: "chưa", note: "'chưa' (not yet) uses 'ư'." },
    { plain: "biet", correct: "biết", note: "'biết' (to know) uses 'ê' + sắc." },
    { plain: "hieu", correct: "hiểu", note: "'hiểu' (to understand) uses 'ê' + hỏi." },
    { plain: "hoc", correct: "học", note: "'học' (to study) takes thanh nặng." },
    { plain: "noi", correct: "nói", note: "'nói' (to speak) takes thanh sắc." },
    { plain: "nhieu", correct: "nhiều", note: "'nhiều' (many/much) uses 'ê' + huyền." },
    { plain: "lam", correct: "làm", note: "'làm' (to do/work) takes thanh huyền." },
    { plain: "rat", correct: "rất", note: "'rất' (very) uses 'â' + sắc." },
    { plain: "nha", correct: "nhà", note: "'nhà' (house) takes thanh huyền." },
    { plain: "bo", correct: "bò", note: "'bò' (beef/cow) takes thanh huyền." },
    { plain: "ga", correct: "gà", note: "'gà' (chicken) takes thanh huyền — 'ga' means train station." },
    { plain: "to", correct: "tô", note: "'tô' (bowl) uses 'ô'." },
    { plain: "ly", correct: "ly", note: null },
    { plain: "coc", correct: "cốc", note: "'cốc' (cup/glass) uses 'ô' + sắc." },
    { plain: "vui", correct: "vui", note: null },
    { plain: "doi", correct: "đói", note: "'đói' (hungry) uses 'đ' + sắc." },
    { plain: "khat", correct: "khát", note: "'khát' (thirsty) takes thanh sắc." },
    { plain: "duoc", correct: "được", note: "'được' (can/okay) uses 'đ', 'ươ', and nặng." },
    { plain: "gi", correct: "gì", note: "'gì' (what) takes thanh huyền." }
  ];

  const ADJECTIVES = [
    "khỏe", "ngon", "đẹp", "tốt", "nóng", "lạnh", "đắt", "rẻ",
    "xa", "gần", "lớn", "nhỏ", "vui", "buồn", "đói", "khát",
    "mệt", "bận", "rảnh", "mới", "cũ", "thú vị", "tuyệt vời", "khó", "dễ"
  ];

  const NOUN_ADJ_SWAPS = [
    { adj: "ngon", noun: "phở", fixed: "phở ngon" },
    { adj: "ngon", noun: "bánh mì", fixed: "bánh mì ngon" },
    { adj: "nóng", noun: "cà phê", fixed: "cà phê nóng" },
    { adj: "lạnh", noun: "nước", fixed: "nước lạnh" },
    { adj: "đẹp", noun: "áo", fixed: "áo đẹp" },
    { adj: "đẹp", noun: "nhà", fixed: "nhà đẹp" },
    { adj: "tốt", noun: "bạn", fixed: "bạn tốt" },
    { adj: "lớn", noun: "nhà", fixed: "nhà lớn" },
    { adj: "nhỏ", noun: "phòng", fixed: "phòng nhỏ" },
    { adj: "mới", noun: "xe", fixed: "xe mới" },
    { adj: "tươi", noun: "trái cây", fixed: "trái cây tươi" }
  ];

  const CLASSIFIER_RULES = [
    { noun: "cà phê", classifier: "ly", example: "ly cà phê (or cốc cà phê)", reason: "Drinks in a glass/cup use the classifier 'ly' (South) or 'cốc' (North)." },
    { noun: "trà", classifier: "ly", example: "ly trà", reason: "Tea in a cup/glass takes the classifier 'ly' or 'tách'." },
    { noun: "nước", classifier: "ly", example: "ly nước / chai nước", reason: "Water needs a container classifier like 'ly' (glass) or 'chai' (bottle)." },
    { noun: "bia", classifier: "chai", example: "chai bia / lon bia", reason: "Beer uses 'chai' (bottle) or 'lon' (can)." },
    { noun: "phở", classifier: "tô", example: "tô phở / bát phở", reason: "Noodle soup comes in a bowl, so use 'tô' (South/Central) or 'bát' (North)." },
    { noun: "bún", classifier: "tô", example: "tô bún / bát bún", reason: "Use 'tô' or 'bát' (bowl) before noodle dishes." },
    { noun: "bánh mì", classifier: "ổ", example: "ổ bánh mì / cái bánh mì", reason: "Loaves/items like bánh mì take 'ổ' or 'cái'." },
    { noun: "áo", classifier: "cái", example: "cái áo / chiếc áo", reason: "Clothing items use 'cái' or 'chiếc'." },
    { noun: "sách", classifier: "quyển", example: "quyển sách / cuốn sách", reason: "Books use the classifier 'quyển' or 'cuốn'." },
    { noun: "chó", classifier: "con", example: "con chó", reason: "Animals always take the classifier 'con'." },
    { noun: "mèo", classifier: "con", example: "con mèo", reason: "Animals always take the classifier 'con'." }
  ];

  const NUMBERS_PATTERN = "(một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|\\d+)";

  const ENGLISH_HINTS = [
    { en: "hello", vi: "xin chào" },
    { en: "thank you", vi: "cảm ơn" },
    { en: "thanks", vi: "cảm ơn" },
    { en: "sorry", vi: "xin lỗi" },
    { en: "water", vi: "nước" },
    { en: "coffee", vi: "cà phê" },
    { en: "delicious", vi: "ngon" },
    { en: "how much", vi: "bao nhiêu tiền" },
    { en: "goodbye", vi: "tạm biệt" },
    { en: "hungry", vi: "đói" }
  ];

  const RUDE_PRONOUNS = [
    { word: "mày", suggestion: "bạn / anh / chị", reason: "'mày' is very casual/rude with strangers or teachers. Use 'bạn' (peer) or 'anh/chị' (polite)." },
    { word: "tao", suggestion: "tôi / mình / em", reason: "'tao' is too blunt for polite conversation. Use 'tôi' or 'mình' instead." }
  ];

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function preserveCase(source, target) {
    if (!source) return target;
    if (source[0] === source[0].toUpperCase() && source[0] !== source[0].toLowerCase()) {
      return target.charAt(0).toUpperCase() + target.slice(1);
    }
    return target;
  }

  function analyzeVietnameseInput(rawText, options) {
    const opts = options || {};
    const scenarioId = opts.scenarioId || "small_talk";
    const text = (rawText || "").trim();
    if (!text) {
      return { original: text, corrected: text, mistakes: [], score: 100 };
    }

    const mistakes = [];
    let working = text;

    // 1. Check untranslated English words
    for (const item of ENGLISH_HINTS) {
      const re = new RegExp(`\\b${escapeRegex(item.en)}\\b`, "gi");
      if (re.test(working)) {
        const match = working.match(re)[0];
        const rep = preserveCase(match, item.vi);
        working = working.replace(re, rep);
        mistakes.push({
          category: "vocabulary",
          original: match,
          corrected: rep,
          explanation: `Use the Vietnamese expression "${item.vi}" instead of English "${match}".`
        });
      }
    }

    // 2. Check missing diacritics in multi-word expressions first
    for (const entry of DIACRITIC_LEXICON) {
      const re = new RegExp(`(?<![\\p{L}])${escapeRegex(entry.plain)}(?![\\p{L}])`, "giu");
      if (re.test(working)) {
        const match = working.match(re)[0];
        const rep = entry.correct.charAt(0) === entry.correct.charAt(0).toUpperCase()
          ? entry.correct
          : preserveCase(match, entry.correct);
        if (match !== rep) {
          working = working.replace(re, rep);
          mistakes.push({
            category: "tone_diacritics",
            original: match,
            corrected: rep,
            explanation: entry.note
          });
        }
      }
    }

    // 3. Check missing diacritics in single words
    for (const entry of SINGLE_WORD_DIACRITICS) {
      if (!entry.note) continue;
      const re = new RegExp(`(?<![\\p{L}])${escapeRegex(entry.plain)}(?![\\p{L}])`, "giu");
      let matchedOriginal = null;
      let matchedReplacement = null;
      working = working.replace(re, (exact) => {
        if (exact.toLowerCase() === entry.plain) {
          const rep = preserveCase(exact, entry.correct);
          if (!matchedOriginal) {
            matchedOriginal = exact;
            matchedReplacement = rep;
          }
          return rep;
        }
        return exact;
      });
      if (matchedOriginal && matchedOriginal !== matchedReplacement) {
        mistakes.push({
          category: "tone_diacritics",
          original: matchedOriginal,
          corrected: matchedReplacement,
          explanation: entry.note
        });
      }
    }

    // 4. Check "là" + (optional adverb) + Adjective (English "is + adj" transfer error)
    const adjGroup = ADJECTIVES.map(escapeRegex).join("|");
    const laAdjRe = new RegExp(`\\b(là)\\s+((?:rất|hơi|khá|quá)\\s+)?(${adjGroup})(?![\\p{L}])`, "giu");
    let laMatch;
    while ((laMatch = laAdjRe.exec(working)) !== null) {
      const fullBad = laMatch[0];
      const fixed = ((laMatch[2] || "") + laMatch[3]).trim();
      working = working.replace(fullBad, fixed);
      mistakes.push({
        category: "grammar",
        original: fullBad,
        corrected: fixed,
        explanation: `In Vietnamese, adjectives act like verbs — do NOT put "là" (to be) before an adjective like "${laMatch[3]}". Only use "là" to link two nouns (e.g., "Tôi là sinh viên").`
      });
      break;
    }

    // 5. Check Adjective before Noun (English word order error)
    for (const pair of NOUN_ADJ_SWAPS) {
      const re = new RegExp(`(?<![\\p{L}])(${escapeRegex(pair.adj)})\\s+(${escapeRegex(pair.noun)})(?![\\p{L}])`, "giu");
      if (re.test(working)) {
        const match = working.match(re)[0];
        const rep = preserveCase(match, pair.fixed);
        working = working.replace(re, rep);
        mistakes.push({
          category: "word_order",
          original: match,
          corrected: rep,
          explanation: `In Vietnamese, adjectives come AFTER the noun (unlike English). Say "${pair.fixed}", not "${match}".`
        });
      }
    }

    // 6. Check Question word placed at the start of sentence like English
    const qStartBaoNhieu = /^(Bao nhiêu)\s+((?:cái|chiếc|tô|ly|quả|trái)?\s*[\p{L}\s]{2,25})\??$/iu;
    const mBaoNhieu = working.match(qStartBaoNhieu);
    if (mBaoNhieu) {
      const subj = mBaoNhieu[2].trim();
      const fixed = `${subj.charAt(0).toUpperCase() + subj.slice(1)} bao nhiêu tiền?`;
      mistakes.push({
        category: "word_order",
        original: working,
        corrected: fixed,
        explanation: `Vietnamese keeps question words at the END (in-situ), not at the beginning like English "How much...". Say "${fixed}".`
      });
      working = fixed;
    }

    const qStartGi = /^(Gì)\s+(bạn|anh|chị|em|tên|nó)\s+([^?]+)\??$/iu;
    const mGi = working.match(qStartGi);
    if (mGi) {
      const rest = `${mGi[2]} ${mGi[3].trim()}`;
      const fixed = `${rest.charAt(0).toUpperCase() + rest.slice(1)} gì?`;
      mistakes.push({
        category: "word_order",
        original: working,
        corrected: fixed,
        explanation: `Put "gì" (what) where the answer belongs (usually at the end): "${fixed}".`
      });
      working = fixed;
    }

    const qStartODau = /^(Ở đâu)\s+([^?]+)\??$/iu;
    const mODau = working.match(qStartODau);
    if (mODau) {
      const place = mODau[2].trim();
      const fixed = `${place.charAt(0).toUpperCase() + place.slice(1)} ở đâu?`;
      mistakes.push({
        category: "word_order",
        original: working,
        corrected: fixed,
        explanation: `In Vietnamese, "ở đâu" (where) goes after the subject: "${fixed}".`
      });
      working = fixed;
    }

    // 7. Check missing classifiers between number and noun
    for (const rule of CLASSIFIER_RULES) {
      const re = new RegExp(`(?<![\\p{L}])${NUMBERS_PATTERN}\\s+(${escapeRegex(rule.noun)})(?![\\p{L}])`, "giu");
      const m = working.match(re);
      if (m) {
        const num = m[0].split(/\s+/)[0];
        const fixed = `${num} ${rule.classifier} ${rule.noun}`;
        working = working.replace(re, fixed);
        mistakes.push({
          category: "classifier",
          original: m[0],
          corrected: fixed,
          explanation: `${rule.reason} Use "${fixed}" instead of "${m[0]}".`
        });
      }
    }

    // 8. Check rude pronouns
    for (const rp of RUDE_PRONOUNS) {
      const re = new RegExp(`(?<![\\p{L}])${escapeRegex(rp.word)}(?![\\p{L}])`, "giu");
      if (re.test(working)) {
        const match = working.match(re)[0];
        const rep = preserveCase(match, rp.suggestion.split(" / ")[0]);
        working = working.replace(re, rep);
        mistakes.push({
          category: "politeness",
          original: match,
          corrected: rep,
          explanation: rp.reason
        });
      }
    }

    // 9. Ordering context politeness tip (not penalized heavily, helpful coaching)
    if (scenarioId === "pho_cafe" || scenarioId === "market") {
      if (/(muốn|cho tôi|bao nhiêu)/iu.test(working) && !/\b(ạ|nhé|nha)\b/iu.test(working) && mistakes.length === 0) {
        const fixed = working.replace(/[.?!]*$/, "") + " ạ.";
        mistakes.push({
          category: "politeness",
          original: working,
          corrected: fixed,
          explanation: `When ordering food or asking prices, adding "ạ" at the end makes your Vietnamese sound much warmer and more polite!`
        });
        working = fixed;
      }
    }

    // Deduplicate identical original->corrected pairs
    const seen = new Set();
    const uniqueMistakes = [];
    for (const mk of mistakes) {
      const key = `${mk.original.toLowerCase()}->${mk.corrected.toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        uniqueMistakes.push(mk);
      }
    }

    const penalty = Math.min(85, uniqueMistakes.length * 18);
    return {
      original: text,
      corrected: working,
      mistakes: uniqueMistakes,
      score: Math.max(15, 100 - penalty)
    };
  }

  window.VietTutorAnalyzer = {
    analyzeVietnameseInput
  };
})();
