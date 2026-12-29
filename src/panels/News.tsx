import { useCallback, useState, useMemo } from "react";
import {
  Panel,
  Div,
  Spinner,
  Placeholder,
  Button,
  Group,
  FormItem,
  Header,
  Input,
  Textarea,
  ChipsInput,
  PullToRefresh,
  Footnote,
  File as FileUI,
  Search,
} from "@vkontakte/vkui";
import {
  Icon24Add,
  Icon56NewsfeedOutline,
  Icon24PictureOutline,
  Icon24Cancel,
} from "@vkontakte/icons";
import { authFetch, useAuth } from "../utils/auth";
import { useLoad } from "../hooks/useLoad";
import "../styles/news.css";
import { Markdown } from "../components/Markdown";
import { NewsImages } from "../components/NewsImages";
import type { NewsItem } from "../types";
import { Header as PanelHead } from "../components/Header";

type ChipOption = { value: string; label: string };
export const TABBAR_SPACING =
  "calc(var(--vkui--size_tabbar_height, 56px) + var(--vkui--safe_area_inset_bottom, 0px) + 16px)";
const fromOptions = (opts: ChipOption[]): string[] =>
  opts.map((o) => String(o.value ?? o));

function NewsCard({
  item,
  onTagSelect,
}: {
  item: NewsItem;
  onTagSelect?: (tag: string) => void;
}) {
  const date = new Date(item.created_at * 1000).toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="news-card">
      <NewsImages images={item.images ?? []} />
      <div className="news-card__body">
        {item.title && <div className="news-card__title">{item.title}</div>}
        <div className="news-card__date">{date}</div>
        <Markdown text={item.text} />
        {item.tags.length > 0 && (
          <div className="news-card__tags">
            {item.tags.map((t) => (
              <span
                className="news-card__tag"
                key={t}
                onClick={() => onTagSelect?.(t)}
                role="button"
              >
                #{t}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function NewsForm({ onAdded }: { onAdded: () => void }) {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [tags, setTags] = useState<ChipOption[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);

  const submit = async () => {
    if (!text.trim()) return;
    setSending(true);
    try {
      const fd = new FormData();
      fd.append("title", title);
      fd.append("text", text);
      fd.append("tags", JSON.stringify(fromOptions(tags)));
      files.forEach((f) => fd.append("files", f));

      const res = await authFetch("/news/add", { method: "POST", body: fd });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail ?? "Не удалось сохранить новость");
      }
      setTitle("");
      setText("");
      setTags([]);
      setFiles([]);
      onAdded();
    } finally {
      setSending(false);
    }
  };

  return (
    <Group header={<Header size="s">Новая новость</Header>}>
      <Div>
        <FormItem top="Заголовок">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </FormItem>
        <FormItem top="Изображения">
          <FileUI
            multiple
            before={<Icon24PictureOutline />}
            stretched
            size="l"
            mode="secondary"
            onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
          >
            Прикрепить фото
          </FileUI>
          {files.length > 0 && (
            <Footnote style={{ marginTop: 8 }}>
              Выбрано: {files.map((f) => f.name).join(", ")}
            </Footnote>
          )}
        </FormItem>
        <FormItem top="Текст (markdown)">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="# Заголовок\n\nТекст новости, **жирный**, списки и т. д."
          />
        </FormItem>
        <FormItem top="Теги">
          <ChipsInput
            value={tags}
            onChange={(value) => setTags(value)}
            placeholder="Введите тег и нажмите Enter"
          />
        </FormItem>

        <Button
          size="l"
          stretched
          before={<Icon24Add />}
          loading={sending}
          disabled={!text.trim()}
          onClick={submit}
        >
          Опубликовать
        </Button>
      </Div>
    </Group>
  );
}

export function News({ id }: { id: string }) {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [query, setQuery] = useState("");

  const makeLoader = useCallback(async () => {
    const res = await authFetch("/news");
    if (!res.ok) throw new Error("Не удалось загрузить новости");
    return res.json() as Promise<NewsItem[]>;
  }, []);
  const { data, loading, refreshing, error, load } = useLoad(makeLoader);

  // Собираем все уникальные теги из новостей для быстрых фильтров
  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    data?.forEach((item) => item.tags.forEach((t) => tagSet.add(t)));
    return Array.from(tagSet).sort();
  }, [data]);

  const q = query.trim().toLowerCase();

  const filtered = useMemo(
    () =>
      data?.filter((item) => {
        if (!q) return true;
        const inTitle = (item.title ?? "").toLowerCase().includes(q);
        const inText = (item.text ?? "").toLowerCase().includes(q);
        const inTags = item.tags.some((t) => t.toLowerCase().includes(q));
        return inTitle || inText || inTags;
      }) ?? [],
    [data, q],
  );

  // Клик по тегу в карточке или в быстрых фильтрах — подставляет в поиск
  const handleTagSelect = (tag: string) => {
    setQuery(tag);
  };

  const clearQuery = () => setQuery("");

  return (
    <Panel id={id}>
      <PanelHead title="Новости" />
      <PullToRefresh isFetching={refreshing} onRefresh={() => load(true)}>
        {isAdmin && <NewsForm onAdded={() => load(true)} />}

        {/* Обычный Search — привычный паттерн */}
        <Search
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск по названию, тексту или тегу"
          after={
            query && (
              <Button
                mode="tertiary"
                size="s"
                onClick={clearQuery}
                before={<Icon24Cancel />}
              >
                Сбросить
              </Button>
            )
          }
        />

        {/* Быстрые фильтры по популярным тегам */}
        {allTags.length > 0 && !q && (
          <Group>
            <Div className="news-tags-filter">
              {allTags.slice(0, 8).map((tag) => (
                <span
                  key={tag}
                  className="news-tag-chip"
                  onClick={() => handleTagSelect(tag)}
                  role="button"
                >
                  #{tag}
                </span>
              ))}
            </Div>
          </Group>
        )}

        {loading && (
          <Div>
            <Spinner size="l" />
          </Div>
        )}
        {error && <Div>{error}</Div>}

        {!loading &&
          !error &&
          (filtered.length ? (
            <Group
              header={
                <Header size="s">
                  {q ? `Найдено: ${filtered.length}` : "Лента"}
                </Header>
              }
            >
              {filtered.map((item) => (
                <NewsCard
                  key={item.id}
                  item={item}
                  onTagSelect={handleTagSelect}
                />
              ))}
            </Group>
          ) : (
            <Placeholder
              icon={<Icon56NewsfeedOutline width={56} height={56} />}
              title={q ? "Ничего не найдено" : "Новостей пока нет"}
            >
              {q
                ? `Нет новостей по запросу «${query.trim()}»`
                : "Здесь появятся новости школы"}
            </Placeholder>
          ))}

        <Div style={{ paddingBottom: TABBAR_SPACING }} />
      </PullToRefresh>
    </Panel>
  );
}
