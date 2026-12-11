/** 카테고리 관리: 등록 · 이름 변경 · 순서 바꾸기 · 삭제 · 구글 시트 분류 불러오기 */
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { CategoryDto, CategoryImportResult } from '@ppp/shared';
import { api, ApiRequestError } from '../api';
import { useToast } from '../components/Toast';
import { ConfirmDialog } from '../components/ui';

const errMsg = (e: unknown, fallback: string) => (e instanceof ApiRequestError ? e.message : fallback);

export function CategoriesPage() {
  const toast = useToast();
  const [items, setItems] = useState<CategoryDto[] | null>(null);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [deleting, setDeleting] = useState<CategoryDto | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api<{ items: CategoryDto[] }>('/admin/categories')
      .then((r) => setItems(r.items))
      .catch(() => setItems([]));
  }, []);
  useEffect(load, [load]);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    setBusy(true);
    try {
      await api('/admin/categories', { method: 'POST', body: JSON.stringify({ name }) });
      toast(`'${name}' 카테고리를 등록했습니다.`);
      setNewName('');
      load();
    } catch (err) {
      toast(errMsg(err, '등록하지 못했습니다.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const rename = async (c: CategoryDto) => {
    const name = draft.trim();
    if (!name || name === c.name) return setEditingId(null);
    try {
      await api(`/admin/categories/${c.id}`, { method: 'PATCH', body: JSON.stringify({ name }) });
      toast(`'${name}'(으)로 바꿨습니다.`);
      setEditingId(null);
      load();
    } catch (err) {
      toast(errMsg(err, '변경하지 못했습니다.'), 'error');
    }
  };

  const move = async (index: number, dir: -1 | 1) => {
    if (!items) return;
    const next = [...items];
    const j = index + dir;
    if (j < 0 || j >= next.length) return;
    [next[index], next[j]] = [next[j]!, next[index]!];
    setItems(next);
    try {
      await api('/admin/categories/order', { method: 'PUT', body: JSON.stringify({ ids: next.map((c) => c.id) }) });
    } catch (err) {
      toast(errMsg(err, '순서를 저장하지 못했습니다.'), 'error');
      load();
    }
  };

  const doDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api(`/admin/categories/${deleting.id}`, { method: 'DELETE' });
      toast(`'${deleting.name}' 카테고리를 삭제했습니다.`);
      setDeleting(null);
      load();
    } catch (err) {
      toast(errMsg(err, '삭제하지 못했습니다.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const importSheet = async () => {
    setBusy(true);
    try {
      const r = await api<CategoryImportResult>('/admin/categories/import-sheet', { method: 'POST' });
      toast(
        `카테고리 ${r.createdCategories}개 추가, 프로젝트 ${r.assignedProjects}개에 카테고리를 지정했습니다.` +
          (r.unmatchedProjects ? ` (시트에 없는 프로젝트 ${r.unmatchedProjects}개는 그대로)` : ''),
      );
      load();
    } catch (err) {
      toast(errMsg(err, '불러오지 못했습니다.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">CATEGORIES</div>
          <h1>카테고리</h1>
          <p className="muted">공개 화면 '프로젝트' 제목 아래 선택 상자에 이 순서대로 보입니다. 프로젝트마다 카테고리는 수정 화면에서 고릅니다.</p>
        </div>
        <button className="btn btn-secondary" onClick={importSheet} disabled={busy}>
          시트 분류 불러오기
        </button>
      </div>

      <section className="panel" aria-labelledby="cat-title">
        <div className="panel-head">
          <h2 id="cat-title">카테고리 {items ? `(${items.length})` : ''}</h2>
          <span className="caption">'시트 분류 불러오기'는 아직 카테고리가 없는 GitHub 프로젝트에만 지정합니다</span>
        </div>

        <form className="cat-add" onSubmit={add}>
          <input
            className="input"
            aria-label="새 카테고리 이름"
            placeholder="새 카테고리 이름 (예: 업무자동화)"
            maxLength={30}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <button className="btn btn-primary" disabled={busy || !newName.trim()}>
            등록
          </button>
        </form>

        {!items ? (
          <div className="skeleton" style={{ height: 80 }} />
        ) : items.length === 0 ? (
          <div className="state">아직 카테고리가 없습니다. 위에서 등록하거나 '시트 분류 불러오기'를 누르세요.</div>
        ) : (
          <ul className="cat-list">
            {items.map((c, i) => (
              <li key={c.id}>
                {editingId === c.id ? (
                  <form
                    className="kw-edit"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void rename(c);
                    }}
                  >
                    <input
                      className="input"
                      autoFocus
                      aria-label={`${c.name} 새 이름`}
                      value={draft}
                      maxLength={30}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => e.key === 'Escape' && setEditingId(null)}
                    />
                    <button className="btn btn-primary btn-sm">저장</button>
                    <button type="button" className="btn btn-tertiary btn-sm" onClick={() => setEditingId(null)}>
                      취소
                    </button>
                  </form>
                ) : (
                  <>
                    <span className="cat-order">{i + 1}</span>
                    <span className="cat-name">{c.name}</span>
                    <span className="caption cat-count">프로젝트 {c.projectCount}개</span>
                    <span className="cat-actions">
                      <button className="btn btn-tertiary btn-sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`${c.name} 위로`}>
                        ↑
                      </button>
                      <button className="btn btn-tertiary btn-sm" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label={`${c.name} 아래로`}>
                        ↓
                      </button>
                      <button
                        className="btn btn-tertiary btn-sm"
                        onClick={() => {
                          setEditingId(c.id);
                          setDraft(c.name);
                        }}
                      >
                        이름 변경
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => setDeleting(c)} aria-label={`${c.name} 카테고리 삭제`}>
                        삭제
                      </button>
                    </span>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {deleting && (
        <ConfirmDialog title="카테고리를 삭제할까요?" confirmLabel="삭제" danger busy={busy} onConfirm={doDelete} onCancel={() => setDeleting(null)}>
          <p>
            <b>{deleting.name}</b> 을(를) 삭제합니다. 이 카테고리의 프로젝트 {deleting.projectCount}개는 '카테고리 없음'이 됩니다.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
