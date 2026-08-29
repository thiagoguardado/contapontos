import { describe, expect, it } from "vitest";
import type { Player } from "../types";
import { parseGameVoiceCommand, parsePlayerNames } from "./voiceParser";

const players: Player[] = [
  { id: "thiago", name: "Thiago" },
  { id: "mario", name: "Mário" },
  { id: "paula", name: "Paula" },
  { id: "tomas", name: "Tomás" },
];

describe("parseGameVoiceCommand", () => {
  it("builds an English round and fills omitted players with zero", () => {
    const command = parseGameVoiceCommand("Thiago zero, Mário seven and Tomás nineteen", players, "en");
    expect(command).toMatchObject({ type: "draft-round", scores: { thiago: 0, mario: 7, paula: 0, tomas: 19 } });
    if (command.type === "draft-round") expect(command.omitted.map((player) => player.name)).toEqual(["Paula"]);
  });

  it("builds a Portuguese round and fills omitted players with zero", () => {
    const command = parseGameVoiceCommand("Thiago zero, Mário sete e Tomás dezenove", players, "pt-BR");
    expect(command).toMatchObject({ type: "draft-round", scores: { thiago: 0, mario: 7, paula: 0, tomas: 19 } });
  });

  it("associates an accented Portuguese player with a digit score", () => {
    expect(parseGameVoiceCommand("Mario 5", players, "pt-BR")).toMatchObject({
      type: "draft-round",
      scores: { mario: 5 },
    });
  });

  it("rejects a voice score above the per-round limit", () => {
    expect(parseGameVoiceCommand("Mario 1000000", players, "pt-BR")).toMatchObject({
      type: "unknown",
      hint: "Cada pontuação da rodada deve ficar entre -999.999 e 999.999.",
    });
  });

  it("handles negative scores with words and digits in Portuguese", () => {
    const command = parseGameVoiceCommand("Tiago com 10 Paula menos 5 e Mario sete", players, "pt-BR");
    expect(command).toMatchObject({
      type: "draft-round",
      scores: { thiago: 10, paula: -5, mario: 7, tomas: 0 },
    });
  });

  it("repairs clear speech spelling errors for known player names", () => {
    expect(parseGameVoiceCommand("Tiago zero, Marimo cinco", players, "pt-BR")).toMatchObject({
      type: "draft-round",
      scores: { thiago: 0, mario: 5 },
    });
  });

  it("does not guess an unrelated word as a player name", () => {
    const command = parseGameVoiceCommand("Tchau zero, Marimo cinco", players, "pt-BR");
    expect(command).toMatchObject({ type: "draft-round", scores: { thiago: 0, mario: 5 } });
    if (command.type === "draft-round") expect(command.omitted.map((player) => player.id)).toContain("thiago");
  });

  it("reports a partially understood dictation", () => {
    expect(parseGameVoiceCommand("Mário", players, "pt-BR")).toMatchObject({
      type: "unknown",
      hint: "Não entendi o valor de Mário.",
    });
    expect(parseGameVoiceCommand("Mário cinco e Mário seis", players, "pt-BR")).toMatchObject({
      type: "unknown",
      hint: "Um jogador foi mencionado mais de uma vez.",
    });
  });

  it("ignores non-dictation speech instead of mistaking it for commands", () => {
    expect(parseGameVoiceCommand("ranking", players, "en").type).toBe("unknown");
    expect(parseGameVoiceCommand("finish game", players, "en").type).toBe("unknown");
    expect(parseGameVoiceCommand("confirm", players, "en").type).toBe("unknown");
  });
});


describe("natural score phrases", () => {
  const naturalPlayers: Player[] = [
    { id: "fulano", name: "Fulano" },
    { id: "ana", name: "Ana" },
  ];

  it.each([
    ["Fulano ganhou 129 pontos", "pt-BR"],
    ["Fulano fez cento e vinte e nove pontos", "pt-BR"],
    ["Fulano marcou 129", "pt-BR"],
    ["129 pontos para Fulano", "pt-BR"],
    ["Fulano scored 129 points", "en"],
    ["Fulano got one hundred twenty-nine points", "en"],
    ["Fulano earned 129 points", "en"],
    ["129 points for Fulano", "en"],
    ["Give Fulano 129 points", "en"],
  ] as const)("maps %s in %s to the named player", (transcript, locale) => {
    expect(parseGameVoiceCommand(transcript, naturalPlayers, locale)).toMatchObject({
      type: "draft-round",
      scores: { fulano: 129, ana: 0 },
    });
  });

  it("maps multiple players when each clause uses a different word order", () => {
    expect(parseGameVoiceCommand("Fulano ganhou 129 pontos e Ana fez 7 pontos", naturalPlayers, "pt-BR")).toMatchObject({
      type: "draft-round",
      scores: { fulano: 129, ana: 7 },
    });
    expect(parseGameVoiceCommand("129 points for Fulano and Ana scored 7 points", naturalPlayers, "en")).toMatchObject({
      type: "draft-round",
      scores: { fulano: 129, ana: 7 },
    });
  });
});
describe("voice player setup", () => {
  it("splits English names with or without commas", () => {
    expect(parsePlayerNames("Thiago Mário Paula and Tomás", "en")).toEqual(["Thiago", "Mário", "Paula", "Tomás"]);
    expect(parsePlayerNames("Thiago, Mário, Paula and Tomás", "en")).toEqual(["Thiago", "Mário", "Paula", "Tomás"]);
  });

  it("splits Portuguese names with or without commas", () => {
    expect(parsePlayerNames("Thiago Mário Paula e Tomás", "pt-BR")).toEqual(["Thiago", "Mário", "Paula", "Tomás"]);
    expect(parsePlayerNames("Thiago, Mário, Paula e Tomás", "pt-BR")).toEqual(["Thiago", "Mário", "Paula", "Tomás"]);
  });
});
