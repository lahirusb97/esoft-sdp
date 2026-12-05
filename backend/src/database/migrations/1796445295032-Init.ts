import { MigrationInterface, QueryRunner } from 'typeorm';

export class Init1796445295032 implements MigrationInterface {
  name = 'Init1796445295032';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "service" ("service_id" uuid NOT NULL DEFAULT gen_random_uuid(), "service_name" character varying NOT NULL, "description" character varying, "is_active" boolean NOT NULL DEFAULT true, CONSTRAINT "PK_48c5a0e13da2b2948fb7f3a0c4a" PRIMARY KEY ("service_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "clinic" ("clinic_id" uuid NOT NULL DEFAULT gen_random_uuid(), "name" character varying NOT NULL, "location" character varying NOT NULL, "contact_email" character varying NOT NULL, "is_active" boolean NOT NULL DEFAULT true, CONSTRAINT "PK_e7e93c8201943f38e7802b47f38" PRIMARY KEY ("clinic_id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."user_role_enum" AS ENUM('PATIENT', 'DOCTOR', 'RECEPTIONIST', 'ADMIN')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."user_account_status_enum" AS ENUM('ACTIVE', 'DISABLED')`,
    );
    await queryRunner.query(
      `CREATE TABLE "user" ("user_id" uuid NOT NULL DEFAULT gen_random_uuid(), "full_name" character varying NOT NULL, "email" character varying NOT NULL, "phone_number" character varying, "password_hash" character varying, "role" "public"."user_role_enum" NOT NULL, "account_status" "public"."user_account_status_enum" NOT NULL DEFAULT 'ACTIVE', "failed_login_attempts" integer NOT NULL DEFAULT '0', "locked_until" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_e12875dfb3b1d92d7d7c5377e22" UNIQUE ("email"), CONSTRAINT "PK_758b8ce7c18b9d347461b30228d" PRIMARY KEY ("user_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "doctor" ("user_id" uuid NOT NULL, "specialisation" character varying NOT NULL, "license_number" character varying NOT NULL, CONSTRAINT "UQ_79a81362a6721730afef2c7ab42" UNIQUE ("license_number"), CONSTRAINT "PK_a685e79dc974f768c39e5d12281" PRIMARY KEY ("user_id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."schedule_consultation_type_enum" AS ENUM('IN_PERSON', 'ONLINE')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."schedule_status_enum" AS ENUM('OPEN', 'BLOCKED', 'CANCELLED')`,
    );
    await queryRunner.query(
      `CREATE TABLE "schedule" ("schedule_id" uuid NOT NULL DEFAULT gen_random_uuid(), "date" date NOT NULL, "start_time" TIME NOT NULL, "end_time" TIME NOT NULL, "consultation_type" "public"."schedule_consultation_type_enum" NOT NULL DEFAULT 'IN_PERSON', "status" "public"."schedule_status_enum" NOT NULL DEFAULT 'OPEN', "version" integer NOT NULL, "doctor_id" uuid NOT NULL, "clinic_id" uuid NOT NULL, CONSTRAINT "PK_e2f8b8dde7d240896cd58c669a2" PRIMARY KEY ("schedule_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_47431f67cc624d068933d3b0d2" ON "schedule"  ("doctor_id", "date") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."patient_gender_enum" AS ENUM('MALE', 'FEMALE', 'OTHER')`,
    );
    await queryRunner.query(
      `CREATE TABLE "patient" ("user_id" uuid NOT NULL, "date_of_birth" date, "gender" "public"."patient_gender_enum", "address" character varying, "appt_preferences" character varying, CONSTRAINT "PK_f20f0bf6b734938c710e12c2782" PRIMARY KEY ("user_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "receptionist" ("user_id" uuid NOT NULL, "desk_extension" character varying, "clinic_id" uuid NOT NULL, CONSTRAINT "PK_b050f8ba016fc4ae4d580d408eb" PRIMARY KEY ("user_id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."appointment_status_enum" AS ENUM('BOOKED', 'CANCELLED', 'COMPLETED', 'NO_SHOW')`,
    );
    await queryRunner.query(
      `CREATE TABLE "appointment" ("appointment_id" uuid NOT NULL DEFAULT gen_random_uuid(), "status" "public"."appointment_status_enum" NOT NULL DEFAULT 'BOOKED', "booked_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "reason" character varying, "cancel_reason" character varying, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "patient_id" uuid NOT NULL, "schedule_id" uuid NOT NULL, "service_id" uuid, "receptionist_id" uuid, CONSTRAINT "PK_ee9f73735a635356d4da9bd3e69" PRIMARY KEY ("appointment_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_appointment_active_slot" ON "appointment"  ("schedule_id") WHERE "status" <> 'CANCELLED'`,
    );
    await queryRunner.query(
      `CREATE TABLE "audit_log" ("log_id" uuid NOT NULL DEFAULT gen_random_uuid(), "action" character varying NOT NULL, "entity_type" character varying, "entity_id" uuid, "ip_address" character varying, "timestamp" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid, CONSTRAINT "PK_80cbc678974d588828aeec45514" PRIMARY KEY ("log_id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."notification_type_enum" AS ENUM('BOOKING', 'RESCHEDULE', 'CANCELLATION', 'SCHEDULE_CHANGE', 'TICKET', 'ACCOUNT')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."notification_channel_enum" AS ENUM('EMAIL')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."notification_status_enum" AS ENUM('PENDING', 'SENT', 'FAILED')`,
    );
    await queryRunner.query(
      `CREATE TABLE "notification" ("notification_id" uuid NOT NULL DEFAULT gen_random_uuid(), "type" "public"."notification_type_enum" NOT NULL, "channel" "public"."notification_channel_enum" NOT NULL DEFAULT 'EMAIL', "message" text NOT NULL, "status" "public"."notification_status_enum" NOT NULL DEFAULT 'PENDING', "sent_time" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "appointment_id" uuid, CONSTRAINT "PK_fc4db99eb33f32cea47c5b6a39c" PRIMARY KEY ("notification_id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."administrator_admin_level_enum" AS ENUM('STANDARD', 'SUPER')`,
    );
    await queryRunner.query(
      `CREATE TABLE "administrator" ("user_id" uuid NOT NULL, "admin_level" "public"."administrator_admin_level_enum" NOT NULL DEFAULT 'STANDARD', CONSTRAINT "PK_8f550c8b31da5d9da9640e58064" PRIMARY KEY ("user_id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."support_ticket_type_enum" AS ENUM('COMPLAINT', 'INQUIRY')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."support_ticket_status_enum" AS ENUM('OPEN', 'IN_PROGRESS', 'RESOLVED')`,
    );
    await queryRunner.query(
      `CREATE TABLE "support_ticket" ("ticket_id" uuid NOT NULL DEFAULT gen_random_uuid(), "type" "public"."support_ticket_type_enum" NOT NULL, "subject" character varying NOT NULL, "description" text NOT NULL, "status" "public"."support_ticket_status_enum" NOT NULL DEFAULT 'OPEN', "resolution" text, "submitted_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "resolved_date" TIMESTAMP WITH TIME ZONE, "patient_id" uuid NOT NULL, "admin_id" uuid, CONSTRAINT "PK_78d5e3fcea9f1656266aa566d69" PRIMARY KEY ("ticket_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "password_token" ("token_id" uuid NOT NULL DEFAULT gen_random_uuid(), "token_hash" character varying NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "used_at" TIMESTAMP WITH TIME ZONE, "user_id" uuid NOT NULL, CONSTRAINT "PK_cfe940ec579e1ec583253a9ca2c" PRIMARY KEY ("token_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_207f5644a9050a7450fa999270" ON "password_token"  ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE TABLE "clinic_service" ("clinic_id" uuid NOT NULL, "service_id" uuid NOT NULL, CONSTRAINT "PK_e8c0314aacb9e3870beac0d4c2f" PRIMARY KEY ("clinic_id", "service_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_18cf2c75101175cf6982e53d19" ON "clinic_service"  ("clinic_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0a3c2bf3d06c3b8ae2ce38b659" ON "clinic_service"  ("service_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "doctor_clinic" ("doctor_id" uuid NOT NULL, "clinic_id" uuid NOT NULL, CONSTRAINT "PK_9d26cc5ab300147e085bc0a2969" PRIMARY KEY ("doctor_id", "clinic_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_dafce97554543e5aa87eac8d25" ON "doctor_clinic"  ("doctor_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_561e8d63b3d4d582b6f693c393" ON "doctor_clinic"  ("clinic_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "doctor_service" ("doctor_id" uuid NOT NULL, "service_id" uuid NOT NULL, CONSTRAINT "PK_927bf83ff526fc40a6f5508d33c" PRIMARY KEY ("doctor_id", "service_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_bc35e2dd17857b6260dc1174c4" ON "doctor_service"  ("doctor_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0cd326968bc83c7854a0069e7d" ON "doctor_service"  ("service_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "administrator_clinic" ("administrator_id" uuid NOT NULL, "clinic_id" uuid NOT NULL, CONSTRAINT "PK_d79ffbb140c3583e175eb5a3b36" PRIMARY KEY ("administrator_id", "clinic_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_437291612be47d337d0e555951" ON "administrator_clinic"  ("administrator_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_649556c535e502cd075aa60055" ON "administrator_clinic"  ("clinic_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "doctor" ADD CONSTRAINT "FK_a685e79dc974f768c39e5d12281" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "schedule" ADD CONSTRAINT "FK_bab091ad4033b47e7aaa59bbc6f" FOREIGN KEY ("doctor_id") REFERENCES "doctor"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "schedule" ADD CONSTRAINT "FK_4889bcd2b2c6d5f6426fcfea8bf" FOREIGN KEY ("clinic_id") REFERENCES "clinic"("clinic_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "patient" ADD CONSTRAINT "FK_f20f0bf6b734938c710e12c2782" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "receptionist" ADD CONSTRAINT "FK_b050f8ba016fc4ae4d580d408eb" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "receptionist" ADD CONSTRAINT "FK_45f06d0470be99302f319ec3f1b" FOREIGN KEY ("clinic_id") REFERENCES "clinic"("clinic_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment" ADD CONSTRAINT "FK_86b3e35a97e289071b4785a1402" FOREIGN KEY ("patient_id") REFERENCES "patient"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment" ADD CONSTRAINT "FK_1dd29956529ee1c9cf4a055312f" FOREIGN KEY ("schedule_id") REFERENCES "schedule"("schedule_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment" ADD CONSTRAINT "FK_a170b01d5845a629233fb80a51a" FOREIGN KEY ("service_id") REFERENCES "service"("service_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment" ADD CONSTRAINT "FK_f59e2e25237d652ed01de4a6205" FOREIGN KEY ("receptionist_id") REFERENCES "receptionist"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "audit_log" ADD CONSTRAINT "FK_cb11bd5b662431ea0ac455a27d7" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification" ADD CONSTRAINT "FK_928b7aa1754e08e1ed7052cb9d8" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification" ADD CONSTRAINT "FK_5d89a4811d4e2d59d17588b5f83" FOREIGN KEY ("appointment_id") REFERENCES "appointment"("appointment_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "administrator" ADD CONSTRAINT "FK_8f550c8b31da5d9da9640e58064" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "support_ticket" ADD CONSTRAINT "FK_564a098dcf2c85389f789c58f02" FOREIGN KEY ("patient_id") REFERENCES "patient"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "support_ticket" ADD CONSTRAINT "FK_ecec3086507fbe669b0e5917e62" FOREIGN KEY ("admin_id") REFERENCES "administrator"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "password_token" ADD CONSTRAINT "FK_9e8ecfe7cf983db4925e8e85593" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "clinic_service" ADD CONSTRAINT "FK_18cf2c75101175cf6982e53d19d" FOREIGN KEY ("clinic_id") REFERENCES "clinic"("clinic_id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "clinic_service" ADD CONSTRAINT "FK_0a3c2bf3d06c3b8ae2ce38b6598" FOREIGN KEY ("service_id") REFERENCES "service"("service_id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "doctor_clinic" ADD CONSTRAINT "FK_dafce97554543e5aa87eac8d250" FOREIGN KEY ("doctor_id") REFERENCES "doctor"("user_id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "doctor_clinic" ADD CONSTRAINT "FK_561e8d63b3d4d582b6f693c393f" FOREIGN KEY ("clinic_id") REFERENCES "clinic"("clinic_id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "doctor_service" ADD CONSTRAINT "FK_bc35e2dd17857b6260dc1174c4c" FOREIGN KEY ("doctor_id") REFERENCES "doctor"("user_id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "doctor_service" ADD CONSTRAINT "FK_0cd326968bc83c7854a0069e7d3" FOREIGN KEY ("service_id") REFERENCES "service"("service_id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "administrator_clinic" ADD CONSTRAINT "FK_437291612be47d337d0e5559514" FOREIGN KEY ("administrator_id") REFERENCES "administrator"("user_id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "administrator_clinic" ADD CONSTRAINT "FK_649556c535e502cd075aa600553" FOREIGN KEY ("clinic_id") REFERENCES "clinic"("clinic_id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "administrator_clinic" DROP CONSTRAINT "FK_649556c535e502cd075aa600553"`,
    );
    await queryRunner.query(
      `ALTER TABLE "administrator_clinic" DROP CONSTRAINT "FK_437291612be47d337d0e5559514"`,
    );
    await queryRunner.query(
      `ALTER TABLE "doctor_service" DROP CONSTRAINT "FK_0cd326968bc83c7854a0069e7d3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "doctor_service" DROP CONSTRAINT "FK_bc35e2dd17857b6260dc1174c4c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "doctor_clinic" DROP CONSTRAINT "FK_561e8d63b3d4d582b6f693c393f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "doctor_clinic" DROP CONSTRAINT "FK_dafce97554543e5aa87eac8d250"`,
    );
    await queryRunner.query(
      `ALTER TABLE "clinic_service" DROP CONSTRAINT "FK_0a3c2bf3d06c3b8ae2ce38b6598"`,
    );
    await queryRunner.query(
      `ALTER TABLE "clinic_service" DROP CONSTRAINT "FK_18cf2c75101175cf6982e53d19d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "password_token" DROP CONSTRAINT "FK_9e8ecfe7cf983db4925e8e85593"`,
    );
    await queryRunner.query(
      `ALTER TABLE "support_ticket" DROP CONSTRAINT "FK_ecec3086507fbe669b0e5917e62"`,
    );
    await queryRunner.query(
      `ALTER TABLE "support_ticket" DROP CONSTRAINT "FK_564a098dcf2c85389f789c58f02"`,
    );
    await queryRunner.query(
      `ALTER TABLE "administrator" DROP CONSTRAINT "FK_8f550c8b31da5d9da9640e58064"`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification" DROP CONSTRAINT "FK_5d89a4811d4e2d59d17588b5f83"`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification" DROP CONSTRAINT "FK_928b7aa1754e08e1ed7052cb9d8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "audit_log" DROP CONSTRAINT "FK_cb11bd5b662431ea0ac455a27d7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment" DROP CONSTRAINT "FK_f59e2e25237d652ed01de4a6205"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment" DROP CONSTRAINT "FK_a170b01d5845a629233fb80a51a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment" DROP CONSTRAINT "FK_1dd29956529ee1c9cf4a055312f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment" DROP CONSTRAINT "FK_86b3e35a97e289071b4785a1402"`,
    );
    await queryRunner.query(
      `ALTER TABLE "receptionist" DROP CONSTRAINT "FK_45f06d0470be99302f319ec3f1b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "receptionist" DROP CONSTRAINT "FK_b050f8ba016fc4ae4d580d408eb"`,
    );
    await queryRunner.query(
      `ALTER TABLE "patient" DROP CONSTRAINT "FK_f20f0bf6b734938c710e12c2782"`,
    );
    await queryRunner.query(
      `ALTER TABLE "schedule" DROP CONSTRAINT "FK_4889bcd2b2c6d5f6426fcfea8bf"`,
    );
    await queryRunner.query(
      `ALTER TABLE "schedule" DROP CONSTRAINT "FK_bab091ad4033b47e7aaa59bbc6f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "doctor" DROP CONSTRAINT "FK_a685e79dc974f768c39e5d12281"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_649556c535e502cd075aa60055"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_437291612be47d337d0e555951"`,
    );
    await queryRunner.query(`DROP TABLE "administrator_clinic"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_0cd326968bc83c7854a0069e7d"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_bc35e2dd17857b6260dc1174c4"`,
    );
    await queryRunner.query(`DROP TABLE "doctor_service"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_561e8d63b3d4d582b6f693c393"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_dafce97554543e5aa87eac8d25"`,
    );
    await queryRunner.query(`DROP TABLE "doctor_clinic"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_0a3c2bf3d06c3b8ae2ce38b659"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_18cf2c75101175cf6982e53d19"`,
    );
    await queryRunner.query(`DROP TABLE "clinic_service"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_207f5644a9050a7450fa999270"`,
    );
    await queryRunner.query(`DROP TABLE "password_token"`);
    await queryRunner.query(`DROP TABLE "support_ticket"`);
    await queryRunner.query(`DROP TYPE "public"."support_ticket_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."support_ticket_type_enum"`);
    await queryRunner.query(`DROP TABLE "administrator"`);
    await queryRunner.query(
      `DROP TYPE "public"."administrator_admin_level_enum"`,
    );
    await queryRunner.query(`DROP TABLE "notification"`);
    await queryRunner.query(`DROP TYPE "public"."notification_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."notification_channel_enum"`);
    await queryRunner.query(`DROP TYPE "public"."notification_type_enum"`);
    await queryRunner.query(`DROP TABLE "audit_log"`);
    await queryRunner.query(`DROP INDEX "public"."uq_appointment_active_slot"`);
    await queryRunner.query(`DROP TABLE "appointment"`);
    await queryRunner.query(`DROP TYPE "public"."appointment_status_enum"`);
    await queryRunner.query(`DROP TABLE "receptionist"`);
    await queryRunner.query(`DROP TABLE "patient"`);
    await queryRunner.query(`DROP TYPE "public"."patient_gender_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_47431f67cc624d068933d3b0d2"`,
    );
    await queryRunner.query(`DROP TABLE "schedule"`);
    await queryRunner.query(`DROP TYPE "public"."schedule_status_enum"`);
    await queryRunner.query(
      `DROP TYPE "public"."schedule_consultation_type_enum"`,
    );
    await queryRunner.query(`DROP TABLE "doctor"`);
    await queryRunner.query(`DROP TABLE "user"`);
    await queryRunner.query(`DROP TYPE "public"."user_account_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."user_role_enum"`);
    await queryRunner.query(`DROP TABLE "clinic"`);
    await queryRunner.query(`DROP TABLE "service"`);
  }
}
