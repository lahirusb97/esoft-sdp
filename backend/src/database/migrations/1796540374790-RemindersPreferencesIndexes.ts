import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * - Appointment reminders: reminder_sent_at and the REMINDER notification type.
 * - FEEDBACK support tickets.
 * - Patient preferences: preferred clinic and consultation type.
 * - Indexes on columns that lists and reports filter by.
 */
export class RemindersPreferencesIndexes1796540374790 implements MigrationInterface {
  name = 'RemindersPreferencesIndexes1796540374790';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // New enum values (PostgreSQL 12+ allows this inside a transaction).
    await queryRunner.query(
      `ALTER TYPE "public"."notification_type_enum" ADD VALUE IF NOT EXISTS 'REMINDER' BEFORE 'TICKET'`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."support_ticket_type_enum" ADD VALUE IF NOT EXISTS 'FEEDBACK'`,
    );

    await queryRunner.query(
      `ALTER TABLE "appointment" ADD "reminder_sent_at" TIMESTAMP WITH TIME ZONE`,
    );

    await queryRunner.query(
      `CREATE TYPE "public"."patient_preferred_consultation_type_enum" AS ENUM('IN_PERSON', 'ONLINE')`,
    );
    await queryRunner.query(
      `ALTER TABLE "patient" ADD "preferred_clinic_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "patient" ADD "preferred_consultation_type" "public"."patient_preferred_consultation_type_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "patient" ADD CONSTRAINT "FK_10653188a07f1af4609eb4c98d7" FOREIGN KEY ("preferred_clinic_id") REFERENCES "clinic"("clinic_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `CREATE INDEX "idx_appointment_patient" ON "appointment" ("patient_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_appointment_status" ON "appointment" ("status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_schedule_date" ON "schedule" ("date") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_notification_user_created" ON "notification" ("user_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_audit_log_timestamp" ON "audit_log" ("timestamp") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_support_ticket_patient" ON "support_ticket" ("patient_id") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."idx_support_ticket_patient"`);
    await queryRunner.query(`DROP INDEX "public"."idx_audit_log_timestamp"`);
    await queryRunner.query(
      `DROP INDEX "public"."idx_notification_user_created"`,
    );
    await queryRunner.query(`DROP INDEX "public"."idx_schedule_date"`);
    await queryRunner.query(`DROP INDEX "public"."idx_appointment_status"`);
    await queryRunner.query(`DROP INDEX "public"."idx_appointment_patient"`);

    await queryRunner.query(
      `ALTER TABLE "patient" DROP CONSTRAINT "FK_10653188a07f1af4609eb4c98d7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "patient" DROP COLUMN "preferred_consultation_type"`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."patient_preferred_consultation_type_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "patient" DROP COLUMN "preferred_clinic_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment" DROP COLUMN "reminder_sent_at"`,
    );

    // PostgreSQL cannot remove an enum value, so the types are rebuilt.
    // Rows that use the new values are removed first.
    await queryRunner.query(
      `DELETE FROM "support_ticket" WHERE "type" = 'FEEDBACK'`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."support_ticket_type_enum" RENAME TO "support_ticket_type_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."support_ticket_type_enum" AS ENUM('COMPLAINT', 'INQUIRY')`,
    );
    await queryRunner.query(
      `ALTER TABLE "support_ticket" ALTER COLUMN "type" TYPE "public"."support_ticket_type_enum" USING "type"::"text"::"public"."support_ticket_type_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."support_ticket_type_enum_old"`,
    );

    await queryRunner.query(
      `DELETE FROM "notification" WHERE "type" = 'REMINDER'`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."notification_type_enum" RENAME TO "notification_type_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."notification_type_enum" AS ENUM('BOOKING', 'RESCHEDULE', 'CANCELLATION', 'SCHEDULE_CHANGE', 'TICKET', 'ACCOUNT')`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification" ALTER COLUMN "type" TYPE "public"."notification_type_enum" USING "type"::"text"::"public"."notification_type_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."notification_type_enum_old"`);
  }
}
