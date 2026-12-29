import { Button, ButtonGroup, Placeholder } from "@vkontakte/vkui";
import { Icon56WifiOutline } from "@vkontakte/icons";
import { useOffline } from "./OfflineContext";

export function OfflineOverlay() {
  const { isOffline, checkConnection } = useOffline();

  if (!isOffline) return null;

  const handleRetry = () => {
    checkConnection();
  };

  const handleReport = () => {
    // Можно открыть mailto или показать alert
    window.open(
      "mailto:support@lyceum.ru?subject=Ошибка подключения",
      "_blank",
    );
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 10000,
        background: "var(--vkui--color_background_content)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <Placeholder.Container>
        <Placeholder.Icon>
          <Icon56WifiOutline />
        </Placeholder.Icon>
        <Placeholder.Title>Нет соединения с сервером</Placeholder.Title>
        <Placeholder.Description>
          Вы можете загрузить расписание для автономной работы,
          <br />
          когда соединение восстановится
        </Placeholder.Description>
        <Placeholder.Actions>
          <ButtonGroup mode="vertical" align="center">
            <Button size="m" onClick={handleRetry}>
              Повторить попытку
            </Button>
            <Button size="m" mode="tertiary" onClick={handleReport}>
              Сообщить об ошибке
            </Button>
          </ButtonGroup>
        </Placeholder.Actions>
      </Placeholder.Container>
    </div>
  );
}
