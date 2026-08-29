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

const PT_NEGATIVE_TOKENS = ["menos", "negativo"];
const EN_NEGATIVE_TOKENS = ["minus", "negative"];

export type LocalizedNumberCandidate = {
  value: number;
  start: number;
  end: number;
};

export function normalizeSpeech(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("en")
    .replace(/[^a-z0-9+\-\s]/g, " ")
    .replace(/([a-z])-([a-z])/gi, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();
}

type NumberToken = { token: string; start: number; end: number };

function speechTokens(normalized: string): NumberToken[] {
  return [...normalized.matchAll(/\S+/g)].map((match) => ({
    token: match[0],
    start: match.index ?? 0,
    end: (match.index ?? 0) + match[0].length,
  }));
}

function isDigitToken(token: string): boolean {
  return /^-?\d+$/.test(token);
}

function parseNumberAt(tokens: NumberToken[], start: number, locale: Locale): { value: number; end: number } | null {
  const units = locale === "pt-BR" ? PORTUGUESE_UNITS : ENGLISH_UNITS;
  const tens = locale === "pt-BR" ? PORTUGUESE_TENS : ENGLISH_TENS;
  const hundreds = locale === "pt-BR" ? PORTUGUESE_HUNDREDS : undefined;
  const negativeWords = locale === "pt-BR" ? PT_NEGATIVE_TOKENS : EN_NEGATIVE_TOKENS;
  const connector = locale === "pt-BR" ? "e" : "and";
  const thousand = locale === "pt-BR" ? "mil" : "thousand";
  const hundred = locale === "pt-BR" ? undefined : "hundred";

  let index = start;
  let negative = false;
  if (negativeWords.includes(tokens[index]?.token ?? "")) {
    negative = true;
    index += 1;
  }

  const first = tokens[index]?.token;
  if (!first) return null;
  if (isDigitToken(first)) {
    let digitText = first;
    let end = index + 1;
    while (end < tokens.length && /^\d{3}$/.test(tokens[end].token)) {
      digitText += tokens[end].token;
      end += 1;
    }
    const parsed = Number(digitText.replace(/^-/, ""));
    if (!Number.isSafeInteger(parsed)) return null;
    return { value: negative || first.startsWith("-") ? -Math.abs(parsed) : parsed, end };
  }

  let total = 0;
  let group = 0;
  let found = false;
  while (index < tokens.length) {
    const token = tokens[index].token;
    if (token === connector && found) {
      index += 1;
      continue;
    }
    if (token in units) {
      group += units[token];
      found = true;
    } else if (token in tens) {
      group += tens[token];
      found = true;
    } else if (hundreds && token in hundreds) {
      group += hundreds[token];
      found = true;
    } else if (hundred && token === hundred) {
      group = (group || 1) * 100;
      found = true;
    } else if (token === thousand) {
      total += (group || 1) * 1000;
      group = 0;
      found = true;
    } else {
      break;
    }
    index += 1;
  }

  if (!found) return null;
  const result = total + group;
  return { value: negative ? -result : result, end: index };
}

function numberStart(token: string, locale: Locale): boolean {
  if (isDigitToken(token)) return true;
  if (locale === "pt-BR") return token in PORTUGUESE_UNITS || token in PORTUGUESE_TENS || token in PORTUGUESE_HUNDREDS || token === "mil" || PT_NEGATIVE_TOKENS.includes(token);
  return token in ENGLISH_UNITS || token in ENGLISH_TENS || token === "hundred" || token === "thousand" || EN_NEGATIVE_TOKENS.includes(token);
}

export function parseLocalizedNumberCandidates(value: string, locale: Locale): LocalizedNumberCandidate[] {
  const normalized = normalizeSpeech(value);
  const tokens = speechTokens(normalized);
  const candidates: LocalizedNumberCandidate[] = [];
  let index = 0;

  while (index < tokens.length) {
    if (!numberStart(tokens[index].token, locale)) {
      index += 1;
      continue;
    }
    const parsed = parseNumberAt(tokens, index, locale);
    if (!parsed) {
      index += 1;
      continue;
    }
    candidates.push({ value: parsed.value, start: tokens[index].start, end: tokens[parsed.end - 1].end });
    index = parsed.end;
  }

  return candidates;
}

export function parsePortugueseNumber(value: string): number | null {
  return parseLocalizedNumberCandidates(value, "pt-BR")[0]?.value ?? null;
}

export function parseEnglishNumber(value: string): number | null {
  return parseLocalizedNumberCandidates(value, "en")[0]?.value ?? null;
}

export function parseLocalizedNumber(value: string, locale: Locale): number | null {
  return locale === "pt-BR" ? parsePortugueseNumber(value) : parseEnglishNumber(value);
}
