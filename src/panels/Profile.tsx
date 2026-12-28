import { useState, type InputEventHandler } from "react";
import {
  Box,
  Button,
  Div,
  Group,
  Panel,
  PanelHeader,
  PullToRefresh,
  Spacing,
} from "@vkontakte/vkui";
import { useAuth } from "../utils/auth";
import { AdminUsers } from "../components/AdminUsers";
import { AddUser } from "../components/AddUser";
import { Header } from "../components/Header";

export function Profile({ id }: { id: string }) {
  const { logout, user } = useAuth();
  const [usersVersion, setUsersVersion] = useState(0);

  return (
    <Panel id={id}>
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
          </>
        )}

        {/* отступ именно здесь, вне Group — даёт зазор до таббара */}
        <Spacing size="4xl" />
      </PullToRefresh>
    </Panel>
  );
}
