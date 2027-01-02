import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAuditProof1795200000000 implements MigrationInterface {
  name = 'AddAuditProof1795200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "audit_logs"
        ADD COLUMN "sequence" bigint,
        ADD COLUMN "previous_hash" character varying(64),
        ADD COLUMN "hash" character varying(64)
    `);
    await queryRunner.query(`
      CREATE FUNCTION audit_log_hash(entry audit_logs) RETURNS character varying AS $$
        SELECT encode(sha256(convert_to(jsonb_build_array(
          entry.previous_hash, entry.sequence, entry.id, entry.actor_user_id, entry.action, entry.target,
          entry.ip_address, entry.user_agent,
          to_char(entry.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US')
        )::text, 'UTF8')), 'hex')
      $$ LANGUAGE sql STABLE
    `);
    await queryRunner.query(`
      CREATE FUNCTION chain_audit_log() RETURNS trigger AS $$
      DECLARE
        last_entry record;
      BEGIN
        PERFORM pg_advisory_xact_lock(hashtext('audit_logs'));
        SELECT sequence, hash INTO last_entry FROM audit_logs
          WHERE sequence IS NOT NULL ORDER BY sequence DESC LIMIT 1;
        NEW.sequence := COALESCE(last_entry.sequence, 0) + 1;
        NEW.previous_hash := COALESCE(last_entry.hash, '');
        NEW.hash := audit_log_hash(NEW);
        RETURN NEW;
      END
      $$ LANGUAGE plpgsql
    `);
    await queryRunner.query(`
      DO $$
      DECLARE
        entry audit_logs;
        last_hash character varying := '';
        position bigint := 0;
      BEGIN
        FOR entry IN SELECT * FROM audit_logs ORDER BY created_at, id LOOP
          position := position + 1;
          entry.sequence := position;
          entry.previous_hash := last_hash;
          last_hash := audit_log_hash(entry);
          UPDATE audit_logs SET sequence = position, previous_hash = entry.previous_hash, hash = last_hash
            WHERE id = entry.id;
        END LOOP;
      END
      $$
    `);
    await queryRunner.query(`
      ALTER TABLE "audit_logs"
        ALTER COLUMN "sequence" SET NOT NULL,
        ALTER COLUMN "previous_hash" SET NOT NULL,
        ALTER COLUMN "hash" SET NOT NULL,
        ADD CONSTRAINT "UQ_audit_logs_sequence" UNIQUE ("sequence")
    `);
    await queryRunner.query(`
      CREATE FUNCTION refuse_audit_log_change() RETURNS trigger AS $$
      BEGIN
        RAISE EXCEPTION 'audit_logs is append-only';
      END
      $$ LANGUAGE plpgsql
    `);
    await queryRunner.query(`
      CREATE TRIGGER "TRG_audit_logs_chain" BEFORE INSERT ON "audit_logs"
        FOR EACH ROW EXECUTE FUNCTION chain_audit_log()
    `);
    await queryRunner.query(`
      CREATE TRIGGER "TRG_audit_logs_append_only" BEFORE UPDATE OR DELETE OR TRUNCATE ON "audit_logs"
        FOR EACH STATEMENT EXECUTE FUNCTION refuse_audit_log_change()
    `);
    await queryRunner.query(`
      CREATE FUNCTION verify_audit_logs() RETURNS TABLE (total bigint, broken_sequence bigint) AS $$
        SELECT COUNT(*), MIN(sequence) FILTER (WHERE NOT intact) FROM (
          SELECT entry.sequence,
            entry.hash = audit_log_hash(entry)
              AND entry.previous_hash = COALESCE(LAG(entry.hash) OVER (ORDER BY entry.sequence), '')
              AND entry.sequence = ROW_NUMBER() OVER (ORDER BY entry.sequence) AS intact
          FROM audit_logs entry
        ) checked
      $$ LANGUAGE sql STABLE
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP FUNCTION verify_audit_logs()`);
    await queryRunner.query(`DROP TRIGGER "TRG_audit_logs_append_only" ON "audit_logs"`);
    await queryRunner.query(`DROP TRIGGER "TRG_audit_logs_chain" ON "audit_logs"`);
    await queryRunner.query(`DROP FUNCTION refuse_audit_log_change()`);
    await queryRunner.query(`DROP FUNCTION chain_audit_log()`);
    await queryRunner.query(`DROP FUNCTION audit_log_hash(audit_logs)`);
    await queryRunner.query(`
      ALTER TABLE "audit_logs" DROP COLUMN "sequence", DROP COLUMN "previous_hash", DROP COLUMN "hash"
    `);
  }
}
