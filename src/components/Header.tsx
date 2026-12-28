import { PanelHeader } from "@vkontakte/vkui";
import { CustomSwitch } from "./CustomSwitch";
import { useWinter } from "../WinterContext";
import type { ChangeEvent } from "react";

export function Header({ title }: { title: string }) {
  const { isWinter, setIsWinter } = useWinter();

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
    </PanelHeader>
  );
}
