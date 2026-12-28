import { Gallery } from "@vkontakte/vkui";
import { useState } from "react";
import { API_URL } from "../utils/auth";
import "./NewsImages.css";

const imgUrl = (src: string) =>
  src.startsWith("http") ? src : `${API_URL}${src}`;

export function NewsImages({ images }: { images: string[] }) {
  const [broken, setBroken] = useState<Record<string, boolean>>({});

  const ok = images.filter((src) => !broken[src]);

  if (ok.length === 0) return null;

  // Одиночное изображение
  if (ok.length === 1) {
    return (
      <div className="news-image-wrapper">
        <img
          className="news-card__image"
          src={imgUrl(ok[0])}
          alt=""
          onError={() => setBroken({ ...broken, [ok[0]]: true })}
        />
      </div>
    );
  }

  // Галерея
  return (
    <div className="news-image-wrapper">
      <Gallery
        slideWidth="100%"
        align="center"
        bullets="dark"
        showArrows="always"
      >
        {ok.map((src) => (
          <img
            key={src}
            className="news-card__image"
            src={imgUrl(src)}
            alt=""
          />
        ))}
      </Gallery>
    </div>
  );
}
