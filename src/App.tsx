import { useEffect } from "react";
import { App as CapApp } from "@capacitor/app";
import { AppTabBar } from "./utils/AppTabbar";
import { News } from "./panels/News";
import { Schedule } from "./panels/Schedule";
import { Profile } from "./panels/Profile";
import { useNavigate, useLocation } from "react-router";
import { Epic, View } from "@vkontakte/vkui";

const storyFromPath = (path: string) => {
  if (path.startsWith("/news")) return "news";
  if (path.startsWith("/profile")) return "profile";
  return "schedule";
};

export default function App() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const activeStory = storyFromPath(pathname);

  useEffect(() => {
    let sub: any;
    CapApp.addListener("backButton", () => navigate(-1)).then((h) => (sub = h));
    return () => sub?.remove();
  }, [navigate]);

  return (
    <Epic activeStory={activeStory} tabbar={<AppTabBar />}>
      <View
        id="schedule"
        nav="schedule"
        activePanel={
          pathname.startsWith("/schedule/detail")
            ? "schedule-detail"
            : "schedule-root"
        }
      >
        <Schedule id="schedule-root" />
      </View>

      <View
        id="news"
        nav="news"
        activePanel={
          pathname.startsWith("/news/detail") ? "news-detail" : "news-root"
        }
      >
        <News id="news-root" />
      </View>

      <View id="profile" nav="profile" activePanel="profile-root">
        <Profile id="profile-root" />
      </View>
    </Epic>
  );
}
