import { Icon20PlaceOutline } from "@vkontakte/icons";
import { bellFor, bellParts } from "../utils/bells";
import "./CardLesson.css";

export type SubgroupCard = {
  label: string; // "1 подгруппа"
  subject: string;
  teacher: string;
  room: string;
};

export function CardLesson({
  day,
  number,
  subject,
  teacher,
  room,
  subgroups,
}: {
  day: string;
  number: number;
  // целый урок
  subject?: string;
  teacher?: string;
  room?: string;
  // или список подгрупп в одной карточке
  subgroups?: SubgroupCard[];
}) {
  const bell = bellParts(bellFor(day, number));

  const renderRoom = (r: string) =>
    r && r !== "-" && r.trim() !== "" ? (
      <span className="lesson-card__room">
        <Icon20PlaceOutline width={18} height={18} />
        {r}
      </span>
    ) : null;

  return (
    <div className="lesson-card">
      <div className="lesson-card__body">
        <div className="lesson-card__top">
          <span>{bell ? `${bell.start} — ${bell.end}` : `Урок ${number}`}</span>
          {bell && <span>{bell.minutes} мин</span>}
        </div>

        {subgroups ? (
          <div className="lesson-card__groups">
            {subgroups.map((g, i) => (
              <div className="lesson-card__group" key={g.label + i}>
                <div className="lesson-card__subject">
                  {g.subject}
                  <span className="lesson-card__badge">{g.label}</span>
                </div>
                {g.teacher && g.teacher !== "-" && (
                  <div className="lesson-card__teacher">{g.teacher}</div>
                )}
                {renderRoom(g.room)}
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="lesson-card__subject">{subject}</div>
            {teacher && teacher !== "-" && (
              <div className="lesson-card__teacher">{teacher}</div>
            )}
            {renderRoom(room ?? "")}
          </>
        )}
      </div>
    </div>
  );
}
