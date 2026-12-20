// Comprehension questions (quiz) on generated texts. All offline.
"use strict";

suite("Anlama soruları (quiz)", (t) => {
  t("cleanQuestions: geçerli öğeleri tutar, bozukları eler, en fazla 3", async () => {
    await loadApp();
    eq(JSON.stringify(A("cleanQuestions(null)")), "[]", "null -> []");
    eq(JSON.stringify(A("cleanQuestions('x')")), "[]", "string -> []");
    const res = A(`cleanQuestions([
      { q: "  Valid question? ", options: [" A ", "B", "C"], answer: 1 },
      { q: "Two opts?", options: ["A", "B"], answer: 0 },
      { q: "Four opts?", options: ["A", "B", "C", "D"], answer: 0 },
      { q: "Dup opts?", options: ["Same", "Same", "Other"], answer: 0 },
      { q: "Bad ans 3?", options: ["A", "B", "C"], answer: 3 },
      { q: "Str ans?", options: ["A", "B", "C"], answer: "1" },
      { q: "   ", options: ["A", "B", "C"], answer: 0 },
      { q: "Second valid?", options: ["X", "Y", "Z"], answer: 2 },
      { q: "Third valid?", options: ["P", "Q", "R"], answer: 0 },
      { q: "Fourth valid?", options: ["M", "N", "O"], answer: 1 }
    ])`);
    eq(res.length, 3, "capped at 3");
    eq(res[0].q, "Valid question?", "trimmed q");
    eq(res[0].options[0], "A", "trimmed option");
    eq(res[0].answer, 1, "answer kept");
    eq(res[1].q, "Second valid?", "second kept");
    eq(res[2].q, "Third valid?", "third kept");
    noScriptErrors();
  });

  t("genPrompt çıktısı questions alanını içerir", () => {
    const p = A('genPrompt("Frankfurt School", 40, null, [], { titles: ["Frankfurt School"], text: "# Frankfurt School\\nSome source text." })');
    assert(p.includes('"questions"'), "prompt includes questions");
  });

  t("akış: üretim sonrası Bitirdim -> 3 soru, seçim, puan ve yeniden açma", async () => {
    await loadApp();
    setKey();
    const qs = [
      { q: "What is the main topic?", options: ["Critical theory", "Astronomy", "Cooking"], answer: 0 },
      { q: "Where did the group meet?", options: ["In Tokyo", "In a German city", "On an island"], answer: 1 },
      { q: "Who was a famous member?", options: ["Isaac Newton", "Marco Polo", "Theodor Adorno"], answer: 2 },
    ];
    const prevOverride = NET.override;
    NET.override = (call) => {
      if (call.kind !== "draft") return null;
      const d = FIX.draft("Frankfurt School");
      d.questions = qs;
      return { text: JSON.stringify(d) };
    };
    try {
      Q("#topic").value = "Frankfurt Okulu";
      Q("#askForm").requestSubmit();
      await waitFor(() => !Q("#reader").hidden, "reader visible", 15000);
    } finally {
      NET.override = prevOverride;
    }

    // Not shown before Bitirdim
    eq(QA("#endBox .endsec.quiz").length, 0, "no quiz before finish");

    Q("#endBox .finishbtn").click();
    await waitFor(() => Q("#endBox .endsec.quiz"), "quiz section shown");
    const qzs = QA("#endBox .endsec.quiz .qz");
    eq(qzs.length, 3, "3 questions");

    // Pick 1 right (q0 -> opt 0) and 2 wrong (q1 -> opt 0, q2 -> opt 0)
    qzs[0].querySelectorAll(".qopt")[0].click();
    qzs[1].querySelectorAll(".qopt")[0].click();
    qzs[2].querySelectorAll(".qopt")[0].click();

    const qzsAfter = QA("#endBox .endsec.quiz .qz");
    const b0 = qzsAfter[0].querySelectorAll(".qopt");
    assert(b0[0].classList.contains("right"), "q0 opt0 right");
    assert(b0[0].disabled && b0[1].disabled && b0[2].disabled, "q0 disabled");
    const b1 = qzsAfter[1].querySelectorAll(".qopt");
    assert(b1[0].classList.contains("wrong"), "q1 opt0 wrong");
    assert(b1[1].classList.contains("right"), "q1 opt1 right");
    const scoreEl = Q("#endBox .endsec.quiz .qscore");
    assert(scoreEl && scoreEl.textContent.includes("3 sorudan 1 doğru."), "score text: " + (scoreEl && scoreEl.textContent));

    const docId = A("state.doc.id");
    eq(JSON.stringify(A("state.doc.quiz.picks")), "[0,0,0]", "picks saved on state.doc");

    // Reopen the text and verify answered state persists
    A("show('home')");
    await waitFor(() => !Q("#home").hidden, "home visible");
    A(`openDoc(byId(${JSON.stringify(docId)}))`);
    await waitFor(() => Q("#endBox .endsec.quiz .qscore"), "quiz restored on reopen");
    assert(Q("#endBox .endsec.quiz .qscore").textContent.includes("3 sorudan 1 doğru."), "restored score");
    const b1r = QA("#endBox .endsec.quiz .qz")[1].querySelectorAll(".qopt");
    assert(b1r[0].classList.contains("wrong") && b1r[1].classList.contains("right") && b1r[0].disabled, "restored classes & disabled");
    noScriptErrors();
  });

  t("sorusuz metinde Bitirdim sonrası .endsec.quiz yok", async () => {
    await loadApp();
    setKey();
    Q("#topic").value = "Frankfurt Okulu";
    Q("#askForm").requestSubmit();
    await waitFor(() => !Q("#reader").hidden, "reader visible", 15000);
    Q("#endBox .finishbtn").click();
    await waitFor(() => Q("#endBox .result h2"), "result shown");
    eq(QA("#endBox .endsec.quiz").length, 0, "no quiz section without questions");
    noScriptErrors();
  });
});
