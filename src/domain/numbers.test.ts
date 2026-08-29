import { describe, expect, it } from "vitest";
import { normalizeSpeech, parseEnglishNumber, parseLocalizedNumberCandidates, parsePortugueseNumber } from "./numbers";

describe("localized number parsing", () => {
  it.each([
    ["zero", 0],
    ["minus twelve", -12],
    ["minus 5", -5],
    ["with minus 5", -5],
    ["with minus five", -5],
    ["one hundred and twenty three points", 123],
    ["two thousand forty", 2040],
    ["-19", -19],
    ["999,999", 999999],
    ["1 234 567", 1234567],
  ])("parses English number %s", (spoken, expected) => {
    expect(parseEnglishNumber(spoken)).toBe(expected);
  });

  it.each([
    ["zero", 0],
    ["menos doze", -12],
    ["menos 5", -5],
    ["com menos 5", -5],
    ["com menos cinco", -5],
    ["negativo 10", -10],
    ["cento e vinte e três pontos", 123],
    ["dois mil e quarenta", 2040],
    ["-19", -19],
    ["999.999", 999999],
    ["1 234 567", 1234567],
  ])("parses Portuguese number %s", (spoken, expected) => {
    expect(parsePortugueseNumber(spoken)).toBe(expected);
  });


  it.each([
    ["cento e vinte e nove pontos", "pt-BR", 129],
    ["one hundred and twenty-nine points", "en", 129],
    ["with negative one hundred", "en", -100],
    ["com menos cento e vinte e nove", "pt-BR", -129],
  ] as const)("parses natural number phrase %s in %s", (spoken, locale, expected) => {
    expect(parseLocalizedNumberCandidates(spoken, locale)[0]?.value).toBe(expected);
  });

  it("finds more than one score without merging their values", () => {
    expect(parseLocalizedNumberCandidates("one hundred and twenty-nine points and seven points", "en").map((candidate) => candidate.value)).toEqual([129, 7]);
  });
  it("normalizes case, punctuation, and accents", () => {
    expect(normalizeSpeech("  MÁRIO, Seven! ")).toBe("mario seven");
  });
});
