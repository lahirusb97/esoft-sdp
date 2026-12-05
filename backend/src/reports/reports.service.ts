import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import PDFDocument from 'pdfkit';
import { Between, DataSource } from 'typeorm';
import { Appointment } from '../appointments/entities/appointment.entity.js';
import { AppointmentStatus, TicketStatus } from '../common/enums.js';
import { appointmentRelations } from '../common/views.js';
import { SupportTicket } from '../tickets/entities/support-ticket.entity.js';

export interface Row {
  name: string;
  total: number;
  completed: number;
  cancelled: number;
  noShow: number;
}

@Injectable()
export class ReportsService {
  constructor(@InjectDataSource() private readonly db: DataSource) {}

  async summary(from: string, to: string, clinicId?: string) {
    if (from > to) throw new BadRequestException('"From" must be before "to"');
    const appointments = await this.db.getRepository(Appointment).find({
      where: {
        schedule: {
          date: Between(from, to),
          ...(clinicId && { clinic: { id: clinicId } }),
        },
      },
      relations: appointmentRelations,
    });
    const group = (key: (a: Appointment) => string): Row[] => {
      const rows = new Map<string, Row>();
      for (const a of appointments) {
        const name = key(a);
        const row = rows.get(name) ?? {
          name,
          total: 0,
          completed: 0,
          cancelled: 0,
          noShow: 0,
        };
        row.total += 1;
        if (a.status === AppointmentStatus.COMPLETED) row.completed += 1;
        if (a.status === AppointmentStatus.CANCELLED) row.cancelled += 1;
        if (a.status === AppointmentStatus.NO_SHOW) row.noShow += 1;
        rows.set(name, row);
      }
      return [...rows.values()].sort((x, y) => y.total - x.total);
    };
    const tickets = await this.db.getRepository(SupportTicket).find();
    return {
      from,
      to,
      totals: group(() => 'All appointments')[0] ?? {
        name: 'All appointments',
        total: 0,
        completed: 0,
        cancelled: 0,
        noShow: 0,
      },
      byClinic: group((a) => a.schedule.clinic.name),
      byDoctor: group((a) => a.schedule.doctor.user.fullName),
      byService: group((a) => a.service?.serviceName ?? 'No service chosen'),
      openTickets: tickets.filter((t) => t.status !== TicketStatus.RESOLVED)
        .length,
    };
  }

  async pdf(from: string, to: string, clinicId?: string): Promise<Buffer> {
    const report = await this.summary(from, to, clinicId);
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks: Buffer[] = [];
    const done = new Promise<Buffer>((resolve, reject) => {
      doc.on('data', (c: Buffer) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
    });

    doc.fontSize(18).text('MediCare Clinic: Appointment Report');
    doc.fontSize(10).text(`Period: ${from} to ${to}`);
    doc.text(`Open support tickets: ${report.openTickets}`).moveDown();

    const widths = [215, 70, 70, 70, 70];
    const line = (cells: (string | number)[], bold = false) => {
      if (doc.y > 760) doc.addPage();
      const y = doc.y;
      let x = 50;
      let bottom = y;
      doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(10);
      cells.forEach((cell, i) => {
        doc.text(String(cell), x, y, { width: widths[i] - 6 });
        bottom = Math.max(bottom, doc.y);
        x += widths[i];
      });
      doc.x = 50;
      doc.y = bottom + 4;
    };
    const table = (title: string, rows: Row[]) => {
      doc.moveDown().font('Helvetica-Bold').fontSize(13).text(title, 50);
      doc.moveDown(0.3);
      line(['Name', 'Total', 'Completed', 'Cancelled', 'No-show'], true);
      if (!rows.length) line(['No appointments in this period']);
      rows.forEach((r) =>
        line([r.name, r.total, r.completed, r.cancelled, r.noShow]),
      );
    };
    table('Summary', [report.totals]);
    table('By clinic', report.byClinic);
    table('By doctor', report.byDoctor);
    table('By service', report.byService);
    doc.end();
    return done;
  }
}
