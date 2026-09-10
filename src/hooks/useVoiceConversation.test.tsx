import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { finishListening, listenOnce } from "../speech";
import type { Game } from "../types";
import { useVoiceConversation } from "./useVoiceConversation";

vi.mock("../speech", () => ({
  finishListening: vi.fn(),
  getSpeechErrorCode: (error: unknown) => error instanceof Error ? error.message : "speech-error",
  listenOnce: vi.fn(),
  stopAudio: vi.fn(),
  supportsRecognition: vi.fn(() => true),
  useMicrophoneHealth: vi.fn(() => ({ phase: "ready", rms: 0, peak: 0, framesReceived: 1, samplesReceived: 128, lastFrameAt: 1, trackState: "live", trackMuted: false, contextState: "running" })),
}));

const game: Game = {
  id: "game",
  startedAt: "2026-08-09T12:00:00.000Z",
  status: "active",
  players: [{ id: "alex", name: "Alex" }, { id: "sam", name: "Sam" }],
  rounds: [],
};

function setup(overrides: Partial<Parameters<typeof useVoiceConversation>[0]> = {}) {
  const onAddRound = vi.fn();
  const hook = renderHook(() => useVoiceConversation({
    game: overrides.game ?? game,
    locale: overrides.locale ?? "en",
    onAddRound,
  }));
  return { ...hook, onAddRound };
}

describe("useVoiceConversation", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.restoreAllMocks());

  it("drafts from one tap and confirms with the button", async () => {
    vi.mocked(listenOnce).mockResolvedValueOnce("Alex zero and Sam seven");
    const { result, onAddRound } = setup();

    act(() => result.current.toggle());
    await waitFor(() => expect(result.current.draftScores).toEqual({ alex: 0, sam: 7 }));
    expect(onAddRound).not.toHaveBeenCalled();

    act(() => result.current.confirmDraft());
    await waitFor(() => expect(onAddRound).toHaveBeenCalledWith({ alex: 0, sam: 7 }, "voice"));
    expect(result.current.draftScores).toBeUndefined();
  });

  it("merges partial dictations across several taps", async () => {
    vi.mocked(listenOnce)
      .mockResolvedValueOnce("Alex three")
      .mockResolvedValueOnce("Sam five");
    const { result, onAddRound } = setup();

    act(() => result.current.toggle());
    await waitFor(() => expect(result.current.draftScores).toEqual({ alex: 3, sam: 0 }));
    act(() => result.current.toggle());
    await waitFor(() => expect(result.current.draftScores).toEqual({ alex: 3, sam: 5 }));

    act(() => result.current.confirmDraft());
    await waitFor(() => expect(onAddRound).toHaveBeenCalledWith({ alex: 3, sam: 5 }, "voice"));
  });

  it("hides the draft on cancel and clears it only after confirmation", async () => {
    vi.mocked(listenOnce).mockResolvedValueOnce("Alex three and Sam five");
    const { result, onAddRound } = setup();

    act(() => result.current.toggle());
    await waitFor(() => expect(result.current.draftScores).toEqual({ alex: 3, sam: 5 }));
    act(() => result.current.cancelDraft());
    expect(result.current.draftScores).toEqual({ alex: 3, sam: 5 });
    expect(result.current.draftEditorOpen).toBe(false);

    act(() => result.current.openManualDraft());
    expect(result.current.draftScores).toEqual({ alex: 3, sam: 5 });
    expect(result.current.draftEditorOpen).toBe(true);

    act(() => result.current.confirmDraft());
    await waitFor(() => expect(onAddRound).toHaveBeenCalledWith({ alex: 3, sam: 5 }, "voice"));
    expect(result.current.draftScores).toBeUndefined();
  });

  it("adjusts the draft manually with steppers and text input", async () => {
    vi.mocked(listenOnce).mockResolvedValueOnce("Alex three and Sam five");
    const { result, onAddRound } = setup();

    act(() => result.current.toggle());
    await waitFor(() => expect(result.current.draftScores).toEqual({ alex: 3, sam: 5 }));
    act(() => result.current.nudgeDraftScore("alex", 2));
    expect(result.current.draftScores).toEqual({ alex: 5, sam: 5 });
    act(() => result.current.updateDraftScore("sam", "-1"));
    expect(result.current.draftScores).toEqual({ alex: 5, sam: -1 });
    act(() => result.current.confirmDraft());
    await waitFor(() => expect(onAddRound).toHaveBeenCalledWith({ alex: 5, sam: -1 }, "voice"));
  });

  it("uses one recognition turn per tap", async () => {
    vi.mocked(listenOnce)
      .mockResolvedValueOnce("Alex three and Sam five")
      .mockResolvedValueOnce("Sam two");
    const { result, onAddRound } = setup();

    act(() => result.current.toggle());
    await waitFor(() => expect(result.current.draftScores).toEqual({ alex: 3, sam: 5 }));
    expect(vi.mocked(listenOnce)).toHaveBeenCalledTimes(1);

    act(() => result.current.toggle());
    await waitFor(() => expect(result.current.draftScores).toEqual({ alex: 3, sam: 2 }));
    expect(vi.mocked(listenOnce)).toHaveBeenCalledTimes(2);
    expect(onAddRound).not.toHaveBeenCalled();
  });

  it("starts a new capture when pressed again before the current one settles", async () => {
    let resolveFirst: (transcript: string) => void = () => {};
    let resolveSecond: (transcript: string) => void = () => {};
    vi.mocked(listenOnce)
      .mockImplementationOnce(() => new Promise((resolve) => { resolveFirst = resolve; }))
      .mockImplementationOnce(() => new Promise((resolve) => { resolveSecond = resolve; }));
    const { result } = setup();

    act(() => result.current.toggle());
    expect(listenOnce).toHaveBeenCalledTimes(1);

    act(() => result.current.toggle());
    expect(finishListening).toHaveBeenCalledTimes(1);
    expect(listenOnce).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveFirst("Alex three");
      await Promise.resolve();
    });
    await waitFor(() => expect(listenOnce).toHaveBeenCalledTimes(2));

    await act(async () => {
      resolveSecond("Sam five");
      await Promise.resolve();
    });
    await waitFor(() => expect(result.current.draftScores).toEqual({ alex: 3, sam: 5 }));
  });

  it("treats non-dictation speech as unknown without changing the draft", async () => {
    vi.mocked(listenOnce).mockResolvedValueOnce("ranking");
    const { result } = setup();

    act(() => result.current.toggle());
    await waitFor(() => expect(result.current.status.phase).toBe("idle"));
    expect(result.current.draftScores).toBeUndefined();
    expect(result.current.status.message).toContain("did not understand");
  });

  it("uses Portuguese dictation when Portuguese is selected", async () => {
    vi.mocked(listenOnce).mockResolvedValueOnce("Alex três e Sam cinco");
    const { result, onAddRound } = setup({ locale: "pt-BR" });

    act(() => result.current.toggle());
    await waitFor(() => expect(result.current.draftScores).toEqual({ alex: 3, sam: 5 }));
    act(() => result.current.confirmDraft());
    await waitFor(() => expect(onAddRound).toHaveBeenCalledWith({ alex: 3, sam: 5 }, "voice"));
  });
});
