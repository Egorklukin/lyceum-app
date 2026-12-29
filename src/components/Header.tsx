import { PanelHeader, ContentBadge } from "@vkontakte/vkui";
import { CustomSwitch } from "./CustomSwitch";
import { useWinter } from "../WinterContext";
import type { ChangeEvent } from "react";
import { useOffline } from "../OfflineContext";

export function Header({ title }: { title: string }) {
  const { isWinter, setIsWinter } = useWinter();
  const { isOffline } = useOffline();

  return (
    <PanelHeader
      after={
        <CustomSwitch
          checked={isWinter}
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            setIsWinter(e.target.checked)
          }
        />
      }
    >
      {title}
      {isOffline && <ContentBadge>Автономная работа</ContentBadge>}
    </PanelHeader>
  );
}
