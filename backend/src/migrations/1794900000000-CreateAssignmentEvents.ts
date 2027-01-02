import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAssignmentEvents1794900000000 implements MigrationInterface {
  name = 'CreateAssignmentEvents1794900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "assignment_events" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "assignment_id" uuid NOT NULL,
        "actor_id" uuid,
        "action" character varying(20) NOT NULL,
        "school_name" character varying(150),
        "program_name" character varying(150),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_assignment_events_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_assignment_events_assignment_id" FOREIGN KEY ("assignment_id") REFERENCES "assignments"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_assignment_events_actor_id" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_assignment_events_assignment_id" ON "assignment_events" ("assignment_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "assignment_events"`);
  }
}
