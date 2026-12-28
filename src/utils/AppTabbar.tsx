import { Tabbar, TabbarItem } from "@vkontakte/vkui";
import {
  Icon28CalendarOutline,
  Icon28Newsfeed,
  Icon28UserOutline,
} from "@vkontakte/icons";
import { useLocation, useNavigate } from "react-router";

const ROUTES = {
  HOME: "/schedule",
  PHASES: "/news",
  PROFILE: "/profile",
} as const;

export const AppTabBar = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <Tabbar>
      <TabbarItem
        selected={pathname === ROUTES.HOME}
        onClick={() => navigate(ROUTES.HOME)}
        label="Расписание"
      >
        <Icon28CalendarOutline />
      </TabbarItem>
      <TabbarItem
        selected={pathname === ROUTES.PHASES}
        onClick={() => navigate(ROUTES.PHASES)}
        label="Новости"
      >
        <Icon28Newsfeed />
      </TabbarItem>
      <TabbarItem
        selected={pathname === ROUTES.PROFILE}
        onClick={() => navigate(ROUTES.PROFILE)}
        label="Профиль"
      >
        <Icon28UserOutline />
      </TabbarItem>
    </Tabbar>
  );
};
