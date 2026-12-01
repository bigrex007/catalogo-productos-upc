# 01 – Planning

## Prompt

> Attached: `docker-compose.yml`, `productos.csv`, `PruebaTecnica_Productos_UPC.pdf`, `README.md`.
>
> I am required to perform a technical assessment, using AI, I want you to provide a detailed plan on how we are going to approach this, before making any code lets plan how commits will work and how we will modularize work, here is the data given

## What the AI did

- Read the PDF brief and the CSV, then checked the repository state and toolchain.
- Ran a column count on the CSV: 118 rows with 9 columns, 2 with 10 (header excluded). This exposed the unquoted comma in row 118.
- Listed the spec's intentionally insecure requirements and the CSV anomalies, and asked four questions before planning.

## Questions asked by the AI and my answers

| Question | Options offered | My answer |
|---|---|---|
| How to handle the insecure requirements in the spec | Comply + mitigate (recommended) / Literal compliance / Deviate for security | **Literal compliance** |
| Dirty CSV strategy | Raw + normalize + reject (recommended) / Strict reject / Aggressive auto-fix | **Strict reject** |
| ORM | Prisma (recommended) / TypeORM | **TypeORM** |
| Language | Spanish docs + English code (recommended) / All English / All Spanish | **All English** |

## Result

The plan in `../planes/01-implementation-plan.md`, approved without changes.
