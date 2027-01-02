import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAnswerReports1794700000000 implements MigrationInterface {
  name = 'CreateAnswerReports1794700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "answer_reports" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "message_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "reason" character varying(20) NOT NULL,
        "comment" character varying(500),
        CONSTRAINT "PK_answer_reports_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_answer_reports_message_user" UNIQUE ("message_id", "user_id"),
        CONSTRAINT "FK_answer_reports_message_id" FOREIGN KEY ("message_id") REFERENCES "messages"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_answer_reports_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_answer_reports_created_at" ON "answer_reports" ("created_at")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "answer_reports"`);
  }
}
