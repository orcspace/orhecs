import { useState } from "react";
import { ImagePlus, Send, X } from "lucide-react";
import { address } from "./address";
import type { Agent } from "./model";
import type { useStudio } from "./useStudio";
type Props = ReturnType<typeof useStudio>;
export function Composer({
  studio,
  images,
  setImages,
}: {
  studio: Props;
  images: string[];
  setImages: (v: string[]) => void;
}) {
  const {
    data,
    roots,
    request,
    type,
    reply,
    id,
    post,
    pending,
    offline,
    select,
  } = studio;
  const [pair, setPair] = useState(false);
  const [chat, setChat] = useState(true);
  const [warning, warn] = useState("");
  const [reading, read] = useState(false);
  const { paths, prompt } = address(request);
  const selected = paths.length ? paths : roots;
  const recipients = data.agents.filter(
    (a) =>
      a.enabled &&
      selected.some((p) => p.toLowerCase() === a.cwd.toLowerCase()),
  );
  const match = request.match(/(?:^|\s)@([\p{L}\p{N}_-]*)$/u);
  function mention(a: Agent) {
    type(
      (match
        ? request.slice(0, -match[1].length - 1)
        : request + (request ? " " : "")) +
        "@" +
        a.name +
        " ",
    );
    if (!roots.includes(a.cwd)) select([...roots, a.cwd]);
    document.getElementById("message")?.focus();
  }
  async function attach(files: File[]) {
    warn("");
    if (reading || !files.length) return;
    if (
      images.length + files.length > 4 ||
      files.some(
        (f) => !["image/png", "image/jpeg", "image/webp"].includes(f.type),
      ) ||
      files.reduce((n, f) => n + f.size, 0) +
        images.reduce((n, s) => n + s.length * 0.75, 0) >
        8388608
    ) {
      warn("До 4 файлов PNG, JPEG или WebP, всего до 8 МБ");
      return;
    }
    read(true);
    try {
      const values = await Promise.all(
        files.map(
          (f) =>
            new Promise<string>((resolve, reject) => {
              const r = new FileReader();
              r.onload = () => resolve(String(r.result));
              r.onerror = reject;
              r.readAsDataURL(f);
            }),
        ),
      );
      setImages([...images, ...values]);
    } catch {
      warn("Не удалось прочитать файл");
    } finally {
      read(false);
    }
  }
  return (
    <>
      {id && (
        <button onClick={() => reply("")}>
          С контекстом предыдущего запроса ×
        </button>
      )}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (paths.length === 1 && !prompt && !images.length) {
            if (await post("add", { path: paths[0] })) type("");
            return;
          }
          if (
            await post("ask", {
              request: prompt || "Опиши изображение",
              paths,
              roots,
              id,
              images,
              chat,
              pair,
            })
          )
            setImages([]);
        }}
      >
        <div className="mode">
          <button
            type="button"
            aria-pressed={chat}
            onClick={() => setChat(true)}
          >
            Сообщение
          </button>
          <button
            type="button"
            aria-pressed={!chat}
            onClick={() => setChat(false)}
          >
            Задание
          </button>
        </div>
        {chat && (
          <label>
            <input
              type="checkbox"
              checked={pair}
              onChange={(e) => setPair(e.target.checked)}
            />
            Два агента в канале Root · без @упоминания
          </label>
        )}
        <textarea
          id="message"
          aria-label="Сообщение оркестратору"
          placeholder={
            "V:\\Agents Space\\v9\nИзучи структуру проекта и расскажи, как он устроен"
          }
          value={request}
          disabled={pending}
          onChange={(e) => type(e.target.value)}
          onPaste={(e) => {
            const files = Array.from(e.clipboardData.files);
            if (files.length) {
              e.preventDefault();
              void attach(files);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && e.ctrlKey)
              e.currentTarget.form?.requestSubmit();
          }}
        />
        {paths.map((p) => (
          <p key={p}>📁 {p}</p>
        ))}
        <div className="mentions">
          {(match && !paths.length
            ? data.agents.filter((a) => a.enabled)
            : recipients
          )
            .filter(
              (a) =>
                !match ||
                a.name.toLowerCase().startsWith(match[1].toLowerCase()),
            )
            .map((a) => (
              <button
                type="button"
                key={a.name}
                title={a.cwd}
                onClick={() => mention(a)}
              >
                @{a.name}
              </button>
            ))}
        </div>
        <div className="photos">
          {images.map((s, i) => (
            <button
              type="button"
              key={i}
              aria-label="Убрать изображение"
              onClick={() => setImages(images.filter((_, k) => k !== i))}
            >
              <img src={s} alt="Вложение" />
              <X size={14} />
            </button>
          ))}
        </div>
        {warning && <p role="alert">{warning}</p>}
        <p>
          {chat
            ? "Ответ сразу · только чтение"
            : "Запуск после подтверждения плана"}{" "}
          · Ctrl + Enter
        </p>
        <footer>
          <label className="upload">
            <ImagePlus size={18} />
            Изображения
            <input
              type="file"
              hidden
              multiple
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                void attach(Array.from(e.target.files || []));
                e.target.value = "";
              }}
            />
          </label>
          <button
            className="primary"
            disabled={
              (!prompt && !images.length && paths.length !== 1) ||
              !selected.length ||
              pending ||
              offline ||
              reading
            }
          >
            <Send size={16} />
            {paths.length === 1 && !prompt && !images.length
              ? "Открыть папку"
              : chat
                ? "Отправить"
                : "Подготовить план"}
          </button>
        </footer>
      </form>
    </>
  );
}
