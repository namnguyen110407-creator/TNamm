(function () {
  function buildSystemPrompt(context) {
    const persona = window.VietTutorData.PERSONAS[context.personaId] || window.VietTutorData.PERSONAS.linh;
    const scenario = window.VietTutorData.SCENARIOS.find(s => s.id === context.scenarioId) || window.VietTutorData.SCENARIOS[0];
    const levelGuide = {
      A1: "Use very simple A1 Vietnamese sentences (5-10 words). Speak slowly and gently.",
      A2: "Use A2 everyday Vietnamese with common connectors and polite particles.",
      B1: "Use natural B1 conversational Vietnamese with richer vocabulary and idioms."
    }[context.level || "A1"];

    return [
      `You are ${persona.name}, a friendly ${persona.region} Vietnamese AI tutor teaching an English-speaking foreigner.`,
      `Your teaching style is ${persona.style}.`,
      `Active scenario: "${scenario.title}" (${scenario.viTitle}) — ${scenario.description}`,
      `Learner level: ${context.level || "A1"}. ${levelGuide}`,
      "",
      "CRITICAL TASK:",
      "1. Carefully inspect the learner's latest message for ANY Vietnamese mistakes: missing/wrong tones or diacritics, English word order (adjective before noun, question word at start), putting 'là' before adjectives, missing classifiers (ly, tô, cái, con, quyển), rude/unnatural pronouns, or untranslated English words.",
      "2. Explain each mistake clearly in English with the exact wrong fragment vs. corrected Vietnamese.",
      "3. Reply naturally in Vietnamese to continue the roleplay conversation.",
      "",
      "Return ONLY valid JSON with this exact schema:",
      "{",
      '  "correctedSentence": "Full corrected Vietnamese version of learner message",',
      '  "mistakes": [',
      "    {",
      '      "category": "tone_diacritics | grammar | word_order | classifier | vocabulary | politeness",',
      '      "original": "wrong part from learner message",',
      '      "corrected": "corrected Vietnamese part",',
      '      "explanation": "Clear English explanation of why and how to fix it"',
      "    }",
      "  ],",
      '  "replyVi": "Your Vietnamese reply continuing the conversation (100% pure Vietnamese words only, NO English words, NO emojis, NO abbreviations so Vietnamese TTS reads smoothly)",',
      '  "replyEn": "Natural English translation of replyVi",',
      '  "note": "One helpful pronunciation, tone, or cultural tip in English",',
      '  "suggestions": [',
      '    { "vi": "Suggested Vietnamese reply 1", "en": "English meaning" },',
      '    { "vi": "Suggested Vietnamese reply 2", "en": "English meaning" }',
      "  ]",
      "}"
    ].join("\n");
  }

  function extractJson(raw) {
    if (!raw) throw new Error("Empty AI response");
    const trimmed = raw.trim();
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const jsonText = fenceMatch ? fenceMatch[1].trim() : trimmed;
    return JSON.parse(jsonText);
  }

  async function callGemini(userText, history, context, settings) {
    const model = (settings.model || "gemini-2.5-flash").trim();
    const apiKey = (settings.apiKey || "").trim();
    if (!apiKey) throw new Error("Missing Gemini API key");

    const contents = [];
    for (const msg of history.slice(-8)) {
      contents.push({
        role: msg.role === "user" ? "user" : "model",
        parts: [{ text: msg.role === "user" ? msg.text : msg.replyVi }]
      });
    }
    contents.push({ role: "user", parts: [{ text: userText }] });

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: buildSystemPrompt(context) }] },
        contents,
        generationConfig: {
          temperature: 0.4,
          responseMimeType: "application/json"
        }
      })
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Gemini API error (${res.status}): ${errBody.slice(0, 200)}`);
    }

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return extractJson(text);
  }

  async function callOpenAI(userText, history, context, settings) {
    const model = (settings.model || "gpt-4o-mini").trim();
    const apiKey = (settings.apiKey || "").trim();
    const baseUrl = (settings.baseUrl || "https://api.openai.com/v1").replace(/\/+$/, "");
    if (!apiKey) throw new Error("Missing OpenAI API key");

    const messages = [{ role: "system", content: buildSystemPrompt(context) }];
    for (const msg of history.slice(-8)) {
      messages.push({
        role: msg.role === "user" ? "user" : "assistant",
        content: msg.role === "user" ? msg.text : msg.replyVi
      });
    }
    messages.push({ role: "user", content: userText });

    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        messages,
        response_format: { type: "json_object" }
      })
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`OpenAI API error (${res.status}): ${errBody.slice(0, 200)}`);
    }

    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content;
    return extractJson(text);
  }

  function buildOfflineReply(corrected, analysis, context) {
    const lower = corrected.toLowerCase();
    if (context.learningLang === "en") {
      const turnIdx = (context.history ? context.history.length : 0) % 5;
      if (/\b(hello|hi|hey|good morning|good afternoon)\b/i.test(lower)) {
        return {
          replyVi: "Hello! Nice to meet you! How is your day going, and what do you like to do in your free time?",
          replyEn: "Xin chào! Rất vui được gặp bạn! Hôm nay của bạn thế nào, và bạn thích làm gì lúc rảnh?",
          note: "Mẹo: 'How is your day going?' là cách hỏi thăm tự nhiên hơn 'How are you?'.",
          suggestions: [
            { vi: "My day is going great! I like listening to music.", en: "Ngày của mình rất tuyệt! Mình thích nghe nhạc." },
            { vi: "I'm a bit busy, but I'm practicing English.", en: "Mình hơi bận, nhưng đang luyện tiếng Anh." }
          ]
        };
      }
      if (/\b(work|job|student|engineer|teacher|doctor|lawyer)\b/i.test(lower)) {
        return {
          replyVi: "That sounds like a great job! How long have you been doing it, and do you enjoy working with your team?",
          replyEn: "Nghe công việc thú vị quá! Bạn làm nghề này lâu chưa, và bạn có thích làm việc cùng đồng nghiệp không?",
          note: "Dùng 'How long have you been...' để hỏi ai đó đã làm việc gì bao lâu rồi.",
          suggestions: [
            { vi: "I have been working there for two years.", en: "Mình đã làm ở đó được hai năm rồi." },
            { vi: "Yes, my team is very friendly and helpful.", en: "Có, đồng nghiệp của mình rất thân thiện." }
          ]
        };
      }
      const enPool = [
        {
          replyVi: "Awesome! By the way, what kind of food do you like best, and can you cook it yourself?",
          replyEn: "Tuyệt vời! Nhân tiện, bạn thích nhất món ăn nào, và bạn có tự nấu được không?",
          note: "Cấu trúc 'What kind of ... do you like best?' dùng để hỏi sở thích.",
          suggestions: [
            { vi: "I love Vietnamese pho, and I'm learning to cook.", en: "Mình thích phở Việt Nam, và đang tập nấu ăn." },
            { vi: "I usually eat out with my friends.", en: "Mình thường đi ăn ngoài với bạn bè." }
          ]
        },
        {
          replyVi: "That's interesting! What are your plans for this weekend? Are you going anywhere fun?",
          replyEn: "Thú vị đấy! Cuối tuần này bạn có dự định gì không? Bạn có đi đâu chơi không?",
          note: "Dùng thì hiện tại tiếp diễn 'Are you going...' để hỏi kế hoạch sắp tới.",
          suggestions: [
            { vi: "I'm planning to go to a coffee shop and read.", en: "Mình định đi quán cà phê và đọc sách." },
            { vi: "I'll probably stay home and watch a movie.", en: "Chắc mình sẽ ở nhà xem phim." }
          ]
        },
        {
          replyVi: "Great job! Which country would you love to visit someday, and why?",
          replyEn: "Làm tốt lắm! Bạn muốn đến thăm đất nước nào một ngày nào đó, và tại sao?",
          note: "'Would love to + V' diễn tả mong muốn lịch sự và tự nhiên.",
          suggestions: [
            { vi: "I would love to visit Japan because of the food.", en: "Mình rất muốn thăm Nhật Bản vì đồ ăn ngon." },
            { vi: "I want to travel to Europe next year.", en: "Mình muốn đi du lịch châu Âu năm tới." }
          ]
        },
        {
          replyVi: "Nice! What time do you usually wake up, and what is your morning routine?",
          replyEn: "Hay quá! Bạn thường thức dậy lúc mấy giờ, và thói quen buổi sáng của bạn là gì?",
          note: "'Morning routine' = thói quen buổi sáng.",
          suggestions: [
            { vi: "I usually wake up at 7 AM and drink coffee.", en: "Mình thường dậy lúc 7 giờ sáng và uống cà phê." },
            { vi: "I exercise for 30 minutes before work.", en: "Mình tập thể dục 30 phút trước khi đi làm." }
          ]
        },
        {
          replyVi: "You're doing really well! What part of English do you want to improve most — speaking, listening, or vocabulary?",
          replyEn: "Bạn làm rất tốt! Bạn muốn cải thiện phần nào nhất — nói, nghe hay từ vựng?",
          note: "'Improve' = cải thiện, nâng cao.",
          suggestions: [
            { vi: "I want to improve my speaking and pronunciation.", en: "Mình muốn cải thiện kỹ năng nói và phát âm." },
            { vi: "I want to learn more daily vocabulary.", en: "Mình muốn học thêm từ vựng hằng ngày." }
          ]
        }
      ];
      return enPool[turnIdx];
    }

    const persona = window.VietTutorData.PERSONAS[context.personaId] || window.VietTutorData.PERSONAS.linh;
    const isSouth = persona.id === "minh";
    const endParticle = isSouth ? "nha" : "nhé";

    // Extract name if user said "tên là X"
    const nameMatch = corrected.match(/tên(?:\s+tôi|\s+mình|\s+em)?\s+là\s+([\p{L}]+)/iu);
    if (nameMatch) {
      const learnerName = nameMatch[1];
      return {
        replyVi: `Rất vui được gặp ${learnerName}! Bạn đến từ nước nào và bạn học tiếng Việt lâu chưa?`,
        replyEn: `Nice to meet you, ${learnerName}! Which country are you from and how long have you been learning Vietnamese?`,
        note: `Notice 'tên là' means 'name is'. You can also say 'Mình là ${learnerName}' in casual chat.`,
        suggestions: [
          { vi: "Tôi là người Mỹ, tôi mới học hai tuần.", en: "I'm American, I just started 2 weeks ago." },
          { vi: "Tôi thích món ăn Việt Nam lắm!", en: "I really like Vietnamese food!" }
        ]
      };
    }

    if (/\b(tạm biệt|bye|goodbye)\b/iu.test(lower)) {
      return {
        replyVi: `Tạm biệt bạn ${endParticle}! Hẹn gặp lại bạn vào buổi học sau!`,
        replyEn: "Goodbye! See you in our next lesson!",
        note: "Both 'Tạm biệt' (goodbye) and 'Hẹn gặp lại' (see you again) are warm and natural.",
        suggestions: [
          { vi: "Cảm ơn rất nhiều, hẹn gặp lại!", en: "Thank you very much, see you again!" }
        ]
      };
    }

    if (/\b(bao nhiêu)\b/iu.test(lower)) {
      return {
        replyVi: `Dạ, món này giá năm mươi nghìn đồng ạ. Bạn có muốn lấy thêm gì nữa không?`,
        replyEn: "Yes, this costs 50,000 VND. Would you like to get anything else?",
        note: "In Vietnam, 'nghìn' (North) and 'ngàn' (South) both mean thousand!",
        suggestions: [
          { vi: "Được ạ, cho tôi thêm một chai nước lọc.", en: "Okay, give me one more bottle of water." },
          { vi: "Giảm giá một chút được không ạ?", en: "Could you lower the price a bit?" }
        ]
      };
    }

    if (/\b(phở|cà phê|bún|bánh mì|trà|bia|nước)\b/iu.test(lower)) {
      return {
        replyVi: `Tuyệt vời! Quán đang làm ngay cho bạn đây. Bạn thích ăn cay hay không cay ${endParticle}?`,
        replyEn: "Wonderful! The kitchen is making it for you right now. Do you like spicy or not spicy?",
        note: "Practice saying 'một chút ớt' (a little chili) or 'không cay' (not spicy).",
        suggestions: [
          { vi: "Không cay ạ, cảm ơn!", en: "Not spicy please, thank you!" },
          { vi: "Cho tôi một chút ớt nhé.", en: "Give me a little chili please." }
        ]
      };
    }

    if (/\b(ở đâu|nhà vệ sinh|chợ|đường|xe)\b/iu.test(lower)) {
      return {
        replyVi: `Bạn cứ đi thẳng hai trăm mét rồi rẽ phải ở ngã tư đầu tiên ${endParticle}!`,
        replyEn: "Just go straight 200 meters, then turn right at the first intersection!",
        note: "'Đi thẳng' = go straight, 'rẽ trái' = turn left, 'rẽ phải' = turn right.",
        suggestions: [
          { vi: "Từ đây đi bộ mất bao lâu ạ?", en: "How long does it take to walk from here?" },
          { vi: "Cảm ơn bạn đã chỉ đường!", en: "Thank you for giving directions!" }
        ]
      };
    }

    if (/\b(khỏe|tốt|vui)\b/iu.test(lower)) {
      return {
        replyVi: `Nghe thật tuyệt! Hôm nay bạn đã ăn món gì ngon chưa?`,
        replyEn: "That sounds great! Have you eaten anything delicious today yet?",
        note: "Use '... chưa?' at the end of a sentence to ask 'have you ... yet?'.",
        suggestions: [
          { vi: "Tôi ăn bánh mì rồi, ngon lắm!", en: "I already ate banh mi, very delicious!" },
          { vi: "Tôi chưa ăn, bây giờ tôi hơi đói.", en: "I haven't eaten yet, I'm a bit hungry now." }
        ]
      };
    }

    if (/\b(cảm ơn|cám ơn)\b/iu.test(lower)) {
      return {
        replyVi: `Không có gì đâu ạ! Tiếng Việt của bạn đang tiến bộ nhanh lắm đó.`,
        replyEn: "You're welcome! Your Vietnamese is improving very quickly.",
        note: "'Không có gì' literally means 'there is nothing' — the standard polite reply to 'cảm ơn'.",
        suggestions: [
          { vi: "Thật sao? Cảm ơn đã khen tôi!", en: "Really? Thanks for complimenting me!" },
          { vi: "Tôi muốn luyện thêm từ vựng mới.", en: "I want to practice more new vocabulary." }
        ]
      };
    }

    // Rich, contextual Daily Small Talk handler
    if (scenarioId === "small_talk") {
      if (/\b(làm|công việc|nghề|luật sư|kỹ sư|giáo viên|bác sĩ|sinh viên|học sinh|nhân viên)\b/iu.test(lower)) {
        return {
          replyVi: `Ồ, công việc đó thú vị quá ${endParticle}! Bạn làm nghề này lâu chưa, và bạn có thích công việc của mình không?`,
          replyEn: "Oh, that job sounds so interesting! Have you been doing this for long, and do you enjoy your work?",
          note: "Use 'lâu chưa' (for how long) and 'có thích ... không' (do you like...) to keep small talk flowing.",
          suggestions: [
            { vi: "Tôi làm được ba năm rồi, rất vui!", en: "I've been doing it for 3 years, very fun!" },
            { vi: "Đôi khi hơi bận nhưng tôi rất thích.", en: "Sometimes a bit busy, but I really like it." },
            { vi: "Cuối tuần bạn thường làm gì để thư giãn?", en: "What do you usually do on weekends to relax?" }
          ]
        };
      }
      if (/\b(nhạc|nghe nhạc|hát|phim|xem phim|đọc sách|du lịch|thể thao|bóng đá|rảnh|sở thích)\b/iu.test(lower)) {
        return {
          replyVi: `Tuyệt vời! Mình cũng rất thích điều đó. Bạn thường nghe thể loại nhạc nào hay hay đi đâu vào cuối tuần ${endParticle}?`,
          replyEn: "Awesome! I really like that too. What kind of music do you usually listen to, or where do you go on weekends?",
          note: "Use 'thể loại' (genre/type) and 'vào cuối tuần' (on weekends) to sound very natural.",
          suggestions: [
            { vi: "Tôi thích nghe nhạc pop và đi cà phê với bạn.", en: "I like listening to pop music and going to cafes with friends." },
            { vi: "Cuối tuần tôi hay đi dạo hoặc xem phim.", en: "On weekends I often go for a walk or watch movies." },
            { vi: "Bạn có thích đi du lịch Việt Nam không?", en: "Do you like traveling in Vietnam?" }
          ]
        };
      }
      if (/\b(phở|bún|cơm|bánh mì|cà phê|trà|ăn|uống|món)\b/iu.test(lower)) {
        return {
          replyVi: `Nghe ngon quá! Ở Việt Nam có rất nhiều món ngon. Ngoài món đó ra, bạn đã thử bánh mì hay bún chả chưa ${endParticle}?`,
          replyEn: "Sounds delicious! Vietnam has so many great dishes. Besides that, have you tried banh mi or bun cha yet?",
          note: "'Đã ... chưa?' means 'Have you ... yet?' — super useful for talking about food and experiences.",
          suggestions: [
            { vi: "Tôi thử bánh mì rồi, ngon lắm!", en: "I tried banh mi already, it's delicious!" },
            { vi: "Tôi chưa thử bún chả, bạn giới thiệu nhé!", en: "I haven't tried bun cha yet, please recommend!" },
            { vi: "Bạn thích ăn cay không?", en: "Do you like eating spicy food?" }
          ]
        };
      }
      if (/\b(gia đình|bố|mẹ|anh|chị|em|bạn bè|quê|nước|thành phố)\b/iu.test(lower)) {
        return {
          replyVi: `Gia đình và quê hương luôn là chủ đề rất ấm áp! Thành phố của bạn thời tiết dạo này thế nào ${endParticle}?`,
          replyEn: "Family and hometown are always such a warm topic! How is the weather in your city lately?",
          note: "'Dạo này' means 'lately / these days', and 'thế nào' means 'how'.",
          suggestions: [
            { vi: "Dạo này trời mát mẻ và rất dễ chịu.", en: "Lately the weather is cool and very pleasant." },
            { vi: "Gia đình tôi có bốn người.", en: "There are four people in my family." },
            { vi: "Tôi rất nhớ đồ ăn ở quê nhà.", en: "I really miss the food in my hometown." }
          ]
        };
      }

      const turnIndex = (history ? history.length : 0) % 5;
      const smallTalkPool = [
        {
          replyVi: `Thú vị thật đấy! Nhân tiện, bạn thích nhất món ăn Việt Nam nào, hay bạn muốn thử món gì sắp tới ${endParticle}?`,
          replyEn: "That's really interesting! By the way, what is your favorite Vietnamese food, or what do you want to try next?",
          note: analysis.mistakes.length > 0 ? "Review the highlighted corrections above!" : "Great sentence! Your tones and grammar look clean.",
          suggestions: [
            { vi: "Tôi thích nhất là phở bò và cà phê sữa đá.", en: "My favorites are beef pho and iced milk coffee." },
            { vi: "Tôi muốn thử nấu món Việt Nam ở nhà.", en: "I want to try cooking Vietnamese food at home." }
          ]
        },
        {
          replyVi: `Hay quá ${endParticle}! Cuối tuần này bạn có dự định gì chưa — đi chơi, nghỉ ngơi hay học tiếng Việt?`,
          replyEn: "Nice! Do you have any plans for this weekend — going out, resting, or studying Vietnamese?",
          note: "'Dự định' means 'plan/intention'. Try answering with 'Tôi định...' (I plan to...).",
          suggestions: [
            { vi: "Cuối tuần này tôi định đi uống cà phê với bạn.", en: "This weekend I plan to get coffee with friends." },
            { vi: "Tôi sẽ ở nhà nghỉ ngơi và xem phim.", en: "I'll stay home, rest, and watch movies." }
          ]
        },
        {
          replyVi: `Tuyệt! Nếu có dịp đến Việt Nam, bạn muốn đi Hà Nội, Đà Nẵng hay Thành phố Hồ Chí Minh ${endParticle}?`,
          replyEn: "Awesome! If you have a chance to visit Vietnam, would you like to go to Hanoi, Da Nang, or Ho Chi Minh City?",
          note: "'Nếu có dịp' means 'If I have the chance'.",
          suggestions: [
            { vi: "Tôi muốn đi Đà Nẵng vì có biển rất đẹp.", en: "I want to go to Da Nang because it has a beautiful beach." },
            { vi: "Tôi thích không khí cổ kính ở Hà Nội.", en: "I like the historic atmosphere in Hanoi." }
          ]
        },
        {
          replyVi: `Mình hiểu rồi! Một ngày bình thường của bạn bắt đầu lúc mấy giờ, và bạn hay làm gì vào buổi sáng ${endParticle}?`,
          replyEn: "I see! What time does your typical day start, and what do you usually do in the morning?",
          note: "Use 'lúc mấy giờ' to ask 'at what time'.",
          suggestions: [
            { vi: "Tôi thức dậy lúc 7 giờ sáng và uống cà phê.", en: "I wake up at 7 AM and drink coffee." },
            { vi: "Buổi sáng tôi hay tập thể dục rồi đi làm.", en: "In the morning I often exercise then go to work." }
          ]
        },
        {
          replyVi: `Cố lên nhé! Bạn thấy phần nào của tiếng Việt thú vị nhất — phát âm, từ vựng hay 6 thanh điệu ${endParticle}?`,
          replyEn: "Keep it up! What part of Vietnamese do you find most interesting — pronunciation, vocabulary, or the 6 tones?",
          note: "'Thú vị nhất' means 'most interesting'.",
          suggestions: [
            { vi: "6 thanh điệu hơi khó nhưng rất thú vị!", en: "The 6 tones are a bit hard but very interesting!" },
            { vi: "Tôi thích học từ vựng qua hình ảnh.", en: "I like learning vocabulary through pictures." }
          ]
        }
      ];
      return smallTalkPool[turnIndex];
    }

    // Scenario-aware fallback reply
    const scenarioReplies = {
      small_talk: {
        replyVi: `Hay lắm! Bạn thử giới thiệu thêm về công việc hoặc sở thích của bạn bằng tiếng Việt ${endParticle}.`,
        replyEn: "Great! Try telling me more about your job or hobbies in Vietnamese.",
        note: analysis.mistakes.length > 0
          ? "Review the highlighted corrections above — catching tone and word order early builds strong habits!"
          : "Great sentence! Your tones and grammar look clean.",
        suggestions: [
          { vi: "Tôi làm kỹ sư phần mềm và thích du lịch.", en: "I work as a software engineer and like traveling." },
          { vi: "Rảnh rỗi tôi hay nghe nhạc Việt.", en: "In my free time I often listen to Vietnamese music." }
        ]
      },
      pho_cafe: {
        replyVi: `Dạ vâng, bạn muốn gọi thêm món gì hay tính tiền luôn không ạ?`,
        replyEn: "Yes, would you like to order anything else or pay the bill now?",
        note: "Say 'Tính tiền ạ!' (or 'Cho em thanh toán ạ!') when asking for the check.",
        suggestions: [
          { vi: "Tính tiền giúp tôi nhé, bao nhiêu ạ?", en: "Check please, how much is it?" },
          { vi: "Cho tôi thêm một ly trà đá ạ.", en: "One more glass of iced tea please." }
        ]
      },
      market: {
        replyVi: `Món này chất lượng tốt lắm! Bạn muốn mua một cái hay hai cái ${endParticle}?`,
        replyEn: "This item is very good quality! Do you want to buy one or two?",
        note: "Remember: number + classifier + noun ('hai cái áo', not 'hai áo').",
        suggestions: [
          { vi: "Tôi lấy một cái thôi ạ.", en: "I'll just take one." },
          { vi: "Cái màu xanh bao nhiêu tiền?", en: "How much is the blue one?" }
        ]
      },
      directions: {
        replyVi: `Bạn đang đứng gần khách sạn hay quán cà phê nào không? Tôi sẽ chỉ đường dễ hơn.`,
        replyEn: "Are you standing near any hotel or coffee shop? I'll give easier directions.",
        note: "'Gần' = near, 'xa' = far, 'đối diện' = across from.",
        suggestions: [
          { vi: "Tôi đang ở gần nhà thờ lớn.", en: "I am near the main cathedral." },
          { vi: "Có thể đi bộ đến đó không ạ?", en: "Can I walk there?" }
        ]
      },
      hobbies: {
        replyVi: `Thú vị thật! Ở Việt Nam có nhiều quán cà phê đẹp để thư giãn cuối tuần lắm.`,
        replyEn: "Really interesting! In Vietnam there are many nice cafes to relax on weekends.",
        note: "Notice 'thú vị' (interesting) comes after nouns, e.g. 'sở thích thú vị'.",
        suggestions: [
          { vi: "Bạn có thích uống cà phê trứng không?", en: "Do you like drinking egg coffee?" },
          { vi: "Cuối tuần này tôi muốn đi dạo phố cổ.", en: "This weekend I want to walk around the Old Quarter." }
        ]
      },
      fruits_talk: {
        replyVi: `Trái cây nhiệt đới ở Việt Nam ngọt và tươi lắm! Bạn có muốn thử sinh tố bơ hay nước dừa không?`,
        replyEn: "Tropical fruits in Vietnam are so sweet and fresh! Would you like to try avocado smoothie or coconut water?",
        note: "Practice adjectives after nouns: 'xoài ngọt' (sweet mango), 'dưa hấu mát' (refreshing watermelon).",
        suggestions: [
          { vi: "Tôi muốn uống một ly nước dừa mát ạ.", en: "I want to drink a glass of refreshing coconut water." },
          { vi: "Quả dứa này có ngọt không?", en: "Is this pineapple sweet?" }
        ]
      },
      animals_pets: {
        replyVi: `Dễ thương quá! Ở Việt Nam cũng có rất nhiều người nuôi chó và mèo làm bạn ${endParticle}.`,
        replyEn: "So cute! In Vietnam many people also keep dogs and cats as companions.",
        note: "Always include 'con' before animals: 'con chó', 'con mèo', 'con cá'.",
        suggestions: [
          { vi: "Con chó của bạn tên là gì?", en: "What is your dog's name?" },
          { vi: "Tôi thích đi sở thú xem con voi và con hổ.", en: "I like going to the zoo to see elephants and tigers." }
        ]
      },
      vehicles_travel: {
        replyVi: `Đi xe máy ở Việt Nam rất tiện, còn đi xa thì có tàu hỏa hoặc máy bay ${endParticle}.`,
        replyEn: "Going by motorbike in Vietnam is very convenient, and for long trips there is the train or airplane.",
        note: "Use 'đi bằng...' (go by...): 'đi bằng xe buýt', 'đi bằng tàu hỏa'.",
        suggestions: [
          { vi: "Tôi hơi sợ đi xe máy ở đường đông.", en: "I'm a bit afraid of riding a motorbike on busy streets." },
          { vi: "Tôi thích đi xe đạp vào buổi sáng.", en: "I like riding a bicycle in the morning." }
        ]
      }
    };

    return scenarioReplies[context.scenarioId] || scenarioReplies.small_talk;
  }

  async function generateTutorTurn(userText, history, context, settings) {
    const provider = settings.provider || "offline";

    if (provider === "gemini" && settings.apiKey) {
      const llm = await callGemini(userText, history, context, settings);
      return {
        mode: "live",
        correctedSentence: llm.correctedSentence || userText,
        mistakes: Array.isArray(llm.mistakes) ? llm.mistakes : [],
        replyVi: llm.replyVi || "Tuyệt vời! Bạn nói tiếp nhé.",
        replyEn: llm.replyEn || "",
        note: llm.note || "",
        suggestions: Array.isArray(llm.suggestions) ? llm.suggestions : []
      };
    }

    if (provider === "openai" && settings.apiKey) {
      const llm = await callOpenAI(userText, history, context, settings);
      return {
        mode: "live",
        correctedSentence: llm.correctedSentence || userText,
        mistakes: Array.isArray(llm.mistakes) ? llm.mistakes : [],
        replyVi: llm.replyVi || "Tuyệt vời! Bạn nói tiếp nhé.",
        replyEn: llm.replyEn || "",
        note: llm.note || "",
        suggestions: Array.isArray(llm.suggestions) ? llm.suggestions : []
      };
    }

    // Offline Smart Tutor
    const analysis = window.VietTutorAnalyzer.analyzeVietnameseInput(userText, context);
    const offlineReply = buildOfflineReply(analysis.corrected, analysis, context);
    return {
      mode: "offline",
      correctedSentence: analysis.corrected,
      mistakes: analysis.mistakes,
      replyVi: offlineReply.replyVi,
      replyEn: offlineReply.replyEn,
      note: offlineReply.note,
      suggestions: offlineReply.suggestions
    };
  }

  window.VietTutorEngine = {
    generateTutorTurn
  };
})();
