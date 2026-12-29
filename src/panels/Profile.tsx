import { useState } from "react";
import {
  Box,
  Button,
  Div,
  Group,
  Panel,
  PullToRefresh,
  Spacing,
} from "@vkontakte/vkui";
import { useAuth } from "../utils/auth";
import { AdminUsers } from "../components/AdminUsers";
import { AddUser } from "../components/AddUser";
import { Header } from "../components/Header";
import { ManualChanges } from "../components/ChangesManual";
import { TABBAR_SPACING } from "./News";

export function Profile({ id }: { id: string }) {
  const { logout, user } = useAuth();
  const [usersVersion, setUsersVersion] = useState(0);
  const [changesVersion] = useState(0);

  return (
    <Panel
      id={id}
      style={{ background: "var(--vkui--color_background_content)" }}
    >
      <Header title="Профиль" />
      <PullToRefresh onRefresh={() => setUsersVersion((v) => v + 1)}>
        <Group>
          <Box>
            {user?.username} · Роль: {user?.role}
          </Box>
          <Div>
            <Button
              size="l"
              stretched
              appearance="negative"
              onClick={() => logout()}
            >
              Выход
            </Button>
          </Div>
        </Group>

        {user?.role === "admin" && (
          <>
            {/* key заставляет AdminUsers перемонтироваться и перезагрузить список */}
            <AdminUsers key={usersVersion} />
            <Spacing size="xl" />
            <AddUser onCreated={() => setUsersVersion((v) => v + 1)} />
            <ManualChanges key={changesVersion} />
          </>
        )}

        {/* отступ именно здесь, вне Group — даёт зазор до таббара */}
        <Div style={{ paddingBottom: TABBAR_SPACING }} />
      </PullToRefresh>
    </Panel>
  );
}
