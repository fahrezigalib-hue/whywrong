/* WhyWrong — pure diagnostic logic. No DOM, no dependencies.
   Runs in the browser (window.WhyWrong) and in Node (module.exports). */
(function (root) {
  "use strict";

  var CONCEPTS = [
    { id: "fractions", name: "Fractions", tagline: "Parts of a whole, equivalence, and operations",
      prerequisites: [], x: 130, y: 110, color: "#2563eb" },
    { id: "percentages", name: "Percentages", tagline: "Percents as rates out of 100, change, and base",
      prerequisites: ["fractions"], x: 390, y: 80, color: "#059669" },
    { id: "exponents", name: "Exponents", tagline: "Repeated multiplication and power rules",
      prerequisites: [], x: 130, y: 300, color: "#d97706" },
    { id: "algebra", name: "Algebra", tagline: "Expressions, equations, and inverse operations",
      prerequisites: ["fractions", "exponents"], x: 390, y: 270, color: "#7c3aed" }
  ];

  /* Every misconception: a name a teacher can act on, why it happens,
     a 60-second micro-lesson, and one follow-up check question. */
  var MISCONCEPTIONS = {
    "add-denominators": {
      name: "Adds denominators", concept: "fractions",
      explanation: "Treats a fraction as two separate whole numbers and adds top-to-top, bottom-to-bottom. Denominators name the size of the pieces, so they are never added.",
      lesson: { title: "Denominators name the piece size",
        body: "In 1/2 + 1/3 the pieces are different sizes (halves vs thirds), so first rewrite both in the same piece size: 3/6 + 2/6. Only numerators (how many pieces) are added; the denominator (piece size) stays.",
        example: "1/2 + 1/3 = 3/6 + 2/6 = 5/6 — not 2/5." },
      check: { prompt: "What is 1/4 + 1/2?", options: ["2/6", "3/4", "2/4", "1/8"], correctIndex: 1,
        explanation: "1/4 + 2/4 = 3/4. The denominator stays 4 because the piece size is quarters." }
    },
    "whole-number-bias": {
      name: "Whole-number bias", concept: "fractions",
      explanation: "Judges fractions by whole-number size ('8 is bigger than 4, so 1/8 > 1/4'). With fractions, a bigger denominator means smaller pieces.",
      lesson: { title: "Bigger denominator = smaller pieces",
        body: "Cutting one pizza into 8 slices makes each slice smaller than cutting it into 4. So 1/8 < 1/4 even though 8 > 4. Always ask: how many equal pieces share the same whole?",
        example: "1/3 > 1/5 because thirds are bigger pieces than fifths." },
      check: { prompt: "Which is larger?", options: ["1/6", "1/9", "They are equal", "Cannot tell"], correctIndex: 0,
        explanation: "Sixths are bigger pieces than ninths, so 1/6 > 1/9." }
    },
    "cancel-terms": {
      name: "Cancels terms, not factors", concept: "fractions",
      explanation: "Simplifies by subtracting the same number from numerator and denominator, or crossing out added terms. Only common factors can be cancelled.",
      lesson: { title: "Cancel factors, never terms",
        body: "6/9 simplifies because 6 = 2×3 and 9 = 3×3 share the factor 3. Subtracting 3 from both (3/6) changes the value. If it is added or subtracted, it cannot be cancelled.",
        example: "8/12 = (2×4)/(3×4) = 2/3. But (8−4)/(12−4) = 4/8 ≠ 2/3." },
      check: { prompt: "Simplify 10/15.", options: ["5/10", "2/3", "1/2", "10/15 cannot simplify"], correctIndex: 1,
        explanation: "10 and 15 share the factor 5: 10/15 = 2/3." }
    },
    "flip-wrong-fraction": {
      name: "Flips the wrong fraction", concept: "fractions",
      explanation: "When dividing fractions, flips the first fraction (or both) instead of only the divisor. Division asks 'how many of these fit?', so only the divisor is inverted.",
      lesson: { title: "Flip only the divisor",
        body: "Keep–Change–Flip: keep the first fraction, change ÷ to ×, flip the second fraction (the divisor) only. Flipping the first changes the amount you started with.",
        example: "3/4 ÷ 1/2 = 3/4 × 2/1 = 6/4 = 3/2." },
      check: { prompt: "What is 2/3 ÷ 1/6?", options: ["1/9", "4", "12/3", "2/18"], correctIndex: 1,
        explanation: "2/3 × 6/1 = 12/3 = 4. Sixths fit into 2/3 exactly 4 times." }
    },
    "percent-as-absolute": {
      name: "Treats percent as an absolute amount", concept: "percentages",
      explanation: "Reads '20%' as the number 20 (or 0.20 of nothing in particular). A percent is meaningless until you name what it is a percent of.",
      lesson: { title: "Percent of what?",
        body: "20% means 20 out of every 100 of some quantity. 20% of 50 is 10; 20% of 200 is 40. Always write 'percent × base' before computing.",
        example: "15% of 80 = 0.15 × 80 = 12." },
      check: { prompt: "What is 30% of 90?", options: ["30", "27", "3", "60"], correctIndex: 1,
        explanation: "0.30 × 90 = 27." }
    },
    "wrong-base": {
      name: "Uses the wrong base for percent change", concept: "percentages",
      explanation: "Divides the change by the new value instead of the original. Percent change is always measured against where you started.",
      lesson: { title: "Change ÷ original",
        body: "Percent change = (new − original) ÷ original. A price rising from 80 to 100 grew by 20 out of the original 80, which is 25% — not 20/100 = 20%.",
        example: "50 → 75 is +25/50 = +50%." },
      check: { prompt: "A score rises from 40 to 50. Percent increase?", options: ["10%", "20%", "25%", "50%"], correctIndex: 2,
        explanation: "Increase 10 ÷ original 40 = 25%." }
    },
    "add-percents": {
      name: "Adds successive percents", concept: "percentages",
      explanation: "Adds a 10% rise and a 10% fall to get 'back to start'. Each percent acts on a different base, so they do not cancel.",
      lesson: { title: "Percents multiply, they don't add",
        body: "100 → +10% → 110 → −10% of 110 → 99. The second 10% is 11, not 10. Convert each step to a multiplier (×1.10, ×0.90) and multiply: 100 × 1.10 × 0.90 = 99.",
        example: "+20% then −20%: 100 × 1.2 × 0.8 = 96, not 100." },
      check: { prompt: "100 rises 50%, then falls 50%. Final value?", options: ["100", "75", "50", "150"], correctIndex: 1,
        explanation: "100 × 1.5 = 150; 150 × 0.5 = 75." }
    },
    "decimal-shift": {
      name: "Misplaces the decimal point", concept: "percentages",
      explanation: "Converts percent to decimal by moving the point one place (or the wrong way). Percent means per hundred, so divide by 100 — two places.",
      lesson: { title: "Percent → decimal: ÷100",
        body: "5% = 5/100 = 0.05, not 0.5. Small percents give small decimals: 1% = 0.01, 0.5% = 0.005. Sanity-check: 5% of 200 should be about 10, and 0.05 × 200 = 10.",
        example: "12.5% = 0.125." },
      check: { prompt: "Write 4% as a decimal.", options: ["0.4", "4.0", "0.04", "0.004"], correctIndex: 2,
        explanation: "4 ÷ 100 = 0.04." }
    },
    "exponent-as-multiplier": {
      name: "Reads exponent as a multiplier", concept: "exponents",
      explanation: "Computes 2³ as 2×3. The exponent counts how many times the base is multiplied by itself, not a factor to multiply by.",
      lesson: { title: "Exponent = repeated multiplication",
        body: "2³ means 2 × 2 × 2 = 8. The small raised number is a counter of factors. 3² = 3 × 3 = 9, while 2³ = 8 — order matters.",
        example: "5² = 25, not 10." },
      check: { prompt: "What is 3³?", options: ["9", "27", "6", "33"], correctIndex: 1,
        explanation: "3 × 3 × 3 = 27." }
    },
    "distribute-exponent-over-sum": {
      name: "Distributes exponent over a sum", concept: "exponents",
      explanation: "Believes (a + b)² = a² + b². Squaring a sum produces a middle term; exponents distribute over multiplication, not addition.",
      lesson: { title: "(a + b)² has a middle term",
        body: "(3 + 2)² = 25, but 3² + 2² = 13. Expand: (a + b)(a + b) = a² + 2ab + b². The 2ab term is what this misconception drops.",
        example: "(x + 4)² = x² + 8x + 16." },
      check: { prompt: "Expand (x + 3)².", options: ["x² + 9", "x² + 6x + 9", "x² + 3x + 9", "2x + 6"], correctIndex: 1,
        explanation: "(x+3)(x+3) = x² + 3x + 3x + 9 = x² + 6x + 9." }
    },
    "multiply-exponents-when-adding": {
      name: "Multiplies exponents when multiplying powers", concept: "exponents",
      explanation: "Computes a² × a³ as a⁶. Multiplying powers of the same base adds the exponents, because you are joining strings of factors.",
      lesson: { title: "Same base: add the exponents",
        body: "a² × a³ = (a·a)(a·a·a) = a⁵. Count the factors: 2 + 3 = 5. Exponents multiply only for a power of a power, like (a²)³ = a⁶.",
        example: "x⁴ × x² = x⁶." },
      check: { prompt: "Simplify y³ × y⁴.", options: ["y¹²", "y⁷", "2y⁷", "y¹"], correctIndex: 1,
        explanation: "3 + 4 = 7 factors of y: y⁷." }
    },
    "negative-exponent-negative": {
      name: "Thinks negative exponent means negative result", concept: "exponents",
      explanation: "Reads 2⁻³ as −8 or −6. A negative exponent means reciprocal (flip into a fraction), not a negative value.",
      lesson: { title: "Negative exponent = reciprocal",
        body: "2⁻³ = 1/2³ = 1/8, a small positive number. Each step down the exponent ladder divides by the base: 8, 4, 2, 1, 1/2, 1/4… never crossing zero.",
        example: "10⁻² = 1/100 = 0.01." },
      check: { prompt: "What is 5⁻²?", options: ["−25", "−10", "1/25", "25"], correctIndex: 2,
        explanation: "5⁻² = 1/5² = 1/25." }
    },
    "distribute-partial": {
      name: "Distributes to only the first term", concept: "algebra",
      explanation: "Expands 3(x + 4) as 3x + 4, multiplying only the first term inside the brackets. The factor outside multiplies every term inside.",
      lesson: { title: "Distribute to every term",
        body: "3(x + 4) means three groups of (x + 4): 3x + 12. Draw arrows from the 3 to both the x and the 4. Check with x = 1: 3(5) = 15 and 3 + 12 = 15. ✓",
        example: "−2(x − 5) = −2x + 10." },
      check: { prompt: "Expand 4(y + 2).", options: ["4y + 2", "4y + 8", "y + 8", "8y"], correctIndex: 1,
        explanation: "4 × y + 4 × 2 = 4y + 8." }
    },
    "move-term-no-sign-change": {
      name: "Moves a term without changing its sign", concept: "algebra",
      explanation: "Solves x + 5 = 12 as x = 12 + 5. 'Moving across' is really applying the inverse operation to both sides, which flips the sign.",
      lesson: { title: "Undo, don't move",
        body: "x + 5 = 12: subtract 5 from both sides → x = 7. Nothing teleports; you undo the +5 with −5. Check by substitution: 7 + 5 = 12. ✓",
        example: "x − 3 = 9 → add 3 to both sides → x = 12." },
      check: { prompt: "Solve x + 8 = 15.", options: ["x = 23", "x = 7", "x = 8", "x = −7"], correctIndex: 1,
        explanation: "Subtract 8 from both sides: x = 7." }
    },
    "combine-unlike-terms": {
      name: "Combines unlike terms", concept: "algebra",
      explanation: "Simplifies 3x + 2 into 5x (or 3x² + 2x into 5x³). Only terms with identical variable parts can be combined.",
      lesson: { title: "Like terms only",
        body: "3x + 2x = 5x because both count x's. But 3x + 2 mixes x's with plain numbers — like 3 apples + 2 oranges. Test x = 10: 3x + 2 = 32, but 5x = 50. Not equal.",
        example: "5a + 3b − 2a = 3a + 3b." },
      check: { prompt: "Simplify 6x + 4 + 2x.", options: ["12x", "8x + 4", "12x + 4", "8x² + 4"], correctIndex: 1,
        explanation: "6x + 2x = 8x; the +4 stays: 8x + 4." }
    },
    "inverse-operation-wrong": {
      name: "Applies the wrong inverse operation", concept: "algebra",
      explanation: "Solves 3x = 12 by subtracting 3 (x = 9) instead of dividing. Multiplication is undone by division, addition by subtraction.",
      lesson: { title: "Match the inverse",
        body: "3x means 3 × x, so undo with ÷3: x = 4. Ask 'what is being done to x?' then do the opposite to both sides. Check: 3 × 4 = 12. ✓",
        example: "x/4 = 5 → multiply both sides by 4 → x = 20." },
      check: { prompt: "Solve 5x = 35.", options: ["x = 30", "x = 7", "x = 40", "x = 175"], correctIndex: 1,
        explanation: "Divide both sides by 5: x = 7." }
    }
  };

  function q(id, concept, prompt, options, explanation) {
    return { id: id, concept: concept, prompt: prompt, options: options, explanation: explanation };
  }
  function right(text) { return { text: text, correct: true }; }
  function wrong(text, misconceptionId, why) {
    return { text: text, correct: false, misconceptionId: misconceptionId, why: why };
  }

  var QUESTIONS = [
    /* Fractions (6) */
    q("f1", "fractions", "What is 1/2 + 1/3?", [
      wrong("2/5", "add-denominators", "You added numerators and denominators separately."),
      right("5/6"),
      wrong("2/6", "add-denominators", "You found a common denominator but added the original numerators without rescaling them."),
      wrong("1/6", "whole-number-bias", "That is the product 1/2 × 1/3 — addition of two positive amounts cannot shrink below both.")
    ], "Rewrite in sixths: 3/6 + 2/6 = 5/6."),
    q("f2", "fractions", "Which fraction is largest?", [
      wrong("1/8", "whole-number-bias", "8 is the biggest denominator, which means the smallest pieces."),
      wrong("1/5", "whole-number-bias", "Fifths are smaller pieces than thirds."),
      right("1/3"),
      wrong("1/10", "whole-number-bias", "Tenths are the smallest pieces here.")
    ], "Same numerator: the smallest denominator gives the biggest pieces, so 1/3 is largest."),
    q("f3", "fractions", "Simplify 6/9 to lowest terms.", [
      wrong("3/6", "cancel-terms", "You subtracted 3 from top and bottom, which changes the value."),
      right("2/3"),
      wrong("1/3", "cancel-terms", "You divided only the numerator by 6 and the denominator by 3 — both must be divided by the same factor."),
      wrong("6/9 cannot be simplified", "cancel-terms", "6 and 9 share the factor 3.")
    ], "Divide top and bottom by the common factor 3: 6/9 = 2/3."),
    q("f4", "fractions", "What is 3/4 ÷ 1/2?", [
      wrong("2/3", "flip-wrong-fraction", "You flipped the first fraction (4/3 × 1/2) instead of the divisor."),
      wrong("3/8", "flip-wrong-fraction", "You multiplied straight across without flipping anything — that computes 3/4 × 1/2."),
      right("3/2"),
      wrong("1/3", "flip-wrong-fraction", "You flipped both fractions before multiplying.")
    ], "Keep–Change–Flip: 3/4 × 2/1 = 6/4 = 3/2."),
    q("f5", "fractions", "What is 2/3 − 1/6?", [
      wrong("1/3", "add-denominators", "You subtracted numerators and denominators separately: (2−1)/(3−6) style reasoning."),
      wrong("1/6", "add-denominators", "You kept the denominator but subtracted the unscaled numerators."),
      right("1/2"),
      wrong("3/9", "add-denominators", "That adds the fractions instead of subtracting, and adds denominators too.")
    ], "2/3 = 4/6, so 4/6 − 1/6 = 3/6 = 1/2."),
    q("f6", "fractions", "A recipe uses 3/4 cup of flour. You make half the recipe. How much flour?", [
      wrong("3/2 cups", "whole-number-bias", "Halving cannot make the amount bigger."),
      right("3/8 cup"),
      wrong("3/6 cup", "add-denominators", "You added 2 to the denominator instead of multiplying by 1/2."),
      wrong("1/4 cup", "cancel-terms", "You subtracted 1/2 from 3/4 instead of taking half of it.")
    ], "Half of 3/4 is 1/2 × 3/4 = 3/8 cup."),

    /* Percentages (6) */
    q("p1", "percentages", "What is 20% of 50?", [
      wrong("20", "percent-as-absolute", "20% is not the number 20 — it is 20% of 50."),
      right("10"),
      wrong("70", "percent-as-absolute", "You added 20 to 50 instead of taking a part of it."),
      wrong("2.5", "decimal-shift", "That is 5% of 50; 20% = 0.20, not 0.05.")
    ], "0.20 × 50 = 10."),
    q("p2", "percentages", "A price rises from 80 to 100. What is the percent increase?", [
      wrong("20%", "wrong-base", "You divided the increase (20) by the new price (100). The base is the original 80."),
      right("25%"),
      wrong("80%", "percent-as-absolute", "That reads the original price as a percent."),
      wrong("125%", "wrong-base", "100 is 125% of 80, but the increase itself is 25%.")
    ], "Increase 20 ÷ original 80 = 0.25 = 25%."),
    q("p3", "percentages", "A jacket costs 200. It is discounted 10%, then the sale price is discounted another 10%. Final price?", [
      wrong("160", "add-percents", "You added the discounts into 20% off. The second 10% acts on 180, not 200."),
      right("162"),
      wrong("180", "add-percents", "That applies only the first discount."),
      wrong("198", "decimal-shift", "That treats 10% as 1% each time.")
    ], "200 × 0.90 = 180; 180 × 0.90 = 162."),
    q("p4", "percentages", "Write 7% as a decimal.", [
      wrong("0.7", "decimal-shift", "You moved the decimal point one place; percent means divide by 100."),
      right("0.07"),
      wrong("7.0", "percent-as-absolute", "7% is 7 out of 100, far less than 7 wholes."),
      wrong("0.007", "decimal-shift", "You moved the point three places — that is 0.7%.")
    ], "7 ÷ 100 = 0.07."),
    q("p5", "percentages", "In a class of 40 students, 30 passed. What percent passed?", [
      wrong("30%", "percent-as-absolute", "30 is the count, not the percent — the base is 40 students."),
      wrong("10%", "wrong-base", "That is the percent who did not pass (10 of 40 = 25% did not; 10 is the count)."),
      right("75%"),
      wrong("133%", "wrong-base", "You divided 40 by 30, inverting part and whole.")
    ], "30/40 = 0.75 = 75%."),
    q("p6", "percentages", "A town's population grows 10% one year, then shrinks 10% the next. Compared with the start, it is…", [
      wrong("exactly the same", "add-percents", "The 10% shrink acts on the larger, grown population, so it removes more people than the growth added."),
      right("slightly smaller"),
      wrong("slightly larger", "add-percents", "Growth then equal-percent shrink always ends below the start."),
      wrong("10% smaller", "percent-as-absolute", "The net change is 0.99×, i.e. 1% smaller, not 10%.")
    ], "×1.10 then ×0.90 = ×0.99, so 1% smaller than the start."),

    /* Exponents (6) */
    q("e1", "exponents", "What is 2³?", [
      wrong("6", "exponent-as-multiplier", "You computed 2 × 3. The exponent counts factors: 2 × 2 × 2."),
      right("8"),
      wrong("9", "exponent-as-multiplier", "That is 3² — base and exponent swapped."),
      wrong("5", "exponent-as-multiplier", "You added base and exponent.")
    ], "2³ = 2 × 2 × 2 = 8."),
    q("e2", "exponents", "Expand (x + 5)².", [
      wrong("x² + 25", "distribute-exponent-over-sum", "Squaring does not distribute over addition — the middle term 10x is missing."),
      right("x² + 10x + 25"),
      wrong("x² + 5x + 25", "distribute-exponent-over-sum", "The middle term appears twice: 5x + 5x = 10x."),
      wrong("2x + 10", "exponent-as-multiplier", "You multiplied the bracket by 2 instead of squaring it.")
    ], "(x + 5)(x + 5) = x² + 5x + 5x + 25 = x² + 10x + 25."),
    q("e3", "exponents", "Simplify a² × a³.", [
      wrong("a⁶", "multiply-exponents-when-adding", "You multiplied the exponents. Joining factor strings adds them: 2 + 3."),
      right("a⁵"),
      wrong("2a⁵", "multiply-exponents-when-adding", "There is one product, not two copies of it."),
      wrong("a¹", "multiply-exponents-when-adding", "You subtracted the exponents — that is the rule for division.")
    ], "a² × a³ = (a·a)(a·a·a) = a⁵."),
    q("e4", "exponents", "What is 2⁻²?", [
      wrong("−4", "negative-exponent-negative", "A negative exponent means reciprocal, not a negative answer."),
      wrong("−1/4", "negative-exponent-negative", "The value is positive: 1/2²."),
      right("1/4"),
      wrong("4", "negative-exponent-negative", "You ignored the minus sign in the exponent.")
    ], "2⁻² = 1/2² = 1/4."),
    q("e5", "exponents", "What is 10⁰?", [
      wrong("0", "exponent-as-multiplier", "Any non-zero base to the power 0 is 1 — the ladder 1000, 100, 10, 1 divides by 10 each step."),
      right("1"),
      wrong("10", "exponent-as-multiplier", "That is 10¹."),
      wrong("undefined", "negative-exponent-negative", "10⁰ is defined and equals 1; only 0⁰ is problematic.")
    ], "10⁰ = 1, continuing 10² = 100, 10¹ = 10, 10⁰ = 1."),
    q("e6", "exponents", "Simplify (b³)².", [
      wrong("b⁵", "multiply-exponents-when-adding", "You added the exponents. A power of a power multiplies them: (b³)(b³) has 6 factors."),
      right("b⁶"),
      wrong("b⁹", "exponent-as-multiplier", "You squared the exponent (3²) instead of multiplying 3 × 2."),
      wrong("2b³", "exponent-as-multiplier", "Squaring means multiplying by itself, not by 2.")
    ], "(b³)² = b³ × b³ = b⁶."),

    /* Algebra (6) */
    q("a1", "algebra", "Expand 3(x + 4).", [
      wrong("3x + 4", "distribute-partial", "You multiplied only the x by 3; the 4 must be multiplied too."),
      right("3x + 12"),
      wrong("x + 12", "distribute-partial", "You multiplied only the 4 by 3."),
      wrong("7x", "combine-unlike-terms", "You added 3 and 4 into a coefficient of x.")
    ], "3 × x + 3 × 4 = 3x + 12."),
    q("a2", "algebra", "Solve x + 5 = 12.", [
      wrong("x = 17", "move-term-no-sign-change", "You added 5 to 12. Undo +5 by subtracting 5 from both sides."),
      right("x = 7"),
      wrong("x = 60", "inverse-operation-wrong", "You multiplied; the operation on x is addition, undone by subtraction."),
      wrong("x = 5", "move-term-no-sign-change", "That copies the added number instead of solving.")
    ], "Subtract 5 from both sides: x = 7. Check: 7 + 5 = 12. ✓"),
    q("a3", "algebra", "Simplify 3x + 2 + 5x.", [
      wrong("10x", "combine-unlike-terms", "You combined the plain 2 with the x-terms."),
      right("8x + 2"),
      wrong("8x² + 2", "combine-unlike-terms", "Adding x-terms does not raise the power."),
      wrong("10x + 2", "combine-unlike-terms", "3x + 5x = 8x; the 2 was counted twice.")
    ], "3x + 5x = 8x, and the +2 stays: 8x + 2."),
    q("a4", "algebra", "Solve 3x = 12.", [
      wrong("x = 9", "inverse-operation-wrong", "You subtracted 3. 3x means 3 × x, undone by dividing by 3."),
      right("x = 4"),
      wrong("x = 36", "inverse-operation-wrong", "You multiplied by 3 instead of dividing."),
      wrong("x = 15", "move-term-no-sign-change", "You added 3; there is no +3 to move.")
    ], "Divide both sides by 3: x = 4. Check: 3 × 4 = 12. ✓"),
    q("a5", "algebra", "Expand −2(x − 5).", [
      wrong("−2x − 10", "distribute-partial", "−2 × −5 = +10; the sign of the second term flips."),
      wrong("−2x − 5", "distribute-partial", "You multiplied only the first term."),
      right("−2x + 10"),
      wrong("2x + 10", "distribute-partial", "The −2 must multiply the x as well, keeping it negative.")
    ], "−2 × x + (−2)(−5) = −2x + 10."),
    q("a6", "algebra", "Solve 2x + 3 = 11.", [
      wrong("x = 7", "move-term-no-sign-change", "You added 3 then divided: (11 + 3)/2. Undo +3 by subtracting first."),
      wrong("x = 4.5", "inverse-operation-wrong", "You divided 11 by 2 before removing the +3 — undo in reverse order."),
      right("x = 4"),
      wrong("x = 14", "inverse-operation-wrong", "You added 3 and never divided by 2.")
    ], "Subtract 3: 2x = 8. Divide by 2: x = 4. Check: 2(4) + 3 = 11. ✓")
  ];

  /* ---------- State ---------- */
  function createState() { return { answers: [], checks: [] }; }

  function questionById(id) {
    for (var i = 0; i < QUESTIONS.length; i++) if (QUESTIONS[i].id === id) return QUESTIONS[i];
    return null;
  }
  function conceptById(id) {
    for (var i = 0; i < CONCEPTS.length; i++) if (CONCEPTS[i].id === id) return CONCEPTS[i];
    return null;
  }

  /* Record an answer. optionIndex refers to question.options order.
     Returns { state, correct, misconceptionId } with a NEW state object. */
  function recordAnswer(state, questionId, optionIndex) {
    var question = questionById(questionId);
    if (!question) throw new Error("Unknown question: " + questionId);
    var option = question.options[optionIndex];
    if (!option) throw new Error("Unknown option index: " + optionIndex);
    var entry = {
      questionId: questionId, concept: question.concept, optionIndex: optionIndex,
      correct: !!option.correct, misconceptionId: option.correct ? null : option.misconceptionId
    };
    return {
      state: { answers: state.answers.concat([entry]), checks: state.checks.slice() },
      correct: entry.correct, misconceptionId: entry.misconceptionId
    };
  }

  function recordCheck(state, misconceptionId, correct) {
    return { answers: state.answers.slice(),
             checks: state.checks.concat([{ misconceptionId: misconceptionId, correct: !!correct }]) };
  }

  /* Per-concept mastery: attempted, correct, mastery 0–100 (null if unattempted). */
  function getMastery(state) {
    var out = {};
    CONCEPTS.forEach(function (c) {
      var mine = state.answers.filter(function (a) { return a.concept === c.id; });
      var correct = mine.filter(function (a) { return a.correct; }).length;
      out[c.id] = {
        concept: c.id, attempted: mine.length, correct: correct,
        mastery: mine.length === 0 ? null : Math.round((correct / mine.length) * 100)
      };
    });
    return out;
  }

  /* Misconceptions found, most frequent first. */
  function getMisconceptionProfile(state) {
    var counts = {};
    state.answers.forEach(function (a) {
      if (a.misconceptionId) counts[a.misconceptionId] = (counts[a.misconceptionId] || 0) + 1;
    });
    return Object.keys(counts).map(function (id) {
      return { id: id, count: counts[id], misconception: MISCONCEPTIONS[id] };
    }).sort(function (a, b) { return b.count - a.count || a.id.localeCompare(b.id); });
  }

  /* Adaptive selection: first cover every concept twice (diagnostic sweep),
     then always target the weakest concept (lowest mastery; ties broken by
     most misconceptions, then fewest attempts). Returns a question or null. */
  function selectNextQuestion(state) {
    var seen = {};
    state.answers.forEach(function (a) { seen[a.questionId] = true; });
    var unseen = QUESTIONS.filter(function (qq) { return !seen[qq.id]; });
    if (unseen.length === 0) return null;
    var mastery = getMastery(state);
    var profile = getMisconceptionProfile(state);
    var miscByConcept = {};
    profile.forEach(function (p) {
      var c = p.misconception.concept;
      miscByConcept[c] = (miscByConcept[c] || 0) + p.count;
    });
    var ordered = CONCEPTS.slice().sort(function (a, b) {
      var ma = mastery[a.id], mb = mastery[b.id];
      var sweepA = ma.attempted < 2 ? 0 : 1, sweepB = mb.attempted < 2 ? 0 : 1;
      if (sweepA !== sweepB) return sweepA - sweepB;
      if (sweepA === 0 && ma.attempted !== mb.attempted) return ma.attempted - mb.attempted;
      var scoreA = ma.mastery === null ? 50 : ma.mastery;
      var scoreB = mb.mastery === null ? 50 : mb.mastery;
      if (scoreA !== scoreB) return scoreA - scoreB;
      var miscDiff = (miscByConcept[b.id] || 0) - (miscByConcept[a.id] || 0);
      if (miscDiff !== 0) return miscDiff;
      return ma.attempted - mb.attempted;
    });
    for (var i = 0; i < ordered.length; i++) {
      var candidate = unseen.filter(function (qq) { return qq.concept === ordered[i].id; })[0];
      if (candidate) return candidate;
    }
    return unseen[0];
  }

  function getWeakestConcept(state) {
    var mastery = getMastery(state);
    var attempted = CONCEPTS.filter(function (c) { return mastery[c.id].attempted > 0; });
    if (attempted.length === 0) return null;
    return attempted.slice().sort(function (a, b) {
      return mastery[a.id].mastery - mastery[b.id].mastery;
    })[0].id;
  }

  function buildTeacherSummary(state) {
    var mastery = getMastery(state);
    var profile = getMisconceptionProfile(state);
    var total = state.answers.length;
    var correct = state.answers.filter(function (a) { return a.correct; }).length;
    var lines = ["WhyWrong — misconception diagnosis summary",
      "Questions answered: " + total + " | Correct: " + correct +
      (total ? " (" + Math.round((correct / total) * 100) + "%)" : ""), "", "Mastery by concept:"];
    CONCEPTS.forEach(function (c) {
      var m = mastery[c.id];
      lines.push("- " + c.name + ": " + (m.mastery === null ? "not yet diagnosed"
        : m.mastery + "% (" + m.correct + "/" + m.attempted + ")"));
    });
    lines.push("", "Misconceptions detected:");
    if (profile.length === 0) lines.push("- None detected yet.");
    profile.forEach(function (p) {
      lines.push("- " + p.misconception.name + " (" + conceptById(p.misconception.concept).name +
        ") ×" + p.count + " — " + p.misconception.explanation);
    });
    var weak = getWeakestConcept(state);
    lines.push("", "Recommended next focus: " +
      (weak ? conceptById(weak).name : "complete a diagnostic session first") + ".");
    var checksPassed = state.checks.filter(function (c) { return c.correct; }).length;
    if (state.checks.length) {
      lines.push("Micro-lesson checks passed: " + checksPassed + "/" + state.checks.length + ".");
    }
    return lines.join("\n");
  }

  /* Deterministic demo state for screenshots / first-run preview. */
  function demoState() {
    var state = createState();
    var script = [
      ["f1", 0], ["f2", 2], ["p1", 1], ["p2", 0], ["e1", 0], ["e2", 0],
      ["a2", 1], ["f3", 1], ["p3", 0], ["e3", 1], ["a3", 1], ["a1", 0]
    ];
    script.forEach(function (step) { state = recordAnswer(state, step[0], step[1]).state; });
    state = recordCheck(state, "add-denominators", true);
    state = recordCheck(state, "wrong-base", true);
    return state;
  }

  function serializeState(state) { return JSON.stringify(state); }
  function deserializeState(text) {
    try {
      var parsed = JSON.parse(text);
      if (!parsed || !Array.isArray(parsed.answers)) return createState();
      var answers = parsed.answers.filter(function (a) {
        return a && questionById(a.questionId) && typeof a.correct === "boolean";
      });
      var checks = Array.isArray(parsed.checks) ? parsed.checks.filter(function (c) {
        return c && MISCONCEPTIONS[c.misconceptionId];
      }) : [];
      return { answers: answers, checks: checks };
    } catch (e) { return createState(); }
  }

  var api = {
    CONCEPTS: CONCEPTS, MISCONCEPTIONS: MISCONCEPTIONS, QUESTIONS: QUESTIONS,
    createState: createState, recordAnswer: recordAnswer, recordCheck: recordCheck,
    getMastery: getMastery, getMisconceptionProfile: getMisconceptionProfile,
    selectNextQuestion: selectNextQuestion, getWeakestConcept: getWeakestConcept,
    buildTeacherSummary: buildTeacherSummary, demoState: demoState,
    serializeState: serializeState, deserializeState: deserializeState,
    questionById: questionById, conceptById: conceptById
  };
  root.WhyWrong = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
