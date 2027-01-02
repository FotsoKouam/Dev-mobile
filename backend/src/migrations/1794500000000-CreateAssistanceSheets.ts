import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAssistanceSheets1794500000000 implements MigrationInterface {
  name = 'CreateAssistanceSheets1794500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "assistance_sheets" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "code" character varying(40) NOT NULL,
        "name" character varying(120) NOT NULL,
        "location" character varying(120),
        "description" character varying(500),
        "space_id" uuid NOT NULL,
        "steps" jsonb NOT NULL,
        "status" character varying(20) NOT NULL DEFAULT 'active',
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_assistance_sheets_id" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_assistance_sheets_status" CHECK ("status" IN ('active', 'inactive')),
        CONSTRAINT "FK_assistance_sheets_space_id" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX "UQ_assistance_sheets_code" ON "assistance_sheets" ("code")`);
    await queryRunner.query(`CREATE INDEX "IDX_assistance_sheets_space_id" ON "assistance_sheets" ("space_id")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "assistance_sheets"`);
  }
}
