/**
 * 다운로드 파일 관리: 프로젝트 고르기 → 버전 → 파일 선택 → 등록.
 * 파일은 GitHub 저장소(app-downloads) 릴리스에 저장되고, 공개 화면 프로젝트 상세의 '다운로드' 칸에 보인다.
 * 같은 버전에 같은 이름 파일을 다시 올리면 교체된다.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { upload } from '@vercel/blob/client';
import type { Paginated, ProjectSummaryDto } from '@ppp/shared';
import { api, ApiRequestError } from '../api';
import { useToast } from '../components/Toast';
import { ConfirmDialog } from '../components/ui';

interface DlFile { id: number; name: string; size: number; kind: string; url: string; downloads: number }
interface DlRelease { releaseId: number; tag: string; slug: string; version: string; title: string; draft: boolean; publishedAt: string | null; files: DlFile[] }
interface DlList { repo: string; homepage: string; items: DlRelease[] }

const KIND: Record<string, string> = { android: '안드로이드', ios: 'iOS', windows: '윈도우', mac: '맥', linux: '리눅스', chrome: '크롬 확장', zip: '압축 파일', file: '파일' };
const size = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)}MB` : `${Math.max(1, Math.round(n / 1024))}KB`);
const errMsg = (e: unknown, f: string) => (e instanceof ApiRequestError ? e.message : e instanceof Error && e.message ? e.message : f);

export function DownloadsPage() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [projects, setProjects] = useState<ProjectSummaryDto[]>([]);
  const [list, setList] = useState<DlList | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [slug, setSlug] = useState(params.get('slug') ?? '');
  const [version, setVersion] = useState('1.0.0');
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<DlFile | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // 프로젝트 전체 (100개씩)
  useEffect(() => {
    (async () => {
      const all: ProjectSummaryDto[] = [];
      for (let page = 1; page <= 10; page++) {
        const r = await api<Paginated<ProjectSummaryDto>>(`/admin/projects?pageSize=100&page=${page}`).catch(() => null);
        if (!r) break;
        all.push(...r.items);
        if (all.length >= r.total) break;
      }
      setProjects(all.sort((a, b) => a.title.localeCompare(b.title, 'ko')));
    })();
  }, []);

  const load = useCallback(() => {
    setListError(null);
    api<DlList>('/admin/downloads')
      .then(setList)
      .catch((e) => setListError(errMsg(e, '목록을 불러오지 못했습니다.')));
  }, []);
  useEffect(load, [load]);

  const project = projects.find((p) => p.slug === slug);
  const shown = useMemo(() => (list?.items ?? []).filter((r) => !params.get('slug') || r.slug === params.get('slug')), [list, params]);
  const titleOf = (s: string) => projects.find((p) => p.slug === s)?.title ?? s;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!project) return toast('프로젝트를 고르세요.', 'error');
    if (!files.length) return toast('올릴 파일을 고르세요.', 'error');
    setBusy(true);
    let ok = 0;
    for (const file of files) {
      try {
        setProgress((p) => ({ ...p, [file.name]: '올리는 중 0%' }));
        const blob = await upload(`download-staging/${file.name}`, file, {
          access: 'public',
          handleUploadUrl: '/api/v1/admin/downloads/blob',
          multipart: file.size > 50 * 1024 * 1024,
          onUploadProgress: ({ percentage }) => setProgress((p) => ({ ...p, [file.name]: `올리는 중 ${Math.round(percentage)}%` })),
        });
        setProgress((p) => ({ ...p, [file.name]: 'GitHub에 등록하는 중…' }));
        await api('/admin/downloads', {
          method: 'POST',
          body: JSON.stringify({ slug: project.slug, title: project.title, version, notes: notes || undefined, blobUrl: blob.url, fileName: file.name }),
        });
        setProgress((p) => ({ ...p, [file.name]: '등록 완료' }));
        ok++;
      } catch (err) {
        setProgress((p) => ({ ...p, [file.name]: `실패: ${errMsg(err, '등록하지 못했습니다.')}` }));
      }
    }
    setBusy(false);
    if (ok) {
      toast(`${ok}개 파일을 등록했습니다. 공개 화면에는 몇 분 안에 나타납니다.`);
      setFiles([]);
      if (fileInput.current) fileInput.current.value = '';
      load();
    }
  };

  const doDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api(`/admin/downloads/assets/${deleting.id}`, { method: 'DELETE' });
      toast(`'${deleting.name}'을(를) 삭제했습니다.`);
      setDeleting(null);
      load();
    } catch (err) {
      toast(errMsg(err, '삭제하지 못했습니다.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">DOWNLOADS</div>
          <h1>다운로드 파일</h1>
          <p className="muted">실행파일·APK·iOS·크롬 확장 zip을 등록하면 공개 화면 프로젝트 상세의 '다운로드' 칸에 나타납니다.</p>
        </div>
        {list && (
          <a className="btn btn-secondary" href={list.homepage} target="_blank" rel="noopener noreferrer">
            다운로드 홈페이지 ↗
          </a>
        )}
      </div>

      <section className="panel" aria-labelledby="dl-new">
        <div className="panel-head">
          <h2 id="dl-new">파일 등록</h2>
          <span className="caption">같은 버전에 같은 이름 파일을 올리면 교체됩니다</span>
        </div>
        <form className="dl-form" onSubmit={submit}>
          <label className="dl-field">
            <span className="dl-label">프로젝트</span>
            <select className="input" value={slug} onChange={(e) => setSlug(e.target.value)} required>
              <option value="">프로젝트 고르기</option>
              {projects.map((p) => (
                <option key={p.id} value={p.slug}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
          <label className="dl-field">
            <span className="dl-label">버전</span>
            <input className="input" value={version} onChange={(e) => setVersion(e.target.value)} placeholder="1.0.0" maxLength={40} required />
          </label>
          <label className="dl-field dl-wide">
            <span className="dl-label">파일 (여러 개 가능)</span>
            <input
              ref={fileInput}
              className="input dl-file-input"
              type="file"
              multiple
              onChange={(e) => {
                setFiles([...(e.target.files ?? [])]);
                setProgress({});
              }}
            />
          </label>
          <label className="dl-field dl-wide">
            <span className="dl-label">메모 (선택)</span>
            <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="예: 폴드폰 화면 개선" maxLength={300} />
          </label>
          {files.length > 0 && (
            <ul className="dl-queue dl-wide">
              {files.map((f) => (
                <li key={f.name}>
                  <span className="dl-qname">{f.name}</span>
                  <span className="caption">{size(f.size)}</span>
                  <span className={`caption ${progress[f.name]?.startsWith('실패') ? 'dl-fail' : ''}`}>{progress[f.name] ?? '대기'}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="dl-wide dl-actions">
            <button className="btn btn-primary" disabled={busy || !slug || !files.length}>
              {busy ? '등록하는 중…' : '등록'}
            </button>
          </div>
        </form>
      </section>

      <section className="panel" aria-labelledby="dl-list">
        <div className="panel-head">
          <h2 id="dl-list">등록된 파일 {list ? `(${shown.reduce((n, r) => n + r.files.length, 0)})` : ''}</h2>
          {params.get('slug') && (
            <button type="button" className="btn btn-tertiary btn-sm" onClick={() => setParams({})}>
              전체 보기
            </button>
          )}
        </div>
        {listError ? (
          <div className="state">{listError}</div>
        ) : !list ? (
          <div className="skeleton" style={{ height: 80 }} />
        ) : shown.length === 0 ? (
          <div className="state">아직 등록된 파일이 없습니다. 위에서 첫 파일을 등록해 보세요.</div>
        ) : (
          <div className="dl-groups">
            {shown.map((r) => (
              <div key={r.releaseId} className="dl-group">
                <div className="dl-group-head">
                  <b className="dl-gtitle">{titleOf(r.slug)}</b>
                  <span className="caption">
                    v{r.version}
                    {r.draft ? ' · 등록 중' : ''}
                  </span>
                </div>
                <ul className="dl-files">
                  {r.files.map((f) => (
                    <li key={f.id}>
                      <span className="dl-kind">{KIND[f.kind] ?? '파일'}</span>
                      <a className="dl-name" href={f.url} title={f.name}>
                        {f.name}
                      </a>
                      <span className="caption dl-meta">
                        {size(f.size)} · 받음 {f.downloads}
                      </span>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleting(f)} aria-label={`${f.name} 삭제`}>
                        삭제
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {deleting && (
        <ConfirmDialog title="파일을 삭제할까요?" confirmLabel="삭제" danger busy={busy} onConfirm={doDelete} onCancel={() => setDeleting(null)}>
          <p>
            <b>{deleting.name}</b> 을(를) 삭제합니다. 공개 화면에서도 몇 분 안에 사라집니다.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
