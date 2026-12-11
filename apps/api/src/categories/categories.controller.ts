/**
 * 프로젝트 카테고리 관리 (관리자).
 * - 등록·이름 변경·삭제·순서 바꾸기
 * - 시트 분류 불러오기: 구글 시트의 분류 9개를 만들고, GitHub 저장소 이름이 시트와 같은 프로젝트에 카테고리를 지정한다.
 *   이미 카테고리가 지정된 프로젝트는 건드리지 않는다.
 * - 삭제하면 그 카테고리의 프로젝트는 '카테고리 없음'이 된다.
 */
import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { and, asc, count, eq, inArray, isNull, max, ne, sql } from 'drizzle-orm';
import {
  categoryOrderSchema,
  categorySchema,
  type CategoryDto,
  type CategoryImportResult,
  type UserDto,
} from '@ppp/shared';
import type { z } from 'zod';
import { ActivityService } from '../activity/activity.service.js';
import { AuthGuard } from '../auth/auth.guard.js';
import { badRequest, notFound } from '../common/errors.js';
import { CurrentUser } from '../common/http.js';
import { ApiZodBody } from '../common/openapi.js';
import { DB } from '../common/tokens.js';
import { UuidPipe, ZodPipe } from '../common/zod.pipe.js';
import type { Database } from '../db/database.js';
import { categories, projects } from '../db/schema.js';
import { SHEET_CATEGORIES, SHEET_REPO_CATEGORY } from './sheet-categories.js';

type CategoryInput = z.output<typeof categorySchema>;

@ApiTags('admin')
@ApiCookieAuth('pps_session')
@UseGuards(AuthGuard)
@Controller('admin/categories')
export class CategoriesController {
  constructor(
    @Inject(DB) private readonly db: Database,
    @Inject(ActivityService) private readonly activity: ActivityService,
  ) {}

  @Get()
  async list(@CurrentUser() user: UserDto): Promise<{ items: CategoryDto[] }> {
    const rows = await this.db
      .select({
        id: categories.id,
        name: categories.name,
        displayOrder: categories.displayOrder,
        projectCount: count(projects.id),
      })
      .from(categories)
      .leftJoin(projects, eq(projects.categoryId, categories.id))
      .where(eq(categories.ownerId, user.id))
      .groupBy(categories.id)
      .orderBy(asc(categories.displayOrder), asc(categories.name));
    return { items: rows.map((r) => ({ ...r, projectCount: Number(r.projectCount) })) };
  }

  @Post()
  @ApiZodBody(categorySchema)
  async create(@CurrentUser() user: UserDto, @Body(new ZodPipe(categorySchema)) body: CategoryInput): Promise<{ id: string }> {
    await this.assertNameFree(user.id, body.name);
    const [last] = await this.db.select({ m: max(categories.displayOrder) }).from(categories).where(eq(categories.ownerId, user.id));
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .insert(categories)
        .values({ ownerId: user.id, name: body.name, displayOrder: Number(last?.m ?? 0) + 1 })
        .returning({ id: categories.id });
      await this.activity.log({ actorId: user.id, entityType: 'CATEGORY', entityId: row!.id, action: 'CREATE', summary: `카테고리 등록: ${body.name}` }, tx);
      return { id: row!.id };
    });
  }

  /** 순서 바꾸기: 보낸 ID 순서대로 1, 2, 3 … */
  @Put('order')
  @ApiZodBody(categoryOrderSchema)
  async reorder(@CurrentUser() user: UserDto, @Body(new ZodPipe(categoryOrderSchema)) body: z.output<typeof categoryOrderSchema>): Promise<{ ok: true }> {
    await this.db.transaction(async (tx) => {
      for (const [i, id] of body.ids.entries()) {
        await tx.update(categories).set({ displayOrder: i + 1 }).where(and(eq(categories.id, id), eq(categories.ownerId, user.id)));
      }
      await this.activity.log({ actorId: user.id, entityType: 'CATEGORY', entityId: null, action: 'REORDER', summary: '카테고리 순서 변경' }, tx);
    });
    return { ok: true };
  }

  /** 구글 시트 분류 불러오기 */
  @Post('import-sheet')
  async importSheet(@CurrentUser() user: UserDto): Promise<CategoryImportResult> {
    return this.db.transaction(async (tx) => {
      const existing = await tx.select().from(categories).where(eq(categories.ownerId, user.id));
      const byName = new Map(existing.map((c) => [c.name.toLowerCase(), c.id]));
      let order = existing.reduce((m, c) => Math.max(m, c.displayOrder), 0);
      let createdCategories = 0;
      for (const name of SHEET_CATEGORIES) {
        if (byName.has(name.toLowerCase())) continue;
        const [row] = await tx.insert(categories).values({ ownerId: user.id, name, displayOrder: ++order }).returning({ id: categories.id });
        byName.set(name.toLowerCase(), row!.id);
        createdCategories++;
      }

      // 카테고리가 비어 있는 GitHub 프로젝트만 시트와 맞춰 본다
      const targets = await tx
        .select({ id: projects.id, githubRepo: projects.githubRepo })
        .from(projects)
        .where(and(eq(projects.ownerId, user.id), isNull(projects.categoryId), sql`${projects.githubRepo} IS NOT NULL`));
      const groups = new Map<string, string[]>();
      let unmatchedProjects = 0;
      for (const p of targets) {
        const repo = p.githubRepo!.split('/').pop()!.toLowerCase();
        const name = SHEET_REPO_CATEGORY[repo];
        const catId = name ? byName.get(name.toLowerCase()) : undefined;
        if (!catId) {
          unmatchedProjects++;
          continue;
        }
        groups.set(catId, [...(groups.get(catId) ?? []), p.id]);
      }
      let assignedProjects = 0;
      for (const [catId, ids] of groups) {
        await tx.update(projects).set({ categoryId: catId }).where(inArray(projects.id, ids));
        assignedProjects += ids.length;
      }
      await this.activity.log(
        {
          actorId: user.id,
          entityType: 'CATEGORY',
          entityId: null,
          action: 'UPDATE',
          summary: `시트 분류 불러오기: 카테고리 ${createdCategories}개 추가, 프로젝트 ${assignedProjects}개 지정`,
        },
        tx,
      );
      return { createdCategories, assignedProjects, unmatchedProjects };
    });
  }

  @Patch(':categoryId')
  @ApiZodBody(categorySchema)
  async rename(
    @CurrentUser() user: UserDto,
    @Param('categoryId', UuidPipe) id: string,
    @Body(new ZodPipe(categorySchema)) body: CategoryInput,
  ): Promise<{ id: string }> {
    const current = await this.findOwned(user.id, id);
    await this.assertNameFree(user.id, body.name, id);
    await this.db.transaction(async (tx) => {
      await tx.update(categories).set({ name: body.name }).where(eq(categories.id, id));
      await this.activity.log(
        { actorId: user.id, entityType: 'CATEGORY', entityId: id, action: 'UPDATE', summary: `카테고리 이름 변경: ${current.name} → ${body.name}` },
        tx,
      );
    });
    return { id };
  }

  @Delete(':categoryId')
  @HttpCode(204)
  async remove(@CurrentUser() user: UserDto, @Param('categoryId', UuidPipe) id: string): Promise<void> {
    const current = await this.findOwned(user.id, id);
    await this.db.transaction(async (tx) => {
      await tx.delete(categories).where(eq(categories.id, id));
      await this.activity.log({ actorId: user.id, entityType: 'CATEGORY', entityId: id, action: 'DELETE', summary: `카테고리 삭제: ${current.name}` }, tx);
    });
  }

  private async findOwned(ownerId: string, id: string) {
    const [row] = await this.db.select().from(categories).where(and(eq(categories.id, id), eq(categories.ownerId, ownerId)));
    if (!row) throw notFound('카테고리');
    return row;
  }

  private async assertNameFree(ownerId: string, name: string, exceptId?: string) {
    const [dup] = await this.db
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(
          eq(categories.ownerId, ownerId),
          sql`lower(${categories.name}) = ${name.toLowerCase()}`,
          ...(exceptId ? [ne(categories.id, exceptId)] : []),
        ),
      );
    if (dup) throw badRequest('VALIDATION_ERROR', '이미 있는 카테고리 이름입니다.', [{ path: 'name', message: '이미 있는 카테고리 이름입니다.' }]);
  }
}
