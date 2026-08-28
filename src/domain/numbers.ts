import type { Locale } from "../i18n";

const PORTUGUESE_UNITS: Record<string, number> = {
  zero: 0, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5,
  seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12,
  treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16,
  dezassete: 17, dezessete: 17, dezoito: 18, dezenove: 19,
};

const ENGLISH_UNITS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
};

const PORTUGUESE_TENS: Record<string, number> = {
  vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50,
  sessenta: 60, setenta: 70, oitenta: 80, noventa: 90,
};

const ENGLISH_TENS: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};

const PORTUGUESE_HUNDREDS: Record<string, number> = {
  cem: 100, cento: 100, duzentos: 200, duzentas: 200, trezentos: 300, trezentas: 300,
  quatrocentos: 400, quatrocentas: 400, quinhentos: 500, quinhentas: 500,
  seiscentos: 600, seiscentas: 600, setecentos: 700, setecentas: 700,
  oitocentos: 800, oitocentas: 800, novecentos: 900, novecentas: 900,
};

const PT_IGNORE_TOKENS = new Set(["com", "e", "eh", "de", "para", "fica", "foi", "ponto", "pontos"]);
const PT_NEGATIVE_TOKENS = ["menos", "negativo"];

const EN_IGNORE_TOKENS = new Set(["with", "and", "is", "at", "to", "point", "points"]);
const EN_NEGATIVE_TOKENS = ["minus", "negative"];

export function normalizeSpeech(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("en")
    .replace(/[^a-z0-9+\-\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function digitNumber(normalized: string, negativeWords: string[]): number | null {
  const digitMatch = normalized.match(/(?:^|\s)(-?\d+)(?:\s|$)/);
  const groupedDigitMatch = normalized.match(/(?:^|\s)(-?\d{1,3}(?:\s\d{3})+)(?:\s|$)/);
  const matchedDigits = groupedDigitMatch ?? digitMatch;
  if (!matchedDigits) return null;
  const digitText = matchedDigits[1].replace(/\s/g, "");
  const parsed = Number(digitText);
  if (!Number.isSafeInteger(parsed)) return null;

  const matchIndex = matchedDigits.index ?? normalized.indexOf(matchedDigits[1]);
  const beforeDigit = normalized.slice(0, matchIndex).trim();
  const tokensBefore = beforeDigit.split(" ").filter(Boolean);
  const hasNegative = tokensBefore.some((token) => negativeWords.includes(token)) || digitText.startsWith("-");
  return hasNegative ? -Math.abs(parsed) : parsed;
}

export function parsePortugueseNumber(value: string): number | null {
  const normalized = normalizeSpeech(value);
  const digit = digitNumber(normalized, PT_NEGATIVE_TOKENS);
  if (digit !== null) return digit;

  const tokens = normalized.split(" ").filter((token) => !PT_IGNORE_TOKENS.has(token));
  const negative = tokens.some((token) => PT_NEGATIVE_TOKENS.includes(token));
  const numberTokens = tokens.filter((token) => !PT_NEGATIVE_TOKENS.includes(token));
  let total = 0;
  let group = 0;
  let found = false;

  for (const token of numberTokens) {
    if (token in PORTUGUESE_UNITS) {
      group += PORTUGUESE_UNITS[token];
      found = true;
    } else if (token in PORTUGUESE_TENS) {
      group += PORTUGUESE_TENS[token];
      found = true;
    } else if (token in PORTUGUESE_HUNDREDS) {
      group += PORTUGUESE_HUNDREDS[token];
      found = true;
    } else if (token === "mil") {
      total += (group || 1) * 1000;
      group = 0;
      found = true;
    } else if (found) {
      break;
    }
  }

  if (!found) return null;
  const result = total + group;
  return negative ? -result : result;
}

export function parseEnglishNumber(value: string): number | null {
  const normalized = normalizeSpeech(value);
  const digit = digitNumber(normalized, EN_NEGATIVE_TOKENS);
  if (digit !== null) return digit;

  const tokens = normalized.split(" ").filter((token) => !EN_IGNORE_TOKENS.has(token));
  const negative = tokens.some((token) => EN_NEGATIVE_TOKENS.includes(token));
  const numberTokens = tokens.filter((token) => !EN_NEGATIVE_TOKENS.includes(token));
  let total = 0;
  let group = 0;
  let found = false;

  for (const token of numberTokens) {
    if (token in ENGLISH_UNITS) {
      group += ENGLISH_UNITS[token];
      found = true;
    } else if (token in ENGLISH_TENS) {
      group += ENGLISH_TENS[token];
      found = true;
    } else if (token === "hundred") {
      group = (group || 1) * 100;
      found = true;
    } else if (token === "thousand") {
      total += (group || 1) * 1000;
      group = 0;
      found = true;
    } else if (found) {
      break;
    }
  }

  if (!found) return null;
  const result = total + group;
  return negative ? -result : result;
}

export function parseLocalizedNumber(value: string, locale: Locale): number | null {
  return locale === "pt-BR" ? parsePortugueseNumber(value) : parseEnglishNumber(value);
}
