import { useI18n } from "../i18n";
import type { RankingOrder } from "../types";

export function RankingOrderSelect({ value, onChange }: { value: RankingOrder; onChange: (order: RankingOrder) => void }) {
  const { messages } = useI18n();
  return (
    <label className="ranking-order-select">
      <span>{messages.game.rankingOrder}</span>
      <select aria-label={messages.game.rankingOrder} value={value} onChange={(event) => onChange(event.target.value as RankingOrder)}>
        <option value="high-first">{messages.game.highestScoreWins}</option>
        <option value="low-first">{messages.game.lowestScoreWins}</option>
      </select>
    </label>
  );
}

export default RankingOrderSelect;
