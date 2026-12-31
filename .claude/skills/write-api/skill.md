---
name: nestjs-api
description: Conventions for writing REST APIs in NestJS. Use when adding or changing an endpoint, module, DTO, entity, migration, permission, queue job, third-party integration or their tests.
---

# Writing APIs (NestJS)

## Stack

NestJS 11, TypeScript, TypeORM + MySQL (business data), Mongoose + MongoDB (activity logs,
notifications), Redis (cache, BullMQ queues), class-validator / class-transformer, Passport JWT in
cookies, `@nestjs/throttler`, Swagger, Winston, Jest.

## Before you write code

1. Find the closest existing module and copy its shape.
2. Decide: who can call it (portal, permission, service), who owns the data, what it changes.
3. Never edit another module's tables directly when it has a service for that. Import its module.

## Module layout

```
src/modules/<feature>/
  <feature>.module.ts
  <feature>.controller.ts        HTTP only
  <feature>.service.ts           business logic and data access
  <feature>.controller.spec.ts
  <feature>.service.spec.ts
  dto/request.dto.ts             all input DTOs
  dto/response.dto.ts            all output DTOs and response types
  entities/<name>.entity.ts
  mapper/<feature>.mapper.ts     entity -> response DTO (pure functions)
  api-docs/<action>-api-doc.ts   one Swagger decorator per endpoint
  migrations/<timestamp>-<name>.ts
src/decorators/   custom validators and metadata decorators
src/guards/       app-wide guards
src/utils/        response wrappers, pagination, sort whitelists, third-party clients
```

Names: folders and files in kebab-case, classes in PascalCase, DTO classes end in `DTO`,
table and column names in snake_case, TypeScript properties in camelCase, permission keys in
UPPER_SNAKE_CASE.

Module file: `TypeOrmModule.forFeature([...])`, import the modules you depend on, export the
service only if others need it, then register the module in `app.module.ts`.

## App-wide setup (new project)

- `app.setGlobalPrefix('api')`.
- Global `ValidationPipe`: `transform`, `whitelist`, `forbidNonWhitelisted`,
  `transformOptions.enableImplicitConversion`, and an `exceptionFactory` returning
  `message: [{ property, errors: string[] }]`.
- `cookie-parser`, `helmet`, CORS with an explicit origin allow-list from env and
  `credentials: true`.
- Access-token guard registered as `APP_GUARD`, so every route is private by default.
- `ConfigModule.forRoot` with a Joi `validationSchema`: fail at startup on a missing or weak
  secret.
- Swagger at `/api-doc`, only when `NODE_ENV !== 'production'`.
- TypeORM `synchronize: false`. Schema changes go through migrations only.

## Response envelope

Every JSON response uses one shape: `{ status: 'success' | 'error', message, data }`.

```ts
return createSuccessResponse('Invoice rate created successfully', { id, message });

throw new HttpException(
  createErrorResponse('Org ID is required', [{ field: 'orgId', message: 'Org ID is required' }]),
  HttpStatus.BAD_REQUEST,
);
```

- Error `data` is an array of `{ field?, message }`.
- Response types are aliases: `type XResponseDTO = AppResponseWrapperDTO<XDTO>`.
- Lists return `PagedData<T>`: `{ items, pageInfo }`, built with
  `getPageInfo(pageNo, pageSize, totalCount)`.

## Routes

| Action | Route |
| --- | --- |
| List | `GET /<feature>/list` or `list/:orgId` |
| Details | `GET /<feature>/:id` |
| Create | `POST /<feature>` |
| Update | `PUT /<feature>/:id` |
| Toggle status | `PUT /<feature>/update-status/:id` |
| Delete | `DELETE /<feature>/:id` |

Declare literal routes (`list`, `active-...`) so they cannot be swallowed by `:id`.

## Auth and access

- Private by default. Open a route with `@Public()` only on purpose (login, sign-up, webhooks).
- Protected route:

```ts
@UseGuards(CanAccessGuard)
@Permissions('VIEW_X', 'MANAGE_X')   // any one of them is enough
@ApiCookieAuth()
```

- `CanAccessGuard` order: super-admin role passes, then paid-service checks, then org owner (for
  organization-portal permissions), then permission list, else deny.
- Gate a paid feature with a metadata decorator read by the guard (`@RequiresXService(true)`).
- The access-token guard re-reads the user's status from the DB, so deactivation is immediate.
- **Permissions are not ownership.** Take the organisation id from `req.user.org_id` for org
  users, never from the body or query. Admin-only routes reject any request with `org_id`.
  When loading by `:id`, check the row belongs to the caller's organisation.
- Public auth/OTP routes: `@UseGuards(CustomThrottlerGuard) @Throttle({})`.

## Request DTOs

- Every field has validators with human-readable messages. Unknown fields are rejected globally.
- Optional fields: `@IsOptional()` first.
- Numbers: `@Type(() => Number)` plus `@Min`, `@Max`, `maxDecimalPlaces`.
- Free text: `@IsSecureText(..., { sanitize: true })` (custom SQL/XSS check). It is a second
  layer only; always bind query parameters and escape on output.
- Numeric ids in the path: `ParseIntPipe`.
- Paginated queries extend `PaginationQueryDTO`
  (`pageNo=1`, `pageSize=25`, `search`, `sortBy`, `sortOrder`). Add `@Max(100)` to `pageSize`
  in a new project.

## Controller

Order inside a handler: resolve ids -> input and access checks -> `try` -> service call ->
side effects -> log -> return envelope.

```ts
@ApiTags('X Management')
@Controller('x')
export class XController {
  constructor(
    private readonly xService: XService,
    private readonly logger: AppLoggerService,
  ) {}

  @UseGuards(CanAccessGuard)
  @Permissions('MANAGE_X')
  @ApiCookieAuth()
  @CreateXApiDoc()
  @Post()
  async create(
    @Req() req: RequestWithUser,
    @Body() dto: CreateXDTO,
  ): Promise<XActionResponseDTO> {
    try {
      const x = await this.xService.create(dto);
      // activity log / notification / email: fire-and-forget, after the write succeeded
      this.logger.log(`X ${x.id} created`, 'XController@create');
      return createSuccessResponse('X created successfully', {
        id: x.id,
        message: 'X created successfully',
      });
    } catch (error) {
      this.fail(error, 'create', 'Failed to create X', { userId: req.user?.id });
    }
  }

  /** Logs, then rethrows in the envelope without losing the HTTP status. */
  private fail(
    error: unknown,
    where: string,
    message: string,
    meta: Record<string, unknown> = {},
  ): never {
    this.logger.errorFrom(error, `XController@${where}`, message, meta);
    if (error instanceof HttpException) {
      const body = error.getResponse() as { status?: string };
      if (body && typeof body === 'object' && body.status === 'error') throw error;
      throw new HttpException(createErrorResponse(error.message, []), error.getStatus());
    }
    const text = error instanceof Error ? error.message : String(error);
    throw new HttpException(
      createErrorResponse(message, [{ message: text }]),
      HttpStatus.BAD_REQUEST,
    );
  }
}
```

Rules:

- Never wrap a `404`/`403`/`400` thrown inside `try` into a `500`. Use the `fail` helper above.
- In `fail`, plain `Error` messages reach the client. Services must only put user-safe text in
  them. If unexpected errors (DB, network) can reach it, return a generic message and `500`.

## Service

- Inject repositories with `@InjectRepository`. No `req`/`res` objects here.
- Verify referenced rows exist, then check business rules (duplicates, allowed status), then write.
- List query pattern:

```ts
const { pageNo = 1, pageSize = 25, sortBy, sortOrder = 'DESC', search } = query;
const qb = this.repo.createQueryBuilder('x').where('x.organization_id = :orgId', { orgId });
if (search) qb.andWhere('(x.name LIKE :search)', { search: `%${search}%` });
const column = sortBy && X_SORT_COLUMNS[sortBy as keyof typeof X_SORT_COLUMNS];
qb.orderBy(column ? `x.${column}` : 'x.id', column ? sortOrder : 'DESC');
const [items, totalCount] = await qb.skip((pageNo - 1) * pageSize).take(pageSize).getManyAndCount();
```

- `sortBy` must go through a whitelist constant (`utils/sort-columns.helper.ts`). Never
  interpolate user input into SQL. Keep `OR` conditions inside parentheses.
- More than one related write: `this.dataSource.transaction(async (manager) => ...)` and use only
  `manager` inside it.
- Read-then-write on money or status: lock the row
  (`lock: { mode: 'pessimistic_write' }`) inside the transaction and re-check the status.
- Back uniqueness with a unique index; the pre-check alone is not safe under concurrency.

## Entity and mapper

```ts
export const X_TABLE_NAME = 'x';

@Entity({ name: X_TABLE_NAME })
export class X {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'organization_id', type: 'bigint', unsigned: true })
  organizationId: number;

  @Column({ type: 'decimal', precision: 10, scale: 5 })
  rate: number; // returned as a string by the driver: convert in the mapper

  @Column({ name: 'created_at', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @Column({
    name: 'updated_at',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP',
  })
  updatedAt: Date;
}
```

Never return an entity from a controller. Map it:
`export const mapXToDTO = (x: X): XDTO => ({ id: x.id, rate: Number(x.rate) });`
This is where secrets and internal columns are dropped.

## Migrations and permissions

- One migration per change, inside the module's `migrations/` folder, with a working `down`.
- Create or generate with the project scripts (`migration:create`, `migration:generate`), run with
  `migration:run`. Read generated SQL before committing it.
- Use the exported table-name constant. Name indexes and foreign keys
  (`UQ_X_ORG_NAME`, `IDX_X_ORG_ID`, `FK_X_ORG_ID`), utf8mb4, InnoDB.
- A new permission is a data migration inserting `key, name, description, module, resource,
  portal` into the permissions table, with a `down` that deletes those keys.
- Money: `DECIMAL` in the DB; do arithmetic in integer minor units (paise), not floats.
- Never edit a migration that has already run in a shared environment.

## Swagger

One file per endpoint exporting `XxxApiDoc()` built with `applyDecorators`: `ApiOperation`,
`ApiCookieAuth`, `ApiParam`/`ApiQuery`/`ApiBody` with examples, and `ApiResponse` for success,
400, 401, 403, 404 and 500 as they apply. Examples must match the real DTO field names.

## File uploads

- `FileInterceptor` with `limits: { fileSize, files: 1 }` and a `fileFilter` checking MIME type
  and extension. Both are client-controlled, so check the file's bytes too when it matters.
- Check the file exists in the handler, then pass it to the service.
- Store in object storage through `FileSystemService` under a server-generated key
  (`<area>/org-<id>/<name>`), never the client's file name. Serve through signed URLs.

## Logging, activity and notifications

- Use `AppLoggerService`: `log`, `debug`, `warn`, and `errorFrom(error, 'Class@method', message, meta)`.
- Never log passwords, OTPs, tokens, keys, full account numbers or signed URLs. Be careful with
  logging whole DTOs.
- Audit a change with `ActivityLogHelper.broadcastOrgActivityEvent(...)` /
  `broadcastUserActivityEvent(...)`; tell users with `NotificationHelper`. Both emit events so the
  request does not wait.

## Queues and scheduled jobs

- Slow work (email, SMS, sync) goes to BullMQ. Producer:
  `queue.add(name, data, { attempts: 3, backoff: 5000, removeOnComplete: true, removeOnFail: false })`
  with a `.catch` that logs.
- Consumer: `@Processor('<queue>')` extending `WorkerHost`, switch on `job.name`, log and
  **rethrow** so the job retries. Make handlers safe to run twice.
- Repeating jobs: add from `onModuleInit` with a fixed `jobId` and `repeat`.

## Third-party APIs

- One client file per provider in `src/utils/`; base URLs from env, per-tenant keys from the DB.
- Validate the request against the provider's limits before calling.
- Cache auth tokens in Redis, keyed by tenant and a hash of the credentials, expiring early.
- Retry once with a fresh token on `401`. Do not blindly retry `5xx` on a non-repeatable call.
- Translate `429`, `5xx` and timeouts into friendly messages; keep the original as `cause`.
- Set an explicit request timeout.

## Webhooks and payments

- `@Public()` routes must authenticate the caller: verify the signature, or confirm the status
  server-to-server with the provider before changing anything.
- Never trust amount or status sent by the browser.
- Handle the same callback arriving twice; a paid order must not be applied again.

## Testing

- Jest, `*.spec.ts` next to the code. `Test.createTestingModule` with mocked providers
  (`getRepositoryToken(Entity)` for repositories) and `.overrideGuard(...)` in controller specs.
- Small factory functions (`makeX(overrides)`) and mock query builders.
- Cover: success, validation failure, wrong organisation, not found, duplicate, and service error.

## Style

Prettier (single quotes, trailing commas) and `typescript-eslint` type-checked rules. New imports
use the `src/...` alias or a relative path, matching the file you are in.

## New endpoint checklist

- [ ] Request DTO with validators and size limits
- [ ] Response DTO + mapper (no entity or secret leaks)
- [ ] Guard, permission and ownership check
- [ ] Service logic; transaction/lock where needed
- [ ] Sort whitelist and bound query parameters
- [ ] Envelope on success and error, correct status codes
- [ ] Logging, activity, notification
- [ ] Swagger decorator file
- [ ] Migration (table and permission) with `down`
- [ ] Module registered
- [ ] Specs pass, lint passes, build passes
