import { Icon20PlaceOutline } from "@vkontakte/icons";
import { bellFor, bellParts } from "../utils/bells";
import "./CardLesson.css";

export type SubgroupCard = {
  label: string;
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
  changed,
  oldLine,
  oldRoom,
  manual,
  note,
}: {
  day: string;
  number: number;
  subject?: string;
  teacher?: string;
  room?: string;
  subgroups?: SubgroupCard[];
  changed?: boolean;
  oldLine?: string;
  oldRoom?: string;
  manual?: boolean;
  note?: string;
}) {
  const bell = bellParts(bellFor(day, number));

  const renderRoom = (r: string) =>
    r && r !== "-" && r.trim() !== "" ? (
      <span className="lesson-card__room">
        <Icon20PlaceOutline width={18} height={18} />
        {r}
      </span>
    ) : null;

  const renderSubject = () => {
    if (!changed || !oldLine) return subject;

    return (
      <span className="lesson-card__subject-changed">
        <span className="lesson-card__old-text">{oldLine}</span>
        <span className="lesson-card__arrow">→</span>
        <span className="lesson-card__new-text">{subject}</span>
      </span>
    );
  };

  const renderRoomChanged = () => {
    if (!changed || !oldRoom || oldRoom === "-") return renderRoom(room ?? "");
    if (!room || room === "-") return renderRoom(room ?? "");

    return (
      <span className="lesson-card__room-changed">
        <Icon20PlaceOutline width={18} height={18} />
        <span className="lesson-card__old-text">{oldRoom}</span>
        <span className="lesson-card__arrow">→</span>
        <span className="lesson-card__new-text">{room}</span>
      </span>
    );
  };

  return (
    <div className={"lesson-card" + (changed ? " lesson-card--changed" : "")}>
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
            <div className="lesson-card__subject">{renderSubject()}</div>
            {teacher && teacher !== "-" && (
              <div className="lesson-card__teacher">{teacher}</div>
            )}
            {/* ← вот сюда вставляем note */}
            {manual && note && <div className="lesson-card__note">{note}</div>}
            {renderRoomChanged()}
          </>
        )}
      </div>
    </div>
  );
}
