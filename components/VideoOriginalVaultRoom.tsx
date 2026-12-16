"use client";

import { useEffect, useState } from "react";
import {
  listVideoOriginalsAction,
  removeVideoOriginalAction,
  renameVideoOriginalAction,
} from "@/app/admin/video-originals/actions";
import { AdminEmptyText } from "@/components/AdminEmptyText";
import { publishVideoOriginalWithFile } from "@/lib/video-originals-client";
import {
  downloadFileName,
  makeVideoOriginalId,
  type VideoOriginalItem,
} from "@/lib/video-originals";

function sortOriginals(list: VideoOriginalItem[]): VideoOriginalItem[] {
  return [...list].sort((a, b) => b.seqNo - a.seqNo);
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function VideoOriginalVaultRoom() {
  const [items, setItems] = useState<VideoOriginalItem[]>([]);
  const [seqNoInput, setSeqNoInput] = useState("1");
  const [ready, setReady] = useState(false);
  const [title, setTitle] = useState("");
  const [fileLabel, setFileLabel] = useState("");
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [message, setMessage] = useState("");
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editSeq, setEditSeq] = useState("");

  async function refresh(options?: { fillNextSeq?: boolean }) {
    const result = await listVideoOriginalsAction();
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    setItems(sortOriginals(result.items));
    if (options?.fillNextSeq !== false) {
      setSeqNoInput(String(result.nextSeqNo));
    }
  }

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const result = await listVideoOriginalsAction();
      if (cancelled) return;
      if (!result.ok) {
        setMessage(result.message);
        setReady(true);
        return;
      }
      setItems(sortOriginals(result.items));
      setSeqNoInput(String(result.nextSeqNo));
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function onPickFile(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) {
      setPendingFile(null);
      setFileLabel("");
      return;
    }
    const file = fileList[0];
    setPendingFile(file);
    setFileLabel(file.name);
    setMessage("");
  }

  async function onAdd(e: React.FormEvent) {
    e.preventDefault();
    if (adding) return;
    if (!pendingFile) {
      setMessage("원본 동영상 파일을 먼저 골라 주세요.");
      return;
    }
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setMessage("영상 제목을 적어 주세요.");
      return;
    }

    const seqNo = Math.floor(Number(seqNoInput));
    if (!Number.isFinite(seqNo) || seqNo < 1) {
      setMessage("보관 번호는 1 이상으로 적어 주세요.");
      return;
    }
    if (items.some((it) => it.seqNo === seqNo)) {
      setMessage(
        `이미 ${seqNo}번이 있어요. 다른 번호를 적어 주세요.`,
      );
      return;
    }

    setAdding(true);
    setMessage(`${seqNo}번 「${trimmedTitle}」을(를) 창고에 넣는 중이에요…`);
    try {
      const item = await publishVideoOriginalWithFile({
        id: makeVideoOriginalId(),
        seqNo,
        title: trimmedTitle,
        name: pendingFile.name,
        addedAt: new Date().toISOString(),
        file: pendingFile,
      });
      setItems((prev) =>
        sortOriginals([...prev.filter((it) => it.id !== item.id), item]),
      );
      setTitle("");
      setPendingFile(null);
      setFileLabel("");
      setFormKey((k) => k + 1);
      setMessage(
        `${item.seqNo}번 「${item.title}」을(를) 원본 창고에 넣어 두었어요. 나중에 내려받을 수 있어요.`,
      );
      await refresh();
    } catch (err) {
      setMessage(
        err instanceof Error
          ? err.message
          : "원본을 넣지 못했어요. 다시 해 주세요.",
      );
    } finally {
      setAdding(false);
    }
  }

  async function onDownload(item: VideoOriginalItem) {
    if (busyId) return;
    if (!item.publicUrl) {
      setMessage("내려받을 파일이 아직 없어요.");
      return;
    }
    setBusyId(item.id);
    setMessage(`${item.seqNo}번 「${item.title}」을(를) 내려받는 중이에요…`);
    try {
      const res = await fetch(item.publicUrl);
      if (!res.ok) {
        throw new Error("파일을 가져오지 못했어요.");
      }
      const blob = await res.blob();
      if (!blob.size) {
        throw new Error("파일이 비어 있어요.");
      }
      downloadBlob(blob, downloadFileName(item));
      setMessage(`${item.seqNo}번 「${item.title}」을(를) 내려받았어요.`);
    } catch (err) {
      setMessage(
        err instanceof Error
          ? err.message
          : "내려받지 못했어요. 다시 해 주세요.",
      );
    } finally {
      setBusyId(null);
    }
  }

  function startEdit(item: VideoOriginalItem) {
    setEditId(item.id);
    setEditTitle(item.title);
    setEditSeq(String(item.seqNo));
    setMessage("");
  }

  function cancelEdit() {
    setEditId(null);
    setEditTitle("");
    setEditSeq("");
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editId || busyId) return;
    const seqNo = Math.floor(Number(editSeq));
    if (!Number.isFinite(seqNo) || seqNo < 1) {
      setMessage("보관 번호는 1 이상으로 적어 주세요.");
      return;
    }
    if (items.some((it) => it.id !== editId && it.seqNo === seqNo)) {
      setMessage(`이미 ${seqNo}번이 있어요. 다른 번호를 적어 주세요.`);
      return;
    }
    setBusyId(editId);
    try {
      const result = await renameVideoOriginalAction(editId, editTitle, seqNo);
      if (!result.ok) {
        setMessage(result.message);
        return;
      }
      setItems((prev) =>
        sortOriginals(
          prev.map((it) => (it.id === result.item.id ? result.item : it)),
        ),
      );
      cancelEdit();
      setMessage(
        `${result.item.seqNo}번 「${result.item.title}」으로 저장했어요.`,
      );
    } finally {
      setBusyId(null);
    }
  }

  async function onRemove(item: VideoOriginalItem) {
    if (busyId) return;
    const ok =
      typeof window === "undefined"
        ? false
        : window.confirm(
            `${item.seqNo}번 「${item.title}」을(를) 창고에서 뺄까요?`,
          );
    if (!ok) return;
    setBusyId(item.id);
    try {
      const result = await removeVideoOriginalAction(
        item.id,
        item.storagePath,
      );
      if (!result.ok) {
        setMessage(result.message);
        return;
      }
      setItems((prev) => prev.filter((it) => it.id !== item.id));
      setMessage(`${item.seqNo}번 「${item.title}」을(를) 창고에서 빼 두었어요.`);
      await refresh();
    } finally {
      setBusyId(null);
    }
  }

  if (!ready) {
    return <p className="muted">원본 창고를 여는 중이에요…</p>;
  }

  return (
    <div className="admin-wrap">
      <form key={formKey} className="admin-form" onSubmit={onAdd}>
        <p className="form-hint">
          손님 영상보기·유튜브와는 상관없어요. 번호가 큰 것이 위, 1번은 맨
          아래예요. 필요할 때 내려받아요.
        </p>

        <label>
          보관 번호
          <input
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={seqNoInput}
            onChange={(e) => setSeqNoInput(e.target.value)}
            placeholder="예: 1"
            required
            disabled={adding}
          />
          <span className="file-note">원하는 번호를 직접 적을 수 있어요.</span>
        </label>

        <label>
          영상 제목
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="예: 봄이콩이 1편"
            required
            disabled={adding}
          />
        </label>

        <label>
          원본 동영상 고르기
          <input
            type="file"
            accept="video/*,video/mp4,video/quicktime,video/webm,.mp4,.mov,.m4v,.webm"
            onChange={(e) => onPickFile(e.target.files)}
            disabled={adding}
          />
          <span className="file-note">
            {fileLabel ? `선택: ${fileLabel}` : "아직 안 고름"}
          </span>
        </label>

        <button
          type="submit"
          className="btn btn-primary btn-wide"
          disabled={adding}
        >
          {adding ? "넣는 중…" : "원본 창고에 넣기"}
        </button>
      </form>

      {message ? <p className="form-msg">{message}</p> : null}

      <section>
        <h2 className="section-title">원본 목록 · 1번은 맨 아래</h2>
        {items.length === 0 ? (
          <AdminEmptyText roomKey="video-originals" />
        ) : (
          <ul className="admin-ep-list">
            {items.map((item) => (
              <li key={item.id} className="admin-ep-item">
                <div className="admin-ep-main">
                  <div>
                    <strong>
                      {item.seqNo}번 · {item.title}
                    </strong>
                    {item.name ? (
                      <p className="tiny muted">파일 · {item.name}</p>
                    ) : null}
                  </div>
                </div>

                {editId === item.id ? (
                  <form className="admin-form" onSubmit={saveEdit}>
                    <label>
                      보관 번호
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        step={1}
                        value={editSeq}
                        onChange={(e) => setEditSeq(e.target.value)}
                        disabled={busyId === item.id}
                        required
                      />
                    </label>
                    <label>
                      제목
                      <input
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        disabled={busyId === item.id}
                        required
                      />
                    </label>
                    <div className="vault-action-row">
                      <button
                        type="submit"
                        className="btn btn-soft"
                        disabled={busyId === item.id}
                      >
                        저장
                      </button>
                      <button
                        type="button"
                        className="btn btn-soft"
                        onClick={cancelEdit}
                        disabled={busyId === item.id}
                      >
                        취소
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="vault-action-row">
                    <button
                      type="button"
                      className="btn btn-soft"
                      onClick={() => void onDownload(item)}
                      disabled={busyId === item.id || !item.publicUrl}
                    >
                      {busyId === item.id ? "잠시…" : "내려받기"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-soft"
                      onClick={() => startEdit(item)}
                      disabled={busyId === item.id}
                    >
                      번호·제목 고치기
                    </button>
                    <button
                      type="button"
                      className="btn btn-soft"
                      onClick={() => void onRemove(item)}
                      disabled={busyId === item.id}
                    >
                      빼기
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
