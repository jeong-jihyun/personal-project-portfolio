/**
 * 다운로드 파일 고르기·등록 팝업.
 * - 등록된 파일(GitHub app-downloads 릴리스) 목록에서 체크해서 고른다 (이 프로젝트 파일이 맨 위)
 * - 팝업 안에서 새 파일을 올리면 등록 후 자동으로 선택된다
 * '선택 완료'를 눌러야 반영되고, 프로젝트 저장 때 함께 저장된다.
 */
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type { DownloadFileRef } from '@ppp/shared';
import { KIND_LABEL, errMsg, fileSize, loadDownloads, toRef, uploadDownload, type DlList } from '../downloads';

export function DownloadPicker(props: {
  slug: string;
  title: string;
  selected: DownloadFileRef[];
  onDone(next: DownloadFileRef[]): void;
  onCancel(): void;
}) {
  const [list, setList] = useState<DlList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<DownloadFileRef[]>(props.selected);
  const [q, setQ] = useState('');
  const [onlyMine, setOnlyMine] = useState(true);
  const [version, setVersion] = useState('1.0.0');
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const refresh = () => {
    setError(null);
    loadDownloads()
      .then(setList)
      .catch((e) => setError(errMsg(e, '등록된 파일을 불러오지 못했습니다.')));
  };
  useEffect(refresh, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !busy && props.onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, props]);

  const isPicked = (url: string) => picked.some((p) => p.url === url);
  const toggle = (ref: DownloadFileRef) =>
    setPicked((cur) => (cur.some((p) => p.url === ref.url) ? cur.filter((p) => p.url !== ref.url) : [...cur, ref].slice(0, 20)));

  const groups = useMemo(() => {
    const items = (list?.items ?? []).filter((r) => r.files.length && (!onlyMine || r.slug === props.slug));
    const kw = q.trim().toLowerCase();
    return items
      .map((r) => ({ ...r, files: r.files.filter((f) => !kw || f.name.toLowerCase().includes(kw) || r.title.toLowerCase().includes(kw)) }))
      .filter((r) => r.files.length)
      .sort((a, b) => Number(b.slug === props.slug) - Number(a.slug === props.slug));
  }, [list, q, onlyMine, props.slug]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!files.length) return;
    setBusy(true);
    const added: DownloadFileRef[] = [];
    for (const file of files) {
      try {
        const ref = await uploadDownload(file, { slug: props.slug, title: props.title, version }, (t) => setProgress((p) => ({ ...p, [file.name]: t })));
        added.push(ref);
      } catch (err) {
        setProgress((p) => ({ ...p, [file.name]: `실패: ${errMsg(err, '등록하지 못했습니다.')}` }));
      }
    }
    setBusy(false);
    if (added.length) {
      // 같은 이름(교체)은 새 것으로 바꾸고, 새 파일은 자동 선택
      setPicked((cur) => [...cur.filter((c) => !added.some((a) => a.url === c.url)), ...added].slice(0, 20));
      setFiles([]);
      if (fileInput.current) fileInput.current.value = '';
      refresh();
    }
  };

  return (
    <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !busy && props.onCancel()}>
      <div className="dialog dlp" role="dialog" aria-modal="true" aria-labelledby="dlp-title">
        <div className="dialog-head">
          <h2 id="dlp-title">다운로드 파일 선택</h2>
          <span className="caption">{picked.length}개 선택</span>
        </div>

        <form className="dlp-upload" onSubmit={submit}>
          <b className="dlp-sub">새 파일 올리기</b>
          <div className="dlp-upload-row">
            <input className="input dlp-ver" value={version} onChange={(e) => setVersion(e.target.value)} placeholder="버전 1.0.0" maxLength={40} aria-label="버전" required />
            <input
              ref={fileInput}
              className="input dl-file-input"
              type="file"
              multiple
              aria-label="올릴 파일"
              onChange={(e) => {
                setFiles([...(e.target.files ?? [])]);
                setProgress({});
              }}
            />
            <button className="btn btn-primary" disabled={busy || !files.length}>
              {busy ? '올리는 중…' : '올리기'}
            </button>
          </div>
          {files.length > 0 && (
            <ul className="dl-queue">
              {files.map((f) => (
                <li key={f.name}>
                  <span className="dl-qname">{f.name}</span>
                  <span className="caption">{fileSize(f.size)}</span>
                  <span className={`caption ${progress[f.name]?.startsWith('실패') ? 'dl-fail' : ''}`}>{progress[f.name] ?? '대기'}</span>
                </li>
              ))}
            </ul>
          )}
          <span className="caption">APK·iOS(.ipa)·실행파일(.exe)·크롬 확장 zip 등. 올린 파일은 자동으로 선택됩니다. 올리는 동안 다른 앱으로 가면 멈추고, 돌아오면 이어서 올립니다.</span>
        </form>

        <div className="dlp-filter">
          <b className="dlp-sub">등록된 파일</b>
          <div className="dlp-filter-row">
            <input className="input" type="search" placeholder="파일·프로젝트 이름 찾기" value={q} onChange={(e) => setQ(e.target.value)} aria-label="찾기" />
            <label className="dlp-check">
              <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} /> 이 프로젝트 파일만
            </label>
          </div>
        </div>

        <div className="dlp-list">
          {error ? (
            <div className="state">{error}</div>
          ) : !list ? (
            <div className="skeleton" style={{ height: 64 }} />
          ) : groups.length === 0 ? (
            <div className="state">{onlyMine ? "이 프로젝트에 등록된 파일이 없습니다. 위에서 올리거나 '이 프로젝트 파일만'을 끄세요." : '등록된 파일이 없습니다.'}</div>
          ) : (
            groups.map((r) => (
              <div key={r.releaseId} className="dl-group">
                <div className="dl-group-head">
                  <b className="dl-gtitle">{r.title}</b>
                  {r.draft && <span className="caption">등록 중</span>}
                </div>
                <ul className="dl-files">
                  {r.files.map((f) => (
                    <li key={f.id}>
                      <label className="dlp-row">
                        <input type="checkbox" checked={isPicked(f.url)} onChange={() => toggle(toRef(f, r.version))} disabled={r.draft} />
                        <span className="dl-kind">{KIND_LABEL[f.kind] ?? '파일'}</span>
                        <span className="dl-name" title={f.name}>
                          {f.name}
                        </span>
                        <span className="caption dl-meta">{fileSize(f.size)}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>

        <div className="dialog-actions">
          <button type="button" className="btn btn-secondary" onClick={props.onCancel} disabled={busy}>
            취소
          </button>
          <button type="button" className="btn btn-primary" onClick={() => props.onDone(picked)} disabled={busy}>
            선택 완료 ({picked.length})
          </button>
        </div>
      </div>
    </div>
  );
}
