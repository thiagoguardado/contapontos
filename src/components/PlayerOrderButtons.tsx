import { useI18n } from "../i18n";
import { Icon } from "./Icon";

export function PlayerOrderButtons({ index, count, name, onMove }: {
  index: number;
  count: number;
  name: string;
  onMove: (from: number, to: number) => void;
}) {
  const { messages } = useI18n();
  return (
    <div className="row-actions">
      <button className="icon-button" type="button" aria-label={`${messages.common.moveUp}: ${name}`} disabled={index === 0} onClick={() => onMove(index, index - 1)}><Icon name="up" /></button>
      <button className="icon-button" type="button" aria-label={`${messages.common.moveDown}: ${name}`} disabled={index === count - 1} onClick={() => onMove(index, index + 1)}><Icon name="down" /></button>
    </div>
  );
}
